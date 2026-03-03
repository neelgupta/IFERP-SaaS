import { type NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  checkRateLimit,
  RATE_LIMIT_CONFIGS,
  getRateLimitKey,
  getClientIp,
} from "@/lib/rate-limit";
import { validateInput, sendOtpSchema } from "@/lib/input-validation";
import {
  isDemoModeActive,
  DEMO_OTP,
  getDemoAccountRole,
} from "@/lib/demo-mode";
import { sql, isPreviewEnvironment } from "@/lib/db";

type UserRole =
  | "AUTHOR"
  | "REVIEWER"
  | "EDITORIAL"
  | "ADMIN"
  | "EVENT_OPS"
  | "SUPERADMIN"
  | "CAMPUS_PARTNER_ADMIN"
  | "FACULTY"
  | "STUDENT"
  | "SALES_TEAM";

const ROLE_TO_COOKIE: Record<string, string> = {
  SUPERADMIN: "superadmin",
  ADMIN: "admin",
  EVENT_OPS: "eventops",
  EDITORIAL: "editorial",
  REVIEWER: "reviewer",
  AUTHOR: "author",
  CAMPUS_PARTNER_ADMIN: "campuspartneradmin",
  FACULTY: "faculty",
  STUDENT: "student",
  SALES_TEAM: "salesteam",
};

const ROLE_REDIRECTS: Record<string, string> = {
  SUPERADMIN: "/super-admin",
  ADMIN: "/admin",
  EVENT_OPS: "/event-ops",
  EDITORIAL: "/editorial",
  REVIEWER: "/reviewer",
  AUTHOR: "/dashboard",
  CAMPUS_PARTNER_ADMIN: "/campus-partner",
  FACULTY: "/faculty",
  STUDENT: "/student",
  SALES_TEAM: "/admin/messaging",
};

export async function POST(request: NextRequest) {
  try {
    if (isPreviewEnvironment()) {
      return NextResponse.json(
        {
          error:
            "Preview mode: Login requires a deployed environment. Please deploy to Vercel to test.",
          isPreview: true,
        },
        { status: 503 },
      );
    }

    const clientIp = getClientIp(request.headers);
    const rateLimitKey = getRateLimitKey("sendOtp", clientIp);
    const rateLimit = checkRateLimit(rateLimitKey, RATE_LIMIT_CONFIGS.sendOtp);

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          error: `Too many OTP requests. Please try again in ${rateLimit.retryAfter} seconds.`,
          retryAfter: rateLimit.retryAfter,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateLimit.retryAfter),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(rateLimit.resetTime),
          },
        },
      );
    }

    const body = await request.json();

    const validation = validateInput(sendOtpSchema, body);
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { email, type }: any = validation.data;

    console.log("[send-otp] Request received:", { email, type });

    const isDemo = isDemoModeActive();
    const role = getDemoAccountRole(email) as UserRole | null;

    if (role && type === "login") {
      // Direct login - no OTP needed for demo accounts
      const cookieStore = await cookies();
      const roleCookie = ROLE_TO_COOKIE[role];

      cookieStore.set("demo_role", roleCookie, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60,
        path: "/",
      });

      const redirectUrl = ROLE_REDIRECTS[role];

      return NextResponse.json(
        {
          message: "Login successful",
          demo: true,
          isDemoLogin: true,
          role,
          redirectUrl,
        },
        { status: 200 },
      );
    }

    // If in demo mode and not a demo email, show error
    if (isDemo) {
      if (type === "login") {
        return NextResponse.json(
          {
            error:
              "Demo mode: Please use a demo account (e.g., admin@iferp.org, sales@demo.iferp.com)",
          },
          { status: 404 },
        );
      }

      // For signup in demo mode, just return success
      return NextResponse.json(
        {
          message: "Verification code sent (demo mode)",
          demo: true,
          otp: DEMO_OTP,
        },
        { status: 200 },
      );
    }

    // Production mode - check database
    try {
      // Check if user exists for login
      if (type === "login") {
        console.log("[send-otp] Checking if user exists:", email);
        const users = await sql`
          SELECT id, email, "organizationId" 
          FROM "User" 
          WHERE email = ${email}
          LIMIT 1
        `;

        console.log("[send-otp] User lookup result:", {
          found: users.length > 0,
          email,
        });

        if (users.length === 0) {
          return NextResponse.json(
            { error: "Email not found. Please check if you have an account." },
            { status: 404 },
          );
        }
      }

      // Generate OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      console.log("[send-otp] Generated OTP for:", email);

      // Delete existing OTPs for this email/type
      await sql`
        DELETE FROM "OTPCode" 
        WHERE email = ${email} AND type = ${type}
      `;

      // Get user id if exists
      const existingUsers = await sql`
        SELECT id FROM "User" WHERE email = ${email} LIMIT 1
      `;
      const userId = existingUsers.length > 0 ? existingUsers[0].id : null;

      const expiresAtStr = expiresAt.toISOString();

      // Create new OTP
      await sql`
        INSERT INTO "OTPCode" (id, email, code, type, "expiresAt", "userId", "createdAt")
        VALUES (
          gen_random_uuid(),
          ${email},
          ${otp},
          ${type},
          ${expiresAtStr},
          ${userId},
          NOW()
        )
      `;

      console.log("[send-otp] OTP stored in database");

      // Send OTP via email
      try {
        console.log("[send-otp] Sending OTP via SMTP")

        const { sendAuthEmail } = await import("@/lib/email-service")
        const result = await sendAuthEmail(email, otp, type as "login" | "signup" | "reset")

        if (!result.success) {
          console.error("[send-otp] SMTP email failed:", result.error)
          return NextResponse.json(
            {
              error: "Failed to send verification code. Please check SMTP configuration.",
              details: process.env.NODE_ENV !== "production" ? result.error : undefined,
            },
            { status: 500 },
          )
        }

        console.log("[send-otp] Email sent successfully via SMTP")
      } catch (emailError: any) {
        console.error("[send-otp] Email sending failed:", {
          message: emailError.message,
          code: emailError.code,
        })

        return NextResponse.json(
          {
            error: "Failed to send verification code. Please contact support.",
            details: process.env.NODE_ENV !== "production" ? emailError.message : undefined,
          },
          { status: 500 },
        )
      }

      return NextResponse.json({
        message: "Verification code sent to your email",
        demo: false,
      });
    } catch (dbError: any) {
      console.error("[send-otp] Database error:", {
        message: dbError.message,
        code: dbError.code,
      });

      if (
        dbError.message?.includes("V0_PREVIEW_MODE") ||
        dbError.message?.includes("Database not configured")
      ) {
        return NextResponse.json(
          {
            error:
              "Preview mode: Login requires a deployed environment. Please deploy to Vercel to test.",
            isPreview: true,
          },
          { status: 503 },
        );
      }

      return NextResponse.json(
        {
          error: "Database error. Please try again.",
          details:
            process.env.NODE_ENV !== "production" ? dbError.message : undefined,
        },
        { status: 500 },
      );
    }
  } catch (error: any) {
    console.error("[send-otp] Error:", {
      message: error.message,
      stack: error.stack,
    });
    return NextResponse.json(
      { error: "Failed to send verification code" },
      { status: 500 },
    );
  }
}
