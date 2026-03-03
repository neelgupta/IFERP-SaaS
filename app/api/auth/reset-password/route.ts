import { type NextRequest, NextResponse } from "next/server"
import { prisma, DEMO_MODE } from "@/lib/db"
import { verifyOTP, hashPassword } from "@/lib/auth"
import { getTenantContext } from "@/lib/tenant-context"
import { checkRateLimit, RATE_LIMIT_CONFIGS, getRateLimitKey, getClientIp, resetRateLimit } from "@/lib/rate-limit"
import { validateInput, resetPasswordSchema } from "@/lib/input-validation"

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers)
    const rateLimitKey = getRateLimitKey("passwordReset", clientIp)
    const rateLimit = checkRateLimit(rateLimitKey, RATE_LIMIT_CONFIGS.passwordReset)

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          error: `Too many password reset attempts. Please try again in ${Math.ceil((rateLimit.retryAfter || 0) / 60)} minutes.`,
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
      )
    }

    const body = await request.json()

    const validation = validateInput(resetPasswordSchema, body)
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    const { email, code, password } = validation.data

    if (DEMO_MODE) {
      if (code !== "123456") {
        return NextResponse.json({ error: "Invalid verification code. Use 123456 for demo." }, { status: 401 })
      }
      return NextResponse.json({
        message: "Password reset successful (demo mode)",
        demo: true,
      })
    }

    const tenant = await getTenantContext()

    const isValid = await verifyOTP(email, code, "reset_password")
    if (!isValid) {
      return NextResponse.json({ error: "Invalid or expired verification code" }, { status: 401 })
    }

    const passwordHash = await hashPassword(password)
    await prisma.user.update({
      where: {
        organizationId_email: {
          organizationId: tenant.id,
          email,
        },
      },
      data: { passwordHash },
    })

    resetRateLimit(rateLimitKey)

    return NextResponse.json({
      message: "Password reset successful",
    })
  } catch (error) {
    console.error("Reset password error:", error)
    return NextResponse.json({ error: "Failed to reset password" }, { status: 500 })
  }
}
