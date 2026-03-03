import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { CompletedReviews } from "@/components/reviewer/completed-reviews"

export default async function CompletedReviewsPage() {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  if (session.role !== "REVIEWER") {
    redirect("/dashboard")
  }
  // </CHANGE>

  return <CompletedReviews reviews={[]} />
}
