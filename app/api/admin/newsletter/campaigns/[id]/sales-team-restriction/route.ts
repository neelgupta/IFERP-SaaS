import { type NextRequest, NextResponse } from "next/server"
import { getRequestContext } from "@/lib/api-helpers"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user } = await getRequestContext(request)
    const { action } = await request.json()

    if (user.role === "SALES_TEAM" && action === "DELETE") {
      return NextResponse.json(
        {
          allowed: false,
          message: "Sales team members cannot delete campaigns. Contact an administrator.",
        },
        { status: 403 },
      )
    }

    if (user.role === "SALES_TEAM" && action === "MODIFY_SETTINGS") {
      return NextResponse.json(
        {
          allowed: false,
          message: "Sales team members cannot modify SendGrid configuration. Contact an administrator.",
        },
        { status: 403 },
      )
    }

    // All other actions allowed
    return NextResponse.json({ allowed: true })
  } catch (error) {
    console.error("[v0] Failed to check restriction:", error)
    return NextResponse.json({ error: "Failed to check permission" }, { status: 500 })
  }
}
