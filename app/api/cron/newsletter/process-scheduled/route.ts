import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

/**
 * Cron Job: Process Scheduled Newsletter Campaigns
 *
 * This endpoint should be called by a cron job (e.g., Vercel Cron) every minute
 * to check for campaigns that are due to be sent.
 *
 * Configure in vercel.json:
 * {
 *   "crons": [{
 *     "path": "/api/cron/newsletter/process-scheduled",
 *     "schedule": "* * * * *"
 *   }]
 * }
 */

export async function GET(request: NextRequest) {
  try {
    // Verify cron authorization
    const authHeader = request.headers.get("authorization")
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      // In development, allow without auth
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 })
    }

    const sql = neon(process.env.DATABASE_URL)

    // Find campaigns that are scheduled and due to be sent
    const scheduledCampaigns = await sql`
      SELECT c.*, 
             oes."sendgridApiKey",
             oes."sendgridFromEmail",
             oes."sendgridFromName",
             oes."sendgridReplyTo",
             oes."currentDailySent",
             oes."dailySendLimit"
      FROM newsletter_campaigns c
      JOIN organization_email_settings oes ON oes."organizationId" = c.organization_id::text
      WHERE c.status = 'SCHEDULED'
        AND c.scheduled_at <= NOW()
        AND oes."sendgridApiKey" IS NOT NULL
      ORDER BY c.scheduled_at ASC
      LIMIT 5
    `

    if (!scheduledCampaigns || scheduledCampaigns.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No scheduled campaigns to process",
        processed: 0,
      })
    }

    const results: Array<{
      campaignId: string
      title: string
      status: "sent" | "failed"
      sent?: number
      failed?: number
      error?: string
    }> = []

    // Process each scheduled campaign
    for (const campaign of scheduledCampaigns) {
      try {
        // Call the send API internally
        const sendUrl = new URL(
          `/api/admin/newsletter/campaigns/${campaign.id}/send`,
          process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
        )

        // We need to bypass auth for cron jobs - use internal token
        const internalResponse = await fetch(sendUrl.toString(), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Cron-Secret": process.env.CRON_SECRET || "",
            "X-Organization-Id": campaign.organization_id,
          },
        })

        if (!internalResponse.ok) {
          const errorData = await internalResponse.json().catch(() => ({}))
          throw new Error(errorData.error || `Failed with status ${internalResponse.status}`)
        }

        const result = await internalResponse.json()

        results.push({
          campaignId: campaign.id,
          title: campaign.title,
          status: "sent",
          sent: result.sent,
          failed: result.failed,
        })

        console.log(`[Cron] Newsletter campaign ${campaign.id} processed: ${result.sent} sent, ${result.failed} failed`)
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error"

        // Mark campaign as failed
        await sql`
          UPDATE newsletter_campaigns
          SET status = 'FAILED',
              error_message = ${errorMessage},
              updated_at = NOW()
          WHERE id = ${campaign.id}
        `

        results.push({
          campaignId: campaign.id,
          title: campaign.title,
          status: "failed",
          error: errorMessage,
        })

        console.error(`[Cron] Newsletter campaign ${campaign.id} failed:`, error)
      }
    }

    return NextResponse.json({
      success: true,
      message: `Processed ${results.length} scheduled campaign(s)`,
      processed: results.length,
      results,
    })
  } catch (error) {
    console.error("[Cron] Process scheduled campaigns error:", error)
    return NextResponse.json(
      {
        error: "Failed to process scheduled campaigns",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

// Also support POST for manual triggering
export async function POST(request: NextRequest) {
  return GET(request)
}
