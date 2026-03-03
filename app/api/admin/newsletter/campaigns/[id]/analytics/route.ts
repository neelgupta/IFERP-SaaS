import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, ["ADMIN", "SALES_TEAM"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 })
    }

    const sql = neon(process.env.DATABASE_URL)

    // Get campaign basic info (RLS: forced on newsletter_campaigns)
    const campaignResult = await sql`
      SELECT id, title, subject, total_recipients, sent_at, from_email, from_name, status,
             total_sent, total_failed, created_at, scheduled_at
      FROM newsletter_campaigns
      WHERE id = ${id}::uuid AND organization_id = ${tenant.id}::uuid
      LIMIT 1
    `

    if (!campaignResult || campaignResult.length === 0) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 })
    }

    const campaign = campaignResult[0]

    // Get aggregated stats (RLS: enabled on newsletter_campaign_stats)
    let stats: Record<string, any> = {}
    try {
      const statsResult = await sql`
        SELECT s.total_sent, s.total_delivered, s.total_bounced, s.total_dropped, s.total_deferred,
               s.total_opened, s.unique_opens, s.total_clicked, s.unique_clicks,
               s.total_unsubscribed, s.total_spam_reports,
               s.delivery_rate, s.open_rate, s.click_rate, s.bounce_rate, s.unsubscribe_rate, s.spam_rate
        FROM newsletter_campaign_stats s
        JOIN newsletter_campaigns c ON s.campaign_id = c.id
        WHERE s.campaign_id = ${id}::uuid AND c.organization_id = ${tenant.id}::uuid
        LIMIT 1
      `
      stats = statsResult?.[0] || {}
    } catch (e) {
      console.error("[v0] Stats query error:", e)
    }

    // Get performance timeline (RLS: enabled on newsletter_events)
    let timeline: any[] = []
    try {
      const sentAtDate = campaign.sent_at ? new Date(campaign.sent_at) : new Date()
      const timelineSince = new Date(sentAtDate.getTime() - 86400000).toISOString()

      const timelineResult = await sql`
        SELECT
          DATE_TRUNC('hour', event_timestamp) as hour,
          COUNT(CASE WHEN event_type = 'OPENED' THEN 1 END) as opens,
          COUNT(CASE WHEN event_type = 'CLICKED' THEN 1 END) as clicks,
          COUNT(CASE WHEN event_type = 'BOUNCED' THEN 1 END) as bounces,
          COUNT(CASE WHEN event_type = 'UNSUBSCRIBED' THEN 1 END) as unsubscribes
        FROM newsletter_events
        WHERE campaign_id = ${id}::uuid
          AND organization_id = ${tenant.id}::uuid
          AND event_timestamp >= ${timelineSince}::timestamptz
        GROUP BY DATE_TRUNC('hour', event_timestamp)
        ORDER BY hour ASC
      `
      timeline = (timelineResult || []).map((row: any) => ({
        timestamp: new Date(row.hour).toISOString(),
        opens: Number.parseInt(row.opens) || 0,
        clicks: Number.parseInt(row.clicks) || 0,
        bounces: Number.parseInt(row.bounces) || 0,
        unsubscribes: Number.parseInt(row.unsubscribes) || 0,
      }))
    } catch (e) {
      console.error("[v0] Timeline query error:", e)
    }

    // Get link performance (RLS: enabled on newsletter_link_stats)
    let links: any[] = []
    try {
      const linkResult = await sql`
        SELECT ls.url, ls.total_clicks, ls.unique_clicks
        FROM newsletter_link_stats ls
        JOIN newsletter_campaigns c ON ls.campaign_id = c.id
        WHERE ls.campaign_id = ${id}::uuid AND c.organization_id = ${tenant.id}::uuid
        ORDER BY ls.total_clicks DESC
        LIMIT 10
      `
      const totalLinkClicks = linkResult?.reduce(
        (sum: number, row: any) => sum + (Number.parseInt(row.total_clicks) || 0), 0
      ) || 0

      links = (linkResult || []).map((row: any) => ({
        url: row.url,
        clicks: Number.parseInt(row.total_clicks) || 0,
        uniqueClicks: Number.parseInt(row.unique_clicks) || 0,
        percentage: totalLinkClicks > 0 ? ((Number.parseInt(row.total_clicks) || 0) / totalLinkClicks) * 100 : 0,
      }))
    } catch (e) {
      console.error("[v0] Links query error:", e)
    }

    // Get device breakdown (no RLS on newsletter_device_stats, but filter via campaign)
    let devices: any[] = []
    try {
      const deviceResult = await sql`
        SELECT ds.device_type, ds.open_count
        FROM newsletter_device_stats ds
        JOIN newsletter_campaigns c ON ds.campaign_id = c.id
        WHERE ds.campaign_id = ${id}::uuid AND c.organization_id = ${tenant.id}::uuid
      `
      const totalDeviceOpens = deviceResult?.reduce(
        (sum: number, row: any) => sum + (Number.parseInt(row.open_count) || 0), 0
      ) || 1

      devices = (deviceResult || []).map((row: any) => ({
        type: row.device_type || "Unknown",
        opens: Number.parseInt(row.open_count) || 0,
        percentage: ((Number.parseInt(row.open_count) || 0) / totalDeviceOpens) * 100,
      }))
    } catch (e) {
      console.error("[v0] Devices query error:", e)
    }

    // Get email client breakdown (no RLS on newsletter_device_stats)
    let clients: any[] = []
    try {
      const clientResult = await sql`
        SELECT ds.email_client, ds.open_count
        FROM newsletter_device_stats ds
        JOIN newsletter_campaigns c ON ds.campaign_id = c.id
        WHERE ds.campaign_id = ${id}::uuid
          AND c.organization_id = ${tenant.id}::uuid
          AND ds.email_client IS NOT NULL
        ORDER BY ds.open_count DESC
        LIMIT 10
      `
      const totalClientOpens = clientResult?.reduce(
        (sum: number, row: any) => sum + (Number.parseInt(row.open_count) || 0), 0
      ) || 1

      clients = (clientResult || []).map((row: any) => ({
        name: row.email_client || "Unknown",
        opens: Number.parseInt(row.open_count) || 0,
        percentage: ((Number.parseInt(row.open_count) || 0) / totalClientOpens) * 100,
      }))
    } catch (e) {
      console.error("[v0] Clients query error:", e)
    }

    // Get bounce details (no RLS on newsletter_bounce_details)
    let bounces: any[] = []
    try {
      const bounceResult = await sql`
        SELECT bd.bounce_type, bd.bounce_reason, COUNT(*)::int as count
        FROM newsletter_bounce_details bd
        JOIN newsletter_campaigns c ON bd.campaign_id = c.id
        WHERE bd.campaign_id = ${id}::uuid AND c.organization_id = ${tenant.id}::uuid
        GROUP BY bd.bounce_type, bd.bounce_reason
      `
      bounces = (bounceResult || []).map((row: any) => ({
        type: row.bounce_type || "HARD",
        reason: row.bounce_reason || "Unknown",
        count: Number.parseInt(row.count) || 0,
      }))
    } catch (e) {
      console.error("[v0] Bounces query error:", e)
    }

    // Get geographic data (RLS: enabled on newsletter_geo_stats)
    let geo: any[] = []
    try {
      const geoResult = await sql`
        SELECT gs.country, gs.open_count, gs.click_count
        FROM newsletter_geo_stats gs
        JOIN newsletter_campaigns c ON gs.campaign_id = c.id
        WHERE gs.campaign_id = ${id}::uuid AND c.organization_id = ${tenant.id}::uuid
        ORDER BY gs.open_count DESC
        LIMIT 20
      `
      const totalGeoOpens = geoResult?.reduce(
        (sum: number, row: any) => sum + (Number.parseInt(row.open_count) || 0), 0
      ) || 1

      geo = (geoResult || []).map((row: any) => ({
        country: row.country || "Unknown",
        opens: Number.parseInt(row.open_count) || 0,
        clicks: Number.parseInt(row.click_count) || 0,
        percentage: ((Number.parseInt(row.open_count) || 0) / totalGeoOpens) * 100,
      }))
    } catch (e) {
      console.error("[v0] Geo query error:", e)
    }

    // Get engagement segments
    let engagement = { engaged: 0, openedOnly: 0, unengaged: 0 }
    try {
      const totalRecipients = Number.parseInt(campaign.total_recipients) || 0
      const uniqueOpens = Number.parseInt(stats.unique_opens) || 0
      const uniqueClicks = Number.parseInt(stats.unique_clicks) || 0

      engagement = {
        engaged: uniqueClicks,
        openedOnly: Math.max(0, uniqueOpens - uniqueClicks),
        unengaged: Math.max(0, totalRecipients - uniqueOpens),
      }
    } catch (e) {
      console.error("[v0] Engagement calc error:", e)
    }

    return NextResponse.json({
      campaign,
      stats,
      timeline,
      links,
      devices,
      clients,
      bounces,
      geo,
      engagement,
    })
  } catch (error) {
    console.error("[v0] Campaign analytics error:", error)
    return NextResponse.json({ error: "Failed to fetch campaign analytics" }, { status: 500 })
  }
}
