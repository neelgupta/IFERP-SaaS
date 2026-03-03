import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { DEMO_MODE } from "@/lib/db"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      id, // Optional - if provided, update existing draft
      title,
      subject,
      htmlContent,
      fromName,
      fromEmail,
      replyTo,
      preheader,
      groupIds,
      segmentIds,
    } = body

    if (DEMO_MODE) {
      return NextResponse.json({
        campaign: {
          id: id || crypto.randomUUID(),
          title: title || "Untitled Draft",
          subject,
          htmlContent,
          fromName,
          fromEmail,
          replyTo,
          preheader,
          status: "DRAFT",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      })
    }

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, ["ADMIN", "SALES_TEAM"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 })
    }

    const sql = neon(process.env.DATABASE_URL)
    const organizationId = session.organizationId || tenant.id

    let campaign

    if (id) {
      const result = await sql`
        UPDATE newsletter_campaigns 
        SET 
          title = ${title || "Untitled Draft"},
          subject = ${subject || ""},
          html_content = ${htmlContent || ""},
          from_name = ${fromName || "IFERP Team"},
          from_email = ${fromEmail || "noreply@iferp.org"},
          reply_to_email = ${replyTo || null},
          segment_ids = ${segmentIds || []},
          updated_at = NOW()
        WHERE id = ${id}::uuid 
          AND organization_id = ${organizationId}::uuid 
          AND status = 'DRAFT'
        RETURNING *
      `

      if (result.length === 0) {
        return NextResponse.json({ error: "Draft not found or cannot be updated" }, { status: 404 })
      }

      campaign = result[0]

      // Clear existing group links and re-add
      if (groupIds && groupIds.length > 0) {
        await sql`DELETE FROM newsletter_campaign_groups WHERE campaign_id = ${id}::uuid`
      }
    } else {
      const result = await sql`
        INSERT INTO newsletter_campaigns (
          organization_id, title, subject, html_content, from_name, from_email, 
          reply_to_email, segment_ids, status, created_by_id, created_by_name
        ) VALUES (
          ${organizationId}::uuid,
          ${title || "Untitled Draft"},
          ${subject || ""},
          ${htmlContent || ""},
          ${fromName || "IFERP Team"},
          ${fromEmail || "noreply@iferp.org"},
          ${replyTo || null},
          ${segmentIds || []},
          'DRAFT',
          ${session.id}::uuid,
          ${session.firstName ? `${session.firstName} ${session.lastName || ""}`.trim() : session.email}
        )
        RETURNING *
      `

      campaign = result[0]

      // Create stats record
      await sql`
        INSERT INTO newsletter_campaign_stats (campaign_id)
        VALUES (${campaign.id}::uuid)
        ON CONFLICT (campaign_id) DO NOTHING
      `
    }

    if (groupIds && groupIds.length > 0) {
      for (const groupId of groupIds) {
        if (groupId.startsWith("ds-")) {
          // External data source - create or get a newsletter_group for it
          const dataSourceId = groupId.substring(3)

          const existingGroup = await sql`
            SELECT id FROM newsletter_groups 
            WHERE source_id = ${dataSourceId} 
              AND organization_id = ${organizationId}::uuid
            LIMIT 1
          `

          let newsletterGroupId: string

          if (existingGroup.length > 0) {
            newsletterGroupId = existingGroup[0].id
          } else {
            const dataSource = await sql`
              SELECT name, "recordCount" FROM external_data_sources 
              WHERE id = ${dataSourceId}
              LIMIT 1
            `

            if (dataSource.length === 0) {
              console.error(`[v0] Data source not found: ${dataSourceId}`)
              continue
            }

            const newGroup = await sql`
              INSERT INTO newsletter_groups (
                organization_id, name, description, source, source_id, is_active,
                email_count, active_count, bounced_count, unsubscribed_count,
                last_synced_at, sync_status
              ) VALUES (
                ${organizationId}::uuid, 
                ${dataSource[0].name}, 
                'Synced from data source', 
                'SYNC', 
                ${dataSourceId}, 
                true,
                ${dataSource[0].recordCount || 0},
                ${dataSource[0].recordCount || 0},
                0, 0,
                NOW(), 
                'SYNCED'
              )
              RETURNING id
            `
            newsletterGroupId = newGroup[0].id
          }

          await sql`
            INSERT INTO newsletter_campaign_groups (campaign_id, group_id)
            VALUES (${campaign.id}::uuid, ${newsletterGroupId}::uuid)
            ON CONFLICT DO NOTHING
          `
        } else {
          // Regular newsletter_group UUID
          await sql`
            INSERT INTO newsletter_campaign_groups (campaign_id, group_id)
            VALUES (${campaign.id}::uuid, ${groupId}::uuid)
            ON CONFLICT DO NOTHING
          `
        }
      }
    }

    return NextResponse.json({
      campaign: {
        id: campaign.id,
        title: campaign.title,
        subject: campaign.subject,
        htmlContent: campaign.html_content,
        fromName: campaign.from_name,
        fromEmail: campaign.from_email,
        replyTo: campaign.reply_to_email,
        status: campaign.status,
        createdAt: campaign.created_at,
        updatedAt: campaign.updated_at,
      },
    })
  } catch (error) {
    console.error("[v0] Save draft error:", error)
    return NextResponse.json({ error: "Failed to save draft" }, { status: 500 })
  }
}
