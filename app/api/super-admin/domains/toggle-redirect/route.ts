import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { prisma } from "@/lib/db"

export async function POST(request: Request) {
  try {
    // Check super admin authentication
    const cookieStore = cookies()
    const role = cookieStore.get("demo_role")?.value

    if (role !== "superadmin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { organizationId, enabled } = await request.json()

    if (!organizationId) {
      return NextResponse.json({ error: "Organization ID required" }, { status: 400 })
    }

    // Update organization redirect setting
    const org = await prisma.organization.update({
      where: { id: organizationId },
      data: {
        // Add a metadata field to control redirect
        metadata: {
          redirectEnabled: enabled,
        },
      },
    })

    return NextResponse.json({
      success: true,
      redirectEnabled: enabled,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
