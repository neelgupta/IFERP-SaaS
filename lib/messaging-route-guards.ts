import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { getFeatureAccess } from "@/lib/feature-access"

/**
 * Messaging feature route guard
 * Protects messaging API routes from unauthorized access
 */
export async function protectMessagingRoute(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return {
        authorized: false,
        error: "Unauthorized",
        status: 401,
      }
    }

    const featureAccess = await getFeatureAccess(session)
    if (!featureAccess.canAccessMessaging) {
      return {
        authorized: false,
        error: "Messaging access denied. Contact your organization administrator.",
        status: 403,
      }
    }

    return {
      authorized: true,
      session,
      error: null,
      status: 200,
    }
  } catch (error) {
    console.error("[v0] Messaging route guard error:", error)
    return {
      authorized: false,
      error: "Authentication check failed",
      status: 500,
    }
  }
}

/**
 * Newsletter feature route guard
 */
export async function protectNewsletterRoute(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return {
        authorized: false,
        error: "Unauthorized",
        status: 401,
      }
    }

    const featureAccess = await getFeatureAccess(session)
    if (!featureAccess.canAccessNewsletter) {
      return {
        authorized: false,
        error: "Newsletter access denied. Contact your organization administrator.",
        status: 403,
      }
    }

    return {
      authorized: true,
      session,
      error: null,
      status: 200,
    }
  } catch (error) {
    console.error("[v0] Newsletter route guard error:", error)
    return {
      authorized: false,
      error: "Authentication check failed",
      status: 500,
    }
  }
}

/**
 * Admin-only route guard
 */
export async function protectAdminRoute(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return {
        authorized: false,
        error: "Unauthorized",
        status: 401,
      }
    }

    if (session.role !== "ADMIN") {
      return {
        authorized: false,
        error: "Admin access required",
        status: 403,
      }
    }

    return {
      authorized: true,
      session,
      error: null,
      status: 200,
    }
  } catch (error) {
    console.error("[v0] Admin route guard error:", error)
    return {
      authorized: false,
      error: "Authentication check failed",
      status: 500,
    }
  }
}

/**
 * Create error response for guard failures
 */
export function guardErrorResponse(error: string, status: number) {
  return NextResponse.json(
    {
      error,
      timestamp: new Date().toISOString(),
    },
    { status },
  )
}
