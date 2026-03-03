import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ReviewerAssignment } from "@/components/admin/reviewer-assignment"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"

export default async function EditorialAssignReviewersPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  // Allow ADMIN, SUPERADMIN, and EDITORIAL roles
  if (!["ADMIN", "SUPERADMIN", "EDITORIAL"].includes(session.role)) {
    redirect("/dashboard")
  }

  const { id } = await params

  return (
    <div className="container mx-auto px-6 py-8">
      <div className="mb-6">
        <Link
          href={`/editorial/submissions/${id}`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to Submission
        </Link>
      </div>

      <ReviewerAssignment submissionId={id} />
    </div>
  )
}
