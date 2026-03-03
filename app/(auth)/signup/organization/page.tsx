import type { Metadata } from "next"
import { OrganizationSignupForm } from "@/components/auth/organization-signup-form"
import { Logo } from "@/components/ui/logo"

export const metadata: Metadata = {
  title: "Create Your Organization",
  description: "Choose your primary module and start your platform",
}

export default function OrganizationSignupPage() {
  return (
    <div className="w-full max-w-4xl space-y-6">
      <div className="flex justify-center">
        <Logo size="lg" />
      </div>
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Start Your Platform</h1>
        <p className="text-muted-foreground">Choose your primary module and create your organization</p>
      </div>
      <OrganizationSignupForm />
    </div>
  )
}
