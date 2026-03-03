import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ReviewerManagement } from "@/components/editorial/reviewer-management"

export default async function EditorialReviewersPage() {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  if (session.role !== "EDITORIAL") {
    redirect("/dashboard")
  }

  return <ReviewerManagement />
}
