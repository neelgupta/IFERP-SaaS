import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { subscribeToModule } from "@/lib/campus-partner/module-lifecycle"
import { getPlatformModule } from "@/lib/data/platform-modules"

export async function POST(req: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(req)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { moduleId } = body

    if (!moduleId) {
      return NextResponse.json({ error: "Module ID is required" }, { status: 400 })
    }

    // Get module details for pricing
    const module = getPlatformModule(moduleId)
    if (!module) {
      return NextResponse.json({ error: "Module not found" }, { status: 404 })
    }

    if (module.status !== "ACTIVE") {
      return NextResponse.json({ error: "Module is not available for subscription" }, { status: 400 })
    }

    // Subscribe to the module
    const result = await subscribeToModule(tenant.id, moduleId, module.price)

    return NextResponse.json({ success: true, result })
  } catch (error) {
    console.error("[v0] Error subscribing to module:", error)
    return NextResponse.json({ error: "Failed to subscribe to module" }, { status: 500 })
  }
}
