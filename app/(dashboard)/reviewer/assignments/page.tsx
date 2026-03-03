import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ReviewerAssignments } from "@/components/reviewer/reviewer-assignments"

export default async function ReviewerAssignmentsPage() {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  if (session.role !== "REVIEWER") {
    redirect("/dashboard")
  }
  // </CHANGE>

  return <ReviewerAssignments />
}
