import { type NextRequest, NextResponse } from "next/server"
import { sql, DEMO_MODE } from "@/lib/db"
import { createOTP, hashPassword } from "@/lib/auth"
import { getTenantFromRequest } from "@/lib/api-helpers"
import { checkLimit } from "@/lib/subscription-limits"
import { sendAuthEmail } from "@/lib/email-service"
import { checkRateLimit, RATE_LIMIT_CONFIGS, getRateLimitKey, getClientIp } from "@/lib/rate-limit"
import { validateInput, signupSchema } from "@/lib/input-validation"
import { DEMO_OTP } from "@/lib/demo-mode"

export async function POST(request: NextRequest) {
  try {
    // Rate limiting temporarily disabled
    // const clientIp = getClientIp(request.headers)
    // const rateLimitKey = getRateLimitKey("signup", clientIp)
    // const rateLimit = checkRateLimit(rateLimitKey, RATE_LIMIT_CONFIGS.signup)
    //
    // if (!rateLimit.success) {
    //   return NextResponse.json(
    //     {
    //       error: `Too many signup attempts. Please try again in ${Math.ceil((rateLimit.retryAfter || 0) / 60)} minutes.`,
    //       retryAfter: rateLimit.retryAfter,
    //     },
    //     {
    //       status: 429,
    //       headers: {
    //         "Retry-After": String(rateLimit.retryAfter),
    //         "X-RateLimit-Remaining": "0",
    //         "X-RateLimit-Reset": String(rateLimit.resetTime),
    //       },
    //     },
    //   )
    // }

    const body = await request.json()

    const validation = validateInput(signupSchema, body)
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    const { firstName, lastName, email, password, phone, phoneCountryCode, whatsappNumber, whatsappCountryCode, sameWhatsappAsPhone } = validation.data

    if (DEMO_MODE) {
      console.log("[Demo] Signup:", { firstName, lastName, email })
      return NextResponse.json({
        message: "Verification code sent. Please check your email.",
        demo: true,
        otp: DEMO_OTP,
      })
    }

    const tenant = await getTenantFromRequest(request)

    const userLimit = await checkLimit("users", tenant.id)
    if (!userLimit.allowed) {
      return NextResponse.json(
        {
          error: `User limit reached (${userLimit.current}/${userLimit.limit}). Please contact your administrator to upgrade the plan.`,
        },
        { status: 403 },
      )
    }

    const existingUsers = await sql`
      SELECT id FROM "User"
      WHERE "organizationId" = ${tenant.id} AND email = ${email}
      LIMIT 1
    `

    if (existingUsers.length > 0) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 400 })
    }

    // Hash password if provided
    const passwordHash = password ? await hashPassword(password) : null

    await sql`
      INSERT INTO "User" (
        id, "organizationId", email, "firstName", "lastName", "passwordHash", 
        phone, "phoneCountryCode", "whatsappNumber", "whatsappCountryCode", "sameWhatsappAsPhone",
        role, "isActive", "isEmailVerified", "createdAt", "updatedAt"
      )
      VALUES (
        gen_random_uuid(),
        ${tenant.id},
        ${email},
        ${firstName},
        ${lastName},
        ${passwordHash},
        ${phone || null},
        ${phoneCountryCode || null},
        ${whatsappNumber || null},
        ${whatsappCountryCode || null},
        ${sameWhatsappAsPhone || false},
        'AUTHOR'::"UserRole",
        false,
        false,
        NOW(),
        NOW()
      )
    `

    // Send verification OTP
    const otp = await createOTP(email, "signup")

    try {
      const emailHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .otp-code { font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1e40af; 
                        background: #f0f9ff; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0; }
            .footer { font-size: 12px; color: #666; margin-top: 30px; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Welcome! Verify Your Email</h2>
            <p>Hi ${firstName},</p>
            <p>Thank you for signing up. Your verification code is:</p>
            <div class="otp-code">${otp}</div>
            <p>This code expires in 10 minutes.</p>
            <p>If you didn't create this account, please ignore this email.</p>
            <div class="footer">
              <p>This is an automated message, please do not reply.</p>
            </div>
          </div>
        </body>
        </html>
      `

      await sendAuthEmail({
        to: email,
        subject: "Verify Your Email - Welcome!",
        html: emailHtml,
        text: `Hi ${firstName}, Your verification code is: ${otp}. This code expires in 10 minutes.`,
      })
    } catch (emailError) {
      console.error("[signup] Failed to send OTP email:", emailError)
      // Don't fail signup if email fails - user can request resend
    }

    return NextResponse.json({
      message: "Verification code sent. Please check your email.",
    })
  } catch (error) {
    console.error("[signup] Error:", error)
    return NextResponse.json({ error: "Failed to create account" }, { status: 500 })
  }
}
