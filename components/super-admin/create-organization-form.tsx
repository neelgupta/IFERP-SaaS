"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Loader2, CheckCircle2, XCircle, ArrowLeft, AlertCircle, Info } from "lucide-react"
import { getPrimaryModules, getAddonModules, type PlatformModule } from "@/lib/data/platform-modules"
import { getSubscriptionPlanByName, SUBSCRIPTION_PLANS } from "@/lib/data/subscription-plans"
import type { SupportTier, OrgStatusType, SubscriptionPlanType } from "@/prisma/client"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

const SUPPORT_TIER_PRICING: Record<
  SupportTier,
  {
    name: string
    price: string
    priceValue: number
    responseTime: string
    description: string
    features: string[]
  }
> = {
  TIER_1_SELF_SERVICE: {
    name: "Self-Service",
    price: "Free",
    priceValue: 0,
    responseTime: "72 hours",
    description: "Access to knowledge base and community forums",
    features: ["Knowledge base access", "Community forums", "Email support (72hr response)"],
  },
  TIER_2_BASIC: {
    name: "Basic Support",
    price: "$99/month",
    priceValue: 99,
    responseTime: "48-72 hours",
    description: "Email support with standard response times",
    features: ["Email support", "Ticket tracking", "Business hours support", "48-72 hour response time"],
  },
  TIER_3_PROFESSIONAL: {
    name: "Priority Support",
    price: "$199/month",
    priceValue: 199,
    responseTime: "12-24 hours",
    description: "Priority queue with phone support",
    features: [
      "Priority email support",
      "Phone support",
      "12-24 hour response time",
      "High-priority tickets",
      "Extended hours support",
    ],
  },
  TIER_4_ENTERPRISE: {
    name: "Premium Support",
    price: "$499/month",
    priceValue: 499,
    responseTime: "4-12 hours",
    description: "24/7 support with dedicated account manager",
    features: [
      "24/7 support",
      "Dedicated account manager",
      "4-12 hour response time",
      "Critical priority tickets",
      "Phone & video support",
      "99.9% SLA guarantee",
    ],
  },
}

const ANNUAL_DISCOUNT = 0.15 // 15% discount for annual billing

