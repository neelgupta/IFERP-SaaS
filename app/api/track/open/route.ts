import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"

// 1x1 transparent GIF pixel (43 bytes)
const TRANSPARENT_GIF = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64"
)

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const campaignId = searchParams.get("cid")
  const email = searchParams.get("email")

  // Always return the pixel, even if params are missing or DB fails
  const pixelResponse = () =>
    new NextResponse(TRANSPARENT_GIF, {
      status: 200,
      headers: {
        "Content-Type": "image/gif",
        "Content-Length": String(TRANSPARENT_GIF.length),
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    })

  if (!campaignId || !email) {
    return pixelResponse()
  }

  try {
    // Check if this is a unique open (first open by this email for this campaign)
    const existing = await sql`
      SELECT id FROM newsletter_email_events
      WHERE campaign_id = ${campaignId}::uuid AND email = ${email} AND event_type = 'open'
      LIMIT 1
    `
    const isUniqueOpen = existing.length === 0

    // Increment open count in newsletter_campaign_stats
    await sql`
      UPDATE newsletter_campaign_stats
      SET total_opened = total_opened + 1,
          unique_opens = unique_opens + ${isUniqueOpen ? 1 : 0},
          last_calculated_at = NOW(),
          updated_at = NOW()
      WHERE campaign_id = ${campaignId}::uuid
    `

    // Also update the campaign's open_count
    await sql`
      UPDATE newsletter_campaigns
      SET open_count = COALESCE(open_count, 0) + 1
      WHERE id = ${campaignId}::uuid
    `

    // Log individual open event for per-recipient tracking
    await sql`
      INSERT INTO newsletter_email_events (campaign_id, email, event_type, created_at)
      VALUES (${campaignId}::uuid, ${email}, 'open', NOW())
    `
  } catch (error) {
    // Silently ignore DB errors -- always return the pixel
    console.error("[track/open] DB error:", error)
  }

  return pixelResponse()
}
