import { type NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { sql, DEMO_MODE } from "@/lib/db";
import {
  createSession,
  verifyOTP,
  getRedirectForRole,
  logLoginActivity,
} from "@/lib/auth";
import type { UserRole } from "@/lib/auth";
import {
  checkRateLimit,
  RATE_LIMIT_CONFIGS,
  getRateLimitKey,
  getClientIp,
  resetRateLimit,
} from "@/lib/rate-limit";
import { validateInput, verifyOtpSchema } from "@/lib/input-validation";
import { DEMO_OTP, getDemoAccountRole } from "@/lib/demo-mode";
import { getTenantFromRequest } from "@/lib/api-helpers";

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
    console.log("[v0] verify-otp: Starting verification");
    console.log("[v0] verify-otp: DEMO_MODE =", DEMO_MODE);
    console.log(
      "[v0] verify-otp: x-tenant-id header =",
      request.headers.get("x-tenant-id"),
    );

    const clientIp = getClientIp(request.headers);
    const userAgent = request.headers.get("user-agent") || undefined;
    // Vercel provides free geo headers
    const geoCountry = request.headers.get("x-vercel-ip-country") || undefined;
    const geoCity = request.headers.get("x-vercel-ip-city") || undefined;
    const geoRegion =
      request.headers.get("x-vercel-ip-country-region") || undefined;
    const rateLimitKey = getRateLimitKey("verifyOtp", clientIp);
    const rateLimit = checkRateLimit(
      rateLimitKey,
      RATE_LIMIT_CONFIGS.verifyOtp,
    );

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          error: `Too many verification attempts. Please try again in ${rateLimit.retryAfter} seconds.`,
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
    console.log("[v0] verify-otp: Request body =", {
      email: body.email,
      code: body.code,
      type: body.type,
    });

    const validation = validateInput(verifyOtpSchema, body);
    if (!validation.success) {
      console.log("[v0] verify-otp: Validation failed =", validation.error);
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { email, code, type }: any = validation.data;

    const tenant = await getTenantFromRequest(request);
    console.log("[v0] verify-otp: Resolved tenant =", tenant?.id, tenant?.name);

    if (DEMO_MODE) {
      if (code !== DEMO_OTP) {
        return NextResponse.json(
          { error: "Invalid verification code. Use 123456 for demo." },
          { status: 401 },
        );
      }

      const role = getDemoAccountRole(email) as UserRole | null;

      if (!role) {
        return NextResponse.json(
          { error: "Email not recognized. Please use a demo account." },
          { status: 404 },
        );
      }

      const cookieStore = await cookies();
      const roleCookie =
        ROLE_TO_COOKIE[role] || role.toLowerCase().replace("_", "");

      cookieStore.set("demo_role", roleCookie, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60,
        path: "/",
      });

      resetRateLimit(rateLimitKey);

      const redirectTo =
        type === "signup"
          ? "/onboarding"
          : ROLE_REDIRECTS[role] || getRedirectForRole(role);

      return NextResponse.json({
        message: "Verification successful",
        redirectTo,
        demo: true,
      });
    }

    console.log("[v0] verify-otp: Verifying OTP for email =", email);
    const isValid = await verifyOTP(email, code, type);
    console.log("[v0] verify-otp: OTP valid =", isValid);

    if (!isValid) {
      // Log failed attempt
      await logLoginActivity("", email, "FAILED", {
        ipAddress: clientIp,
        userAgent,
        failureReason: "Invalid or expired OTP",
      });
      return NextResponse.json(
        { error: "Invalid or expired verification code" },
        { status: 401 },
      );
    }

    let users;
    try {
      if (tenant) {
        console.log(
          "[v0] verify-otp: Looking up user by email and tenant =",
          email,
          tenant.id,
        );
        users = await sql`
          SELECT id, email, role, "isActive", "isEmailVerified", "organizationId"
          FROM "User"
          WHERE "organizationId" = ${tenant.id} AND email = ${email}
          LIMIT 1
        `;
      } else {
        // Fallback: look up by email only if no tenant resolved
        console.log(
          "[v0] verify-otp: No tenant, looking up user by email only =",
          email,
        );
        users = await sql`
          SELECT id, email, role, "isActive", "isEmailVerified", "organizationId"
          FROM "User"
          WHERE email = ${email}
          LIMIT 1
        `;
      }
      console.log("[v0] verify-otp: Users query result =", users);
    } catch (userQueryError) {
      console.error("[v0] verify-otp: User query failed =", userQueryError);
      return NextResponse.json(
        { error: "Failed to look up user" },
        { status: 500 },
      );
    }

    if (users.length === 0) {
      console.log(
        "[v0] verify-otp: No user found with email =",
        email,
        "and tenant =",
        tenant?.id,
      );
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const user = users[0];
    console.log("[v0] verify-otp: Found user =", {
      id: user.id,
      role: user.role,
      isActive: user.isActive,
      organizationId: user.organizationId,
    });

    try {
      if (type === "signup" || type === "verify_email") {
        console.log("[v0] verify-otp: Marking email as verified");
        await sql`SELECT activate_user_for_onboarding(${user.id})`;
      }

      if (type === "sales_team_onboarding" && !user.isActive) {
        console.log(
          "[v0] verify-otp: Activating sales team user via SECURITY DEFINER function",
        );
        const result =
          await sql`SELECT activate_user_for_onboarding(${user.id}) as activated`;
        console.log("[v0] verify-otp: Activation result =", result);
      } else if (!user.isActive && type === "login") {
        console.log("[v0] verify-otp: Activating user on login");
        await sql`SELECT activate_user_for_onboarding(${user.id})`;
      }
    } catch (updateError) {
      console.error("[v0] verify-otp: User update failed =", updateError);
      return NextResponse.json(
        { error: "Failed to update user status" },
        { status: 500 },
      );
    }

    if (
      type === "login" ||
      type === "signup" ||
      type === "sales_team_onboarding"
    ) {
      try {
        // Use user's organizationId or fall back to 'default' for individual authors
        const orgId = user.organizationId || "default";
        console.log(
          "[v0] verify-otp: Creating session for user =",
          user.id,
          "org =",
          orgId,
        );

        await createSession(user.id, orgId, {
          ipAddress: clientIp,
          userAgent,
          country: geoCountry,
          city: geoCity,
          region: geoRegion,
        });
        console.log("[v0] verify-otp: Session created successfully");

        // Log successful login
        await logLoginActivity(user.id, email, "SUCCESS", {
          ipAddress: clientIp,
          userAgent,
          country: geoCountry,
          city: geoCity,
        });
      } catch (sessionError) {
        console.error(
          "[v0] verify-otp: Session creation failed =",
          sessionError,
        );
        return NextResponse.json(
          { error: "Failed to create session" },
          { status: 500 },
        );
      }
    }

    resetRateLimit(rateLimitKey);

    const userRole = user.role || "AUTHOR";
    const redirectTo =
      type === "signup"
        ? "/onboarding"
        : getRedirectForRole(userRole as UserRole);
    console.log("[v0] verify-otp: Success! Redirecting to =", redirectTo);

    return NextResponse.json({
      message: "Verification successful",
      redirectTo,
      activated: !user.isActive,
    });
  } catch (error) {
    console.error("[v0] verify-otp: Unexpected error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Verification failed: ${errorMessage}` },
      { status: 500 },
    );
  }
}
