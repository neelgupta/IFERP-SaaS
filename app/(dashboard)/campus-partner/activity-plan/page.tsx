"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Icons } from "@/components/icons"
import { UpgradeModal } from "@/components/campus-partner/upgrade-modal"
import Link from "next/link"
import { cn } from "@/lib/utils"

const benefitConfig = {
  primeMemberships: {
    icon: Icons.users,
    color: "bg-pink-100 text-pink-600",
    title: "Prime Memberships",
    description: "Invite faculty members to become IFERP Prime Members",
    actionLabel: "Invite Faculty",
    actionHref: "/campus-partner/invitations?type=membership",
    requiredPlan: "SPARK",
  },
  conferenceParticipation: {
    icon: Icons.calendar,
    color: "bg-orange-100 text-orange-600",
    title: "Conference Participation",
    description: "Register for international conferences with 5% discounted rates",
    actionLabel: "Browse Conferences",
    actionHref: "/campus-partner/conferences",
    requiredPlan: "SPARK",
  },
  facultyDevelopment: {
    icon: Icons.graduationCap,
    color: "bg-purple-100 text-purple-600",
    title: "Faculty Development Programs",
    description: "10 IFDP seats for professional development workshops",
    actionLabel: "View Programs",
    actionHref: "/campus-partner/faculty?action=enroll",
    requiredPlan: "SPARK",
  },
  researchCourses: {
    icon: Icons.bookOpen,
    color: "bg-gray-100 text-gray-600",
    title: "Research Collaborative Courses",
    description: "Join global research initiatives and collaborative projects",
    actionLabel: "View Courses",
    actionHref: "/campus-partner/courses",
    requiredPlan: "RISE",
  },
  plagiarismChecks: {
    icon: Icons.fileText,
    color: "bg-rose-100 text-rose-600",
    title: "Plagiarism Checks",
    description: "5 plagiarism checks included for faculty submissions",
    actionLabel: "Use Check",
    actionHref: "/campus-partner/publications?action=plagiarism",
    requiredPlan: "SPARK",
  },
  resumeBuilders: {
    icon: Icons.fileEdit,
    color: "bg-teal-100 text-teal-600",
    title: "Student Resume Builders",
    description: "5 AI-powered resume builder accounts for students",
    actionLabel: "Manage Students",
    actionHref: "/campus-partner/our-students?action=resume",
    requiredPlan: "SPARK",
  },
}

const benefitUsage = [
  { key: "primeMemberships", used: 2, total: 5 },
  { key: "conferenceParticipation", used: 1, total: 3 },
  { key: "facultyDevelopment", used: 10, total: 10 },
  { key: "researchCourses", used: 0, total: 0, locked: true },
  { key: "plagiarismChecks", used: 2, total: 5 },
  { key: "resumeBuilders", used: 2, total: 5 },
]

const recentActivities = [
  {
    type: "Faculty Enrollment",
    description: "Dr. Sarah Johnson enrolled in Research Methodology Workshop",
    time: "2 days ago",
    status: "completed",
  },
  {
    type: "Conference Registration",
    description: "Registered for International AI Conference 2025",
    time: "5 days ago",
    status: "completed",
  },
  {
    type: "Publication Submitted",
    description: "Research paper submitted to IFERP Journal",
    time: "1 week ago",
    status: "pending",
  },
  {
    type: "Membership Invitation",
    description: "Invited 2 faculty members for Prime Membership",
    time: "2 weeks ago",
    status: "completed",
  },
]

const currentPlan = "SPARK" as const
const currentPricingZone = "ZONE_1" as const
const planHierarchy = ["SPARK", "RISE", "EXCEL", "GLOBAL"]

function isPlanUnlocked(requiredPlan: string, currentPlan: string) {
  return planHierarchy.indexOf(currentPlan) >= planHierarchy.indexOf(requiredPlan)
}

