import type { Metadata } from "next"
import { getTenantContext } from "@/lib/tenant-context"
import { BrandingSettings } from "@/components/admin/branding-settings"
import { FeatureGate } from "@/components/admin/feature-gate"

export const metadata: Metadata = {
  title: "Branding Settings",
  description: "Customize your organization branding",
}

export default async function BrandingSettingsPage() {
  const tenant = await getTenantContext()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Branding Settings</h1>
        <p className="text-muted-foreground">Customize your organization's logo, colors, and branding</p>
      </div>

      <FeatureGate feature="Custom Branding" currentPlan={tenant.plan} requiredPlan="PRO">
        <BrandingSettings tenant={tenant} />
      </FeatureGate>
    </div>
  )
}
