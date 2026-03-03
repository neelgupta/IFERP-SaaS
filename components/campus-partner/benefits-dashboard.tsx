"use client"

import type React from "react"

import { useState } from "react"
import type { CampusPlan, BenefitType, PricingZone } from "@/lib/campus-partner/types"
import {
  Users,
  Calendar,
  Percent,
  GraduationCap,
  FileSearch,
  FileText,
  Presentation,
  Award,
  Handshake,
  Send,
  TrendingUp,
  Lock,
  Check,
  ArrowUpRight,
} from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  useFeatureAccess,
  useBenefitAllocation,
  FEATURE_METADATA,
  BENEFIT_METADATA,
  type BenefitUsage,
} from "@/hooks/use-campus-partner-benefits"
import { UpgradeModal } from "./upgrade-modal"

interface BenefitsDashboardProps {
  plan: CampusPlan
  pricingZone: PricingZone
  benefitUsage: BenefitUsage[]
  userRole: "admin" | "faculty" | "student"
}

const BENEFIT_ICONS: Record<BenefitType, React.ReactNode> = {
  PRIME_MEMBERSHIPS: <Users className="h-5 w-5" />,
  ACADEMIC_EVENTS: <Calendar className="h-5 w-5" />,
  CONFERENCE_DISCOUNTS: <Percent className="h-5 w-5" />,
  IFDP_SEATS: <GraduationCap className="h-5 w-5" />,
  PLAGIARISM_CHECKS: <FileSearch className="h-5 w-5" />,
  RESUME_BUILDER_ACCOUNTS: <FileText className="h-5 w-5" />,
  OBE_WORKSHOPS: <Presentation className="h-5 w-5" />,
  SCHOLARSHIPS: <Award className="h-5 w-5" />,
  CO_HOST_OPPORTUNITIES: <Handshake className="h-5 w-5" />,
  PAPER_SUBMISSIONS: <Send className="h-5 w-5" />,
}

const PLAN_ORDER: CampusPlan[] = ["SPARK", "RISE", "EXCEL", "GLOBAL"]

