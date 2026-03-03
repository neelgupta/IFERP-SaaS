"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import {
  Check,
  X,
  Sparkles,
  Users,
  Calendar,
  FileText,
  GraduationCap,
  Award,
  Globe,
  Building2,
  Zap,
  Crown,
  ArrowRight,
  Star,
} from "lucide-react"

// Types
type CampusPlan = "SPARK" | "RISE" | "EXCEL" | "GLOBAL"
type PricingZone = "ZONE_1" | "ZONE_2" | "ZONE_3"

// Pricing configuration
const REGION_PRICING: Record<PricingZone, Record<CampusPlan, number>> = {
  ZONE_1: { SPARK: 299, RISE: 599, EXCEL: 999, GLOBAL: 1499 },
  ZONE_2: { SPARK: 399, RISE: 799, EXCEL: 1299, GLOBAL: 1999 },
  ZONE_3: { SPARK: 499, RISE: 999, EXCEL: 1499, GLOBAL: 2499 },
}

const ZONE_NAMES: Record<PricingZone, string> = {
  ZONE_1: "Southeast Asia & Africa",
  ZONE_2: "Middle East & North Africa",
  ZONE_3: "Europe, Americas & Others",
}

// Plan metadata
const PLAN_METADATA: Record<
  CampusPlan,
  {
    name: string
    tagline: string
    color: string
    bgColor: string
    borderColor: string
    icon: typeof Zap
  }
> = {
  SPARK: {
    name: "Campus Spark",
    tagline: "Perfect for getting started",
    color: "text-blue-600",
    bgColor: "bg-blue-50",
    borderColor: "border-blue-200",
    icon: Zap,
  },
  RISE: {
    name: "Campus Rise",
    tagline: "For growing institutions",
    color: "text-emerald-600",
    bgColor: "bg-emerald-50",
    borderColor: "border-emerald-200",
    icon: Star,
  },
  EXCEL: {
    name: "Campus Excel",
    tagline: "Advanced features & support",
    color: "text-amber-600",
    bgColor: "bg-amber-50",
    borderColor: "border-amber-200",
    icon: Award,
  },
  GLOBAL: {
    name: "Campus Global",
    tagline: "Enterprise-grade partnership",
    color: "text-purple-600",
    bgColor: "bg-purple-50",
    borderColor: "border-purple-200",
    icon: Crown,
  },
}

// Quantitative benefits
const PLAN_BENEFITS: Record<CampusPlan, Record<string, number>> = {
  SPARK: {
    primeMemberships: 5,
    academicEvents: 1,
    conferenceDiscount: 5,
    ifdpSeats: 10,
    plagiarismChecks: 5,
    resumeBuilderAccounts: 5,
    obeWorkshops: 0,
    scholarships: 0,
    coHostOpportunities: 0,
    paperSubmissions: 3,
  },
  RISE: {
    primeMemberships: 10,
    academicEvents: 2,
    conferenceDiscount: 5,
    ifdpSeats: 25,
    plagiarismChecks: 10,
    resumeBuilderAccounts: 10,
    obeWorkshops: 1,
    scholarships: 1,
    coHostOpportunities: 0,
    paperSubmissions: 5,
  },
  EXCEL: {
    primeMemberships: 20,
    academicEvents: 3,
    conferenceDiscount: 10,
    ifdpSeats: 50,
    plagiarismChecks: 20,
    resumeBuilderAccounts: 20,
    obeWorkshops: 2,
    scholarships: 1,
    coHostOpportunities: 1,
    paperSubmissions: 10,
  },
  GLOBAL: {
    primeMemberships: 30,
    academicEvents: 4,
    conferenceDiscount: 10,
    ifdpSeats: 100,
    plagiarismChecks: 30,
    resumeBuilderAccounts: 30,
    obeWorkshops: 2,
    scholarships: 2,
    coHostOpportunities: 2,
    paperSubmissions: 20,
  },
}

