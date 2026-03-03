import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, ["ADMIN", "SALES_TEAM"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const timeRange = searchParams.get("timeRange") || "30d"

    // Calculate date range
    const endDate = new Date()
    let startDate = new Date()
    let previousStartDate = new Date()
    let previousEndDate = new Date()

    switch (timeRange) {
      case "7d":
        startDate.setDate(endDate.getDate() - 7)
        previousEndDate = new Date(startDate)
        previousStartDate.setDate(previousEndDate.getDate() - 7)
        break
      case "30d":
        startDate.setDate(endDate.getDate() - 30)
        previousEndDate = new Date(startDate)
        previousStartDate.setDate(previousEndDate.getDate() - 30)
        break
      case "90d":
        startDate.setDate(endDate.getDate() - 90)
        previousEndDate = new Date(startDate)
        previousStartDate.setDate(previousEndDate.getDate() - 90)
        break
      case "1y":
        startDate.setFullYear(endDate.getFullYear() - 1)
        previousEndDate = new Date(startDate)
        previousStartDate.setFullYear(previousEndDate.getFullYear() - 1)
        break
      case "all":
        startDate = new Date(0)
        previousStartDate = new Date(0)
        previousEndDate = new Date(0)
        break
    }

    const currentPeriodStats = await sql`
      SELECT 
        COUNT(DISTINCT c.id) as total_campaigns,
        COALESCE(SUM(c.total_sent), 0) as total_emails_sent,
        COALESCE(SUM(s.total_delivered), 0) as total_delivered,
        COALESCE(SUM(s.unique_opens), 0) as total_opened,
        COALESCE(SUM(s.unique_clicks), 0) as total_clicked,
        COALESCE(SUM(s.total_bounced), 0) as total_bounced,
        COALESCE(SUM(s.total_unsubscribed), 0) as total_unsubscribed,
        COALESCE(SUM(s.total_spam_reports), 0) as total_spam_reports,
        COALESCE(AVG(s.delivery_rate), 0) as avg_delivery_rate,
        COALESCE(AVG(s.open_rate), 0) as avg_open_rate,
        COALESCE(AVG(s.click_rate), 0) as avg_click_rate,
        COALESCE(AVG(s.bounce_rate), 0) as avg_bounce_rate,
        COALESCE(AVG(s.unsubscribe_rate), 0) as avg_unsubscribe_rate
      FROM newsletter_campaigns c
      LEFT JOIN newsletter_campaign_stats s ON s.campaign_id = c.id
      WHERE c.organization_id = ${tenant.id}::uuid
        AND c.status = 'SENT'
        AND c.sent_at >= ${startDate.toISOString()}::timestamp
        AND c.sent_at <= ${endDate.toISOString()}::timestamp
    `

    const previousPeriodStats = await sql`
      SELECT 
        COALESCE(AVG(s.delivery_rate), 0) as avg_delivery_rate,
        COALESCE(AVG(s.open_rate), 0) as avg_open_rate,
        COALESCE(AVG(s.click_rate), 0) as avg_click_rate
      FROM newsletter_campaigns c
      LEFT JOIN newsletter_campaign_stats s ON s.campaign_id = c.id
      WHERE c.organization_id = ${tenant.id}::uuid
        AND c.status = 'SENT'
        AND c.sent_at >= ${previousStartDate.toISOString()}::timestamp
        AND c.sent_at < ${previousEndDate.toISOString()}::timestamp
    `

    const current = currentPeriodStats[0] || {}
    const previous = previousPeriodStats[0] || {}

    // Calculate trends
    const deliveryRateTrend = Number(current.avg_delivery_rate || 0) - Number(previous.avg_delivery_rate || 0)
    const openRateTrend = Number(current.avg_open_rate || 0) - Number(previous.avg_open_rate || 0)
    const clickRateTrend = Number(current.avg_click_rate || 0) - Number(previous.avg_click_rate || 0)

    const stats = {
      totalCampaigns: Number(current.total_campaigns || 0),
      totalEmailsSent: Number(current.total_emails_sent || 0),
      totalDelivered: Number(current.total_delivered || 0),
      totalOpened: Number(current.total_opened || 0),
      totalClicked: Number(current.total_clicked || 0),
      totalBounced: Number(current.total_bounced || 0),
      totalUnsubscribed: Number(current.total_unsubscribed || 0),
      totalSpamReports: Number(current.total_spam_reports || 0),
      avgDeliveryRate: Number(Number(current.avg_delivery_rate || 0).toFixed(1)),
      avgOpenRate: Number(Number(current.avg_open_rate || 0).toFixed(1)),
      avgClickRate: Number(Number(current.avg_click_rate || 0).toFixed(1)),
      avgBounceRate: Number(Number(current.avg_bounce_rate || 0).toFixed(2)),
      avgUnsubscribeRate: Number(Number(current.avg_unsubscribe_rate || 0).toFixed(2)),
      deliveryRateTrend: Number(deliveryRateTrend.toFixed(1)),
      openRateTrend: Number(openRateTrend.toFixed(1)),
      clickRateTrend: Number(clickRateTrend.toFixed(1)),
    }

    return NextResponse.json({ stats })
  } catch (error) {
    console.error("[v0] Newsletter reports GET error:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch newsletter reports",
        stats: {
          totalCampaigns: 0,
          totalEmailsSent: 0,
          totalDelivered: 0,
          totalOpened: 0,
          totalClicked: 0,
          totalBounced: 0,
          totalUnsubscribed: 0,
          totalSpamReports: 0,
          avgDeliveryRate: 0,
          avgOpenRate: 0,
          avgClickRate: 0,
          avgBounceRate: 0,
          avgUnsubscribeRate: 0,
          deliveryRateTrend: 0,
          openRateTrend: 0,
          clickRateTrend: 0,
        },
      },
      { status: 500 },
    )
  }
}
