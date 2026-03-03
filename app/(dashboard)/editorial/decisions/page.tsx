import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DecisionsPage } from "@/components/editorial/decisions-page"

export default async function EditorialDecisionsPage() {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  if (session.role !== "EDITORIAL") {
    redirect("/dashboard")
  }
  // </CHANGE>

  return <DecisionsPage />
}