export default function ActivityPlanPage() {
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [highlightedPlan, setHighlightedPlan] = useState<"SPARK" | "RISE" | "EXCEL" | "GLOBAL" | undefined>(undefined)

  const totalBenefits = benefitUsage.reduce((acc, b) => acc + b.total, 0) || 45
  const benefitsUsed = benefitUsage.reduce((acc, b) => acc + b.used, 0)
  const remaining = totalBenefits - benefitsUsed
  const utilizationRate = Math.round((benefitsUsed / totalBenefits) * 100)

  const openUpgradeModal = (requiredPlan?: "SPARK" | "RISE" | "EXCEL" | "GLOBAL") => {
    setHighlightedPlan(requiredPlan)
    setShowUpgradeModal(true)
  }

  return (
    <div className="space-y-6">
      <UpgradeModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        currentPlan={currentPlan}
        pricingZone={currentPricingZone}
        highlightPlan={highlightedPlan}
      />

      <div>
        <h1 className="text-3xl font-bold tracking-tight">Activity Plan</h1>
        <p className="text-muted-foreground mt-1">Track and manage your partnership benefits and activities</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total Benefits</p>
            <p className="text-3xl font-bold mt-1">{totalBenefits}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Campus {currentPlan.charAt(0) + currentPlan.slice(1).toLowerCase()} tier
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Benefits Used</p>
            <p className="text-3xl font-bold mt-1">{benefitsUsed}</p>
            <Progress value={(benefitsUsed / totalBenefits) * 100} className="mt-2 h-1.5" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Remaining</p>
            <p className="text-3xl font-bold mt-1">{remaining}</p>
            <p className="text-xs text-muted-foreground mt-1">Available to claim</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Utilization Rate</p>
            <p className="text-3xl font-bold mt-1">{utilizationRate}%</p>
            <p className="text-xs text-green-600 mt-1">+8% from last month</p>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4">Your Benefits</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {benefitUsage.map((benefit) => {
            const config = benefitConfig[benefit.key as keyof typeof benefitConfig]
            if (!config) return null

            const IconComponent = config.icon
            const isLocked = !isPlanUnlocked(config.requiredPlan, currentPlan)
            const isMaxed = benefit.used >= benefit.total && benefit.total > 0
            const remainingCount = benefit.total - benefit.used

            if (isLocked) {
              return (
                <Card key={benefit.key} className="relative overflow-hidden">
                  <CardContent className="pt-6 pb-4">
                    <div className="flex items-start justify-between mb-4">
                      <div className={cn("rounded-lg p-2.5", "bg-gray-100")}>
                        <IconComponent className="h-5 w-5 text-gray-400" />
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground text-sm">
                        <Icons.lock className="h-3.5 w-3.5" />
                        <span>Locked</span>
                      </div>
                    </div>

                    <h3 className="font-semibold text-foreground/70">{config.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1">{config.description}</p>

                    <div className="mt-6 p-4 bg-muted/50 rounded-lg flex flex-col items-center justify-center text-center">
                      <Icons.lock className="h-6 w-6 text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">
                        Available in Campus {config.requiredPlan.charAt(0) + config.requiredPlan.slice(1).toLowerCase()}{" "}
                        and above
                      </p>
                    </div>

                    <Button
                      className="w-full mt-4"
                      variant="default"
                      onClick={() => openUpgradeModal(config.requiredPlan as "SPARK" | "RISE" | "EXCEL" | "GLOBAL")}
                    >
                      <Icons.sparkles className="h-4 w-4 mr-2" />
                      Upgrade Plan
                    </Button>
                  </CardContent>
                </Card>
              )
            }

            return (
              <Card key={benefit.key} className="relative">
                <CardContent className="pt-6 pb-4">
                  <div className="flex items-start justify-between mb-4">
                    <div className={cn("rounded-lg p-2.5", config.color)}>
                      <IconComponent className="h-5 w-5" />
                    </div>
                    <Badge variant={isMaxed ? "secondary" : "outline"} className="text-xs">
                      {remainingCount} remaining
                    </Badge>
                  </div>

                  <h3 className="font-semibold">{config.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{config.description}</p>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium">
                        {benefit.used} / {benefit.total}
                      </span>
                    </div>
                    <Progress value={(benefit.used / benefit.total) * 100} className="h-2" />
                  </div>

                  <Button asChild variant="outline" className="w-full mt-4 bg-transparent" disabled={isMaxed}>
                    <Link href={config.actionHref}>
                      {config.actionLabel}
                      <Icons.arrowUpRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      <Card className="bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-amber-100">
                <Icons.sparkles className="h-6 w-6 text-amber-600" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Unlock More Benefits</h3>
                <p className="text-sm text-muted-foreground">
                  Upgrade your plan to access additional features and higher allocations
                </p>
              </div>
            </div>
            <Button onClick={() => openUpgradeModal()} className="bg-amber-600 hover:bg-amber-700">
              View Upgrade Options
              <Icons.arrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4">
            <h2 className="text-xl font-semibold">Recent Activities</h2>
            <p className="text-sm text-muted-foreground">Your latest benefit claims and activities</p>
          </div>

          <div className="space-y-4">
            {recentActivities.map((activity, index) => (
              <div key={index} className="flex items-start gap-3">
                <div
                  className={cn(
                    "mt-0.5 rounded-full p-1",
                    activity.status === "completed" ? "bg-green-100 text-green-600" : "bg-amber-100 text-amber-600",
                  )}
                >
                  {activity.status === "completed" ? (
                    <Icons.check className="h-3.5 w-3.5" />
                  ) : (
                    <Icons.clock className="h-3.5 w-3.5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{activity.type}</p>
                  <p className="text-sm text-muted-foreground">{activity.description}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{activity.time}</p>
                </div>
                <Badge variant={activity.status === "completed" ? "secondary" : "outline"} className="text-xs shrink-0">
                  {activity.status}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
