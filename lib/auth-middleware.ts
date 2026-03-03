import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { neon } from "@neondatabase/serverless"
import { isDemoModeActive } from "./demo-mode"
import { getSession } from "./auth"

// Routes that don't require authentication
const PUBLIC_ROUTES = [
  "/",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/verify-otp",
  "/auth/callback",
  "/api/auth/login",
  "/api/auth/signup",
  "/api/auth/send-otp",
  "/api/auth/verify-otp",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/auth/demo-login",
  "/api/public",
  "/api/webhooks",
  "/api/internal",
  "/api/health",
  "/api/cron",

  "/api/registrations",
  "/api/admin/newsletter/unsubscribe",
  "/api/track",
]

// Routes that require specific roles
const ROLE_PROTECTED_ROUTES: Record<string, string[]> = {
  "/admin/messaging": ["ADMIN", "SUPERADMIN", "SALES_TEAM"],
  "/admin/newsletter": ["ADMIN", "SUPERADMIN", "SALES_TEAM"],
  "/admin/registrations": ["ADMIN", "SUPERADMIN", "SALES_TEAM"],
  "/admin": ["ADMIN", "SUPERADMIN"],
  "/super-admin": ["SUPERADMIN"],
  "/editorial": ["ADMIN", "SUPERADMIN", "EDITORIAL"],
  "/reviewer": ["ADMIN", "SUPERADMIN", "EDITORIAL", "REVIEWER"],
  "/event-ops": ["ADMIN", "SUPERADMIN", "EVENT_OPS", "EVENT_MANAGER"],
  "/api/admin/auth/check-feature": ["ADMIN", "SUPERADMIN", "SALES_TEAM"],
  "/api/admin/permissions": ["ADMIN", "SUPERADMIN", "SALES_TEAM", "EVENT_OPS", "EVENT_MANAGER", "AUTHOR"],
  "/api/admin/messaging": ["ADMIN", "SUPERADMIN", "SALES_TEAM"],
  "/api/admin/newsletter": ["ADMIN", "SUPERADMIN", "SALES_TEAM"],
  "/api/admin/registrations": ["ADMIN", "SUPERADMIN", "SALES_TEAM"],
  "/api/admin/conferences": ["ADMIN", "SUPERADMIN", "EVENT_OPS", "EVENT_MANAGER"],
  "/api/admin/whatsapp": ["ADMIN", "SUPERADMIN", "SALES_TEAM"],
  "/api/admin": ["ADMIN", "SUPERADMIN"],
  "/api/super-admin": ["SUPERADMIN"],
  "/api/editorial": ["ADMIN", "SUPERADMIN", "EDITORIAL"],
}

// Check if path matches a public route
function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some((route) => {
    if (route.endsWith("/*")) {
      return pathname.startsWith(route.slice(0, -2))
    }
    return pathname === route || pathname.startsWith(route + "/")
  })
}

// Check if path is a static asset
function isStaticAsset(pathname: string): boolean {
  return (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/static") ||
    pathname.includes(".") ||
    pathname === "/favicon.ico"
  )
}

// Get required roles for a path
function getRequiredRoles(pathname: string): string[] | null {
  for (const [route, roles] of Object.entries(ROLE_PROTECTED_ROUTES)) {
    if (pathname.startsWith(route)) {
      return roles
    }
  }
  return null
}

interface SessionData {
  userId: string
  organizationId: string
  role: string
  email: string
  expiresAt: Date
}

// Verify session token from database
async function verifySessionToken(token: string): Promise<SessionData | null> {
  if (!process.env.DATABASE_URL) {
    return null
  }

  try {
    const sql = neon(process.env.DATABASE_URL)
    const result = await sql`
      SELECT 
        us.id,
        us."userId",
        us."organizationId",
        us."expiresAt",
        u.email,
        u.role,
        u."isActive"
      FROM "UserSession" us
      JOIN "User" u ON us."userId" = u.id
      WHERE us.token = ${token}
        AND us."expiresAt" > NOW()
        AND u."isActive" = true
      LIMIT 1
    `

    if (result.length === 0) {
      return null
    }

    const session = result[0]
    return {
      userId: session.userId,
      organizationId: session.organizationId,
      role: session.role,
      email: session.email,
      expiresAt: new Date(session.expiresAt),
    }
  } catch (error) {
    console.error("[Auth Middleware] Session verification error:", error)
    return null
  }
}

