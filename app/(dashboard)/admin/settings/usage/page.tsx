import type { Metadata } from "next"
import { UsageDashboard } from "@/components/admin/usage-dashboard"

export const metadata: Metadata = {
  title: "Usage & Limits",
  description: "Monitor your organization's resource usage and limits",
}

export default function UsageSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Usage & Limits</h3>
        <p className="text-sm text-muted-foreground">Track your resource usage and subscription limits</p>
      </div>
      <UsageDashboard />
    </div>
  )
}
