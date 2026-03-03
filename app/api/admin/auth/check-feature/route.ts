import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { getFeatureAccess } from "@/lib/feature-access"

export async function GET(request: NextRequest) {
  const debugInfo: Record<string, unknown> = {}

  try {
    debugInfo.step = "getting session"
    const session = await getSession()
    debugInfo.hasSession = !!session
    debugInfo.sessionInfo = session ? { id: session.id, email: session.email, role: session.role } : null

    if (!session) {
      return NextResponse.json({ error: "Unauthorized", debug: debugInfo }, { status: 401 })
    }

    const feature = request.nextUrl.searchParams.get("feature") as "messaging" | "newsletter" | null
    debugInfo.feature = feature

    if (!feature || !["messaging", "newsletter"].includes(feature)) {
      return NextResponse.json({ error: "Invalid feature", debug: debugInfo }, { status: 400 })
    }

    debugInfo.step = "getting feature access"
    const access = await getFeatureAccess(session)
    debugInfo.access = access

    const featureMap = {
      messaging: access.canAccessMessaging,
      newsletter: access.canAccessNewsletter,
    }
    debugInfo.featureValue = featureMap[feature]

    if (!featureMap[feature]) {
      return NextResponse.json(
        {
          error: `Access denied for ${feature}`,
          debug: debugInfo,
        },
        { status: 403 },
      )
    }

    return NextResponse.json({ authorized: true, debug: debugInfo })
  } catch (error) {
    debugInfo.error = error instanceof Error ? error.message : String(error)
    return NextResponse.json({ error: "Access check failed", debug: debugInfo }, { status: 500 })
  }
}
