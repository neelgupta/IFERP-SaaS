import { type NextRequest, NextResponse } from "next/server"
import { prisma, DEMO_MODE } from "@/lib/db"
import { verifyPassword, createSession, getRedirectForRole } from "@/lib/auth"
import type { UserRole } from "@/lib/auth"
import { getTenantFromRequest } from "@/lib/api-helpers"
import { checkRateLimit, RATE_LIMIT_CONFIGS, getRateLimitKey, getClientIp, resetRateLimit } from "@/lib/rate-limit"
import { validateInput, loginSchema } from "@/lib/input-validation"
import { DEMO_ACCOUNTS } from "@/lib/demo-mode"
import { logUserLogin } from "@/lib/messaging/audit-logger"

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers)
    const rateLimitKey = getRateLimitKey("login", clientIp)
    const rateLimit = checkRateLimit(rateLimitKey, RATE_LIMIT_CONFIGS.login)

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          error: `Too many login attempts. Please try again in ${rateLimit.retryAfter} seconds.`,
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

    const validation = validateInput(loginSchema, body)
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    const { email, password } = validation.data

    if (DEMO_MODE) {
      const demoAccount = DEMO_ACCOUNTS[email]
      if (!demoAccount || demoAccount.password !== password) {
        return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
      }

      resetRateLimit(rateLimitKey)

      const redirectTo = getRedirectForRole(demoAccount.role as UserRole)
      return NextResponse.json({
        message: "Login successful",
        redirectTo,
        demo: true,
      })
    }

    const tenant = await getTenantFromRequest(request)

    const user = await prisma.user.findUnique({
      where: {
        organizationId_email: {
          organizationId: tenant.id,
          email,
        },
      },
    })

    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    const isValid = await verifyPassword(password, user.passwordHash)
    if (!isValid) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    if (!user.isEmailVerified) {
      return NextResponse.json({ error: "Please verify your email first" }, { status: 401 })
    }

    resetRateLimit(rateLimitKey)

    await createSession(user.id, tenant.id)

    const redirectTo = getRedirectForRole(user.role as UserRole)

    try {
      const userAgent = request.headers.get("user-agent") || undefined
      await logUserLogin({
        organizationId: tenant.id,
        userId: user.id,
        userName: user.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : user.email,
        userRole: user.role,
        ipAddress: clientIp,
        userAgent,
      })
    } catch (auditError) {
      // Don't fail the login if audit logging fails
      console.error("[Login] Audit logging failed:", auditError)
    }

    return NextResponse.json({
      message: "Login successful",
      redirectTo,
    })
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.json({ error: "Login failed" }, { status: 500 })
  }
}
