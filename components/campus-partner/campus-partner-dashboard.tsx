"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Icons } from "@/components/icons"
import Link from "next/link"
import { TrialBanner } from "./trial-banner"
import { SubscriptionCard } from "./subscription-card"
import { BenefitsUsedCard } from "./benefits-used-card"
import { BenefitTracker } from "./benefit-tracker"
import { ActivityFeed } from "./activity-feed"
import { UpcomingEvents } from "./upcoming-events"
import { QuickActionsPanel } from "./quick-actions-panel"
import { NotificationsPanel } from "./notifications-panel"
import { UpgradePromo } from "./upgrade-promo"
import { UpgradeModal } from "./upgrade-modal"

export function CampusPartnerDashboard() {
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)

  const trialData = {
    daysRemaining: 10,
    expiryDate: "February 28, 2025",
  }

  const subscriptionData = {
    plan: "Campus Spark",
    status: "trial" as const,
    daysLeft: 10,
  }

  const stats = [
    {
      title: "Active Faculty",
      value: "24",
      change: "+3 this month",
      icon: Icons.users,
      href: "/campus-partner/faculty",
    },
    {
      title: "Active Students",
      value: "142",
      change: "+8 this month",
      icon: Icons.graduationCap,
      href: "/campus-partner/students",
    },
    {
      title: "Upcoming Events",
      value: "3",
      change: "Next: March 15",
      icon: Icons.calendar,
      href: "/campus-partner/events",
    },
  ]

  const benefits = [
    {
      name: "Prime Memberships",
      claimed: 2,
      total: 5,
      actionLabel: "Invite Now",
      actionHref: "/campus-partner/invitations?type=membership",
    },
    {
      name: "Conference Participation",
      claimed: 1,
      total: 3,
      actionLabel: "Register Now",
      actionHref: "/campus-partner/conferences",
    },
    {
      name: "Faculty Development Programs",
      claimed: 10,
      total: 10,
      actionLabel: "Enroll Faculty",
      actionHref: "/campus-partner/faculty?action=enroll",
    },
    {
      name: "Student Paper Submissions",
      claimed: 3,
      total: 5,
      actionLabel: "Manage Students",
      actionHref: "/campus-partner/students?action=submissions",
    },
  ]

  const activities = [
    {
      id: "1",
      type: "enrollment" as const,
      title: "Faculty Enrollment",
      description: "Dr. Sarah Johnson enrolled in Research Methodology Workshop",
      timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    },
    {
      id: "2",
      type: "registration" as const,
      title: "Conference Registration",
      description: "Registered for International AI Conference 2025",
      timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    },
    {
      id: "3",
      type: "publication" as const,
      title: "Publication Submitted",
      description: "Research paper submitted to IFERP Journal",
      timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    },
    {
      id: "4",
      type: "invitation" as const,
      title: "Membership Invitation",
      description: "Invited 2 faculty members for Prime Membership",
      timestamp: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
    },
  ]

  const events = [
    {
      id: "1",
      title: "International AI Conference 2025",
      date: "2025-03-15",
      endDate: "2025-03-17",
      format: "virtual" as const,
      status: "registration-open" as const,
    },
    {
      id: "2",
      title: "Research Methodology Workshop",
      date: "2025-04-05",
      format: "online" as const,
      status: "upcoming" as const,
    },
    {
      id: "3",
      title: "SDG Innovation Summit",
      date: "2025-05-20",
      endDate: "2025-05-22",
      format: "hybrid" as const,
      status: "early-bird" as const,
    },
  ]

  const quickActions = [
    {
      title: "Invite Faculty Members",
      icon: "userPlus" as const,
      href: "/campus-partner/invitations?type=faculty",
    },
    {
      title: "Invite Students",
      icon: "userPlus" as const,
      href: "/campus-partner/invitations?type=student",
    },
    {
      title: "Register for Conference",
      icon: "calendar" as const,
      href: "/campus-partner/conferences",
    },
    {
      title: "Submit Research Paper",
      icon: "fileText" as const,
      href: "/campus-partner/publications?action=submit",
    },
    {
      title: "Request Partnership",
      icon: "building" as const,
      href: "/campus-partner/settings?action=request-partnership",
    },
  ]

  const notifications = [
    {
      id: "1",
      type: "info" as const,
      message: "New collaboration opportunity available",
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
    },
    {
      id: "2",
      type: "success" as const,
      message: "Conference registration confirmed",
      timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000),
    },
    {
      id: "3",
      type: "warning" as const,
      message: "Upcoming workshop reminder",
      timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    },
  ]

  const partnerData = {
    currentPlan: "SPARK" as const,
    pricingZone: "ZONE_1" as const,
  }

  const handleOpenUpgradeModal = () => {
    setShowUpgradeModal(true)
  }

  return (
    <div className="space-y-6">
      <TrialBanner
        daysRemaining={trialData.daysRemaining}
        expiryDate={trialData.expiryDate}
        onUpgradeClick={handleOpenUpgradeModal}
        onViewPlansClick={handleOpenUpgradeModal}
      />

      <div className="flex items-center gap-3">
        <div className="flex-1">
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome back! Here's your campus partnership overview.</p>
        </div>
        <Badge variant="outline" className="flex items-center gap-1">
          <Icons.globe className="h-3 w-3" />
          Southeast Asia
        </Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <SubscriptionCard
          plan={subscriptionData.plan}
          status={subscriptionData.status}
          daysLeft={subscriptionData.daysLeft}
        />
        <BenefitsUsedCard used={15} total={45} />
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Link key={stat.title} href={stat.href}>
              <Card className="hover:bg-accent transition-colors cursor-pointer h-full">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stat.value}</div>
                  <p className="text-xs text-muted-foreground mt-1">{stat.change}</p>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column - Activity Plan and Activity Feed */}
        <div className="lg:col-span-2 space-y-6">
          <BenefitTracker benefits={benefits} />
          <UpgradePromo onUpgradeClick={handleOpenUpgradeModal} />
          <ActivityFeed activities={activities} />
        </div>

        {/* Right column - Events, Quick Actions, Notifications */}
        <div className="space-y-6">
          <UpcomingEvents events={events} />
          <QuickActionsPanel actions={quickActions} />
          <NotificationsPanel notifications={notifications} />
        </div>
      </div>

      <UpgradeModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        currentPlan={partnerData.currentPlan}
        pricingZone={partnerData.pricingZone}
      />
    </div>
  )
}
