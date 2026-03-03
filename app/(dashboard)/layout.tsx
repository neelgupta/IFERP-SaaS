import type React from "react"
import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { DashboardClientLayout } from "@/components/dashboard/dashboard-client-layout"
import { getSession } from "@/lib/auth"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()

  if (!session) {
    const headersList = await headers()
    const pathname = headersList.get("x-pathname") || ""
    const redirectParam = pathname && pathname !== "/" ? `?redirect=${encodeURIComponent(pathname)}` : ""
    redirect(`/login${redirectParam}`)
  }

  // session IS the user object directly from getSession()
  const user = session

  // No need to query directly - getSession() already includes organization data
  const organization = user.organization

  // Build the user object for the client layout
  const userForLayout = {
    id: user.id,
    email: user.email,
    firstName: user.firstName || "User",
    lastName: user.lastName || "",
    role: user.role || "AUTHOR",
    isEmailVerified: user.isEmailVerified ?? true,
    isProfileComplete: user.isProfileComplete ?? false,
    organizationId: user.organizationId,
    organization: organization || {
      id: user.organizationId,
      slug: "default",
      brandName: "CMS",
      logoUrl: null,
      primaryColor: "#3B82F6",
      secondaryColor: "#10B981",
      supportEmail: "support@example.com",
      subscribedModules: ["module-cms"],
    },
    groups: user.groups || [],
    isRegistrationPaid: user.isRegistrationPaid ?? true,
  }

  return <DashboardClientLayout user={userForLayout}>{children}</DashboardClientLayout>
}
