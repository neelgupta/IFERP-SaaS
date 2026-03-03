import type { Metadata } from "next"
import { ResetPasswordForm } from "@/components/auth/reset-password-form"
import { Logo } from "@/components/ui/logo"
import { getAuthTenantBranding } from "@/lib/auth-context"
import { Suspense } from "react"

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Reset your password",
}

export default async function ResetPasswordPage() {
  const tenantBranding = await getAuthTenantBranding()

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="flex justify-center">
        <Logo size="lg" tenantName={tenantBranding?.brandName || undefined} tenantLogoUrl={tenantBranding?.logoUrl} />
      </div>
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Reset password</h1>
        <p className="text-muted-foreground">Enter the code sent to your email and create a new password</p>
      </div>
      <Suspense fallback={<div>Loading...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  )
}
