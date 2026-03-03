"use client"

import React, { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import dynamic from "next/dynamic"
import { Loader2, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useRole } from "@/lib/contexts/role-context"
import { PerformanceTimeline } from "./components/performance-timeline"
import { LinkPerformance } from "./components/link-performance"
import { DeviceAndClient } from "./components/device-and-client"
import { BounceAnalysis } from "./components/bounce-analysis"
import { EngagementSegments } from "./components/engagement-segments"
import { GeographicPerformance } from "./components/geographic-performance"
import { CampaignActions } from "./components/campaign-actions"
import { RecipientManagement } from "./components/recipient-management"

const NewCampaignPage = dynamic(() => import("../new/page"), {
  loading: () => (
    <div className="flex items-center justify-center min-h-[400px]">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
    </div>
  ),
})

interface AnalyticsData {
  campaign: {
    id: string
    title: string
    subject: string
    total_recipients: number
    sent_at: string
    from_email: string
    from_name: string
  }
  stats: {
    total_sent: number
    total_delivered: number
    total_bounced: number
    total_opened: number
    unique_opens: number
    total_clicked: number
    unique_clicks: number
    total_unsubscribed: number
    total_spam_reports: number
    delivery_rate: number
    open_rate: number
    click_rate: number
    bounce_rate: number
    unsubscribe_rate: number
    spam_rate: number
  }
  timeline: Array<{
    timestamp: string
    opens: number
    clicks: number
    bounces: number
    unsubscribes: number
  }>
  links: Array<{
    url: string
    clicks: number
    uniqueClicks: number
    percentage: number
  }>
  devices: Array<{
    type: string
    opens: number
    percentage: number
  }>
  clients: Array<{
    name: string
    opens: number
    percentage: number
  }>
  bounces: Array<{
    type: "HARD" | "SOFT"
    reason: string
    count: number
  }>
  geo: Array<{
    country: string
    opens: number
    clicks: number
    percentage: number
  }>
  engagement: {
    engaged: number
    openedOnly: number
    unengaged: number
  }
}

export default function CampaignReportPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = React.use(params)
  const campaignId = resolvedParams.id
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()
  const [isLoading, setIsLoading] = useState(true)
  const [data, setData] = useState<AnalyticsData | null>(null)

  useEffect(() => {
    if (!userRoles.includes("ADMIN") && !userRoles.includes("SALES_TEAM")) {
      router.push("/dashboard")
      return
    }

    const fetchAnalytics = async () => {
      try {
        const response = await fetch(`/api/admin/newsletter/campaigns/${campaignId}/analytics`)
        if (!response.ok) {
          throw new Error("Failed to fetch analytics")
        }
        const analyticsData = await response.json()
        if (analyticsData.error) {
          throw new Error(analyticsData.error)
        }
        setData(analyticsData)
      } catch (error) {
        console.error("[v0] Failed to fetch campaign analytics:", error)
        setData(null)
      } finally {
        setIsLoading(false)
      }
    }

    if (campaignId !== "new") {
      fetchAnalytics()
    }
  }, [userRoles, router, campaignId])

  if (campaignId === "new") {
    return <NewCampaignPage />
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="p-6">
        <Button onClick={() => router.back()} variant="ghost" className="mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <p>Failed to load campaign data</p>
      </div>
    )
  }

  const campaign = data.campaign ?? {} as any
  const stats = data.stats ?? {} as any
  const s = (val: any, fallback = 0) => val ?? fallback

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Button onClick={() => router.back()} variant="ghost" className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-3xl font-bold">{campaign.title || "Untitled Campaign"}</h1>
          <p className="text-muted-foreground mt-2">{campaign.subject || ""}</p>
        </div>
        <CampaignActions campaignId={campaign.id || campaignId} campaignTitle={campaign.title || ""} stats={stats} />
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm font-medium text-muted-foreground">Delivered</div>
            <div className="text-2xl font-bold text-green-600">{s(stats.delivery_rate)}%</div>
            <div className="text-xs text-muted-foreground">{s(stats.total_delivered).toLocaleString()} emails</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm font-medium text-muted-foreground">Opened</div>
            <div className="text-2xl font-bold text-blue-600">{s(stats.open_rate)}%</div>
            <div className="text-xs text-muted-foreground">{s(stats.unique_opens).toLocaleString()} unique opens</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm font-medium text-muted-foreground">Clicked</div>
            <div className="text-2xl font-bold text-purple-600">{s(stats.click_rate)}%</div>
            <div className="text-xs text-muted-foreground">
              {s(stats.unique_clicks).toLocaleString()} unique clicks
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm font-medium text-muted-foreground">Bounced</div>
            <div className="text-2xl font-bold text-orange-600">{s(stats.bounce_rate)}%</div>
            <div className="text-xs text-muted-foreground">{s(stats.total_bounced)} bounced</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm font-medium text-muted-foreground">Unsubscribed</div>
            <div className="text-2xl font-bold text-pink-600">{s(stats.unsubscribe_rate)}%</div>
            <div className="text-xs text-muted-foreground">{s(stats.total_unsubscribed)} unsubscribed</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm font-medium text-muted-foreground">Spam Reports</div>
            <div className="text-2xl font-bold text-red-600">{s(stats.spam_rate)}%</div>
            <div className="text-xs text-muted-foreground">{s(stats.total_spam_reports)} marked as spam</div>
          </CardContent>
        </Card>
      </div>

      {/* Campaign Details */}
      <Card>
        <CardHeader>
          <CardTitle>Campaign Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm font-medium">Sent</p>
              <p className="text-sm text-muted-foreground">
                {campaign.sent_at ? new Date(campaign.sent_at).toLocaleString() : "Not sent yet"}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium">Recipients</p>
              <p className="text-sm text-muted-foreground">{s(campaign.total_recipients).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm font-medium">From</p>
              <p className="text-sm text-muted-foreground">
                {campaign.from_name || "N/A"} &lt;{campaign.from_email || "N/A"}&gt;
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Analytics Components */}
      <PerformanceTimeline data={data.timeline || []} />
      <LinkPerformance links={data.links || []} />
      <DeviceAndClient devices={data.devices || []} clients={data.clients || []} />
      <BounceAnalysis bounces={data.bounces || []} />
      <EngagementSegments engagement={data.engagement || { engaged: 0, openedOnly: 0, unengaged: 0 }} />
      <GeographicPerformance geo={data.geo || []} />

      {/* Recipient Management */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecipientManagement campaignId={campaign.id || campaignId} stats={stats} />
      </div>
    </div>
  )
}
