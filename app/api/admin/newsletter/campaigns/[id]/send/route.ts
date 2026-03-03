import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { decrypt } from "@/lib/encryption"
import { checkRateLimit } from "@/lib/rate-limit"

interface Recipient {
  email: string
  firstName?: string
  lastName?: string
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: campaignId } = await params

  try {
    const cronSecret = request.headers.get("X-Cron-Secret")
    const cronOrgId = request.headers.get("X-Organization-Id")
    const isCronJob = cronSecret === process.env.CRON_SECRET && cronOrgId

    let tenantId: string
    let userId: string | null = null
    let userName: string | null = null

    if (isCronJob) {
      // Cron job - use organization ID from header
      tenantId = cronOrgId
      userId = "system"
      userName = "Scheduled Send"
    } else {
      // Regular request - use session
      const { session, tenant } = await getSessionAndTenant(request)

      if (!session || !tenant || !hasRole(session, ["ADMIN", "SALES_TEAM"])) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }

      // Rate limiting - 5 sends per minute (skip for cron jobs)
      const rateLimitKey = `newsletter_send:${tenant.id}`
      const rateLimit = await checkRateLimit(rateLimitKey, { maxRequests: 5, windowMs: 60000 })
      if (!rateLimit.allowed) {
        return NextResponse.json(
          { error: "Rate limit exceeded. Please wait before sending another campaign." },
          { status: 429 },
        )
      }

      tenantId = tenant.id
      userId = session.user.id
      userName = session.user.name || session.user.email
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 })
    }

    const sql = neon(process.env.DATABASE_URL)

    // Get campaign details
    const campaignResult = await sql`
      SELECT * FROM newsletter_campaigns 
      WHERE id = ${campaignId} AND organization_id = ${tenantId}::uuid
    `

    if (!campaignResult || campaignResult.length === 0) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 })
    }

    const campaign = campaignResult[0]

    // Check campaign status
    if (campaign.status === "SENT" || campaign.status === "SENDING") {
      return NextResponse.json({ error: "Campaign has already been sent or is currently sending" }, { status: 400 })
    }

    // Get organization email settings (for SendGrid API key)
    const settingsResult = await sql`
      SELECT * FROM organization_email_settings 
      WHERE "organizationId" = ${tenantId}
    `

    const settings = settingsResult?.[0]

    if (!settings?.sendgridApiKey) {
      return NextResponse.json(
        {
          error: "SendGrid is not configured. Please add your SendGrid API key in Newsletter Settings.",
        },
        { status: 400 },
      )
    }

    // Decrypt the API key
    let apiKey: string
    try {
      apiKey = decrypt(settings.sendgridApiKey)
    } catch (error) {
      return NextResponse.json({ error: "Failed to decrypt SendGrid API key" }, { status: 500 })
    }

    // Get campaign groups and their recipients
    const groupsResult = await sql`
      SELECT g.id, g.name, g.source, g."sourceId"
      FROM newsletter_campaign_groups cg
      JOIN newsletter_groups g ON g.id = cg.group_id
      WHERE cg.campaign_id = ${campaignId}::uuid
    `

    if (!groupsResult || groupsResult.length === 0) {
      return NextResponse.json({ error: "No contact groups selected for this campaign" }, { status: 400 })
    }

    // Collect all recipients from groups
    const recipientMap = new Map<string, Recipient>()

    for (const group of groupsResult) {
      if (group.source === "SYNC" && group.sourceId) {
        // Get contacts from synced data source
        const contacts = await sql`
          SELECT email, "firstName", "lastName" FROM synced_contacts
          WHERE "dataSourceId" = ${group.sourceId} 
            AND "organizationId" = ${tenantId}::uuid
            AND status = 'ACTIVE'
            AND email IS NOT NULL
        `
        for (const contact of contacts) {
          if (contact.email && !recipientMap.has(contact.email.toLowerCase())) {
            recipientMap.set(contact.email.toLowerCase(), {
              email: contact.email.toLowerCase(),
              firstName: contact.firstName,
              lastName: contact.lastName,
            })
          }
        }
      } else {
        // Get contacts from manual newsletter groups (newsletter_recipients table)
        const contacts = await sql`
          SELECT email, name FROM newsletter_recipients
          WHERE "groupId" = ${group.id}
            AND status = 'ACTIVE'
            AND email IS NOT NULL
        `
        for (const contact of contacts) {
          if (contact.email && !recipientMap.has(contact.email.toLowerCase())) {
            const nameParts = (contact.name || "").split(" ")
            recipientMap.set(contact.email.toLowerCase(), {
              email: contact.email.toLowerCase(),
              firstName: nameParts[0] || undefined,
              lastName: nameParts.slice(1).join(" ") || undefined,
            })
          }
        }
      }
    }

    const recipients = Array.from(recipientMap.values())

    if (recipients.length === 0) {
      return NextResponse.json({ error: "No valid recipients found in selected groups" }, { status: 400 })
    }

    // Check daily send limit
    const dailySent = settings.currentDailySent || 0
    const dailyLimit = settings.dailySendLimit || 10000

    if (dailySent + recipients.length > dailyLimit) {
      return NextResponse.json(
        {
          error: `Daily send limit exceeded. Limit: ${dailyLimit}, Already sent: ${dailySent}, Trying to send: ${recipients.length}`,
        },
        { status: 400 },
      )
    }

    // Update campaign status to SENDING
    await sql`
      UPDATE newsletter_campaigns
      SET status = 'SENDING', 
          total_recipients = ${recipients.length},
          sent_at = NOW()
      WHERE id = ${campaignId}::uuid
    `

    // Send emails via SendGrid
    const sgMail = (await import("@sendgrid/mail")).default
    sgMail.setApiKey(apiKey)

    let sent = 0
    let failed = 0
    const errors: string[] = []
    const batchSize = 1000

    for (let i = 0; i < recipients.length; i += batchSize) {
      const batch = recipients.slice(i, i + batchSize)

      const messages = batch.map((recipient) => {
        // Personalize content
        let personalizedHtml = campaign.html_content || ""
        personalizedHtml = personalizedHtml
          .replace(/{{email}}/g, recipient.email)
          .replace(/{{first_name}}/g, recipient.firstName || "")
          .replace(/{{last_name}}/g, recipient.lastName || "")
          .replace(/{{name}}/g, `${recipient.firstName || ""} ${recipient.lastName || ""}`.trim() || "Subscriber")

        // Add unsubscribe link
        const unsubscribeUrl = `${process.env.NEXT_PUBLIC_APP_URL}/unsubscribe?email=${encodeURIComponent(recipient.email)}&campaign=${campaignId}`
        personalizedHtml = personalizedHtml.replace(/{{unsubscribe_url}}/g, unsubscribeUrl)

        // Add tracking pixel
        const trackingPixelUrl = `${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/sendgrid/pixel?c=${campaignId}&e=${encodeURIComponent(recipient.email)}`
        personalizedHtml += `<img src="${trackingPixelUrl}" width="1" height="1" style="display:none;" alt="" />`

        return {
          to: recipient.email,
          from: {
            email: campaign.from_email || settings.sendgridFromEmail,
            name: campaign.from_name || settings.sendgridFromName || "Newsletter",
          },
          replyTo: campaign.reply_to_email || settings.sendgridReplyTo || campaign.from_email,
          subject: campaign.subject,
          html: personalizedHtml,
          text: campaign.text_content || personalizedHtml.replace(/<[^>]*>/g, ""),
          trackingSettings: {
            clickTracking: { enable: true, enableText: false },
            openTracking: { enable: true },
          },
          customArgs: {
            campaign_id: campaignId,
            organization_id: tenantId,
          },
        }
      })

      try {
        // SendGrid allows sending to multiple recipients
        await sgMail.send(messages)
        sent += batch.length
      } catch (error: any) {
        failed += batch.length
        const errorMsg = error.response?.body?.errors?.[0]?.message || error.message
        errors.push(`Batch ${Math.floor(i / batchSize) + 1}: ${errorMsg}`)
        console.error(`[Newsletter Send] Batch error:`, error)
      }
    }

    // Determine final status
    const finalStatus = failed === 0 ? "SENT" : sent > 0 ? "PARTIALLY_SENT" : "FAILED"

    // Update campaign with final status
    await sql`
      UPDATE newsletter_campaigns
      SET status = ${finalStatus},
          total_sent = ${sent},
          total_failed = ${failed},
          completed_at = NOW(),
          error_message = ${errors.length > 0 ? errors.join("; ") : null}
      WHERE id = ${campaignId}::uuid
    `

    // Update daily sent count
    await sql`
      UPDATE organization_email_settings
      SET "currentDailySent" = "currentDailySent" + ${sent}
      WHERE "organizationId" = ${tenantId}
    `

    // Create/update campaign stats
    await sql`
      INSERT INTO newsletter_campaign_stats (campaign_id, total_sent, total_delivered)
      VALUES (${campaignId}::uuid, ${sent}, ${sent})
      ON CONFLICT (campaign_id) 
      DO UPDATE SET 
        total_sent = ${sent},
        total_delivered = ${sent},
        updated_at = NOW()
    `

    // Log the send action
    if (userId) {
      await sql`
        INSERT INTO "MessagingAuditLog" (
          "organizationId", action, "resourceType", "resourceId",
          "userId", "userName", details, severity
        ) VALUES (
          ${tenantId}, 'NEWSLETTER_SENT', 'CAMPAIGN', ${campaignId},
          ${userId}, ${userName}, 
          ${JSON.stringify({ sent, failed, recipients: recipients.length, scheduledSend: isCronJob })},
          'INFO'
        )
      `
    }

    return NextResponse.json({
      success: true,
      campaignId,
      status: finalStatus,
      message: `Campaign ${finalStatus.toLowerCase().replace("_", " ")}`,
      sent,
      failed,
      totalRecipients: recipients.length,
      errors: errors.length > 0 ? errors : undefined,
    })
  } catch (error) {
    console.error("[Newsletter Send] Error:", error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to send campaign",
      },
      { status: 500 },
    )
  }
}
