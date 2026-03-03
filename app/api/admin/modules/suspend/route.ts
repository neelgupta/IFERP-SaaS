import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { suspendModule } from "@/lib/campus-partner/module-lifecycle"

export async function POST(req: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(req)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { moduleId, reason } = body

    if (!moduleId) {
      return NextResponse.json({ error: "Module ID is required" }, { status: 400 })
    }

    // Suspend the module (data preserved for 90 days)
    const result = await suspendModule(tenant.id, moduleId, reason)

    return NextResponse.json({
      success: true,
      result,
      message: "Module suspended. Data will be preserved for 90 days and can be reactivated anytime before deletion.",
    })
  } catch (error) {
    console.error("[v0] Error suspending module:", error)
    return NextResponse.json({ error: "Failed to suspend module" }, { status: 500 })
  }
}
