import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { getFeatureAccess } from "@/lib/feature-access"

export async function GET(request: NextRequest) {
  try {
    console.log("[v0] GET /api/admin/messaging: Checking feature access")

    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const featureAccess = await getFeatureAccess(session)

    if (!featureAccess.canAccessMessaging) {
      console.log("[v0] GET /api/admin/messaging: Access denied - no messaging access")
      return NextResponse.json({ error: "Access denied to messaging" }, { status: 403 })
    }

    return NextResponse.json({
      message: "Access granted to messaging",
      features: featureAccess,
    })
  } catch (error) {
    console.error("[v0] Error in GET /api/admin/messaging:", error)
    return NextResponse.json({ error: "Failed to check access" }, { status: 500 })
  }
}
