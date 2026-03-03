import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params

    const invitation = await prisma.reviewerInvitation.findUnique({
      where: { token },
      include: {
        submission: {
          select: {
            organizationId: true,
          },
        },
      },
    })

    if (!invitation || invitation.status !== "PENDING") {
      return NextResponse.json({ error: "Invalid invitation" }, { status: 400 })
    }

    await prisma.reviewerInvitation.update({
      where: { id: invitation.id },
      data: {
        status: "DECLINED",
        respondedAt: new Date(),
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Decline invitation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
