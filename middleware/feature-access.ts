import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { getFeatureAccess } from "@/lib/feature-access"

export async function protectFeatureRoute(request: NextRequest, requiredFeature: string) {
  const session = await getSession()

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const featureAccess = await getFeatureAccess(session)

  const featureMap: Record<string, keyof typeof featureAccess> = {
    messaging: "canAccessMessaging",
    newsletter: "canAccessNewsletter",
    settings: "canModifySettings",
    delete: "canDeleteContent",
    analytics: "canViewAnalytics",
  }

  const accessKey = featureMap[requiredFeature]
  if (!accessKey || !featureAccess[accessKey]) {
    return NextResponse.json({ error: "Access denied to this feature" }, { status: 403 })
  }

  return null // Access granted
}