const ModuleCard = ({
  module,
  selected,
  onToggle,
  disabled,
  included,
}: {
  module: PlatformModule
  selected: boolean
  onToggle: () => void
  disabled?: boolean
  included?: boolean
}) => {
  const isAddon = module.pricingModel === "ADDON"

  return (
    <Card
      className={`cursor-pointer transition-all ${selected ? "border-primary ring-2 ring-primary" : "hover:border-muted-foreground"} ${disabled || included ? "opacity-60 cursor-not-allowed" : ""}`}
      onClick={() => !disabled && !included && onToggle()}
    >
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-lg">{module.name}</CardTitle>
              {isAddon && <Badge variant="secondary">ADDON</Badge>}
              {disabled && <Badge variant="outline">REQUIRED</Badge>}
              {included && <Badge variant="default">INCLUDED IN PLAN</Badge>}
            </div>
            <CardDescription className="mt-2 text-sm">{module.description}</CardDescription>

            {module.features && module.features.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-medium text-muted-foreground mb-1">Key Features:</p>
                <ul className="text-xs text-muted-foreground space-y-0.5">
                  {module.features.slice(0, 4).map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-1">
                      <span className="text-primary mt-0.5">•</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                  {module.features.length > 4 && (
                    <li className="text-xs italic">+ {module.features.length - 4} more features</li>
                  )}
                </ul>
              </div>
            )}
          </div>
          <div
            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${selected ? "bg-primary border-primary" : "border-muted-foreground"}`}
          >
            {selected && <CheckCircle2 className="w-4 h-4 text-primary-foreground" />}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline gap-1">
          {included ? (
            <span className="text-lg font-semibold text-muted-foreground">Included in plan</span>
          ) : (
            <>
              <span className="text-2xl font-bold">${module.price}</span>
              <span className="text-sm text-muted-foreground">/month</span>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

const PlanComparisonModal = () => {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="mt-2 bg-transparent">
          <Info className="h-4 w-4 mr-2" />
          Compare Plans
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Subscription Plan Comparison</DialogTitle>
          <DialogDescription>Compare features and limits across all plans</DialogDescription>
        </DialogHeader>
        <div className="mt-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2 font-semibold">Feature</th>
                  {SUBSCRIPTION_PLANS.map((plan) => (
                    <th key={plan.id} className="text-center p-2 font-semibold">
                      {plan.displayName}
                      <div className="text-xs font-normal text-muted-foreground">${plan.basePrice}/mo</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="p-2">Conferences/Year</td>
                  {SUBSCRIPTION_PLANS.map((plan) => (
                    <td key={plan.id} className="text-center p-2">
                      {plan.features.maxConferencesPerYear === -1 ? "Unlimited" : plan.features.maxConferencesPerYear}
                    </td>
                  ))}
                </tr>
                <tr className="border-b">
                  <td className="p-2">Submissions/Conference</td>
                  {SUBSCRIPTION_PLANS.map((plan) => (
                    <td key={plan.id} className="text-center p-2">
                      {plan.features.maxSubmissionsPerConference === -1
                        ? "Unlimited"
                        : plan.features.maxSubmissionsPerConference.toLocaleString()}
                    </td>
                  ))}
                </tr>
                <tr className="border-b">
                  <td className="p-2">Storage</td>
                  {SUBSCRIPTION_PLANS.map((plan) => (
                    <td key={plan.id} className="text-center p-2">
                      {plan.features.storageGB} GB
                    </td>
                  ))}
                </tr>
                <tr className="border-b">
                  <td className="p-2">Admin Users Included</td>
                  {SUBSCRIPTION_PLANS.map((plan) => (
                    <td key={plan.id} className="text-center p-2">
                      {plan.features.includedAdminUsers}
                    </td>
                  ))}
                </tr>
                <tr className="border-b">
                  <td className="p-2">Reviewers Included</td>
                  {SUBSCRIPTION_PLANS.map((plan) => (
                    <td key={plan.id} className="text-center p-2">
                      {plan.features.includedReviewers === -1 ? "Unlimited" : plan.features.includedReviewers}
                    </td>
                  ))}
                </tr>
                <tr className="border-b">
                  <td className="p-2">Custom Domain</td>
                  {SUBSCRIPTION_PLANS.map((plan) => (
                    <td key={plan.id} className="text-center p-2">
                      {plan.features.customDomain ? "✓" : "✗"}
                    </td>
                  ))}
                </tr>
                <tr className="border-b">
                  <td className="p-2">API Access</td>
                  {SUBSCRIPTION_PLANS.map((plan) => (
                    <td key={plan.id} className="text-center p-2">
                      {plan.features.apiAccess ? "✓" : "✗"}
                    </td>
                  ))}
                </tr>
                <tr className="border-b">
                  <td className="p-2">SSO Integration</td>
                  {SUBSCRIPTION_PLANS.map((plan) => (
                    <td key={plan.id} className="text-center p-2">
                      {plan.features.ssoIntegration ? "✓" : "✗"}
                    </td>
                  ))}
                </tr>
                <tr className="border-b">
                  <td className="p-2">Dedicated Account Manager</td>
                  {SUBSCRIPTION_PLANS.map((plan) => (
                    <td key={plan.id} className="text-center p-2">
                      {plan.features.dedicatedAccountManager ? "✓" : "✗"}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function CreateOrganizationForm({ onSuccess }: { onSuccess?: () => void }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [subdomainCheck, setSubdomainCheck] = useState<"idle" | "checking" | "available" | "taken">("idle")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedModules, setSelectedModules] = useState<string[]>(["module-cms"])
  const [selectedAddons, setSelectedAddons] = useState<string[]>([])

  const [formData, setFormData] = useState({
    organizationName: "",
    subdomain: "",
    customDomain: "",
    supportEmail: "",
    status: "TRIAL" as OrgStatusType,
    plan: "BASIC" as SubscriptionPlanType,
    supportTier: "TIER_2_BASIC" as SupportTier,
    billingCycle: "MONTHLY" as "MONTHLY" | "ANNUAL",
    trialDays: "30",
    notes: "",
    createAdmin: true,
    adminEmail: "",
    adminFirstName: "",
    adminLastName: "",
    sendInvitation: true,
    isDemoOrg: false,
  })

  // Filter modules based on the subdomain being entered
  // Campus Partner is only available for IFERP organization (subdomain: iferp-default or contains 'iferp')
  const orgSlugForModules = formData.subdomain.toLowerCase().includes("iferp") ? "iferp-default" : formData.subdomain
  const primaryModules = getPrimaryModules(orgSlugForModules)
  const addonModules = getAddonModules(orgSlugForModules)

  const currentPlan = getSubscriptionPlanByName(formData.plan)
  

  const handleSubdomainAvailability = async (subdomain: string) => {
    if (!subdomain || subdomain.length < 3) {
      setSubdomainCheck("idle")
      return
    }

    setSubdomainCheck("checking")
    try {
      const response = await fetch(`/api/tenant/check-subdomain?subdomain=${subdomain}`)
      const data = await response.json()
      setSubdomainCheck(data.available ? "available" : "taken")
    } catch (err) {
      setSubdomainCheck("idle")
    }
  }

  const handleSubdomainChange = (value: string) => {
    const sanitized = value.toLowerCase().replace(/[^a-z0-9-]/g, "")
    setFormData({ ...formData, subdomain: sanitized })

    const timeoutId = setTimeout(() => {
      handleSubdomainAvailability(sanitized)
    }, 500)

    return () => clearTimeout(timeoutId)
  }

  const handlePlanChange = (newPlan: SubscriptionPlanType) => {
    const recommendedTier: SupportTier =
      newPlan === "ENTERPRISE" ? "TIER_4_ENTERPRISE" : newPlan === "PRO" ? "TIER_3_PROFESSIONAL" : "TIER_2_BASIC"

    setFormData({
      ...formData,
      plan: newPlan,
      supportTier: recommendedTier,
    })

  }

  const toggleModule = (moduleId: string) => {
    // Conference Management cannot be removed
    if (moduleId === "module-cms") {
      return
    }

    if (selectedModules.includes(moduleId)) {
      setSelectedModules(selectedModules.filter((id) => id !== moduleId))
    } else {
      setSelectedModules([...selectedModules, moduleId])
    }
  }

  const toggleAddon = (addonId: string) => {
    if (selectedAddons.includes(addonId)) {
      setSelectedAddons(selectedAddons.filter((id) => id !== addonId))
    } else {
      setSelectedAddons([...selectedAddons, addonId])
    }
  }

  const calculateTotalCost = () => {
    let monthlyTotal = 0

    // Add module costs
    selectedModules.forEach((moduleId) => {
      const module = primaryModules.find((m) => m.id === moduleId)
      if (module) monthlyTotal += module.price
    })

    // Add addon costs
    selectedAddons.forEach((addonId) => {
      const addon = addonModules.find((a) => a.id === addonId)
      if (addon) monthlyTotal += addon.price
    })

    // Add support tier cost
    const supportCost = SUPPORT_TIER_PRICING[formData.supportTier]?.priceValue || 0
    monthlyTotal += supportCost

    // Calculate annual pricing with discount
    if (formData.billingCycle === "ANNUAL") {
      const annualTotal = monthlyTotal * 12 * (1 - ANNUAL_DISCOUNT)
      const annualMonthlyEquivalent = annualTotal / 12
      const savings = monthlyTotal * 12 - annualTotal

      return {
        monthly: monthlyTotal,
        annual: annualTotal,
        annualMonthlyEquivalent,
        savings,
        isAnnual: true,
      }
    }

    return {
      monthly: monthlyTotal,
      annual: monthlyTotal * 12,
      isAnnual: false,
    }
  }

  const getSmartRecommendations = () => {
    const recommendations: { type: "warning" | "info"; message: string }[] = []

    // Expensive support tier + cheap plan
    if (formData.plan === "BASIC" && formData.supportTier === "TIER_4_ENTERPRISE") {
      recommendations.push({
        type: "warning",
        message:
          "Premium Support ($499/mo) is expensive for the Basic plan. Consider upgrading to Enterprise ($999/mo) which includes Premium Support plus unlimited resources.",
      })
    }

    // Trial with annual billing selected somehow
    if (formData.status === "TRIAL" && formData.billingCycle === "ANNUAL") {
      recommendations.push({
        type: "warning",
        message: "Trial organizations cannot use annual billing. Please select monthly billing.",
      })
    }

    // Pro or Enterprise should get Campus Partner
    if (
      (formData.plan === "PRO" || formData.plan === "ENTERPRISE") &&
      !selectedModules.includes("module-campus-partner")
    ) {
      recommendations.push({
        type: "info",
        message: "Campus Partner Program works great with Pro and Enterprise plans for academic institutions.",
      })
    }

    return recommendations
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    console.log("[v0] handleSubmit called")
    console.log("[v0] selectedModules:", selectedModules)
    console.log("[v0] selectedModules.length:", selectedModules.length)
    console.log("[v0] selectedAddons:", selectedAddons)

    if (!formData.organizationName.trim()) {
      setError("Organization name is required")
      return
    }

    if (!formData.subdomain.trim()) {
      setError("Subdomain is required")
      return
    }

    if (subdomainCheck === "taken") {
      setError("Subdomain is already taken")
      return
    }

    if (selectedModules.length === 0) {
      console.log("[v0] ERROR: selectedModules is empty!")
      setError("At least one module must be selected")
      return
    }

    if (formData.createAdmin) {
      if (!formData.adminEmail.trim() || !formData.adminFirstName.trim() || !formData.adminLastName.trim()) {
        setError("Admin account details are required")
        return
      }
    }

    setIsSubmitting(true)
    setError("")

    try {
      const response = await fetch("/api/super-admin/organizations/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          trialDays: Number.parseInt(formData.trialDays),
          selectedModules: selectedModules,
          selectedAddons: selectedAddons,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        const errorMsg = data.details ? `${data.error}: ${data.details}` : data.error || "Failed to create organization"
        throw new Error(errorMsg)
      }

      setSuccess(true)
      setTimeout(() => {
        router.push("/super-admin")
        if (onSuccess) {
          onSuccess()
        }
      }, 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (success) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center space-y-4">
            <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto" />
            <h3 className="text-lg font-semibold">Organization Created Successfully!</h3>
            <p className="text-sm text-muted-foreground">Redirecting to dashboard...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const smartRecommendations = getSmartRecommendations()
  const pricingBreakdown = calculateTotalCost()

  return (
    <div className="space-y-6 max-w-5xl">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {smartRecommendations.map((rec, idx) => (
        <Alert key={idx} variant={rec.type === "warning" ? "default" : "default"}>
          <Info className="h-4 w-4" />
          <AlertTitle>{rec.type === "warning" ? "Recommendation" : "Tip"}</AlertTitle>
          <AlertDescription>{rec.message}</AlertDescription>
        </Alert>
      ))}

      <Button type="button" variant="ghost" onClick={() => router.back()} className="mb-4">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Dashboard
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Organization Details</CardTitle>
          <CardDescription>Basic information about the organization</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="organizationName">Organization Name</Label>
            <Input
              id="organizationName"
              placeholder="ACME Conferences"
              value={formData.organizationName}
              onChange={(e) => setFormData({ ...formData, organizationName: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="subdomain">Subdomain</Label>
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Input
                  id="subdomain"
                  placeholder="acme"
                  value={formData.subdomain}
                  onChange={(e) => handleSubdomainChange(e.target.value)}
                  required
                  minLength={3}
                  pattern="[a-z0-9-]+"
                />
                {subdomainCheck === "checking" && (
                  <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-muted-foreground" />
                )}
                {subdomainCheck === "available" && (
                  <CheckCircle2 className="absolute right-3 top-3 h-4 w-4 text-green-600" />
                )}
                {subdomainCheck === "taken" && <XCircle className="absolute right-3 top-3 h-4 w-4 text-red-600" />}
              </div>
              <div className="flex items-center px-3 bg-muted rounded-md border">
                <span className="text-sm text-muted-foreground">.iferp.ai</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="customDomain">Custom Domain (Optional)</Label>
            <Input
              id="customDomain"
              placeholder="conferences.acme.com"
              value={formData.customDomain}
              onChange={(e) => setFormData({ ...formData, customDomain: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">Leave blank to configure later</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="supportEmail">Support Email</Label>
            <Input
              id="supportEmail"
              type="email"
              placeholder="support@acme.com"
              value={formData.supportEmail}
              onChange={(e) => setFormData({ ...formData, supportEmail: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Internal Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Enterprise client, custom pricing agreed..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Subscription Settings</CardTitle>
          <CardDescription>Configure subscription plan and status</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData({ ...formData, status: value as OrgStatusType })}
              >
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TRIAL">Trial</SelectItem>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="SPONSORED">Sponsored (Free)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="plan">Subscription Plan</Label>
              <Select value={formData.plan} onValueChange={(value) => handlePlanChange(value as SubscriptionPlanType)}>
                <SelectTrigger id="plan">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BASIC">
                    <div className="flex flex-col items-start">
                      <span>Basic - $99/month</span>
                      <span className="text-xs text-muted-foreground">3 conferences/year, 500 submissions, 10GB</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="PRO">
                    <div className="flex flex-col items-start">
                      <span>Professional - $299/month</span>
                      <span className="text-xs text-muted-foreground">10 conferences/year, 2K submissions, 50GB</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="ENTERPRISE">
                    <div className="flex flex-col items-start">
                      <span>Enterprise - $999/month</span>
                      <span className="text-xs text-muted-foreground">Unlimited, API access, dedicated support</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <PlanComparisonModal />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="supportTier">Support Tier</Label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">
                      Support tiers determine response times, available channels (email/phone), and priority levels for
                      tickets.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <Select
              value={formData.supportTier}
              onValueChange={(value) => setFormData({ ...formData, supportTier: value as SupportTier })}
            >
              <SelectTrigger id="supportTier">
                <SelectValue>
                  <div className="flex items-center justify-between w-full">
                    <span>{SUPPORT_TIER_PRICING[formData.supportTier].name}</span>
                    <span className="text-muted-foreground text-sm">
                      {SUPPORT_TIER_PRICING[formData.supportTier].price}
                    </span>
                  </div>
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SUPPORT_TIER_PRICING).map(([tier, details]) => (
                  <SelectItem key={tier} value={tier}>
                    <div className="flex flex-col items-start py-1 gap-0.5">
                      <div className="flex items-center justify-between w-full gap-4">
                        <span className="font-medium">{details.name}</span>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">{details.price}</span>
                      </div>
                      <span className="text-xs text-muted-foreground leading-tight">{details.description}</span>
                      <span className="text-xs text-muted-foreground leading-tight">
                        Response: {details.responseTime}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2 mt-6">
            <Label>Billing Frequency</Label>
            <RadioGroup
              value={formData.billingCycle}
              onValueChange={(value) => setFormData({ ...formData, billingCycle: value as "MONTHLY" | "ANNUAL" })}
              disabled={formData.status === "TRIAL" || formData.status === "SPONSORED"}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="MONTHLY" id="monthly" />
                <Label htmlFor="monthly" className="font-normal cursor-pointer">
                  Monthly - Billed every month
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem
                  value="ANNUAL"
                  id="annual"
                  disabled={formData.status === "TRIAL" || formData.status === "SPONSORED"}
                />
                <Label
                  htmlFor="annual"
                  className={`flex items-center gap-2 font-normal ${formData.status !== "TRIAL" && formData.status !== "SPONSORED" ? "cursor-pointer" : "cursor-not-allowed opacity-50"}`}
                >
                  Annual - Billed once per year
                  {formData.status !== "TRIAL" && formData.status !== "SPONSORED" && (
                    <Badge variant="secondary" className="text-xs">
                      Save {ANNUAL_DISCOUNT * 100}%
                    </Badge>
                  )}
                </Label>
              </div>
            </RadioGroup>
            {(formData.status === "TRIAL" || formData.status === "SPONSORED") && (
              <p className="text-xs text-muted-foreground">Annual billing is only available for Active organizations</p>
            )}
          </div>

          {formData.status === "TRIAL" && (
            <div className="space-y-2">
              <Label htmlFor="trialDays">Trial Duration (Days)</Label>
              <Input
                id="trialDays"
                type="number"
                min="1"
                max="365"
                value={formData.trialDays}
                onChange={(e) => setFormData({ ...formData, trialDays: e.target.value })}
              />
            </div>
          )}

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Demo/Test Organization</Label>
              <p className="text-xs text-muted-foreground">Mark as demo org (not counted in analytics)</p>
            </div>
            <Switch
              checked={formData.isDemoOrg}
              onCheckedChange={(checked) => setFormData({ ...formData, isDemoOrg: checked })}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Module Selection</CardTitle>
          <CardDescription>Choose modules for this organization</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            {primaryModules
              .filter((module) => module.pricingModel === "PRIMARY")
              .map((module) => (
                <ModuleCard
                  key={module.id}
                  module={module}
                  selected={selectedModules.includes(module.id)}
                  onToggle={() => toggleModule(module.id)}
                  disabled={module.id === "module-cms"}
                />
              ))}
          </div>

          <Separator />

          <div>
            <h3 className="text-lg font-semibold mb-2">Optional Add-ons</h3>
            <p className="text-sm text-muted-foreground mb-4">Enhance your subscription with additional capabilities</p>

            <div className="space-y-4">
              {primaryModules
                .filter((module) => module.pricingModel === "ADDON")
                .map((module) => (
                  <ModuleCard
                    key={module.id}
                    module={module}
                    selected={selectedModules.includes(module.id)}
                    onToggle={() => toggleModule(module.id)}
                  />
                ))}

              {addonModules.map((addon) => (
                <ModuleCard
                  key={addon.id}
                  module={addon}
                  selected={selectedAddons.includes(addon.id)}
                  onToggle={() => toggleAddon(addon.id)}
                />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-primary">
        <CardHeader>
          <CardTitle>Pricing Summary</CardTitle>
          <CardDescription>
            {pricingBreakdown.isAnnual
              ? "Total annual cost with discount applied"
              : "Total monthly cost for selected configuration"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Selected Modules */}
          <div>
            <h4 className="font-semibold mb-2">Selected Modules</h4>
            <div className="space-y-2">
              {selectedModules.map((moduleId) => {
                const module = primaryModules.find((m) => m.id === moduleId)
                if (!module) return null

                if (module.pricingModel !== "PRIMARY") return null

                return (
                  <div key={moduleId} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span>{module.name}</span>
                      {moduleId === "module-cms" && <Badge variant="outline">REQUIRED</Badge>}
                    </div>
                    <span className="font-medium">${module.price}/mo</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Add-ons */}
          {(selectedModules.some((id) => {
            const m = primaryModules.find((mod) => mod.id === id)
            return m?.pricingModel === "ADDON"
          }) ||
            selectedAddons.length > 0) && (
            <>
              <Separator />
              <div>
                <h4 className="font-semibold mb-2">Add-ons</h4>
                <div className="space-y-2">
                  {selectedModules.map((moduleId) => {
                    const module = primaryModules.find((m) => m.id === moduleId)
                    if (!module || module.pricingModel !== "ADDON") return null

                    return (
                      <div key={moduleId} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span>{module.name}</span>
                          <Badge variant="secondary">ADDON</Badge>
                        </div>
                        <span className="font-medium">${module.price}/mo</span>
                      </div>
                    )
                  })}

                  {selectedAddons.map((addonId) => {
                    const addon = addonModules.find((a) => a.id === addonId)
                    if (!addon) return null

                    return (
                      <div key={addonId} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span>{addon.name}</span>
                          <Badge variant="secondary">ADDON</Badge>
                        </div>
                        <span className="font-medium">${addon.price}/mo</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          )}

          {/* Support Tier */}
          <Separator />
          <div>
            <h4 className="font-semibold mb-2">Support Tier</h4>
            <div className="flex items-center justify-between text-sm">
              <span>{SUPPORT_TIER_PRICING[formData.supportTier].name}</span>
              <span className="font-medium">
                {formData.supportTier === "TIER_1_SELF_SERVICE"
                  ? "Free"
                  : `$${SUPPORT_TIER_PRICING[formData.supportTier].priceValue}/mo`}
              </span>
            </div>
          </div>

          <Separator />

          {/* Total Calculation */}
          {pricingBreakdown.isAnnual ? (
            <>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Monthly Subtotal</span>
                <span className="font-medium">${pricingBreakdown.monthly.toFixed(2)}/month</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Annual Discount ({ANNUAL_DISCOUNT * 100}%)</span>
                <span className="font-medium text-green-600">-${pricingBreakdown.savings?.toFixed(2)}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold">Total Annual Cost</span>
                <div className="text-right">
                  <div className="text-2xl font-bold">${pricingBreakdown.annual?.toFixed(2)}</div>
                  <div className="text-xs text-muted-foreground">/year</div>
                </div>
              </div>
              <Alert className="bg-green-50 dark:bg-green-950 border-green-200">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertTitle className="text-green-900 dark:text-green-100">Effective Monthly Rate</AlertTitle>
                <AlertDescription className="text-green-800 dark:text-green-200">
                  <div className="flex items-center justify-between">
                    <span>${pricingBreakdown.annualMonthlyEquivalent?.toFixed(2)}/month</span>
                    <span className="text-xs">
                      You save ${pricingBreakdown.savings?.toFixed(2)} per year with annual billing
                    </span>
                  </div>
                </AlertDescription>
              </Alert>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold">Total Monthly</span>
                <div className="text-right">
                  <div className="text-2xl font-bold">${pricingBreakdown.monthly.toFixed(2)}</div>
                  <div className="text-xs text-muted-foreground">/month</div>
                </div>
              </div>
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>Estimated Annual Revenue</span>
                <span>${pricingBreakdown.annual.toFixed(2)}/year</span>
              </div>
            </>
          )}

          {/* Status-specific notes */}
          {formData.status === "TRIAL" && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription className="text-xs">
                Trial organizations are not charged. Billing begins when converted to Active status.
              </AlertDescription>
            </Alert>
          )}
          {formData.status === "SPONSORED" && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription className="text-xs">
                Sponsored organizations receive free access. No billing will occur.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Admin Account</CardTitle>
          <CardDescription>Create an administrator account for this organization</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Create Admin Account</Label>
              <p className="text-xs text-muted-foreground">Set up the first administrator</p>
            </div>
            <Switch
              checked={formData.createAdmin}
              onCheckedChange={(checked) => setFormData({ ...formData, createAdmin: checked })}
            />
          </div>

          {formData.createAdmin && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="adminFirstName">First Name</Label>
                  <Input
                    id="adminFirstName"
                    placeholder="John"
                    value={formData.adminFirstName}
                    onChange={(e) => setFormData({ ...formData, adminFirstName: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="adminLastName">Last Name</Label>
                  <Input
                    id="adminLastName"
                    placeholder="Doe"
                    value={formData.adminLastName}
                    onChange={(e) => setFormData({ ...formData, adminLastName: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="adminEmail">Email Address</Label>
                <Input
                  id="adminEmail"
                  type="email"
                  placeholder="admin@acme.com"
                  value={formData.adminEmail}
                  onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                  required
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Send Invitation Email</Label>
                  <p className="text-xs text-muted-foreground">Email setup instructions to the admin</p>
                </div>
                <Switch
                  checked={formData.sendInvitation}
                  onCheckedChange={(checked) => setFormData({ ...formData, sendInvitation: checked })}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <div className="flex gap-4">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} disabled={isSubmitting || subdomainCheck === "taken"} className="flex-1">
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating Organization...
            </>
          ) : (
            "Create Organization"
          )}
        </Button>
      </div>
    </div>
  )
}
