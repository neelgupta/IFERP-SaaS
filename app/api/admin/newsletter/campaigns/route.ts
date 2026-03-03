import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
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
        (SELECT row_to_json(s) FROM newsletter_campaign_stats s WHERE s.campaign_id = c.id LIMIT 1) as stats
      FROM newsletter_campaigns c
      WHERE c.organization_id = ${tenant.id}::uuid
      ORDER BY c.created_at DESC
      LIMIT 100
    `

    // Transform to camelCase for frontend
    const formattedCampaigns = (campaigns || []).map((c: any) => ({
      id: c.id,
      title: c.title,
      subject: c.subject,
      fromEmail: c.from_email,
      fromName: c.from_name,
      replyToEmail: c.reply_to_email,
      htmlContent: c.html_content,
      textContent: c.text_content,
      status: c.status,
      scheduledAt: c.scheduled_at,
      sentAt: c.sent_at,
      completedAt: c.completed_at,
      totalRecipients: c.total_recipients,
      totalSent: c.total_sent,
      totalFailed: c.total_failed,
      errorMessage: c.error_message,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
      organizationId: c.organization_id,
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
            openRate: c.stats.open_rate,
            clickRate: c.stats.click_rate,
            bounceRate: c.stats.bounce_rate,
          }
        : null,
    }))

    return NextResponse.json({ campaigns: formattedCampaigns })
  } catch (error) {
    console.error("Newsletter campaigns GET error:", error)
    return NextResponse.json({ error: "Failed to fetch campaigns" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, ["ADMIN", "SALES_TEAM"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 })
    }

    const body = await request.json()
    const { title, subject, fromEmail, fromName, replyToEmail, groupIds, htmlContent, textContent, scheduledAt } = body

    if (!title || !subject || !fromEmail) {
      return NextResponse.json({ error: "Missing required fields (title, subject, fromEmail)" }, { status: 400 })
    }

    const sql = neon(process.env.DATABASE_URL)

    // Determine initial status
    const status = scheduledAt ? "SCHEDULED" : "DRAFT"

    const campaignResult = await sql`
      INSERT INTO newsletter_campaigns (
        organization_id, title, subject, from_email, from_name, reply_to_email,
        html_content, text_content, status, scheduled_at, created_by_id, created_by_name
      ) VALUES (
        ${tenant.id}::uuid, ${title}, ${subject}, ${fromEmail}, 
        ${fromName || "Newsletter"}, ${replyToEmail || fromEmail},
        ${htmlContent || ""}, ${textContent || null}, ${status},
        ${scheduledAt || null}, ${session.user.id}::uuid, ${session.user.name || session.user.email}
      )
      RETURNING *
    `

    const campaign = campaignResult[0]

    // Create stats record
    await sql`
      INSERT INTO newsletter_campaign_stats (campaign_id)
      VALUES (${campaign.id}::uuid)
    `

    if (groupIds && groupIds.length > 0) {
      for (const groupId of groupIds) {
        if (groupId.startsWith("ds-")) {
          // This is an external data source - find or create a corresponding newsletter_group
          const dataSourceId = groupId.substring(3)

          // Check if a newsletter_group already exists for this data source
          const existingGroup = await sql`
            SELECT id FROM newsletter_groups 
            WHERE source_id = ${dataSourceId} 
              AND organization_id = ${tenant.id}::uuid
            LIMIT 1
          `

          let newsletterGroupId: string

          if (existingGroup.length > 0) {
            newsletterGroupId = existingGroup[0].id
          } else {
            // Get data source info
            const dataSource = await sql`
              SELECT name, "recordCount" FROM external_data_sources 
              WHERE id = ${dataSourceId}
              LIMIT 1
            `

            if (dataSource.length === 0) {
              continue
            }

            const newGroup = await sql`
              INSERT INTO newsletter_groups (
                organization_id, 
                name, 
                description, 
                source, 
                source_id, 
                is_active,
                email_count, 
                active_count, 
                bounced_count, 
                unsubscribed_count,
                last_synced_at, 
                sync_status
              ) VALUES (
                ${tenant.id}::uuid, 
                ${dataSource[0].name}, 
                'Synced from data source', 
                'SYNC', 
                ${dataSourceId}, 
                true,
                ${dataSource[0].recordCount || 0},
                ${dataSource[0].recordCount || 0},
                0, 
                0,
                NOW(), 
                'SYNCED'
              )
              RETURNING id
            `
            newsletterGroupId = newGroup[0].id
          }

          // Get recipient count from synced_contacts
          const recipientCount = await sql`
            SELECT COUNT(*) as count FROM synced_contacts 
            WHERE "dataSourceId" = ${dataSourceId}
          `

          // Link the newsletter group to the campaign
          await sql`
            INSERT INTO newsletter_campaign_groups (campaign_id, group_id, recipient_count)
            VALUES (${campaign.id}::uuid, ${newsletterGroupId}::uuid, ${recipientCount[0]?.count || 0})
          `
        } else {
          // This is a regular newsletter_group UUID
          const group = await sql`
            SELECT email_count FROM newsletter_groups WHERE id = ${groupId}::uuid
          `

          await sql`
            INSERT INTO newsletter_campaign_groups (campaign_id, group_id, recipient_count)
            VALUES (${campaign.id}::uuid, ${groupId}::uuid, ${group[0]?.email_count || 0})
          `
        }
      }
    }

    return NextResponse.json({
      campaign: {
        id: campaign.id,
        title: campaign.title,
        subject: campaign.subject,
        fromEmail: campaign.from_email,
        fromName: campaign.from_name,
        status: campaign.status,
        scheduledAt: campaign.scheduled_at,
        createdAt: campaign.created_at,
      },
    })
  } catch (error) {
    console.error("Create campaign error:", error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