// Update session last activity
async function updateSessionActivity(token: string): Promise<void> {
  if (!process.env.DATABASE_URL) return

  try {
    const sql = neon(process.env.DATABASE_URL)
    await sql`
      UPDATE "UserSession"
      SET "lastActivityAt" = NOW()
      WHERE token = ${token}
    `
  } catch (error) {
    // Non-critical error, log but don't fail
    console.error("[Auth Middleware] Failed to update session activity:", error)
  }
}

export async function authMiddleware(request: NextRequest): Promise<NextResponse | null> {
  const pathname = request.nextUrl.pathname

  // Skip static assets
  if (isStaticAsset(pathname)) {
    return null
  }

  // Skip public routes
  if (isPublicRoute(pathname)) {
    return null
  }

  // Check for demo mode
  const DEMO_MODE = isDemoModeActive()
  if (DEMO_MODE) {
    // In demo mode, check demo_role cookie
    const demoRole = request.cookies.get("demo_role")?.value
    if (!demoRole) {
      // Redirect to login if not authenticated in demo mode
      const loginUrl = new URL("/login", request.url)
      loginUrl.searchParams.set("redirect", pathname)
      return NextResponse.redirect(loginUrl)
    }

    // Check role-based access in demo mode
    const requiredRoles = getRequiredRoles(pathname)
    if (requiredRoles) {
      const demoRoleMap: Record<string, string> = {
        superadmin: "SUPERADMIN",
        admin: "ADMIN",
        editorial: "EDITORIAL",
        reviewer: "REVIEWER",
        author: "AUTHOR",
        eventmanager: "EVENT_MANAGER",
        salesteam: "SALES_TEAM",
        campuspartneradmin: "CAMPUS_PARTNER_ADMIN",
        faculty: "FACULTY",
        student: "STUDENT",
      }
      const userRole = demoRoleMap[demoRole] || "AUTHOR"

      if (!requiredRoles.includes(userRole)) {
        // For API routes, return 403
        if (pathname.startsWith("/api/")) {
          return NextResponse.json({ error: "Forbidden: Insufficient permissions" }, { status: 403 })
        }
        // For pages, redirect to appropriate dashboard
        const dashboardUrl = getDashboardForRole(userRole)
        return NextResponse.redirect(new URL(dashboardUrl, request.url))
      }
    }

    return null
  }

  // Production mode: verify session token
  const sessionToken = request.cookies.get("session_token")?.value

  if (!sessionToken) {
    // For API routes, return 401
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized: No session token" }, { status: 401 })
    }

    // For pages, redirect to login
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("redirect", pathname)
    return NextResponse.redirect(loginUrl)
  }

  // Verify session
  const session = await verifySessionToken(sessionToken)

  if (!session) {
    // Clear invalid session cookie
    const response = pathname.startsWith("/api/")
      ? NextResponse.json({ error: "Unauthorized: Invalid or expired session" }, { status: 401 })
      : NextResponse.redirect(new URL("/login", request.url))

    response.cookies.delete("session_token")
    return response
  }

  // Check role-based access
  const requiredRoles = getRequiredRoles(pathname)
  if (requiredRoles && !requiredRoles.includes(session.role)) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Forbidden: Insufficient permissions" }, { status: 403 })
    }

    // Redirect to appropriate dashboard based on role
    const dashboardUrl = getDashboardForRole(session.role)
    return NextResponse.redirect(new URL(dashboardUrl, request.url))
  }

  // Update session activity (non-blocking)
  updateSessionActivity(sessionToken)

  // Add user context to request headers for downstream use
  // Also preserve x-pathname and x-url set by the parent middleware
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set("x-user-id", session.userId)
  requestHeaders.set("x-user-email", session.email)
  requestHeaders.set("x-user-role", session.role)
  requestHeaders.set("x-organization-id", session.organizationId)
  // Preserve path info for downstream layouts (e.g. dashboard layout redirect)
  requestHeaders.set("x-pathname", pathname)
  requestHeaders.set("x-url", request.nextUrl.href)

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })
}

function getDashboardForRole(role: string): string {
  switch (role) {
    case "SUPERADMIN":
      return "/super-admin"
    case "ADMIN":
      return "/admin"
    case "EDITORIAL":
      return "/editorial"
    case "REVIEWER":
      return "/reviewer"
    case "EVENT_OPS":
    case "EVENT_MANAGER":
      return "/event-ops"
    case "SALES_TEAM":
      return "/admin/messaging/inbox"
    case "CAMPUS_PARTNER_ADMIN":
      return "/campus-partner"
    case "FACULTY":
      return "/faculty"
    case "STUDENT":
      return "/student"
    default:
      return "/dashboard"
  }
}

// This is an alias that re-exports getSession from lib/auth
export { getSession as validateSession }
