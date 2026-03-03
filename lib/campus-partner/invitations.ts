import { prisma } from "@/lib/db"
import { generateToken } from "@/lib/auth"
import { sendEmail } from "@/lib/email-service"
import type { InvitationRole } from "./types"

export async function createInvitation(
  campusPartnerId: string,
  email: string,
  role: InvitationRole,
  invitedBy: string,
): Promise<{ id: string; token: string }> {
  const token = generateToken()
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

  const invitation = await prisma.partnerInvitation.create({
    data: {
      campusPartnerId,
      email,
      role,
      invitedBy,
      token,
      expiresAt,
      status: "PENDING",
    },
  })

  // Get partner details for email
  const partner = await prisma.campusPartner.findUnique({
    where: { id: campusPartnerId },
    select: {
      institutionName: true,
      organization: {
        select: {
          brandName: true,
          supportEmail: true,
        },
      },
    },
  })

  // Send invitation email
  const acceptUrl = `${process.env.NEXT_PUBLIC_APP_URL}/${role.toLowerCase()}/accept-invite/${token}`

  await sendEmail({
    to: email,
    subject: `Invitation to join ${partner?.institutionName}`,
    template: "partner-invitation",
    data: {
      institutionName: partner?.institutionName,
      organizationName: partner?.organization.brandName,
      role: role === "FACULTY" ? "Faculty Member" : "Student",
      acceptUrl,
      expiresIn: "7 days",
    },
  })

  return { id: invitation.id, token }
}

export async function bulkCreateInvitations(
  campusPartnerId: string,
  invitations: Array<{ email: string; name?: string }>,
  role: InvitationRole,
  invitedBy: string,
): Promise<{ success: number; failed: number; errors: string[] }> {
  let success = 0
  let failed = 0
  const errors: string[] = []

  for (const inv of invitations) {
    try {
      await createInvitation(campusPartnerId, inv.email, role, invitedBy)
      success++
    } catch (error) {
      failed++
      errors.push(`Failed to invite ${inv.email}: ${error instanceof Error ? error.message : "Unknown error"}`)
    }
  }

  return { success, failed, errors }
}

export async function acceptInvitation(
  token: string,
  userData: {
    name: string
    passwordHash: string
    phone?: string
    department?: string
    designation?: string
    program?: string
    yearOfStudy?: string
    studentId?: string
  },
): Promise<{ success: boolean; role: InvitationRole; redirectUrl: string }> {
  const invitation = await prisma.partnerInvitation.findUnique({
    where: { token },
    include: { campusPartner: true },
  })

  if (!invitation) {
    throw new Error("Invitation not found")
  }

  if (invitation.status !== "PENDING") {
    throw new Error("Invitation has already been used")
  }

  if (invitation.expiresAt < new Date()) {
    throw new Error("Invitation has expired")
  }

  // Create user account based on role
  if (invitation.role === "FACULTY") {
    await prisma.faculty.create({
      data: {
        campusPartnerId: invitation.campusPartnerId,
        name: userData.name,
        email: invitation.email,
        phone: userData.phone,
        department: userData.department,
        designation: userData.designation,
        passwordHash: userData.passwordHash,
        isActivated: true,
        researchInterests: [],
        qualifications: [],
      },
    })
  } else {
    await prisma.student.create({
      data: {
        campusPartnerId: invitation.campusPartnerId,
        name: userData.name,
        email: invitation.email,
        phone: userData.phone,
        program: userData.program,
        yearOfStudy: userData.yearOfStudy,
        studentId: userData.studentId,
        passwordHash: userData.passwordHash,
        isActivated: true,
      },
    })
  }

  // Mark invitation as accepted
  await prisma.partnerInvitation.update({
    where: { id: invitation.id },
    data: {
      status: "ACCEPTED",
      acceptedAt: new Date(),
    },
  })

  const redirectUrl = invitation.role === "FACULTY" ? "/faculty" : "/student"

  return {
    success: true,
    role: invitation.role,
    redirectUrl,
  }
}
