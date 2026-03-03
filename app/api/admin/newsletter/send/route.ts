import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasAnyRole } from "@/lib/auth"
import { sendNewsletterBulk } from "@/lib/email-service"
import { logCampaignSent } from "@/lib/messaging/audit-logger"

interface SendCampaignRequest {
  campaignId?: string
  subject: string
  htmlContent: string
  fromName: string
  fromEmail: string
  replyTo: string
  groupIds: string[]
  segmentIds?: string[]
  title?: string
}

export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasAnyRole(session, ["ADMIN", "SALES_TEAM"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 })
    }

    const sql = neon(process.env.DATABASE_URL)
    const body: SendCampaignRequest = await request.json()
    const { subject, htmlContent, fromName, fromEmail, replyTo, groupIds, segmentIds, title } = body

    // Validate required fields
    if (!subject || !htmlContent || !fromEmail) {
      return NextResponse.json({ error: "Missing required fields (subject, htmlContent, fromEmail)" }, { status: 400 })
    }

    if (!groupIds || groupIds.length === 0) {
      return NextResponse.json({ error: "At least one group must be selected" }, { status: 400 })
    }

    const organizationId = session.organizationId || tenant.id

    const campaignResult = await sql`
      INSERT INTO newsletter_campaigns (
        organization_id, title, subject, from_email, from_name, reply_to_email,
        html_content, status, created_by_id, created_by_name
      ) VALUES (
        ${organizationId}::uuid, 
        ${title || subject}, 
        ${subject}, 
        ${fromEmail}, 
        ${fromName || "Newsletter"}, 
        ${replyTo || fromEmail},
        ${htmlContent}, 
        'SENDING',
        ${session.id}::uuid, 
        ${session.firstName ? `${session.firstName} ${session.lastName || ""}`.trim() : session.email}
      )
      RETURNING *
    `

    const campaign = campaignResult[0]
    const campaignId = campaign.id

    // Create stats record
    await sql`
      INSERT INTO newsletter_campaign_stats (campaign_id)
      VALUES (${campaignId}::uuid)
      ON CONFLICT (campaign_id) DO NOTHING
    `

    for (const groupId of groupIds) {
      if (groupId.startsWith("ds-")) {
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
          VALUES (${campaignId}::uuid, ${newsletterGroupId}::uuid)
          ON CONFLICT DO NOTHING
        `
      } else {
        await sql`
          INSERT INTO newsletter_campaign_groups (campaign_id, group_id)
          VALUES (${campaignId}::uuid, ${groupId}::uuid)
          ON CONFLICT DO NOTHING
        `
      }
    }

    const recipientMap = new Map<string, { email: string; name: string | null }>()

    for (const groupId of groupIds) {
      const actualGroupId = groupId.startsWith("ds-") ? groupId.substring(3) : groupId

      // Extract plan_name values from segmentIds (format: "plan:PlanName")
      const planNames = (segmentIds || [])
        .filter((s: string) => s.startsWith("plan:"))
        .map((s: string) => s.substring(5))

      let contacts
      if (planNames.length > 0) {
        // Filter by selected plan names
        contacts = await sql`
          SELECT DISTINCT email, 
            COALESCE("firstName" || ' ' || "lastName", "firstName", "lastName") as name
          FROM synced_contacts
          WHERE "dataSourceId" = ${actualGroupId}
            AND email IS NOT NULL
            AND email != ''
            AND unsubscribed_at IS NULL
            AND plan_name = ANY(${planNames})
          LIMIT 50000
        `
      } else {
        // No segment filter -- send to all contacts in the group
        contacts = await sql`
          SELECT DISTINCT email, 
            COALESCE("firstName" || ' ' || "lastName", "firstName", "lastName") as name
          FROM synced_contacts
          WHERE "dataSourceId" = ${actualGroupId}
            AND email IS NOT NULL
            AND email != ''
            AND unsubscribed_at IS NULL
          LIMIT 50000
        `
      }

      for (const contact of contacts) {
        if (contact.email && !recipientMap.has(contact.email.toLowerCase())) {
          recipientMap.set(contact.email.toLowerCase(), {
            email: contact.email.toLowerCase(),
            name: contact.name,
          })
        }
      }
    }

    const recipients = Array.from(recipientMap.values())
    const recipientCount = recipients.length

    if (recipientCount === 0) {
      await sql`
        UPDATE newsletter_campaigns
        SET status = 'FAILED', error_message = 'No valid recipients found'
        WHERE id = ${campaignId}::uuid
      `
      return NextResponse.json({ error: "No valid recipients found in selected groups" }, { status: 400 })
    }

    await sql`
      UPDATE newsletter_campaigns
      SET total_recipients = ${recipientCount}, sent_at = NOW()
      WHERE id = ${campaignId}::uuid
    `

    const sendResult = await sendNewsletterBulk({
      recipients: recipients.map((r) => ({ email: r.email, name: r.name || undefined })),
      subject,
      htmlContent,
      fromEmail,
      fromName: fromName || "Newsletter",
      replyTo: replyTo || fromEmail,
      campaignId,
      organizationId,
    })

    const finalStatus = sendResult.failed === 0 ? "SENT" : sendResult.sent > 0 ? "PARTIALLY_SENT" : "FAILED"

    await sql`
      UPDATE newsletter_campaigns
      SET 
        status = ${finalStatus},
        total_sent = ${sendResult.sent},
        total_failed = ${sendResult.failed},
        completed_at = NOW()
      WHERE id = ${campaignId}::uuid
    `

    await sql`
      UPDATE newsletter_campaign_stats
      SET total_sent = ${sendResult.sent}
      WHERE campaign_id = ${campaignId}::uuid
    `

    try {
      await logCampaignSent({
        organizationId,
        userId: session.id,
        userName: session.firstName ? `${session.firstName} ${session.lastName || ""}`.trim() : session.email,
        userRole: session.role,
        campaignId,
        campaignName: title || subject,
        recipientCount: sendResult.sent,
      })
    } catch (auditError) {
      // Don't fail the request if audit logging fails
      console.error("[Newsletter Send] Audit logging failed:", auditError)
    }

    return NextResponse.json({
      success: sendResult.success,
      campaignId,
      status: finalStatus,
      message: `Campaign ${finalStatus.toLowerCase().replace("_", " ")}`,
      recipientCount,
      sent: sendResult.sent,
      failed: sendResult.failed,
      errors: sendResult.errors && sendResult.errors.length > 0 ? sendResult.errors.slice(0, 5) : undefined,
    })
  } catch (error: any) {
    console.error("[Newsletter Send] Error:", error)
    return NextResponse.json({ error: error.message || "Failed to send campaign" }, { status: 500 })
  }
}
