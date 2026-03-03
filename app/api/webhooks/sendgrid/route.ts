import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import crypto from "crypto"

// SendGrid Event Types
type SendGridEventType =
  | "processed"
  | "dropped"
  | "delivered"
  | "deferred"
  | "bounce"
  | "open"
  | "click"
  | "spamreport"
  | "unsubscribe"
  | "group_unsubscribe"
  | "group_resubscribe"

interface SendGridEvent {
  email: string
  timestamp: number
  "smtp-id": string
  event: SendGridEventType
  category?: string[]
  sg_event_id: string
  sg_message_id: string
  response?: string
  attempt?: string
  useragent?: string
  ip?: string
  url?: string
  reason?: string
  status?: string
  type?: string
  // Custom arguments passed when sending
  campaign_id?: string
  organization_id?: string
}

// Map SendGrid event types to our database event types
const EVENT_TYPE_MAP: Record<SendGridEventType, string | null> = {
  processed: "SENT",
  delivered: "DELIVERED",
  open: "OPENED",
  click: "CLICKED",
  bounce: "BOUNCED",
  dropped: "DROPPED",
  deferred: "DEFERRED",
  spamreport: "SPAM",
  unsubscribe: "UNSUBSCRIBED",
  group_unsubscribe: "UNSUBSCRIBED",
  group_resubscribe: null, // Ignore resubscribes for now
}

// Hash email for privacy
function hashEmail(email: string): string {
  return crypto.createHash("sha256").update(email.toLowerCase()).digest("hex")
}

// Parse user agent to determine device type
function parseDeviceType(userAgent?: string): string | null {
  if (!userAgent) return null

  const ua = userAgent.toLowerCase()
  if (ua.includes("mobile") || ua.includes("android") || ua.includes("iphone")) {
    return "MOBILE"
  }
  if (ua.includes("tablet") || ua.includes("ipad")) {
    return "TABLET"
  }
  return "DESKTOP"
}

// Parse user agent to determine email client
function parseEmailClient(userAgent?: string): string | null {
  if (!userAgent) return null

  const ua = userAgent.toLowerCase()

  if (ua.includes("gmail")) return "Gmail"
  if (ua.includes("yahoo")) return "Yahoo Mail"
  if (ua.includes("outlook") || ua.includes("microsoft")) return "Outlook"
  if (ua.includes("apple") || ua.includes("iphone") || ua.includes("ipad")) return "Apple Mail"
  if (ua.includes("thunderbird")) return "Thunderbird"

  return "Other"
}

// Verify SendGrid webhook signature
function verifySignature(payload: string, signature: string, timestamp: string, publicKey: string): boolean {
  try {
    // SendGrid uses ECDSA with SHA256
    const timestampPayload = timestamp + payload
    const decodedSignature = Buffer.from(signature, "base64")

    const verify = crypto.createVerify("SHA256")
    verify.update(timestampPayload)

    return verify.verify(publicKey, decodedSignature)
  } catch {
    return false
  }
}

