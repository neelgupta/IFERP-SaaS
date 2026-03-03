"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Icons } from "@/components/icons"

interface UpgradePromoProps {
  onUpgradeClick?: () => void
}

export function UpgradePromo({ onUpgradeClick }: UpgradePromoProps) {
  return (
    <Card className="bg-gradient-to-r from-orange-50 to-amber-50 border-orange-200">
      <CardContent className="pt-6">
        <div className="flex items-start gap-4">
          <div className="rounded-lg bg-orange-100 p-2 flex-shrink-0">
            <Icons.award className="h-6 w-6 text-orange-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-orange-900">Unlock More Benefits</h3>
            <p className="text-sm text-orange-800 mt-1">
              Upgrade to Campus Rise or Campus Excel to access more IFDP seats, plagiarism checks, and co-hosting
              opportunities.
            </p>
            <Button size="sm" className="mt-3 bg-orange-600 hover:bg-orange-700 text-white" onClick={onUpgradeClick}>
              View Upgrade Options
              <Icons.arrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
