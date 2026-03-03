"use client"

import type { ReactNode } from "react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Lock, Sparkles, ArrowRight, Check } from "lucide-react"
import Link from "next/link"

interface FeatureGateProps {
  feature: string
  currentPlan: string
  requiredPlan: "PRO" | "ENTERPRISE"
  children: ReactNode
  showUpgrade?: boolean
}

const PLAN_HIERARCHY = {
  BASIC: 1,
  PRO: 2,
  ENTERPRISE: 3,
}

const PLAN_FEATURES = {
  PRO: [
    "Custom branding (logo, colors)",
    "Custom domain",
    "Email customization",
    "Priority support",
    "Up to 100 conferences",
  ],
  ENTERPRISE: [
    "Everything in PRO",
    "White-label (no attribution)",
    "Multiple custom domains",
    "Dedicated support",
    "Custom integrations",
    "Unlimited conferences",
    "SLA guarantee",
  ],
}

export function FeatureGate({ feature, currentPlan, requiredPlan, children, showUpgrade = true }: FeatureGateProps) {
  const hasAccess = PLAN_HIERARCHY[currentPlan as keyof typeof PLAN_HIERARCHY] >= PLAN_HIERARCHY[requiredPlan]

  if (hasAccess) {
    return <>{children}</>
  }

  if (!showUpgrade) {
    return null
  }

  return (
    <Card className="border-primary/20">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-primary" />
              {feature} - {requiredPlan} Feature
            </CardTitle>
            <CardDescription>
              Upgrade to {requiredPlan} to unlock {feature.toLowerCase()} and other premium features
            </CardDescription>
          </div>
          <Badge variant="outline" className="text-xs">
            {currentPlan} Plan
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="bg-muted/50 rounded-lg p-4">
            <p className="text-sm font-medium mb-2">Included in {requiredPlan}:</p>
            <ul className="space-y-2">
              {PLAN_FEATURES[requiredPlan].slice(0, 4).map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Check className="h-4 w-4 text-primary flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="font-medium">{requiredPlan === "PRO" ? "$100/month" : "$300/month"} - Cancel anytime</span>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex gap-2">
        <Button asChild className="flex-1 sm:flex-none">
          <Link href="/admin/billing/upgrade">
            Upgrade to {requiredPlan}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
        <Button variant="outline" asChild className="flex-1 sm:flex-none bg-transparent">
          <Link href="/admin/billing/plans">Compare Plans</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
