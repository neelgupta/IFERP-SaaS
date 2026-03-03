"use client"

import type React from "react"
import { Lock, ArrowUpRight } from "lucide-react"
import type { CampusPlan } from "@/lib/campus-partner/types"
import { useFeatureAccess, FEATURE_METADATA } from "@/hooks/use-campus-partner-benefits"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface FeatureGateProps {
  feature: string
  plan: CampusPlan | null
  children: React.ReactNode
  onUpgradeClick?: () => void
  fallback?: React.ReactNode
  showLockedCard?: boolean
}

const PLAN_DISPLAY_NAMES: Record<CampusPlan, string> = {
  SPARK: "Campus Spark",
  RISE: "Campus Rise",
  EXCEL: "Campus Excel",
  GLOBAL: "Campus Global",
}

export function FeatureGate({
  feature,
  plan,
  children,
  onUpgradeClick,
  fallback,
  showLockedCard = true,
}: FeatureGateProps) {
  const { hasFeature, getRequiredPlanForFeature } = useFeatureAccess(plan)

  if (hasFeature(feature)) {
    return <>{children}</>
  }

  if (fallback) {
    return <>{fallback}</>
  }

  if (!showLockedCard) {
    return null
  }

  const requiredPlan = getRequiredPlanForFeature(feature)
  const metadata = FEATURE_METADATA[feature]

  return (
    <Card className="border-dashed border-muted-foreground/30 bg-muted/20">
      <CardContent className="flex flex-col items-center justify-center p-6 text-center">
        <div className="mb-3 rounded-full bg-muted p-3">
          <Lock className="h-5 w-5 text-muted-foreground" />
        </div>
        <h4 className="mb-1 font-medium text-foreground">{metadata?.name || feature}</h4>
        <p className="mb-3 text-sm text-muted-foreground">{metadata?.description || "This feature is locked"}</p>
        {requiredPlan && (
          <Badge variant="outline" className="mb-3">
            Requires {PLAN_DISPLAY_NAMES[requiredPlan]}
          </Badge>
        )}
        {onUpgradeClick && (
          <Button size="sm" onClick={onUpgradeClick}>
            Upgrade to Unlock
            <ArrowUpRight className="ml-1 h-3 w-3" />
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

// Inline feature check component
interface FeatureCheckProps {
  feature: string
  plan: CampusPlan | null
  children: React.ReactNode
}

export function FeatureCheck({ feature, plan, children }: FeatureCheckProps) {
  const { hasFeature } = useFeatureAccess(plan)

  if (!hasFeature(feature)) {
    return null
  }

  return <>{children}</>
}

// Feature badge component
interface FeatureBadgeProps {
  feature: string
  plan: CampusPlan | null
  showLocked?: boolean
}

export function FeatureBadge({ feature, plan, showLocked = true }: FeatureBadgeProps) {
  const { hasFeature, getRequiredPlanForFeature } = useFeatureAccess(plan)
  const metadata = FEATURE_METADATA[feature]
  const isAvailable = hasFeature(feature)

  if (!isAvailable && !showLocked) {
    return null
  }

  if (isAvailable) {
    return (
      <Badge variant="default" className="bg-green-500 text-white">
        {metadata?.name || feature}
      </Badge>
    )
  }

  const requiredPlan = getRequiredPlanForFeature(feature)
  return (
    <Badge variant="outline" className="text-muted-foreground">
      <Lock className="mr-1 h-3 w-3" />
      {metadata?.name || feature}
      {requiredPlan && ` (${PLAN_DISPLAY_NAMES[requiredPlan]})`}
    </Badge>
  )
}

// Discount display component
interface DiscountDisplayProps {
  discountKey: string
  plan: CampusPlan | null
  originalPrice?: number
  label?: string
}

export function DiscountDisplay({ discountKey, plan, originalPrice, label }: DiscountDisplayProps) {
  const { getDiscount } = useFeatureAccess(plan)
  const discount = getDiscount(discountKey)
  const metadata = FEATURE_METADATA[discountKey]

  if (discount === 0) {
    return null
  }

  const discountedPrice = originalPrice ? originalPrice * (1 - discount / 100) : null

  return (
    <div className="flex items-center gap-2">
      <Badge variant="secondary" className="bg-green-100 text-green-700">
        {discount}% OFF
      </Badge>
      {label && <span className="text-sm text-muted-foreground">{label}</span>}
      {originalPrice && discountedPrice && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground line-through">${originalPrice}</span>
          <span className="font-medium text-green-600">${discountedPrice.toFixed(2)}</span>
        </div>
      )}
    </div>
  )
}
