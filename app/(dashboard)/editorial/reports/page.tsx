import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { EditorialReports } from "@/components/editorial/editorial-reports"

export default async function EditorialReportsPage() {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  if (session.role !== "EDITORIAL") {
    redirect("/dashboard")
  }
  // </CHANGE>

  return <EditorialReports />
}