// Feature categories with features
const FEATURE_CATEGORIES = [
  {
    name: "Core Features",
    icon: Building2,
    features: [
      { key: "seedFunding", label: "Seed Funding Access", spark: true, rise: true, excel: true, global: true },
      { key: "docChat", label: "DocChat AI Assistant", spark: true, rise: true, excel: true, global: true },
      { key: "institutionalBadge", label: "Institutional Badge", spark: true, rise: true, excel: true, global: true },
      { key: "mou", label: "Official MOU", spark: true, rise: true, excel: true, global: true },
      {
        key: "aiResumeBuilder",
        label: "AI Resume Builder",
        spark: "Trial",
        rise: "Full",
        excel: "Full",
        global: "Full",
      },
      { key: "enhancedVisibility", label: "Enhanced Visibility", spark: false, rise: true, excel: true, global: true },
      {
        key: "priorityEventReg",
        label: "Priority Event Registration",
        spark: false,
        rise: true,
        excel: true,
        global: true,
      },
      { key: "customBranding", label: "Custom Branding", spark: false, rise: false, excel: true, global: true },
      {
        key: "whiteLabelSolutions",
        label: "White Label Solutions",
        spark: false,
        rise: false,
        excel: false,
        global: true,
      },
    ],
  },
  {
    name: "Support & Account Management",
    icon: Users,
    features: [
      { key: "emailSupport", label: "Email Support", spark: true, rise: true, excel: true, global: true },
      {
        key: "quarterlyMeetings",
        label: "Quarterly Strategy Meetings",
        spark: false,
        rise: true,
        excel: false,
        global: false,
      },
      {
        key: "monthlyMeetings",
        label: "Monthly Strategy Sessions",
        spark: false,
        rise: false,
        excel: true,
        global: true,
      },
      {
        key: "dedicatedManager",
        label: "Dedicated Account Manager",
        spark: false,
        rise: false,
        excel: true,
        global: true,
      },
      {
        key: "prioritySupport",
        label: "Priority Technical Support",
        spark: false,
        rise: false,
        excel: false,
        global: true,
      },
      { key: "customWorkshop", label: "Custom Workshop Request", spark: false, rise: true, excel: true, global: true },
    ],
  },
  {
    name: "Research & Publications",
    icon: FileText,
    features: [
      {
        key: "researchPediaDiscount",
        label: "ResearchPedia Discount",
        spark: "-",
        rise: "5%",
        excel: "10%",
        global: "15%",
      },
      {
        key: "publicationFastTrack",
        label: "Publication Fast Track",
        spark: false,
        rise: false,
        excel: true,
        global: true,
      },
      {
        key: "researchCollabNetwork",
        label: "Research Collaboration Network",
        spark: false,
        rise: false,
        excel: true,
        global: true,
      },
      {
        key: "researchGrantSupport",
        label: "Research Grant Writing Support",
        spark: false,
        rise: false,
        excel: false,
        global: true,
      },
      { key: "patentFiling", label: "Patent Filing Assistance", spark: false, rise: false, excel: false, global: true },
    ],
  },
  {
    name: "Student Benefits",
    icon: GraduationCap,
    features: [
      { key: "courseDiscount", label: "Course Discount", spark: "20%", rise: "25%", excel: "30%", global: "50%" },
      { key: "paperAwards", label: "Paper Awards Eligibility", spark: true, rise: true, excel: true, global: "Elite" },
      { key: "intlWebinars", label: "International Webinars", spark: true, rise: true, excel: true, global: true },
      { key: "careerCounseling", label: "Career Counseling", spark: false, rise: true, excel: true, global: true },
      {
        key: "internships",
        label: "Internship Opportunities",
        spark: false,
        rise: true,
        excel: true,
        global: "Global Network",
      },
      {
        key: "startupIncubation",
        label: "Startup Incubation Support",
        spark: false,
        rise: false,
        excel: true,
        global: true,
      },
      { key: "advancedCerts", label: "Advanced Certifications", spark: false, rise: false, excel: true, global: true },
      {
        key: "entrepreneurshipFund",
        label: "Entrepreneurship Fund",
        spark: false,
        rise: false,
        excel: false,
        global: true,
      },
      { key: "travelGrants", label: "Conference Travel Grants", spark: false, rise: false, excel: false, global: true },
      { key: "alumniNetwork", label: "Alumni Network Access", spark: false, rise: false, excel: false, global: true },
      {
        key: "careerFastTrack",
        label: "Career Fast Track Program",
        spark: false,
        rise: false,
        excel: false,
        global: true,
      },
      { key: "leadershipDev", label: "Leadership Development", spark: false, rise: false, excel: false, global: true },
    ],
  },
  {
    name: "Faculty Benefits",
    icon: Award,
    features: [
      {
        key: "bookChapterDiscount",
        label: "Book Chapter Discount",
        spark: "5%",
        rise: "7%",
        excel: "10%",
        global: "12%",
      },
      {
        key: "authorServicesDiscount",
        label: "Author Services Discount",
        spark: "-",
        rise: "5%",
        excel: "10%",
        global: "15%",
      },
      {
        key: "journalEditor",
        label: "Journal Editor Opportunities",
        spark: false,
        rise: true,
        excel: true,
        global: true,
      },
      {
        key: "conferenceTrackChair",
        label: "Conference Track Chair",
        spark: false,
        rise: false,
        excel: true,
        global: true,
      },
      {
        key: "keynoteSpeaker",
        label: "Keynote Speaker Priority",
        spark: false,
        rise: false,
        excel: false,
        global: true,
      },
      {
        key: "journalChiefEditor",
        label: "Journal Chief Editor",
        spark: false,
        rise: false,
        excel: false,
        global: true,
      },
      {
        key: "globalFacultyExchange",
        label: "Global Faculty Exchange",
        spark: false,
        rise: false,
        excel: false,
        global: true,
      },
    ],
  },
  {
    name: "Recognition & Leadership",
    icon: Globe,
    features: [
      {
        key: "accreditationSupport",
        label: "Accreditation Support",
        spark: false,
        rise: false,
        excel: true,
        global: true,
      },
      {
        key: "globalRecognition",
        label: "Global Recognition Program",
        spark: false,
        rise: false,
        excel: false,
        global: true,
      },
      {
        key: "strategicPartnership",
        label: "Strategic Partnership Development",
        spark: false,
        rise: false,
        excel: false,
        global: true,
      },
      {
        key: "executiveLeadership",
        label: "Executive Leadership Program",
        spark: false,
        rise: false,
        excel: false,
        global: true,
      },
      {
        key: "impactDashboard",
        label: "Impact Reporting Dashboard",
        spark: false,
        rise: false,
        excel: false,
        global: true,
      },
      { key: "annualAward", label: "Annual Excellence Award", spark: false, rise: false, excel: false, global: true },
    ],
  },
]

