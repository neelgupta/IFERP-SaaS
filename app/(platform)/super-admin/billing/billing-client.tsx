"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, DollarSign, Users, AlertCircle, Download } from "lucide-react"

interface BillingClientPageProps {
  mrr: number
  arr: number
  activeSubscriptions: number
  churnedThisMonth: number
  planDistribution: Array<{
    planName: string
    count: number
    revenue: number
    percentage: number
  }>
  invoices: Array<{
    id: string
    amount: number
    currency: string
    status: string
    createdAt: string
    organizationName: string
  }>
}

export function BillingClientPage({
  mrr,
  arr,
  activeSubscriptions,
  churnedThisMonth,
  planDistribution,
  invoices,
}: BillingClientPageProps) {
  const failedPayments = invoices.filter((inv) => inv.status === "FAILED" || inv.status === "PENDING").length
  const revenueGrowth = 15 // Mock percentage
  const churnRate = activeSubscriptions > 0 ? ((churnedThisMonth / activeSubscriptions) * 100).toFixed(1) : 0

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Billing & Revenue</h1>
        <p className="text-muted-foreground">Track platform revenue and manage billing</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4 mb-8">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <DollarSign className="h-5 w-5 text-muted-foreground" />
            <Badge variant="secondary" className="gap-1">
              <TrendingUp className="h-3 w-3" />+{revenueGrowth}%
            </Badge>
          </div>
          <div className="text-3xl font-bold">${mrr.toLocaleString()}</div>
          <div className="text-sm text-muted-foreground">Monthly Recurring Revenue</div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <DollarSign className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="text-3xl font-bold">${arr.toLocaleString()}</div>
          <div className="text-sm text-muted-foreground">Annual Recurring Revenue</div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <Users className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="text-3xl font-bold">{activeSubscriptions}</div>
          <div className="text-sm text-muted-foreground">Active Subscriptions</div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <TrendingDown className="h-5 w-5 text-muted-foreground" />
            <Badge variant={Number(churnRate) < 2 ? "secondary" : "destructive"}>{churnRate}%</Badge>
          </div>
          <div className="text-3xl font-bold">{churnedThisMonth}</div>
          <div className="text-sm text-muted-foreground">Churned This Month</div>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 mb-8">
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Revenue by Plan</h3>
          {planDistribution.length === 0 ? (
            <p className="text-muted-foreground text-sm">No subscription data available</p>
          ) : (
            <div className="space-y-4">
              {planDistribution.map((plan) => (
                <div key={plan.planName}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">{plan.planName}</span>
                    <span className="text-sm font-bold">${plan.revenue.toLocaleString()}/mo</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${plan.percentage}%` }} />
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-muted-foreground">{plan.count} organizations</span>
                    <span className="text-xs text-muted-foreground">{plan.percentage}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Revenue Summary</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <span className="text-sm">Total MRR</span>
              <span className="text-lg font-bold">${mrr.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <span className="text-sm">Total ARR</span>
              <span className="text-lg font-bold">${arr.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <span className="text-sm">Avg Revenue/Customer</span>
              <span className="text-lg font-bold">
                ${activeSubscriptions > 0 ? Math.round(mrr / activeSubscriptions).toLocaleString() : 0}
              </span>
            </div>
          </div>
        </Card>
      </div>

      {failedPayments > 0 && (
        <Card className="p-6 mb-8 border-destructive bg-destructive/5">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-destructive" />
            <div className="flex-1">
              <h3 className="font-semibold text-destructive">Action Required: Failed Payments</h3>
              <p className="text-sm text-muted-foreground">
                {failedPayments} payment{failedPayments > 1 ? "s" : ""} require attention
              </p>
            </div>
            <Button variant="destructive" size="sm">
              Review Payments
            </Button>
          </div>
        </Card>
      )}

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Recent Invoices</h3>
          <Button variant="outline" size="sm" className="gap-2 bg-transparent">
            <Download className="h-4 w-4" />
            Export All
          </Button>
        </div>

        {invoices.length === 0 ? (
          <p className="text-muted-foreground text-sm py-8 text-center">No invoices found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-2 text-sm font-medium">Invoice #</th>
                  <th className="text-left py-3 px-2 text-sm font-medium">Organization</th>
                  <th className="text-left py-3 px-2 text-sm font-medium">Amount</th>
                  <th className="text-left py-3 px-2 text-sm font-medium">Status</th>
                  <th className="text-left py-3 px-2 text-sm font-medium">Date</th>
                  <th className="text-left py-3 px-2 text-sm font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.slice(0, 10).map((invoice) => (
                  <tr key={invoice.id} className="border-b hover:bg-muted/50">
                    <td className="py-3 px-2 text-sm font-mono">{invoice.id.slice(0, 8)}</td>
                    <td className="py-3 px-2 text-sm">{invoice.organizationName || "Unknown"}</td>
                    <td className="py-3 px-2 text-sm font-medium">
                      ${invoice.amount.toLocaleString()} {invoice.currency}
                    </td>
                    <td className="py-3 px-2 text-sm">
                      <Badge
                        variant={
                          invoice.status === "PAID"
                            ? "default"
                            : invoice.status === "PENDING"
                              ? "secondary"
                              : "destructive"
                        }
                      >
                        {invoice.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-2 text-sm text-muted-foreground">
                      {new Date(invoice.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-2 text-sm">
                      <Button variant="ghost" size="sm">
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
