import type { Metadata } from "next"
import { CampusPartnerLoginForm } from "@/components/auth/campus-partner-login-form"
import { Logo } from "@/components/ui/logo"
import { getAuthTenantBranding } from "@/lib/auth-context"

export const metadata: Metadata = {
  title: "Campus Partner Login",
  description: "Sign in to your campus partner account",
}

export default async function CampusPartnerLoginPage() {
  const tenantBranding = await getAuthTenantBranding()

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="flex justify-center">
        <Logo
          size="lg"
          tenantName={tenantBranding.brandName || undefined}
          tenantLogoUrl={tenantBranding.logoUrl || undefined}
        />
      </div>
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Campus Partner Login</h1>
        <p className="text-muted-foreground">
          {tenantBranding.brandName
            ? `Sign in to your ${tenantBranding.brandName} partner account`
            : "Sign in to your partner account"}
        </p>
      </div>
      <CampusPartnerLoginForm />
    </div>
  )
}
