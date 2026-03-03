import { prisma } from "./db"

export async function getSalesTeamUsers(organizationId: string) {
  return prisma.user.findMany({
    where: {
      organizationId,
      role: "SALES_TEAM",
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      isActive: true,
      hasMessagingAccess: true,
      hasNewsletterAccess: true,
      invitedAt: true,
      invitedBy: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  })
}

export async function resendSalesTeamInvitation(userId: string, organizationId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  })

  if (!user) {
    throw new Error("User not found")
  }

  if (user.role !== "SALES_TEAM") {
    throw new Error("User is not a sales team member")
  }

  // Import here to avoid circular dependencies
  const { createOTP } = await import("./auth")
  const { sendOTPEmail } = await import("./email-service")

  // Generate new OTP
  const otp = await createOTP(user.email, "sales_team_onboarding")

  // Send email
  await sendOTPEmail(user.email, otp, organizationId, {
    template: "sales-team-onboarding",
    firstName: user.firstName || "Sales Team Member",
    lastName: user.lastName || "",
    messagingAccess: user.hasMessagingAccess,
    newsletterAccess: user.hasNewsletterAccess,
  })

  return { success: true, message: "Invitation resent successfully" }
}

export async function updateSalesTeamFeatureAccess(
  userId: string,
  hasMessagingAccess: boolean,
  hasNewsletterAccess: boolean,
) {
  if (!hasMessagingAccess && !hasNewsletterAccess) {
    throw new Error("At least one feature access must be enabled")
  }

  return prisma.user.update({
    where: { id: userId },
    data: {
      hasMessagingAccess,
      hasNewsletterAccess,
    },
  })
}

export async function deactivateSalesTeamMember(userId: string) {
  return prisma.user.update({
    where: { id: userId },
    data: { isActive: false },
  })
}

export async function removeSalesTeamMember(userId: string) {
  return prisma.user.delete({
    where: { id: userId },
  })
}
