import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { sendNewsletterBulk } from "@/lib/email-service"
import { getContactsFromSegments } from "@/lib/sync/segment-query-engine"

/**
 * Convert a scheduled time from campaign's timezone to UTC for comparison
 * @param scheduledAt - The stored scheduled_at timestamp (already in UTC from frontend conversion)
 * @param timezone - The timezone string (e.g., 'America/New_York', 'Asia/Kolkata')
 * @returns boolean - true if the campaign should be sent now
 */
function shouldSendCampaign(scheduledAt: string, timezone: string | null): boolean {
  const scheduledTime = new Date(scheduledAt).getTime()
  const now = Date.now()
  const tenMinutesAgo = now - 10 * 60 * 1000

  // The scheduled_at is stored in UTC after proper conversion from the frontend
  // We just need to check if current UTC time is past the scheduled UTC time
  return scheduledTime >= tenMinutesAgo && scheduledTime <= now
}

/**
 * Get current time in a specific timezone for logging
 */
function getCurrentTimeInTimezone(timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      dateStyle: "full",
      timeStyle: "long",
    }).format(new Date())
  } catch {
    return new Date().toISOString()
  }
}

/**
 * Cron job to send scheduled newsletter campaigns
 * Runs every 5 minutes to check for campaigns ready to send
 *
 * For Vercel: Schedule in vercel.json: "0/5 * * * *" (every 5 minutes)
 * For Self-Hosted: Set up system cron - see docs/SELF_HOSTING_CRON.md
 */
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    const upstashSignature = request.headers.get("upstash-signature")

    // Support Vercel cron, external cron with Bearer token, or Upstash QStash
    const isAuthorized =
      (process.env.CRON_SECRET && authHeader === `Bearer ${process.env.CRON_SECRET}`) ||
      (process.env.QSTASH_CURRENT_SIGNING_KEY && upstashSignature) ||
      (!process.env.CRON_SECRET && !process.env.QSTASH_CURRENT_SIGNING_KEY) // No auth configured (dev mode)

    if (!isAuthorized) {
      console.log("[Cron] Unauthorized request attempted")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Demo mode
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      console.log("[Cron] Scheduled campaigns - demo mode, skipping")
      return NextResponse.json({
        success: true,
        message: "Demo mode - no campaigns processed",
        processed: 0,
      })
    }

    const supabase = await createClient()
    const now = new Date().toISOString()

    // Find campaigns scheduled to be sent now or in the past (within 10 min window)
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString()

    const { data: campaigns, error: fetchError } = await supabase
      .from("newsletter_campaigns")
      .select(`
        id,
        organization_id,
        name,
        subject,
        html_content,
        from_name,
        from_email,
        reply_to,
        group_ids,
        segment_ids,
        scheduled_at,
        scheduled_timezone
      `)
      .eq("status", "SCHEDULED")
      .gte("scheduled_at", tenMinutesAgo)
      .lte("scheduled_at", now)
      .order("scheduled_at", { ascending: true })
      .limit(10) // Process max 10 campaigns per run

    if (fetchError) {
      throw fetchError
    }

    if (!campaigns || campaigns.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No scheduled campaigns to send",
        processed: 0,
        checkedAt: now,
      })
    }

    const campaignsToSend = campaigns.filter((campaign) =>
      shouldSendCampaign(campaign.scheduled_at, campaign.scheduled_timezone),
    )

    if (campaignsToSend.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No campaigns ready to send at this time",
        processed: 0,
        checkedAt: now,
        candidatesFound: campaigns.length,
      })
    }

    console.log(`[Cron] Found ${campaignsToSend.length} scheduled campaigns to send`)

    const results = []

    for (const campaign of campaignsToSend) {
      try {
        const timezone = campaign.scheduled_timezone || "UTC"
        console.log(`[Cron] Processing campaign ${campaign.id} (${campaign.name})`)
        console.log(`[Cron] Scheduled for: ${campaign.scheduled_at} (stored as UTC)`)
        console.log(`[Cron] Original timezone: ${timezone}`)
        console.log(`[Cron] Current time in ${timezone}: ${getCurrentTimeInTimezone(timezone)}`)

        // Mark as sending immediately to prevent duplicate sends
        const { error: updateError } = await supabase
          .from("newsletter_campaigns")
          .update({
            status: "SENDING",
            processing_started_at: new Date().toISOString(),
          })
          .eq("id", campaign.id)
          .eq("status", "SCHEDULED")

        if (updateError) {
          console.log(`[Cron] Campaign ${campaign.id} already being processed, skipping`)
          continue
        }

        // Collect recipients
        const recipientMap = new Map<string, { email: string; name?: string }>()

        // Get all unsubscribed emails to exclude them
        const unsubscribedResult = await sql`
          SELECT LOWER(email) as email FROM synced_contacts
          WHERE unsubscribed_at IS NOT NULL AND email IS NOT NULL
        `
        const unsubscribedEmails = new Set(unsubscribedResult.map((r: { email: string }) => r.email))

        // From groups
        const groupIds = campaign.group_ids || []
        for (const groupId of groupIds) {
          const { data: members } = await supabase
            .from("newsletter_group_members")
            .select("email, name")
            .eq("group_id", groupId)

          for (const member of members || []) {
            const lowerEmail = member.email?.toLowerCase()
            if (lowerEmail && !recipientMap.has(lowerEmail) && !unsubscribedEmails.has(lowerEmail)) {
              recipientMap.set(lowerEmail, {
                email: lowerEmail,
                name: member.name,
              })
            }
          }
        }

        // From segments
        const segmentIds = campaign.segment_ids || []
        if (segmentIds.length > 0) {
          const segmentContacts = await getContactsFromSegments(campaign.organization_id, segmentIds)
          for (const contact of segmentContacts) {
            const lowerEmail = contact.email?.toLowerCase()
            if (lowerEmail && !recipientMap.has(lowerEmail) && !unsubscribedEmails.has(lowerEmail)) {
              recipientMap.set(lowerEmail, {
                email: lowerEmail,
                name: contact.name,
              })
            }
          }
        }

        const recipients = Array.from(recipientMap.values())

        if (recipients.length === 0) {
          await supabase
            .from("newsletter_campaigns")
            .update({ status: "FAILED", error_message: "No recipients found" })
            .eq("id", campaign.id)

          results.push({ id: campaign.id, status: "failed", error: "No recipients" })
          continue
        }

        // Create recipient records
        const recipientRecords = recipients.map((r) => ({
          campaign_id: campaign.id,
          email: r.email,
          status: "PENDING",
        }))

        await supabase.from("newsletter_recipients").insert(recipientRecords)

        // Send the campaign
        const sendResult = await sendNewsletterBulk({
          recipients,
          subject: campaign.subject,
          htmlContent: campaign.html_content,
          fromEmail: campaign.from_email,
          fromName: campaign.from_name,
          replyTo: campaign.reply_to,
          campaignId: campaign.id,
          organizationId: campaign.organization_id,
        })

        // Update campaign status
        const finalStatus = sendResult.failed === 0 ? "SENT" : sendResult.sent > 0 ? "PARTIALLY_SENT" : "FAILED"

        await supabase
          .from("newsletter_campaigns")
          .update({
            status: finalStatus,
            sent_at: new Date().toISOString(),
            total_recipients: recipients.length,
            delivered_count: sendResult.sent,
            failed_count: sendResult.failed,
            error_message: sendResult.errors.length > 0 ? sendResult.errors.join("; ") : null,
          })
          .eq("id", campaign.id)

        // Update recipient statuses
        await supabase
          .from("newsletter_recipients")
          .update({ status: "SENT", sent_at: new Date().toISOString() })
          .eq("campaign_id", campaign.id)
          .eq("status", "PENDING")

        results.push({
          id: campaign.id,
          name: campaign.name,
          status: finalStatus.toLowerCase(),
          sent: sendResult.sent,
          failed: sendResult.failed,
          timezone: timezone,
        })

        console.log(`[Cron] Campaign ${campaign.id} (${campaign.name}): ${finalStatus}`)
      } catch (error) {
        console.error(`[Cron] Failed to send campaign ${campaign.id}:`, error)

        await supabase
          .from("newsletter_campaigns")
          .update({
            status: "FAILED",
            error_message: (error as Error).message,
          })
          .eq("id", campaign.id)

        results.push({
          id: campaign.id,
          status: "failed",
          error: (error as Error).message,
        })
      }
    }

    return NextResponse.json({
      success: true,
      message: `Processed ${results.length} scheduled campaigns`,
      processed: results.length,
      results,
      checkedAt: now,
    })
  } catch (error) {
    console.error("[Cron] Scheduled campaigns error:", error)
    return NextResponse.json(
      {
        error: (error as Error).message || "Failed to process scheduled campaigns",
      },
      { status: 500 },
    )
  }
}