export function BenefitsDashboard({ plan, pricingZone, benefitUsage, userRole }: BenefitsDashboardProps) {
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const { hasFeature, getFeatureValue } = useFeatureAccess(plan)
  const { getAllocations } = useBenefitAllocation(plan)

  const allocations = getAllocations()

  // Get features by category based on user role
  const getRelevantFeatures = () => {
    const allFeatures = Object.keys(FEATURE_METADATA)

    if (userRole === "faculty") {
      return allFeatures.filter((f) => {
        const meta = FEATURE_METADATA[f]
        return meta.category === "faculty" || meta.category === "research" || meta.category === "core"
      })
    }

    if (userRole === "student") {
      return allFeatures.filter((f) => {
        const meta = FEATURE_METADATA[f]
        return meta.category === "student" || meta.category === "core"
      })
    }

    return allFeatures
  }

  const relevantFeatures = getRelevantFeatures()
  const availableFeatures = relevantFeatures.filter((f) => hasFeature(f))
  const lockedFeatures = relevantFeatures.filter((f) => !hasFeature(f))

  // Group features by category
  const featuresByCategory = relevantFeatures.reduce(
    (acc, feature) => {
      const category = FEATURE_METADATA[feature]?.category || "core"
      if (!acc[category]) acc[category] = []
      acc[category].push(feature)
      return acc
    },
    {} as Record<string, string[]>,
  )

  const categoryLabels: Record<string, string> = {
    core: "Core Features",
    faculty: "Faculty Benefits",
    student: "Student Benefits",
    research: "Research & Development",
    support: "Support & Services",
  }

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="rounded-full bg-green-100 p-3">
              <Check className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{availableFeatures.length}</p>
              <p className="text-sm text-muted-foreground">Features Available</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="rounded-full bg-orange-100 p-3">
              <Lock className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{lockedFeatures.length}</p>
              <p className="text-sm text-muted-foreground">Features Locked</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="rounded-full bg-blue-100 p-3">
              <TrendingUp className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{Object.keys(allocations).length}</p>
              <p className="text-sm text-muted-foreground">Benefit Types</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="benefits" className="space-y-4">
        <TabsList>
          <TabsTrigger value="benefits">Benefit Usage</TabsTrigger>
          <TabsTrigger value="features">Feature Access</TabsTrigger>
          <TabsTrigger value="discounts">My Discounts</TabsTrigger>
        </TabsList>

        {/* Benefits Usage Tab */}
        <TabsContent value="benefits" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {Object.entries(allocations).map(([benefitType, allocated]) => {
              const usage = benefitUsage.find((u) => u.benefitType === benefitType)
              const used = usage?.used || 0
              const remaining = allocated - used
              const percentage = allocated > 0 ? (used / allocated) * 100 : 0
              const metadata = BENEFIT_METADATA[benefitType as BenefitType]
              const icon = BENEFIT_ICONS[benefitType as BenefitType]

              if (allocated === 0) return null

              return (
                <Card key={benefitType}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-muted p-2">{icon}</div>
                        <div>
                          <h4 className="font-medium">{metadata?.name || benefitType}</h4>
                          <p className="text-sm text-muted-foreground">{metadata?.description}</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          {used} of {allocated} {metadata?.unit} used
                        </span>
                        <span className={remaining > 0 ? "text-green-600" : "text-red-600"}>{remaining} remaining</span>
                      </div>
                      <Progress
                        value={percentage}
                        className={
                          percentage >= 90 ? "[&>div]:bg-red-500" : percentage >= 70 ? "[&>div]:bg-orange-500" : ""
                        }
                      />
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {lockedFeatures.length > 0 && (
            <Card className="border-dashed bg-muted/30">
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <h4 className="font-medium">Unlock More Benefits</h4>
                  <p className="text-sm text-muted-foreground">
                    Upgrade your plan to access additional benefits and higher allocations
                  </p>
                </div>
                <Button onClick={() => setShowUpgradeModal(true)}>
                  View Upgrade Options
                  <ArrowUpRight className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Features Tab */}
        <TabsContent value="features" className="space-y-6">
          {Object.entries(featuresByCategory).map(([category, features]) => (
            <div key={category}>
              <h3 className="mb-3 font-semibold">{categoryLabels[category] || category}</h3>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {features.map((feature) => {
                  const isAvailable = hasFeature(feature)
                  const metadata = FEATURE_METADATA[feature]
                  const featureValue = getFeatureValue(feature)

                  return (
                    <Card key={feature} className={!isAvailable ? "border-dashed opacity-60" : ""}>
                      <CardContent className="flex items-start gap-3 p-4">
                        <div className={`rounded-full p-2 ${isAvailable ? "bg-green-100" : "bg-muted"}`}>
                          {isAvailable ? (
                            <Check className="h-4 w-4 text-green-600" />
                          ) : (
                            <Lock className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-medium">{metadata?.name || feature}</h4>
                            {typeof featureValue === "number" && (
                              <Badge variant="secondary" className="text-xs">
                                {featureValue}%
                              </Badge>
                            )}
                            {featureValue === "TRIAL" && (
                              <Badge variant="outline" className="text-xs">
                                Trial
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">{metadata?.description}</p>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          ))}
        </TabsContent>

        {/* Discounts Tab */}
        <TabsContent value="discounts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Your Active Discounts</CardTitle>
              <CardDescription>Discounts automatically applied based on your plan</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {userRole === "student" && (
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div>
                      <h4 className="font-medium">Course Discount</h4>
                      <p className="text-sm text-muted-foreground">Discount on all IFERP courses</p>
                    </div>
                    <Badge className="bg-green-500 text-lg">{getFeatureValue("studentCourseDiscount") || 0}% OFF</Badge>
                  </div>
                )}

                {userRole === "faculty" && (
                  <>
                    <div className="flex items-center justify-between rounded-lg border p-4">
                      <div>
                        <h4 className="font-medium">Book Chapter Discount</h4>
                        <p className="text-sm text-muted-foreground">Discount on book chapter publications</p>
                      </div>
                      <Badge className="bg-green-500 text-lg">
                        {getFeatureValue("facultyBookChapterDiscount") || 0}% OFF
                      </Badge>
                    </div>

                    {hasFeature("facultyAuthorServicesDiscount") && (
                      <div className="flex items-center justify-between rounded-lg border p-4">
                        <div>
                          <h4 className="font-medium">Author Services Discount</h4>
                          <p className="text-sm text-muted-foreground">Discount on author services and editing</p>
                        </div>
                        <Badge className="bg-green-500 text-lg">
                          {getFeatureValue("facultyAuthorServicesDiscount") || 0}% OFF
                        </Badge>
                      </div>
                    )}
                  </>
                )}

                <div className="flex items-center justify-between rounded-lg border p-4">
                  <div>
                    <h4 className="font-medium">Conference Registration Discount</h4>
                    <p className="text-sm text-muted-foreground">Discount on all IFERP conference registrations</p>
                  </div>
                  <Badge className="bg-green-500 text-lg">{allocations.CONFERENCE_DISCOUNTS || 0}% OFF</Badge>
                </div>

                {hasFeature("researchPediaDiscount") && (
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div>
                      <h4 className="font-medium">ResearchPedia Discount</h4>
                      <p className="text-sm text-muted-foreground">Discount on ResearchPedia services</p>
                    </div>
                    <Badge className="bg-green-500 text-lg">{getFeatureValue("researchPediaDiscount") || 0}% OFF</Badge>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <UpgradeModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        currentPlan={plan}
        pricingZone={pricingZone}
      />
    </div>
  )
}
