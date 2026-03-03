"use client"

import { Icons } from "@/components/icons"
import { Button } from "@/components/ui/button"

interface TrialBannerProps {
  daysRemaining: number
  expiryDate: string
  onUpgradeClick?: () => void
  onViewPlansClick?: () => void
}

export function TrialBanner({ daysRemaining, expiryDate, onUpgradeClick, onViewPlansClick }: TrialBannerProps) {
  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
      <Icons.bell className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-yellow-900">Trial Period: {daysRemaining} days remaining</span>
        </div>
        <p className="text-sm text-yellow-800 mt-1">
          Your trial ends on {expiryDate}. Upgrade now to continue accessing all benefits.
        </p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <Button size="sm" className="bg-orange-600 hover:bg-orange-700 text-white" onClick={onUpgradeClick}>
          Upgrade to Continue
        </Button>
        <Button variant="outline" size="sm" onClick={onViewPlansClick}>
          View Plans
        </Button>
      </div>
    </div>
  )
}
