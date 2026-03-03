import type { Metadata } from "next"
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form"
import { Logo } from "@/components/ui/logo"
import { getAuthTenantBranding } from "@/lib/auth-context"

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Reset your password",
}

export default async function ForgotPasswordPage() {
  const tenantBranding = await getAuthTenantBranding()

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="flex justify-center">
        <Logo size="lg" tenantName={tenantBranding?.brandName || undefined} tenantLogoUrl={tenantBranding?.logoUrl} />
      </div>
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Forgot password?</h1>
        <p className="text-muted-foreground">{"Enter your email and we'll send you a reset code"}</p>
      </div>
      <ForgotPasswordForm />
    </div>
  )
}
