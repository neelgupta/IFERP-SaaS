import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { resumeModule } from "@/lib/campus-partner/module-lifecycle"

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

    // Resume the suspended module
    const result = await resumeModule(tenant.id, moduleId)

    return NextResponse.json({
      success: true,
      result,
      message: "Module reactivated successfully. All data has been restored.",
    })
  } catch (error) {
    console.error("[v0] Error resuming module:", error)
    return NextResponse.json({ error: "Failed to resume module" }, { status: 500 })
  }
}
