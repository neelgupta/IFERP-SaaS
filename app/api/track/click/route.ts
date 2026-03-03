import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const campaignId = searchParams.get("cid")
  const email = searchParams.get("email")
  const targetUrl = searchParams.get("url")

  // If no target URL, redirect to homepage
  if (!targetUrl) {
    return NextResponse.redirect(new URL("/", request.url))
  }

  // Record the click event asynchronously (don't block the redirect)
  if (campaignId && email) {
    try {
      // Check if this is a unique click (first click by this email for this campaign)
      const existing = await sql`
        SELECT id FROM newsletter_email_events
        WHERE campaign_id = ${campaignId}::uuid AND email = ${email} AND event_type = 'click'
        LIMIT 1
      `
      const isUniqueClick = existing.length === 0

      // Increment click count in newsletter_campaign_stats
      await sql`
        UPDATE newsletter_campaign_stats
        SET total_clicked = total_clicked + 1,
            unique_clicks = unique_clicks + ${isUniqueClick ? 1 : 0},
            last_calculated_at = NOW(),
            updated_at = NOW()
        WHERE campaign_id = ${campaignId}::uuid
      `

      // Also update the campaign's click_count
      await sql`
        UPDATE newsletter_campaigns
        SET click_count = COALESCE(click_count, 0) + 1
        WHERE id = ${campaignId}::uuid
      `

      // Log individual click event
      await sql`
        INSERT INTO newsletter_email_events (campaign_id, email, event_type, url, created_at)
        VALUES (${campaignId}::uuid, ${email}, 'click', ${targetUrl}, NOW())
      `
    } catch (error) {
      // Silently ignore DB errors -- always redirect
      console.error("[track/click] DB error:", error)
    }
  }

  // Redirect to the actual target URL
  return NextResponse.redirect(targetUrl)
}
