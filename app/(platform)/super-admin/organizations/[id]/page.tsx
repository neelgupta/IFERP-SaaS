"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { ORGANIZATION_SUBSCRIPTIONS } from "@/lib/data/organization-subscriptions"
import { SUBSCRIPTION_PLANS } from "@/lib/data/subscription-plans"
import { ORGANIZATION_USAGE } from "@/lib/data/organization-usage"
import { PLATFORM_MODULES } from "@/lib/data/platform-modules"
import { INVOICES } from "@/lib/data/invoices"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { ArrowLeft, AlertTriangle, Ban, Play, Trash2 } from "lucide-react"

export default function OrganizationDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [subscription, setSubscription] = useState<any>(null)
  const [plan, setPlan] = useState<any>(null)
  const [usage, setUsage] = useState<any>(null)
  const [modules, setModules] = useState<any[]>([])
  const [invoices, setInvoices] = useState<any[]>([])

  useEffect(() => {
    // Find organization subscription by ID
    const orgSub = ORGANIZATION_SUBSCRIPTIONS.find((sub) => sub.organizationId === params.id)
    if (!orgSub) return

    setSubscription(orgSub)

    // Get plan
    const planData = SUBSCRIPTION_PLANS.find((p) => p.id === orgSub.planId)
    setPlan(planData)

    // Get usage
    const usageData = ORGANIZATION_USAGE.find((u) => u.organizationId === orgSub.organizationId)
    setUsage(usageData)

    // Get modules
    const subscribedModules = PLATFORM_MODULES.filter((m) => orgSub.subscribedModules.includes(m.id))
    setModules(subscribedModules)

    // Get invoices
    const orgInvoices = INVOICES.filter((inv) => inv.organizationId === orgSub.organizationId)
    setInvoices(orgInvoices)
  }, [params.id])

  if (!subscription || !plan || !usage) {
    return <div>Loading...</div>
  }

  const totalMonthly =
    plan.basePrice +
    modules.reduce((sum, mod) => {
      return sum + (mod.pricingModel === "ADDON" ? mod.price || 0 : 0)
    }, 0)

  return (
    <div>
      <Button variant="ghost" className="gap-2 mb-6" onClick={() => router.back()}>
        <ArrowLeft className="h-4 w-4" />
        Back to Organizations
      </Button>

      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">{subscription.organizationName}</h1>
          <p className="text-muted-foreground">Organization subscription and usage details</p>
        </div>
        <div className="flex gap-2">
          {subscription.status === "ACTIVE" && (
            <Button variant="destructive" size="sm" className="gap-2">
              <Ban className="h-4 w-4" />
              Suspend
            </Button>
          )}
          {subscription.status === "SUSPENDED" && (
            <Button variant="default" size="sm" className="gap-2">
              <Play className="h-4 w-4" />
              Activate
            </Button>
          )}
          <Button variant="outline" size="sm" className="gap-2 bg-transparent">
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>

      {/* Subscription Details */}
      <Card className="p-6 mb-6">
        <h2 className="text-xl font-bold mb-4">Current Subscription</h2>
        <div className="grid gap-4 md:grid-cols-3 mb-6">
          <div>
            <div className="text-sm text-muted-foreground mb-1">Plan</div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold">{plan.displayName}</span>
              <Badge variant={subscription.status === "ACTIVE" ? "default" : "secondary"}>{subscription.status}</Badge>
            </div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground mb-1">Monthly Revenue</div>
            <div className="text-lg font-bold">${totalMonthly}</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground mb-1">Next Billing</div>
            <div className="text-lg font-medium">{new Date(subscription.currentPeriodEnd).toLocaleDateString()}</div>
          </div>
        </div>

        <div className="pt-4 border-t">
          <h3 className="font-semibold mb-3">Subscribed Modules</h3>
          <div className="flex flex-wrap gap-2">
            {modules.map((module) => (
              <Badge key={module.id} variant="secondary">
                {module.name}
                {module.pricingModel === "ADDON" && ` (+$${module.price})`}
              </Badge>
            ))}
          </div>
        </div>
      </Card>

      {/* Usage & Limits */}
      <Card className="p-6 mb-6">
        <h2 className="text-xl font-bold mb-4">Usage vs Limits</h2>
        <div className="space-y-4">
          {Object.entries(usage.usage).map(([key, resource]: [string, any]) => (
            <div key={key}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium capitalize">{key.replace(/([A-Z])/g, " $1").trim()}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm">
                    {resource.current.toLocaleString()} /{" "}
                    {resource.limit === -1 ? "∞" : resource.limit.toLocaleString()}
                    {resource.unit && ` ${resource.unit}`}
                  </span>
                  {resource.percentage >= 90 && resource.limit !== -1 && (
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                  )}
                </div>
              </div>
              <Progress value={Math.min(resource.percentage, 100)} className="h-2" />
            </div>
          ))}
        </div>
      </Card>

      {/* Recent Invoices */}
      <Card className="p-6">
        <h2 className="text-xl font-bold mb-4">Recent Invoices</h2>
        <div className="space-y-3">
          {invoices.slice(0, 5).map((invoice) => (
            <div key={invoice.id} className="flex items-center justify-between py-2 border-b last:border-0">
              <div>
                <div className="font-medium">{invoice.id}</div>
                <div className="text-sm text-muted-foreground">{new Date(invoice.createdAt).toLocaleDateString()}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-medium">${invoice.amount}</span>
                <Badge variant={invoice.status === "PAID" ? "default" : "secondary"}>{invoice.status}</Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
