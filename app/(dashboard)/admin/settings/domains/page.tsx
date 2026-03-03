import type { Metadata } from "next"
import { getTenantContext } from "@/lib/tenant-context"
import { DomainManagement } from "@/components/admin/domain-management"
import { FeatureGate } from "@/components/admin/feature-gate"

export const metadata: Metadata = {
  title: "Domain Settings",
  description: "Manage your custom domain and DNS settings",
}

export default async function DomainsSettingsPage() {
  const tenant = await getTenantContext()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Custom Domain</h1>
        <p className="text-muted-foreground">
          Configure your custom domain to enable white-label access to your conference management system
        </p>
      </div>

      <FeatureGate feature="Custom Domain" currentPlan={tenant.plan} requiredPlan="PRO">
        <DomainManagement />
      </FeatureGate>
    </div>
  )
}
