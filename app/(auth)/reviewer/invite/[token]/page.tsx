import { notFound, redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { ReviewerInviteHandler } from "@/components/reviewer/reviewer-invite-handler"

export default async function ReviewerInvitePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params

  const invitation = await prisma.reviewerInvitation.findUnique({
    where: { token },
  })

  if (!invitation) {
    notFound()
  }

  if (invitation.status !== "PENDING") {
    redirect("/login?message=This invitation has already been used or expired")
  }

  if (invitation.expiresAt < new Date()) {
    // Mark as expired
    await prisma.reviewerInvitation.update({
      where: { id: invitation.id },
      data: { status: "EXPIRED" },
    })
    redirect("/login?message=This invitation has expired")
  }

  return <ReviewerInviteHandler invitation={invitation} />
}
