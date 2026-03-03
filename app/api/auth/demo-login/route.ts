import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { getRedirectForRole } from "@/lib/auth"
import type { UserRole } from "@/lib/auth"
import { getTenantContext } from "@/lib/tenant-context"
import { checkRateLimit, RATE_LIMIT_CONFIGS, getRateLimitKey, getClientIp } from "@/lib/rate-limit"
import { isDemoModeActive, DEMO_ACCOUNTS } from "@/lib/demo-mode"

const ROLE_TO_COOKIE: Record<string, string> = {
  SUPERADMIN: "superadmin",
  ADMIN: "admin",
  EVENT_OPS: "eventops",
  EDITORIAL: "editorial",
  REVIEWER: "reviewer",
  AUTHOR: "author",
  SALES_TEAM: "salesteam",
  CAMPUS_PARTNER_ADMIN: "campuspartneradmin",
  FACULTY: "faculty",
  STUDENT: "student",
}

export async function POST(request: NextRequest) {
  try {
    if (!isDemoModeActive()) {
      return NextResponse.json({ error: "Demo mode is not available" }, { status: 403 })
    }

    const clientIp = getClientIp(request.headers)
    const rateLimitKey = getRateLimitKey("login", clientIp)
    const rateLimit = checkRateLimit(rateLimitKey, RATE_LIMIT_CONFIGS.login)

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          error: `Too many login attempts. Please try again in ${rateLimit.retryAfter} seconds.`,
          retryAfter: rateLimit.retryAfter,
        },
        { status: 429 },
      )
    }

    const tenant = await getTenantContext()
    const { email, password } = await request.json()

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    const normalizedEmail = email.toLowerCase().trim()
    const demoAccount = DEMO_ACCOUNTS[normalizedEmail]

    if (!demoAccount) {
      return NextResponse.json(
        { error: "Not a valid demo account. Use admin@iferp.org or similar demo accounts." },
        { status: 400 },
      )
    }

    // For demo login without password, allow if it's a known demo email
    // If password provided, validate it
    if (password && demoAccount.password !== password) {
      return NextResponse.json({ error: "Invalid password" }, { status: 401 })
    }

    const cookieStore = await cookies()
    const roleCookie = ROLE_TO_COOKIE[demoAccount.role] || demoAccount.role.toLowerCase()

    cookieStore.set("demo_role", roleCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60,
      path: "/",
    })

    const redirectUrl = getRedirectForRole(demoAccount.role as UserRole)

    return NextResponse.json({
      success: true,
      role: demoAccount.role,
      redirectUrl,
      tenant: tenant.slug,
    })
  } catch (error) {
    console.error("[Demo Login] Error:", error)
    return NextResponse.json({ error: "Login failed. Please try again." }, { status: 500 })
  }
}
