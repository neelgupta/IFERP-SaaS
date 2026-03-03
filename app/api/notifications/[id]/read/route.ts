import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/auth"
import { prisma } from "@/lib/db"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const notification = await prisma.notification.findFirst({
      where: {
        id,
        userId: session.id,
        organizationId: tenant.id,
      },
    })

    if (!notification) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 })
    }

    await prisma.notification.update({
      where: { id },
      data: { read: true, readAt: new Date() },
    })

    return NextResponse.json({ success: true, id })
  } catch (error) {
    console.error("Mark read error:", error)
    return NextResponse.json({ error: "Failed to mark as read" }, { status: 500 })
  }
}
