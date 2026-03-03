import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getTenantFromRequest } from "@/lib/api-helpers"

export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const tenant = await getTenantFromRequest(request)
    const { token } = await params

    const invitation = await prisma.reviewerInvitation.findFirst({
      where: {
        token,
        organizationId: tenant.id,
      },
    })

    if (!invitation || invitation.status !== "PENDING") {
      return NextResponse.json({ error: "Invalid invitation" }, { status: 400 })
    }

    if (invitation.expiresAt < new Date()) {
      await prisma.reviewerInvitation.update({
        where: { id: invitation.id },
        data: { status: "EXPIRED" },
      })
      return NextResponse.json({ error: "Invitation expired" }, { status: 400 })
    }

    // Find existing user within the organization using composite key
    const user = await prisma.user.findUnique({
      where: {
        organizationId_email: {
          organizationId: tenant.id,
          email: invitation.email,
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Add REVIEWER role if not already present
    if (!user.roles.includes("REVIEWER")) {
      await prisma.user.update({
        where: { id: user.id },
        data: { roles: { push: "REVIEWER" } },
      })
    }

    // Create reviewer profile if not exists
    const existingProfile = await prisma.reviewerProfile.findUnique({
      where: { userId: user.id },
    })

    if (!existingProfile) {
      await prisma.reviewerProfile.create({
        data: {
          userId: user.id,
          expertise: [],
          keywords: [],
          isAvailable: true,
        },
      })
    }

    // Update invitation
    await prisma.reviewerInvitation.update({
      where: { id: invitation.id },
      data: {
        status: "ACCEPTED",
        respondedAt: new Date(),
        reviewerId: user.id,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Accept invitation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
