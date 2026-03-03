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

    const campaigns = await sql`
      SELECT c.*,
        (SELECT row_to_json(s) FROM newsletter_campaign_stats s WHERE s.campaign_id = c.id LIMIT 1) as stats,
        COALESCE(
          (SELECT json_agg(json_build_object(
            'id', cg.id,
            'campaign_id', cg.campaign_id,
            'group_id', cg.group_id,
            'recipient_count', cg.recipient_count,
            'source_id', ng.source_id
          )) FROM newsletter_campaign_groups cg
          LEFT JOIN newsletter_groups ng ON ng.id = cg.group_id
          WHERE cg.campaign_id = c.id),
          '[]'::json
        ) as groups
      FROM newsletter_campaigns c
      WHERE c.id = ${id}::uuid AND c.organization_id = ${tenant.id}::uuid
      LIMIT 1
    `

    if (!campaigns || campaigns.length === 0) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 })
    }

    const c = campaigns[0]

    const campaign = {
      id: c.id,
      title: c.title,
      subject: c.subject,
      fromEmail: c.from_email,
      fromName: c.from_name,
      replyToEmail: c.reply_to_email,
      htmlContent: c.html_content,
      textContent: c.text_content,
      previewText: c.preview_text,
      status: c.status,
      scheduledAt: c.scheduled_at,
      scheduledTimezone: c.scheduled_timezone,
      sentAt: c.sent_at,
      completedAt: c.completed_at,
      totalRecipients: c.total_recipients,
      totalSent: c.total_sent,
      totalFailed: c.total_failed,
      errorMessage: c.error_message,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
      createdByName: c.created_by_name,
      organizationId: c.organization_id,
      segmentIds: c.segment_ids || [],
      stats: c.stats
        ? {
            id: c.stats.id,
            campaignId: c.stats.campaign_id,
            totalSent: c.stats.total_sent,
            totalDelivered: c.stats.total_delivered,
            totalOpened: c.stats.total_opened,
            totalClicked: c.stats.total_clicked,
            totalBounced: c.stats.total_bounced,
            totalUnsubscribed: c.stats.total_unsubscribed,
            totalSpamReports: c.stats.total_spam_reports,
            totalDropped: c.stats.total_dropped,
            totalDeferred: c.stats.total_deferred,
            uniqueOpens: c.stats.unique_opens,
            uniqueClicks: c.stats.unique_clicks,
            openRate: c.stats.open_rate,
            clickRate: c.stats.click_rate,
            bounceRate: c.stats.bounce_rate,
            deliveryRate: c.stats.delivery_rate,
            unsubscribeRate: c.stats.unsubscribe_rate,
            spamRate: c.stats.spam_rate,
          }
        : null,
      groups: Array.isArray(c.groups)
        ? c.groups.map((g: any) => ({
            id: g.id,
            campaignId: g.campaign_id,
            groupId: g.group_id,
            sourceId: g.source_id || null,
            recipientCount: g.recipient_count,
          }))
        : [],
    }

    return NextResponse.json({ campaign })
  } catch (error) {
    console.error("[v0] Get campaign error:", error)
    return NextResponse.json({ error: "Failed to fetch campaign" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, ["ADMIN", "SALES_TEAM"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 })
    }

    const sql = neon(process.env.DATABASE_URL)
    const { title, subject, htmlContent, fromName, fromEmail, replyTo, groupIds, scheduledAt } = body

    const result = await sql`
      UPDATE newsletter_campaigns SET
        title = COALESCE(${title ?? null}, title),
        subject = COALESCE(${subject ?? null}, subject),
        html_content = COALESCE(${htmlContent ?? null}, html_content),
        from_name = COALESCE(${fromName ?? null}, from_name),
        from_email = COALESCE(${fromEmail ?? null}, from_email),
        reply_to_email = COALESCE(${replyTo ?? null}, reply_to_email),
        scheduled_at = ${scheduledAt ? new Date(scheduledAt).toISOString() : null},
        updated_at = NOW()
      WHERE id = ${id}::uuid AND organization_id = ${tenant.id}::uuid
      RETURNING *
    `

    if (!result || result.length === 0) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 })
    }

    // Update group associations if provided
    if (groupIds && Array.isArray(groupIds)) {
      await sql`DELETE FROM newsletter_campaign_groups WHERE campaign_id = ${id}::uuid`

      for (const groupId of groupIds) {
        const group = await sql`
          SELECT email_count FROM newsletter_groups WHERE id = ${groupId}::uuid
        `
        await sql`
          INSERT INTO newsletter_campaign_groups (campaign_id, group_id, recipient_count)
          VALUES (${id}::uuid, ${groupId}::uuid, ${group[0]?.email_count || 0})
        `
      }
    }

    const c = result[0]
    const campaign = {
      id: c.id,
      title: c.title,
      subject: c.subject,
      fromEmail: c.from_email,
      fromName: c.from_name,
      status: c.status,
      scheduledAt: c.scheduled_at,
      updatedAt: c.updated_at,
    }

    return NextResponse.json({ campaign })
  } catch (error) {
    console.error("[v0] Update campaign error:", error)
    return NextResponse.json({ error: "Failed to update campaign" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

    // Verify campaign exists and belongs to this org
    const campaign = await sql`
      SELECT id, status FROM newsletter_campaigns
      WHERE id = ${id}::uuid AND organization_id = ${tenant.id}::uuid
      LIMIT 1
    `

    if (!campaign || campaign.length === 0) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 })
    }

    // Delete related records that may not have ON DELETE CASCADE
    await sql`DELETE FROM newsletter_events WHERE campaign_id = ${id}::uuid`
    await sql`DELETE FROM newsletter_campaign_stats WHERE campaign_id = ${id}::uuid`
    await sql`DELETE FROM newsletter_campaign_groups WHERE campaign_id = ${id}::uuid`
    await sql`DELETE FROM newsletter_geo_stats WHERE campaign_id = ${id}::uuid`
    await sql`DELETE FROM newsletter_link_clicks WHERE campaign_id = ${id}::uuid`
    await sql`DELETE FROM newsletter_link_stats WHERE campaign_id = ${id}::uuid`
    await sql`DELETE FROM newsletter_device_stats WHERE campaign_id = ${id}::uuid`
    await sql`DELETE FROM newsletter_bounce_details WHERE campaign_id = ${id}::uuid`
    await sql`DELETE FROM newsletter_feedback WHERE campaign_id = ${id}::uuid`
    await sql`DELETE FROM newsletter_campaign_clones WHERE original_campaign_id = ${id}::uuid OR cloned_campaign_id = ${id}::uuid`

    // Delete the campaign itself
    await sql`DELETE FROM newsletter_campaigns WHERE id = ${id}::uuid AND organization_id = ${tenant.id}::uuid`

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Delete campaign error:", error)
    return NextResponse.json({ error: "Failed to delete campaign" }, { status: 500 })
  }
}
