"use client"

import { useState, useEffect } from "react"
import { ORGANIZATION_SUBSCRIPTIONS } from "@/lib/data/organization-subscriptions"
import { SUBSCRIPTION_PLANS } from "@/lib/data/subscription-plans"
import { ORGANIZATION_USAGE } from "@/lib/data/organization-usage"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Users, FileText, Calendar, HardDrive, AlertTriangle, TrendingUp } from "lucide-react"

export function UsageDashboard() {
  const [usage, setUsage] = useState<any>(null)
  const [plan, setPlan] = useState<any>(null)
  const [subscription, setSubscription] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const orgUsage = ORGANIZATION_USAGE[0]
    const orgSub = ORGANIZATION_SUBSCRIPTIONS[0]
    const planData = SUBSCRIPTION_PLANS.find((p) => p.id === orgSub.planId)

    setUsage(orgUsage)
    setSubscription(orgSub)
    setPlan(planData)
    setLoading(false)
  }, [])

  if (loading || !usage || !plan) {
    return <Card className="p-6">Loading usage data...</Card>
  }

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return "bg-red-600"
    if (percentage >= 80) return "bg-amber-600"
    return "bg-primary"
  }

  const getWarningBadge = (percentage: number, limit: number) => {
    if (limit === -1) return null // Unlimited
    if (percentage >= 100)
      return (
        <Badge variant="destructive" className="text-xs">
          At Limit
        </Badge>
      )
    if (percentage >= 90)
      return (
        <Badge variant="destructive" className="text-xs">
          Critical
        </Badge>
      )
    if (percentage >= 80)
      return (
        <Badge
          variant="secondary"
          className="text-xs bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
        >
          Warning
        </Badge>
      )
    return null
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-medium text-muted-foreground">Current Plan</h4>
            <div className="flex items-center gap-3 mt-2">
              <p className="text-2xl font-bold">{plan.displayName}</p>
              <Badge variant="default">{subscription.status}</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">${plan.basePrice}/month</p>
          </div>
          <Button className="gap-2">
            <TrendingUp className="h-4 w-4" />
            Upgrade Plan
          </Button>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Conferences */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <h4 className="font-medium">Conferences</h4>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {usage.usage.conferences.current} /{" "}
                {usage.usage.conferences.limit === -1 ? "∞" : usage.usage.conferences.limit}
              </span>
              {getWarningBadge(usage.usage.conferences.percentage, usage.usage.conferences.limit)}
            </div>
          </div>
          <Progress value={Math.min(usage.usage.conferences.percentage, 100)} className="h-2" />
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-muted-foreground">
              {usage.usage.conferences.limit === -1
                ? "Unlimited"
                : `${usage.usage.conferences.limit - usage.usage.conferences.current} remaining`}
            </p>
            <p className="text-xs font-medium">{usage.usage.conferences.percentage}%</p>
          </div>
          {usage.usage.conferences.percentage >= 80 && usage.usage.conferences.limit !== -1 && (
            <div className="mt-3 flex items-start gap-2 text-amber-600 bg-amber-50 dark:bg-amber-950/20 p-2 rounded text-xs">
              <AlertTriangle className="h-3 w-3 mt-0.5 flex-shrink-0" />
              <span>
                You're approaching your conference limit. Consider upgrading to{" "}
                {plan.name === "BASIC" ? "Professional" : "Enterprise"} for more capacity.
              </span>
            </div>
          )}
        </Card>

        {/* Submissions */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-muted-foreground" />
              <h4 className="font-medium">Submissions</h4>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {usage.usage.submissions.current.toLocaleString()} /{" "}
                {usage.usage.submissions.limit === -1 ? "∞" : usage.usage.submissions.limit.toLocaleString()}
              </span>
              {getWarningBadge(usage.usage.submissions.percentage, usage.usage.submissions.limit)}
            </div>
          </div>
          <Progress value={Math.min(usage.usage.submissions.percentage, 100)} className="h-2" />
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-muted-foreground">
              {usage.usage.submissions.limit === -1
                ? "Unlimited"
                : `${(usage.usage.submissions.limit - usage.usage.submissions.current).toLocaleString()} remaining`}
            </p>
            <p className="text-xs font-medium">{usage.usage.submissions.percentage}%</p>
          </div>
          {usage.usage.submissions.percentage >= 80 && usage.usage.submissions.limit !== -1 && (
            <div className="mt-3 flex items-start gap-2 text-amber-600 bg-amber-50 dark:bg-amber-950/20 p-2 rounded text-xs">
              <AlertTriangle className="h-3 w-3 mt-0.5 flex-shrink-0" />
              <span>High submission volume detected. Upgrade for unlimited submissions.</span>
            </div>
          )}
        </Card>

        {/* Storage */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <HardDrive className="h-5 w-5 text-muted-foreground" />
              <h4 className="font-medium">Storage</h4>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {usage.usage.storage.current} / {usage.usage.storage.limit} {usage.usage.storage.unit}
              </span>
              {getWarningBadge(usage.usage.storage.percentage, usage.usage.storage.limit)}
            </div>
          </div>
          <Progress value={Math.min(usage.usage.storage.percentage, 100)} className="h-2" />
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-muted-foreground">
              {(usage.usage.storage.limit - usage.usage.storage.current).toFixed(1)} {usage.usage.storage.unit}{" "}
              remaining
            </p>
            <p className="text-xs font-medium">{usage.usage.storage.percentage}%</p>
          </div>
        </Card>

        {/* Admin Users */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-muted-foreground" />
              <h4 className="font-medium">Admin Users</h4>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {usage.usage.adminUsers.current} / {usage.usage.adminUsers.limit}
              </span>
              {getWarningBadge(usage.usage.adminUsers.percentage, usage.usage.adminUsers.limit)}
            </div>
          </div>
          <Progress value={Math.min(usage.usage.adminUsers.percentage, 100)} className="h-2" />
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-muted-foreground">
              {usage.usage.adminUsers.limit - usage.usage.adminUsers.current} slots available
            </p>
            <p className="text-xs font-medium">{usage.usage.adminUsers.percentage}%</p>
          </div>
          {usage.usage.adminUsers.percentage >= 100 && (
            <div className="mt-3">
              <Button size="sm" variant="outline" className="w-full text-xs bg-transparent">
                Add More Users (+${plan.features.pricePerAdditionalAdmin}/user/month)
              </Button>
            </div>
          )}
        </Card>

        {/* Reviewers */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-muted-foreground" />
              <h4 className="font-medium">Reviewers</h4>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {usage.usage.reviewers.current} /{" "}
                {usage.usage.reviewers.limit === -1 ? "∞" : usage.usage.reviewers.limit}
              </span>
              {getWarningBadge(usage.usage.reviewers.percentage, usage.usage.reviewers.limit)}
            </div>
          </div>
          <Progress value={Math.min(usage.usage.reviewers.percentage, 100)} className="h-2" />
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-muted-foreground">
              {usage.usage.reviewers.limit === -1
                ? "Unlimited"
                : `${usage.usage.reviewers.limit - usage.usage.reviewers.current} remaining`}
            </p>
            <p className="text-xs font-medium">{usage.usage.reviewers.percentage}%</p>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h4 className="font-medium mb-4">Plan Limits</h4>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Conferences per Year</span>
            <span className="font-medium">
              {plan.features.maxConferencesPerYear === -1 ? "Unlimited" : plan.features.maxConferencesPerYear}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Submissions per Conference</span>
            <span className="font-medium">
              {plan.features.maxSubmissionsPerConference === -1
                ? "Unlimited"
                : plan.features.maxSubmissionsPerConference.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Storage Limit</span>
            <span className="font-medium">{plan.features.storageGB} GB</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Admin Users Included</span>
            <span className="font-medium">{plan.features.includedAdminUsers}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Custom Domain</span>
            <span className="font-medium">{plan.features.customDomain ? "Yes" : "No"}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">White-Label</span>
            <span className="font-medium">
              {plan.features.whiteLabelTier !== "NONE" ? plan.features.whiteLabelTier : "Not Available"}
            </span>
          </div>
        </div>
      </Card>
    </div>
  )
}
