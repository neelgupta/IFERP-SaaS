import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ReviewerInvitations } from "@/components/reviewer/reviewer-invitations"

export default async function ReviewerInvitationsPage() {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  if (session.role !== "REVIEWER") {
    redirect("/dashboard")
  }
  // </CHANGE>

  return <ReviewerInvitations userId="demo-reviewer-id" />
}