// Hash URL for link stats lookup
function hashUrl(url: string): string {
  return crypto.createHash("sha256").update(url).digest("hex")
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const events: SendGridEvent[] = JSON.parse(body)

    // Optional: Verify webhook signature
    const signature = request.headers.get("X-Twilio-Email-Event-Webhook-Signature")
    const timestamp = request.headers.get("X-Twilio-Email-Event-Webhook-Timestamp")

    if (signature && timestamp && process.env.SENDGRID_WEBHOOK_PUBLIC_KEY) {
      const isValid = verifySignature(body, signature, timestamp, process.env.SENDGRID_WEBHOOK_PUBLIC_KEY)

      if (!isValid) {
        console.error("[SendGrid Webhook] Invalid signature")
        return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
      }
    }

    if (!process.env.DATABASE_URL) {
      console.error("[SendGrid Webhook] Database not configured")
      return NextResponse.json({ error: "Database not configured" }, { status: 500 })
    }

    const sql = neon(process.env.DATABASE_URL)

    // Group events by campaign for efficient stat updates
    const campaignStats: Record<
      string,
      {
        sent: number
        delivered: number
        opened: number
        clicked: number
        bounced: number
        dropped: number
        deferred: number
        spam: number
        unsubscribed: number
        uniqueOpens: Set<string>
        uniqueClicks: Set<string>
      }
    > = {}

    // Track link clicks per campaign
    const linkClicks: Record<string, Record<string, { total: number; unique: Set<string> }>> = {}

    // Process each event
    let processedCount = 0

    for (const event of events) {
      const mappedType = EVENT_TYPE_MAP[event.event]

      // Skip events we don't track
      if (!mappedType) continue

      const emailHash = hashEmail(event.email)
      const deviceType = parseDeviceType(event.useragent)
      const emailClient = parseEmailClient(event.useragent)
      const campaignId = event.campaign_id
      const organizationId = event.organization_id || "default-org-id"

      // Insert event into database
      try {
        await sql`
          INSERT INTO newsletter_events (
            id, organization_id, campaign_id, event_type, email_hash,
            url_clicked, bounce_type, bounce_reason, user_agent,
            ip_address, device_type, email_client, sg_event_id, sg_message_id, event_timestamp
          ) VALUES (
            uuid_generate_v4(),
            ${organizationId},
            ${campaignId || null},
            ${mappedType},
            ${emailHash},
            ${event.url || null},
            ${event.event === "bounce" ? (event.status === "5.0.0" ? "HARD" : "SOFT") : null},
            ${event.reason || null},
            ${event.useragent || null},
            ${event.ip || null},
            ${deviceType},
            ${emailClient},
            ${event.sg_event_id},
            ${event.sg_message_id},
            ${new Date(event.timestamp * 1000).toISOString()}
          )
          ON CONFLICT (sg_event_id) DO NOTHING
        `
        processedCount++
      } catch (err) {
        console.error("[SendGrid Webhook] Failed to insert event:", err)
      }

      // Track stats for campaign
      if (campaignId) {
        if (!campaignStats[campaignId]) {
          campaignStats[campaignId] = {
            sent: 0,
            delivered: 0,
            opened: 0,
            clicked: 0,
            bounced: 0,
            dropped: 0,
            deferred: 0,
            spam: 0,
            unsubscribed: 0,
            uniqueOpens: new Set(),
            uniqueClicks: new Set(),
          }
        }

        const stats = campaignStats[campaignId]

        switch (mappedType) {
          case "SENT":
            stats.sent++
            break
          case "DELIVERED":
            stats.delivered++
            break
          case "OPENED":
            stats.opened++
            stats.uniqueOpens.add(emailHash)
            break
          case "CLICKED":
            stats.clicked++
            stats.uniqueClicks.add(emailHash)
            // Track link clicks
            if (event.url) {
              if (!linkClicks[campaignId]) {
                linkClicks[campaignId] = {}
              }
              const urlHash = hashUrl(event.url)
              if (!linkClicks[campaignId][event.url]) {
                linkClicks[campaignId][event.url] = { total: 0, unique: new Set() }
              }
              linkClicks[campaignId][event.url].total++
              linkClicks[campaignId][event.url].unique.add(emailHash)
            }
            break
          case "BOUNCED":
            stats.bounced++
            break
          case "DROPPED":
            stats.dropped++
            break
          case "DEFERRED":
            stats.deferred++
            break
          case "SPAM":
            stats.spam++
            break
          case "UNSUBSCRIBED":
            stats.unsubscribed++
            break
        }
      }
    }

    // Update campaign stats in database
    for (const [campaignId, stats] of Object.entries(campaignStats)) {
      try {
        // Upsert campaign stats
        await sql`
          INSERT INTO newsletter_campaign_stats (
            id, campaign_id,
            total_sent, total_delivered, total_bounced, total_dropped, total_deferred,
            total_opened, unique_opens, total_clicked, unique_clicks,
            total_unsubscribed, total_spam_reports, last_calculated_at
          ) VALUES (
            uuid_generate_v4(),
            ${campaignId}::uuid,
            ${stats.sent}, ${stats.delivered}, ${stats.bounced}, ${stats.dropped}, ${stats.deferred},
            ${stats.opened}, ${stats.uniqueOpens.size}, ${stats.clicked}, ${stats.uniqueClicks.size},
            ${stats.unsubscribed}, ${stats.spam}, NOW()
          )
          ON CONFLICT (campaign_id) DO UPDATE SET
            total_sent = newsletter_campaign_stats.total_sent + ${stats.sent},
            total_delivered = newsletter_campaign_stats.total_delivered + ${stats.delivered},
            total_bounced = newsletter_campaign_stats.total_bounced + ${stats.bounced},
            total_dropped = newsletter_campaign_stats.total_dropped + ${stats.dropped},
            total_deferred = newsletter_campaign_stats.total_deferred + ${stats.deferred},
            total_opened = newsletter_campaign_stats.total_opened + ${stats.opened},
            unique_opens = newsletter_campaign_stats.unique_opens + ${stats.uniqueOpens.size},
            total_clicked = newsletter_campaign_stats.total_clicked + ${stats.clicked},
            unique_clicks = newsletter_campaign_stats.unique_clicks + ${stats.uniqueClicks.size},
            total_unsubscribed = newsletter_campaign_stats.total_unsubscribed + ${stats.unsubscribed},
            total_spam_reports = newsletter_campaign_stats.total_spam_reports + ${stats.spam},
            last_calculated_at = NOW(),
            updated_at = NOW()
        `

        // Update rates
        await sql`
          UPDATE newsletter_campaign_stats SET
            delivery_rate = CASE WHEN total_sent > 0 THEN (total_delivered::decimal / total_sent * 100) ELSE 0 END,
            open_rate = CASE WHEN total_delivered > 0 THEN (unique_opens::decimal / total_delivered * 100) ELSE 0 END,
            click_rate = CASE WHEN total_delivered > 0 THEN (unique_clicks::decimal / total_delivered * 100) ELSE 0 END,
            bounce_rate = CASE WHEN total_sent > 0 THEN (total_bounced::decimal / total_sent * 100) ELSE 0 END,
            unsubscribe_rate = CASE WHEN total_delivered > 0 THEN (total_unsubscribed::decimal / total_delivered * 100) ELSE 0 END,
            spam_rate = CASE WHEN total_delivered > 0 THEN (total_spam_reports::decimal / total_delivered * 100) ELSE 0 END
          WHERE campaign_id = ${campaignId}::uuid
        `
      } catch (err) {
        console.error(`[SendGrid Webhook] Failed to update stats for campaign ${campaignId}:`, err)
      }
    }

    // Update link stats
    for (const [campaignId, links] of Object.entries(linkClicks)) {
      for (const [url, clicks] of Object.entries(links)) {
        const urlHash = hashUrl(url)
        try {
          await sql`
            INSERT INTO newsletter_link_stats (
              id, campaign_id, url, url_hash, total_clicks, unique_clicks, first_clicked_at, last_clicked_at
            ) VALUES (
              uuid_generate_v4(),
              ${campaignId}::uuid,
              ${url},
              ${urlHash},
              ${clicks.total},
              ${clicks.unique.size},
              NOW(),
              NOW()
            )
            ON CONFLICT (campaign_id, url_hash) DO UPDATE SET
              total_clicks = newsletter_link_stats.total_clicks + ${clicks.total},
              unique_clicks = newsletter_link_stats.unique_clicks + ${clicks.unique.size},
              last_clicked_at = NOW()
          `
        } catch (err) {
          console.error(`[SendGrid Webhook] Failed to update link stats:`, err)
        }
      }
    }

    console.log(`[SendGrid Webhook] Processed ${processedCount} events`)

    return NextResponse.json({
      success: true,
      processed: processedCount,
    })
  } catch (error) {
    console.error("[SendGrid Webhook] Error processing events:", error)
    return NextResponse.json({ error: "Failed to process webhook events" }, { status: 500 })
  }
}

// SendGrid may send GET requests to verify the endpoint
export async function GET() {
  return NextResponse.json({ status: "ok", service: "sendgrid-newsletter-webhook" })
}
