import type { Metadata } from "next"
import { CampusPartnerSignupForm } from "@/components/auth/campus-partner-signup-form"
import { Logo } from "@/components/ui/logo"
import { getAuthTenantBranding } from "@/lib/auth-context"

export const metadata: Metadata = {
  title: "Campus Partner Application",
  description: "Apply to become a campus partner",
}

export default async function CampusPartnerSignupPage() {
  const tenantBranding = await getAuthTenantBranding()

  return (
    <div className="w-full max-w-3xl space-y-6">
      <div className="flex justify-center">
        <Logo
          size="lg"
          tenantName={tenantBranding.brandName || undefined}
          tenantLogoUrl={tenantBranding.logoUrl || undefined}
        />
      </div>
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Campus Partner Application</h1>
        <p className="text-muted-foreground">
          {tenantBranding.brandName
            ? `Join ${tenantBranding.brandName}'s academic partnership program`
            : "Join our academic partnership program"}
        </p>
      </div>
      <CampusPartnerSignupForm />
    </div>
  )
}
