import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { EditorialSubmissionsKanban } from "@/components/editorial/editorial-submissions-kanban"
import { EditorialSubmissionsList } from "@/components/editorial/editorial-submissions-list"

export default async function EditorialSubmissionsPage({
  searchParams,
}: {
  searchParams: { view?: string }
}) {
  console.log("[v0] EditorialSubmissionsPage: Starting page render")

  const session = await getSession()
  console.log("[v0] EditorialSubmissionsPage: Session:", session)

  if (!session) {
    console.log("[v0] EditorialSubmissionsPage: No session, redirecting to /login")
    redirect("/login")
  }

  if (!["ADMIN", "EDITORIAL", "SUPERADMIN"].includes(session.role)) {
    console.log("[v0] EditorialSubmissionsPage: Missing editorial access, role:", session.role, "redirecting to /dashboard")
    redirect("/dashboard")
  }

  const view = searchParams.view || "kanban"
  console.log("[v0] EditorialSubmissionsPage: View mode:", view)

  return view === "list" ? <EditorialSubmissionsList /> : <EditorialSubmissionsKanban />
}
