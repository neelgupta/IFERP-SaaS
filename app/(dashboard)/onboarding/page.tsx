import { redirect } from "next/navigation"
import { getSession } from "@/lib/auth"
import { sql } from "@/lib/db"
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard"

export const metadata = {
  title: "Welcome - Getting Started",
  description: "Complete your organization setup",
}

export default async function OnboardingPage() {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  if (session.user.role !== "ADMIN") {
    redirect("/dashboard")
  }

  // Check if onboarding is already complete
  // Organization table has no "onboardingCompleted" column - infer from brandName being set
  const orgRows = await sql`
    SELECT "brandName", "logoUrl"
    FROM "Organization"
    WHERE id = ${session.user.organizationId}
    LIMIT 1
  `
  const organization = orgRows[0]

  if (organization?.brandName) {
    redirect("/admin/dashboard")
  }

  return (
    <div className="min-h-screen bg-background">
      <OnboardingWizard organizationId={session.user.organizationId} organizationName={organization?.brandName || ""} />
    </div>
  )
}
