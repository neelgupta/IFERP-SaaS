import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { prisma, DEMO_MODE } from "@/lib/db"

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession()

    const SUPER_ADMIN_ORG_ID = process.env.SUPER_ADMIN_ORG_ID || "default-org-id"

    if (
      !DEMO_MODE &&
      (!session || session.user.organizationId !== SUPER_ADMIN_ORG_ID || session.user.role !== "ADMIN")
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (DEMO_MODE) {
      console.log("[v0] Demo mode: Would suspend organization", params.id)
      return NextResponse.json({ success: true, demo: true })
    }

    await prisma.organization.update({
      where: { id: params.id },
      data: { status: "SUSPENDED" },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to suspend organization:", error)
    return NextResponse.json({ error: "Failed to suspend organization" }, { status: 500 })
  }
}
