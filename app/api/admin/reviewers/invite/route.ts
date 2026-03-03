import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole, generateToken } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { sendInvitationEmail } from "@/lib/email-service"

export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { email, message, submissionId } = await request.json()

    const existingUser = await prisma.user.findUnique({
      where: {
        organizationId_email: {
          organizationId: tenant.id,
          email,
        },
      },
    })

    if (existingUser?.roles.includes("REVIEWER")) {
      return NextResponse.json({ error: "User is already a reviewer" }, { status: 400 })
    }

    if (submissionId) {
      const submission = await prisma.submission.findUnique({
        where: {
          id: submissionId,
          organizationId: tenant.id,
        },
      })

      if (!submission) {
        return NextResponse.json({ error: "Submission not found" }, { status: 404 })
      }
    }

    const token = generateToken()
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

    const invitation = await prisma.reviewerInvitation.create({
      data: {
        organizationId: tenant.id,
        email,
        token,
        status: "PENDING",
        message,
        expiresAt,
        submissionId: submissionId || undefined,
        reviewerId: existingUser?.id,
      },
    })

    try {
      await sendInvitationEmail(email, token, submissionId || "N/A", tenant.id)
    } catch (emailError) {
      console.error("Failed to send invitation email:", emailError)
      // Don't fail invitation creation if email fails
    }

    return NextResponse.json({ success: true, invitation })
  } catch (error) {
    console.error("Invite reviewer error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
