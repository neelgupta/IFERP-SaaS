import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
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

    if (!invitation) {
      return NextResponse.json({ error: "Invitation not found" }, { status: 404 })
    }

    const user = await prisma.user.findUnique({
      where: {
        organizationId_email: {
          organizationId: invitation.submission.organizationId,
          email: invitation.email,
        },
      },
    })

    return NextResponse.json({ userExists: !!user })
  } catch (error) {
    console.error("Check invitation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
