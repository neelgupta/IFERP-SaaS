import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

// This endpoint should be called by a cron job every minute
// Configure in vercel.json: { "crons": [{ "path": "/api/cron/newsletter-scheduler", "schedule": "* * * * *" }] }

export async function GET(request: NextRequest) {
  // Verify cron secret to prevent unauthorized access
  const authHeader = request.headers.get("authorization")
  const cronSecret = process.env.CRON_SECRET

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 })
  }

  try {
    const sql = neon(process.env.DATABASE_URL)

    // Find scheduled campaigns that are due to be sent
    const scheduledCampaigns = await sql`
      SELECT c.*, o.id as org_id
      FROM newsletter_campaigns c
      JOIN "Organization" o ON o.id::text = c.organization_id::text
      WHERE c.status = 'SCHEDULED'
        AND c.scheduled_at <= NOW()
        AND c.scheduled_at >= NOW() - INTERVAL '1 hour'
      LIMIT 5
    `

    if (scheduledCampaigns.length === 0) {
      return NextResponse.json({ message: "No campaigns to send", processed: 0 })
    }

    const results: { campaignId: string; status: string; error?: string }[] = []

    for (const campaign of scheduledCampaigns) {
      try {
        // Call the send API internally
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
        const response = await fetch(`${baseUrl}/api/admin/newsletter/campaigns/${campaign.id}/send`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Cron-Auth": cronSecret || "internal",
            // Pass organization context
            "X-Organization-Id": campaign.organization_id,
          },
        })

        if (response.ok) {
          const result = await response.json()
          results.push({
            campaignId: campaign.id,
            status: "sent",
            ...result,
          })
        } else {
          const error = await response.json()
          results.push({
            campaignId: campaign.id,
            status: "failed",
            error: error.error || "Unknown error",
          })

          // Update campaign status to failed
          await sql`
            UPDATE newsletter_campaigns
            SET status = 'FAILED',
                error_message = ${error.error || "Scheduled send failed"}
            WHERE id = ${campaign.id}
          `
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error"
        results.push({
          campaignId: campaign.id,
          status: "error",
          error: errorMessage,
        })

        await sql`
          UPDATE newsletter_campaigns
          SET status = 'FAILED',
              error_message = ${errorMessage}
          WHERE id = ${campaign.id}
        `
      }
    }

    // Also reset daily send counts if needed (at midnight UTC)
    const now = new Date()
    if (now.getUTCHours() === 0 && now.getUTCMinutes() < 5) {
      await sql`
        UPDATE organization_email_settings
        SET "currentDailySent" = 0,
            "lastResetAt" = NOW()
        WHERE "lastResetAt" < NOW() - INTERVAL '23 hours'
      `
    }

    return NextResponse.json({
      message: "Cron job completed",
      processed: results.length,
      results,
    })
  } catch (error) {
    console.error("[Newsletter Scheduler] Error:", error)
    return NextResponse.json({ error: "Cron job failed" }, { status: 500 })
  }
}
