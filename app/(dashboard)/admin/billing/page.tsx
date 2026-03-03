"use client"

import { useState, useEffect } from "react"
import { ORGANIZATION_SUBSCRIPTIONS } from "@/lib/data/organization-subscriptions"
import { SUBSCRIPTION_PLANS } from "@/lib/data/subscription-plans"
import { PLATFORM_MODULES } from "@/lib/data/platform-modules"
import { INVOICES } from "@/lib/data/invoices"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CreditCard, Download, ExternalLink, Package } from "lucide-react"

function getCookie(name: string) {
  if (typeof document === "undefined") return null
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) return parts.pop()?.split(";").shift()
  return null
}

export default function BillingPage() {
  const [subscription, setSubscription] = useState<any>(null)
  const [plan, setPlan] = useState<any>(null)
  const [modules, setModules] = useState<any[]>([])
  const [invoices, setInvoices] = useState<any[]>([])

  useEffect(() => {
    // Get organization subscription - using default org for demo
    const orgSub = ORGANIZATION_SUBSCRIPTIONS[0]
    setSubscription(orgSub)

    // Get plan details
    const planData = SUBSCRIPTION_PLANS.find((p) => p.id === orgSub.planId)
    setPlan(planData)

    // Get subscribed modules
    const subscribedModules = PLATFORM_MODULES.filter((m) => orgSub.subscribedModules.includes(m.id))
    setModules(subscribedModules)

    // Get invoices
    const orgInvoices = INVOICES.filter((inv) => inv.organizationId === orgSub.organizationId)
    setInvoices(orgInvoices)
  }, [])

  if (!subscription || !plan) {
    return <div>Loading...</div>
  }

  const totalMonthly =
    plan.basePrice +
    modules.reduce((sum, mod) => {
      return sum + (mod.pricingModel === "ADDON" ? mod.price || 0 : 0)
    }, 0)

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Billing & Subscription</h1>
        <p className="text-muted-foreground">Manage your subscription and payment methods</p>
      </div>

      {/* Current Subscription */}
      <Card className="p-6 mb-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold mb-2">Current Subscription</h2>
            <div className="flex items-center gap-3">
              <span className="text-2xl font-bold">{plan.displayName}</span>
              <Badge variant={subscription.status === "ACTIVE" ? "default" : "secondary"}>{subscription.status}</Badge>
            </div>
          </div>
          <Button className="gap-2">
            <ExternalLink className="h-4 w-4" />
            Upgrade Plan
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-3 mb-6">
          <div>
            <div className="text-sm text-muted-foreground mb-1">Amount Due</div>
            <div className="text-2xl font-bold">${totalMonthly}/month</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground mb-1">Next Billing Date</div>
            <div className="text-lg font-medium">{new Date(subscription.currentPeriodEnd).toLocaleDateString()}</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground mb-1">Status</div>
            <div className="text-lg font-medium">
              {subscription.cancelAtPeriodEnd ? "Cancels at period end" : "Active"}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t">
          <h3 className="font-semibold mb-3">Your Modules</h3>
          <div className="space-y-2">
            {modules.map((module) => (
              <div key={module.id} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-3">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{module.name}</span>
                  {module.pricingModel === "INCLUDED" && <Badge variant="secondary">Included</Badge>}
                </div>
                <span className="text-sm font-medium">
                  {module.pricingModel === "ADDON" ? `+$${module.price}/month` : "Included"}
                </span>
              </div>
            ))}
          </div>
          <Button variant="link" className="mt-3 px-0" asChild>
            <a href="/admin/marketplace">Browse More Modules</a>
          </Button>
        </div>
      </Card>

      {/* Payment Method */}
      <Card className="p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Payment Method</h2>
          <Button variant="outline" size="sm" className="bg-transparent">
            Update
          </Button>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10">
            <CreditCard className="h-6 w-6 text-primary" />
          </div>
          <div>
            <div className="font-medium">Visa ending in 4242</div>
            <div className="text-sm text-muted-foreground">Expires 12/2026</div>
          </div>
        </div>
      </Card>

      {/* Invoice History */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Invoice History</h2>
          <Button variant="outline" size="sm" className="gap-2 bg-transparent">
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>

        <div className="space-y-3">
          {invoices.map((invoice) => (
            <div key={invoice.id} className="flex items-center justify-between py-3 border-b last:border-0">
              <div className="flex-1">
                <div className="font-medium">Invoice {invoice.id}</div>
                <div className="text-sm text-muted-foreground">{new Date(invoice.createdAt).toLocaleDateString()}</div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="font-medium">
                    ${invoice.amount} {invoice.currency}
                  </div>
                  <Badge variant={invoice.status === "PAID" ? "default" : "secondary"} className="text-xs">
                    {invoice.status}
                  </Badge>
                </div>
                <Button variant="ghost" size="sm" className="gap-2">
                  <Download className="h-4 w-4" />
                  Download
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
