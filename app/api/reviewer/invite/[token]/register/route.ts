import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hashPassword } from "@/lib/auth"
import { getTenantFromRequest } from "@/lib/api-helpers"

export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const tenant = await getTenantFromRequest(request)
    const { token } = await params
    const { firstName, lastName, password, affiliation, expertise } = await request.json()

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

    const existingUser = await prisma.user.findUnique({
      where: {
        organizationId_email: {
          organizationId: tenant.id,
          email: invitation.email,
        },
      },
    })

    if (existingUser) {
      return NextResponse.json({ error: "User already exists" }, { status: 400 })
    }

    // Create new user with reviewer role and organizationId
    const passwordHash = await hashPassword(password)

    const user = await prisma.user.create({
      data: {
        organizationId: tenant.id,
        email: invitation.email,
        passwordHash,
        firstName,
        lastName,
        affiliation,
        roles: ["AUTHOR", "REVIEWER"],
        isEmailVerified: true, // Auto-verify since they used the invite link
        reviewerProfile: {
          create: {
            organizationId: tenant.id,
            expertise: expertise || [],
            keywords: expertise || [],
            isAvailable: true,
          },
        },
      },
    })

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
    console.error("Register reviewer error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
