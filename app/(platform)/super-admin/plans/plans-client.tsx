"use client"

function formatLimit(value: number): string {
  return value === -1 ? "Unlimited" : value.toLocaleString()
}

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Check, Plus, Edit, Archive, AlertTriangle } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"

interface Plan {
  id: string
  name: string
  displayName: string
  description: string
  basePrice: number
  billingCycle: string
  isActive: boolean
  features: {
    maxConferencesPerYear: number
    maxSubmissionsPerConference: number
    storageGB: number
    includedAdminUsers: number
    pricePerAdditionalAdmin: number
    customDomain: boolean
    whiteLabelTier: string
    apiAccess: boolean
    prioritySupport: boolean
  }
  enforcedLimits: {
    maxUsers: number
    maxConferences: number
    maxSubmissions: number
    storageGB: number
  }
}

interface PlansClientPageProps {
  plans: Plan[]
  planStats: Record<string, { orgCount: number; mrr: number }>
  totalMRR: number
  totalSubscriptions: number
}

export function PlansClientPage({ plans, planStats, totalMRR, totalSubscriptions }: PlansClientPageProps) {
  const [cmsMonthlyEnabled, setCmsMonthlyEnabled] = useState(true)
  const [cmsAnnualEnabled, setCmsAnnualEnabled] = useState(true)
  const [campusMonthlyEnabled, setCampusMonthlyEnabled] = useState(false)
  const [campusAnnualEnabled, setCampusAnnualEnabled] = useState(true)

  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showArchiveDialog, setShowArchiveDialog] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)

  const [planName, setPlanName] = useState("")
  const [planDescription, setPlanDescription] = useState("")
  const [basePrice, setBasePrice] = useState("")
  const [billingCycle, setBillingCycle] = useState("MONTHLY")

  const { toast } = useToast()

  const handleCreatePlan = () => {
    toast({
      title: "Plan Created",
      description: `${planName} plan has been created successfully`,
    })
    setShowCreateDialog(false)
    setPlanName("")
    setPlanDescription("")
    setBasePrice("")
    setBillingCycle("MONTHLY")
  }

  const handleEditPlan = () => {
    toast({
      title: "Plan Updated",
      description: `${selectedPlan?.displayName} has been updated successfully`,
    })
    setShowEditDialog(false)
    setSelectedPlan(null)
  }

  const handleArchivePlan = () => {
    toast({
      title: "Plan Archived",
      description: `${selectedPlan?.displayName} has been archived. Existing subscriptions will continue.`,
    })
    setShowArchiveDialog(false)
    setSelectedPlan(null)
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Subscription Plans</h1>
          <p className="text-muted-foreground">Manage pricing tiers, billing cycles, and feature limits</p>
        </div>
        <Button className="gap-2" onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4" />
          Create New Plan
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mb-8">
        <Card className="p-6">
          <div className="text-2xl font-bold">{plans.filter((p) => p.isActive).length}</div>
          <div className="text-sm text-muted-foreground">Active Plans</div>
        </Card>
        <Card className="p-6">
          <div className="text-2xl font-bold">{totalSubscriptions}</div>
          <div className="text-sm text-muted-foreground">Total Subscriptions</div>
        </Card>
        <Card className="p-6">
          <div className="text-2xl font-bold">${totalMRR.toLocaleString()}</div>
          <div className="text-sm text-muted-foreground">Monthly Recurring Revenue</div>
        </Card>
      </div>

      <Card className="p-6 mb-8">
        <h2 className="text-xl font-bold mb-4">Billing Cycle Control</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Enable or disable monthly and annual billing options for each module.
        </p>

        <div className="space-y-6">
          <div className="border rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-lg">Conference Management System</h3>
                <p className="text-sm text-muted-foreground">Core conference and submission management module</p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex items-center justify-between space-x-2 rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label htmlFor="cms-monthly" className="text-base font-medium">
                    Monthly Subscription
                  </Label>
                  <p className="text-sm text-muted-foreground">Allow organizations to subscribe monthly</p>
                </div>
                <Switch id="cms-monthly" checked={cmsMonthlyEnabled} onCheckedChange={setCmsMonthlyEnabled} />
              </div>

              <div className="flex items-center justify-between space-x-2 rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label htmlFor="cms-annual" className="text-base font-medium">
                    Annual Subscription
                  </Label>
                  <p className="text-sm text-muted-foreground">Allow organizations to subscribe annually</p>
                </div>
                <Switch id="cms-annual" checked={cmsAnnualEnabled} onCheckedChange={setCmsAnnualEnabled} />
              </div>
            </div>

            {!cmsMonthlyEnabled && cmsAnnualEnabled && (
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
                <AlertTriangle className="h-4 w-4" />
                <span>Annual-only mode: New subscriptions can only choose annual plans</span>
              </div>
            )}
          </div>

          <div className="border rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-lg">Campus Partner Program</h3>
                <p className="text-sm text-muted-foreground">Faculty and student management module</p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex items-center justify-between space-x-2 rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label htmlFor="campus-monthly" className="text-base font-medium">
                    Monthly Subscription
                  </Label>
                  <p className="text-sm text-muted-foreground">Allow partners to subscribe monthly</p>
                </div>
                <Switch id="campus-monthly" checked={campusMonthlyEnabled} onCheckedChange={setCampusMonthlyEnabled} />
              </div>

              <div className="flex items-center justify-between space-x-2 rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label htmlFor="campus-annual" className="text-base font-medium">
                    Annual Subscription
                  </Label>
                  <p className="text-sm text-muted-foreground">Allow partners to subscribe annually</p>
                </div>
                <Switch id="campus-annual" checked={campusAnnualEnabled} onCheckedChange={setCampusAnnualEnabled} />
              </div>
            </div>

            {!campusMonthlyEnabled && campusAnnualEnabled && (
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
                <AlertTriangle className="h-4 w-4" />
                <span>Annual-only mode: New partners can only subscribe annually</span>
              </div>
            )}
          </div>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
        {plans.map((plan) => {
          const stats = planStats[plan.id] || { orgCount: 0, mrr: 0 }
          const isPopular = plan.name === "PROFESSIONAL"

          return (
            <Card key={plan.id} className={`relative ${isPopular ? "border-primary shadow-lg" : ""}`}>
              {isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary">Most Popular</Badge>
                </div>
              )}

              <div className="p-6">
                <div className="mb-4">
                  <h3 className="text-2xl font-bold mb-1">{plan.displayName}</h3>
                  <p className="text-sm text-muted-foreground">{plan.description}</p>
                </div>

                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold">${plan.basePrice}</span>
                    <span className="text-muted-foreground">/{plan.billingCycle.toLowerCase()}</span>
                  </div>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-primary" />
                    <span>
                      {plan.features.maxConferencesPerYear === -1 ? "Unlimited" : plan.features.maxConferencesPerYear}{" "}
                      Conferences/year
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-primary" />
                    <span>
                      {plan.features.maxSubmissionsPerConference === -1
                        ? "Unlimited"
                        : plan.features.maxSubmissionsPerConference.toLocaleString()}{" "}
                      Submissions
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-primary" />
                    <span>{plan.features.storageGB} GB Storage</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-primary" />
                    <span>
                      {plan.features.includedAdminUsers} Admin Users (${plan.features.pricePerAdditionalAdmin}/extra)
                    </span>
                  </div>
                  {plan.features.customDomain && (
                    <div className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-primary" />
                      <span>Custom Domain</span>
                    </div>
                  )}
                  {plan.features.whiteLabelTier !== "NONE" && (
                    <div className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-primary" />
                      <span>White-Label ({plan.features.whiteLabelTier})</span>
                    </div>
                  )}
                  {plan.features.apiAccess && (
                    <div className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-primary" />
                      <span>API Access</span>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Enforced System Limits</p>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Max Users</span>
                      <span className="font-mono text-xs font-medium">{formatLimit(plan.enforcedLimits.maxUsers)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Max Conferences</span>
                      <span className="font-mono text-xs font-medium">{formatLimit(plan.enforcedLimits.maxConferences)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Max Submissions</span>
                      <span className="font-mono text-xs font-medium">{formatLimit(plan.enforcedLimits.maxSubmissions)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Storage</span>
                      <span className="font-mono text-xs font-medium">{plan.enforcedLimits.storageGB} GB</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Organizations</span>
                    <span className="font-medium">{stats.orgCount}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">MRR from Plan</span>
                    <span className="font-medium">${stats.mrr.toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex gap-2 mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 gap-2 bg-transparent"
                    onClick={() => {
                      setSelectedPlan(plan)
                      setShowEditDialog(true)
                    }}
                  >
                    <Edit className="h-4 w-4" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-2"
                    onClick={() => {
                      setSelectedPlan(plan)
                      setShowArchiveDialog(true)
                    }}
                  >
                    <Archive className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      <Card className="p-6">
        <h2 className="text-xl font-bold mb-4">Plan Comparison</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4 font-medium">Feature</th>
                {plans.map((plan) => (
                  <th key={plan.id} className="text-left py-3 px-4 font-medium">
                    {plan.displayName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b">
                <td className="py-3 px-4 text-sm">Conferences per Year</td>
                {plans.map((plan) => (
                  <td key={plan.id} className="py-3 px-4 text-sm">
                    {plan.features.maxConferencesPerYear === -1 ? "Unlimited" : plan.features.maxConferencesPerYear}
                  </td>
                ))}
              </tr>
              <tr className="border-b">
                <td className="py-3 px-4 text-sm">Submissions per Conference</td>
                {plans.map((plan) => (
                  <td key={plan.id} className="py-3 px-4 text-sm">
                    {plan.features.maxSubmissionsPerConference === -1
                      ? "Unlimited"
                      : plan.features.maxSubmissionsPerConference.toLocaleString()}
                  </td>
                ))}
              </tr>
              <tr className="border-b">
                <td className="py-3 px-4 text-sm">Storage</td>
                {plans.map((plan) => (
                  <td key={plan.id} className="py-3 px-4 text-sm">
                    {plan.features.storageGB} GB
                  </td>
                ))}
              </tr>
              <tr className="border-b">
                <td className="py-3 px-4 text-sm">Admin Users</td>
                {plans.map((plan) => (
                  <td key={plan.id} className="py-3 px-4 text-sm">
                    {plan.features.includedAdminUsers} included
                  </td>
                ))}
              </tr>
              <tr className="border-b">
                <td className="py-3 px-4 text-sm">Custom Domain</td>
                {plans.map((plan) => (
                  <td key={plan.id} className="py-3 px-4 text-sm">
                    {plan.features.customDomain ? <Check className="h-4 w-4 text-primary" /> : "-"}
                  </td>
                ))}
              </tr>
              <tr className="border-b">
                <td className="py-3 px-4 text-sm">White-Label</td>
                {plans.map((plan) => (
                  <td key={plan.id} className="py-3 px-4 text-sm">
                    {plan.features.whiteLabelTier !== "NONE" ? plan.features.whiteLabelTier : "-"}
                  </td>
                ))}
              </tr>
              <tr className="border-b">
                <td className="py-3 px-4 text-sm">API Access</td>
                {plans.map((plan) => (
                  <td key={plan.id} className="py-3 px-4 text-sm">
                    {plan.features.apiAccess ? <Check className="h-4 w-4 text-primary" /> : "-"}
                  </td>
                ))}
              </tr>
              <tr className="border-b">
                <td className="py-3 px-4 text-sm">Priority Support</td>
                {plans.map((plan) => (
                  <td key={plan.id} className="py-3 px-4 text-sm">
                    {plan.features.prioritySupport ? <Check className="h-4 w-4 text-primary" /> : "-"}
                  </td>
                ))}
              </tr>
              <tr className="bg-muted/50">
                <td colSpan={plans.length + 1} className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Enforced System Limits (applied to Organization DB)
                </td>
              </tr>
              <tr className="border-b bg-muted/20">
                <td className="py-3 px-4 text-sm font-medium">Max Users</td>
                {plans.map((plan) => (
                  <td key={plan.id} className="py-3 px-4 text-sm font-mono">
                    {formatLimit(plan.enforcedLimits.maxUsers)}
                  </td>
                ))}
              </tr>
              <tr className="border-b bg-muted/20">
                <td className="py-3 px-4 text-sm font-medium">Max Conferences</td>
                {plans.map((plan) => (
                  <td key={plan.id} className="py-3 px-4 text-sm font-mono">
                    {formatLimit(plan.enforcedLimits.maxConferences)}
                  </td>
                ))}
              </tr>
              <tr className="border-b bg-muted/20">
                <td className="py-3 px-4 text-sm font-medium">Max Submissions</td>
                {plans.map((plan) => (
                  <td key={plan.id} className="py-3 px-4 text-sm font-mono">
                    {formatLimit(plan.enforcedLimits.maxSubmissions)}
                  </td>
                ))}
              </tr>
              <tr className="bg-muted/20">
                <td className="py-3 px-4 text-sm font-medium">Storage Limit</td>
                {plans.map((plan) => (
                  <td key={plan.id} className="py-3 px-4 text-sm font-mono">
                    {plan.enforcedLimits.storageGB} GB
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      {/* Dialogs */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Subscription Plan</DialogTitle>
            <DialogDescription>Define a new pricing tier with features and limits</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="plan-name">Plan Name</Label>
                <Input
                  id="plan-name"
                  placeholder="e.g., Enterprise"
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="billing-cycle">Billing Cycle</Label>
                <Select value={billingCycle} onValueChange={setBillingCycle}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MONTHLY">Monthly</SelectItem>
                    <SelectItem value="ANNUAL">Annual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="plan-description">Description</Label>
              <Textarea
                id="plan-description"
                placeholder="Brief description"
                value={planDescription}
                onChange={(e) => setPlanDescription(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="base-price">Base Price</Label>
              <Input
                id="base-price"
                type="number"
                placeholder="99"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreatePlan} disabled={!planName || !basePrice}>
              Create Plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Plan: {selectedPlan?.displayName}</DialogTitle>
            <DialogDescription>Update plan details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Plan Name</Label>
              <Input defaultValue={selectedPlan?.displayName} />
            </div>
            <div className="space-y-2">
              <Label>Base Price</Label>
              <Input type="number" defaultValue={selectedPlan?.basePrice} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditPlan}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showArchiveDialog} onOpenChange={setShowArchiveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive {selectedPlan?.displayName}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will prevent new subscriptions to this plan. Existing subscriptions will continue until they expire
              or are cancelled.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleArchivePlan}>Archive Plan</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
