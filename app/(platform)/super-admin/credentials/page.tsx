import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/auth"
import { CredentialsDocument } from "@/components/platform/credentials-document"

export default async function CredentialsPage() {
  const user = await getCurrentUser()

  if (!user || user.email !== "superadmin@platform.com") {
    redirect("/login")
  }

  return (
    <div className="container max-w-7xl py-8">
      <CredentialsDocument />
    </div>
  )
}