// Benefit labels for display
const BENEFIT_LABELS: Record<string, { label: string; icon: typeof Users }> = {
  primeMemberships: { label: "Prime Memberships", icon: Users },
  academicEvents: { label: "Academic Events", icon: Calendar },
  conferenceDiscount: { label: "Conference Discount", icon: Award },
  ifdpSeats: { label: "IFDP Seats", icon: GraduationCap },
  plagiarismChecks: { label: "Plagiarism Checks", icon: FileText },
  resumeBuilderAccounts: { label: "Resume Builder Accounts", icon: FileText },
  obeWorkshops: { label: "OBE Workshops", icon: GraduationCap },
  scholarships: { label: "Scholarships", icon: Award },
  coHostOpportunities: { label: "Co-Host Opportunities", icon: Globe },
  paperSubmissions: { label: "Paper Submissions", icon: FileText },
}

interface UpgradeModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentPlan: CampusPlan
  pricingZone: PricingZone
  highlightPlan?: CampusPlan
  onUpgrade?: (plan: CampusPlan) => void
}

export function UpgradeModal({
  open,
  onOpenChange,
  currentPlan,
  pricingZone,
  highlightPlan,
  onUpgrade,
}: UpgradeModalProps) {
  const [activeTab, setActiveTab] = useState<"plans" | "compare" | "benefits">("plans")
  const plans: CampusPlan[] = ["SPARK", "RISE", "EXCEL", "GLOBAL"]
  const currentPlanIndex = plans.indexOf(currentPlan)

  const handleUpgrade = (plan: CampusPlan) => {
    onUpgrade?.(plan)
    onOpenChange(false)
  }

  const renderFeatureValue = (value: boolean | string) => {
    if (value === true) {
      return <Check className="h-4 w-4 text-emerald-600" />
    }
    if (value === false) {
      return <X className="h-4 w-4 text-muted-foreground/40" />
    }
    return <span className="text-sm font-medium">{value}</span>
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl w-[95vw] h-[90vh] max-h-[90vh] p-0 gap-0 overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl">Upgrade Your Partnership</DialogTitle>
              <DialogDescription className="mt-1">
                Choose the plan that best fits your institution's needs
              </DialogDescription>
            </div>
            <div className="text-right">
              <Badge variant="outline" className="mb-1">
                {ZONE_NAMES[pricingZone]}
              </Badge>
              <p className="text-xs text-muted-foreground">Pricing based on your region</p>
            </div>
          </div>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as typeof activeTab)}
          className="flex-1 flex flex-col overflow-hidden"
        >
          <div className="px-6 pt-4 pb-2 border-b bg-background">
            <TabsList className="w-full justify-start h-auto p-1 bg-muted/50">
              <TabsTrigger value="plans" className="data-[state=active]:bg-background">
                Plans & Pricing
              </TabsTrigger>
              <TabsTrigger value="compare" className="data-[state=active]:bg-background">
                Feature Comparison
              </TabsTrigger>
              <TabsTrigger value="benefits" className="data-[state=active]:bg-background">
                Benefit Allocations
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="flex-1 overflow-auto p-6">
            {/* Plans & Pricing Tab */}
            <TabsContent value="plans" className="mt-0 data-[state=inactive]:hidden">
              <div className="grid gap-6" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
                {plans.map((plan, index) => {
                  const metadata = PLAN_METADATA[plan]
                  const price = REGION_PRICING[pricingZone][plan]
                  const isCurrentPlan = plan === currentPlan
                  const isHighlighted = plan === highlightPlan
                  const isUpgrade = index > currentPlanIndex
                  const IconComponent = metadata.icon

                  return (
                    <div
                      key={plan}
                      className={cn(
                        "relative rounded-xl border-2 p-5 transition-all flex flex-col bg-background",
                        isCurrentPlan && "border-primary bg-primary/5",
                        isHighlighted && !isCurrentPlan && "border-amber-400 bg-amber-50 ring-2 ring-amber-200",
                        !isCurrentPlan && !isHighlighted && "border-border hover:border-muted-foreground/30",
                      )}
                    >
                      {isCurrentPlan && <Badge className="absolute -top-2.5 left-4 bg-primary">Current Plan</Badge>}
                      {isHighlighted && !isCurrentPlan && (
                        <Badge className="absolute -top-2.5 left-4 bg-amber-500">Recommended</Badge>
                      )}

                      <div className={cn("inline-flex p-2.5 rounded-lg mb-3 w-fit", metadata.bgColor)}>
                        <IconComponent className={cn("h-6 w-6", metadata.color)} />
                      </div>

                      <h3 className="font-semibold text-lg">{metadata.name}</h3>
                      <p className="text-sm text-muted-foreground mt-1 mb-4">{metadata.tagline}</p>

                      <div className="mb-5">
                        <span className="text-4xl font-bold">${price}</span>
                        <span className="text-muted-foreground text-base">/year</span>
                      </div>

                      <ul className="space-y-2.5 mb-5 text-sm flex-grow">
                        <li className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span>{PLAN_BENEFITS[plan].primeMemberships} Prime Memberships</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span>{PLAN_BENEFITS[plan].ifdpSeats} IFDP Seats</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span>{PLAN_BENEFITS[plan].conferenceDiscount}% Conference Discount</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span>{PLAN_BENEFITS[plan].plagiarismChecks} Plagiarism Checks</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span>{PLAN_BENEFITS[plan].academicEvents} Academic Events</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span>{PLAN_BENEFITS[plan].paperSubmissions} Paper Submissions</span>
                        </li>
                      </ul>

                      <div className="mt-auto">
                        {isCurrentPlan ? (
                          <Button variant="outline" className="w-full bg-transparent" disabled>
                            Current Plan
                          </Button>
                        ) : isUpgrade ? (
                          <Button
                            className={cn("w-full", isHighlighted && "bg-amber-500 hover:bg-amber-600")}
                            onClick={() => handleUpgrade(plan)}
                          >
                            Upgrade to {metadata.name.split(" ")[1]}
                            <ArrowRight className="ml-2 h-4 w-4" />
                          </Button>
                        ) : (
                          <Button variant="ghost" className="w-full" disabled>
                            Downgrade not available
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Contact for custom */}
              <div className="mt-8 p-4 rounded-lg bg-muted/50 text-center">
                <p className="text-sm text-muted-foreground">
                  Need a custom plan for your institution?{" "}
                  <a href="mailto:partners@iferp.org" className="text-primary hover:underline font-medium">
                    Contact our partnership team
                  </a>
                </p>
              </div>
            </TabsContent>

            {/* Feature Comparison Tab */}
            <TabsContent value="compare" className="mt-0 data-[state=inactive]:hidden">
              <div className="space-y-6">
                {FEATURE_CATEGORIES.map((category) => {
                  const CategoryIcon = category.icon
                  return (
                    <div key={category.name} className="rounded-lg border overflow-hidden">
                      <div className="bg-muted/50 px-4 py-3 flex items-center gap-2 border-b">
                        <CategoryIcon className="h-4 w-4 text-muted-foreground" />
                        <h3 className="font-medium">{category.name}</h3>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b bg-muted/30">
                              <th className="text-left py-3 px-4 font-medium text-sm min-w-[250px]">Feature</th>
                              {plans.map((plan) => (
                                <th
                                  key={plan}
                                  className={cn(
                                    "py-3 px-4 font-medium text-sm text-center min-w-[100px]",
                                    plan === currentPlan && "bg-primary/10",
                                  )}
                                >
                                  <span className={PLAN_METADATA[plan].color}>
                                    {plan.charAt(0) + plan.slice(1).toLowerCase()}
                                  </span>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {category.features.map((feature, idx) => (
                              <tr key={feature.key} className={cn(idx % 2 === 0 && "bg-muted/20")}>
                                <td className="py-3 px-4 text-sm">{feature.label}</td>
                                <td className={cn("py-3 px-4 text-center", currentPlan === "SPARK" && "bg-primary/5")}>
                                  {renderFeatureValue(feature.spark)}
                                </td>
                                <td className={cn("py-3 px-4 text-center", currentPlan === "RISE" && "bg-primary/5")}>
                                  {renderFeatureValue(feature.rise)}
                                </td>
                                <td className={cn("py-3 px-4 text-center", currentPlan === "EXCEL" && "bg-primary/5")}>
                                  {renderFeatureValue(feature.excel)}
                                </td>
                                <td className={cn("py-3 px-4 text-center", currentPlan === "GLOBAL" && "bg-primary/5")}>
                                  {renderFeatureValue(feature.global)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )
                })}
              </div>
            </TabsContent>

            {/* Benefit Allocations Tab */}
            <TabsContent value="benefits" className="mt-0 data-[state=inactive]:hidden">
              <div className="rounded-lg border overflow-hidden">
                <div className="bg-muted/50 px-4 py-3 border-b">
                  <h3 className="font-medium">Annual Benefit Allocations</h3>
                  <p className="text-sm text-muted-foreground">Quantitative benefits included with each plan</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b bg-muted/30">
                        <th className="text-left py-3 px-4 font-medium text-sm min-w-[220px]">Benefit</th>
                        {plans.map((plan) => (
                          <th
                            key={plan}
                            className={cn(
                              "py-3 px-4 font-medium text-sm text-center min-w-[120px]",
                              plan === currentPlan && "bg-primary/10",
                            )}
                          >
                            <div className={PLAN_METADATA[plan].color}>
                              {plan.charAt(0) + plan.slice(1).toLowerCase()}
                            </div>
                            <div className="text-xs font-normal text-muted-foreground mt-0.5">
                              ${REGION_PRICING[pricingZone][plan]}/yr
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(BENEFIT_LABELS).map(([key, { label, icon: BenefitIcon }], idx) => (
                        <tr key={key} className={cn(idx % 2 === 0 && "bg-muted/20")}>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <BenefitIcon className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">{label}</span>
                            </div>
                          </td>
                          {plans.map((plan) => {
                            const value = PLAN_BENEFITS[plan][key as keyof typeof PLAN_BENEFITS.SPARK]
                            const isPercentage = key === "conferenceDiscount"
                            return (
                              <td
                                key={plan}
                                className={cn("py-3 px-4 text-center", plan === currentPlan && "bg-primary/5")}
                              >
                                <span
                                  className={cn(
                                    "font-semibold text-base",
                                    value === 0 && "text-muted-foreground/50",
                                    plan === currentPlan && value > 0 && "text-primary",
                                  )}
                                >
                                  {value === 0 ? "-" : isPercentage ? `${value}%` : value}
                                </span>
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Upgrade CTA */}
              <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {plans.slice(currentPlanIndex + 1).map((plan) => {
                  const metadata = PLAN_METADATA[plan]
                  const price = REGION_PRICING[pricingZone][plan]
                  const IconComponent = metadata.icon

                  return (
                    <div key={plan} className={cn("rounded-lg border-2 p-5", metadata.borderColor, metadata.bgColor)}>
                      <div className="flex items-center gap-2 mb-2">
                        <IconComponent className={cn("h-5 w-5", metadata.color)} />
                        <span className={cn("font-semibold", metadata.color)}>{metadata.name}</span>
                      </div>
                      <p className="text-3xl font-bold mb-4">
                        ${price}
                        <span className="text-sm font-normal text-muted-foreground">/year</span>
                      </p>
                      <Button
                        className="w-full"
                        variant={plan === highlightPlan ? "default" : "outline"}
                        onClick={() => handleUpgrade(plan)}
                      >
                        <Sparkles className="mr-2 h-4 w-4" />
                        Upgrade Now
                      </Button>
                    </div>
                  )
                })}
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
