import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import crypto from "crypto"

function hashEmail(email: string): string {
  return crypto.createHash("sha256").update(email.toLowerCase().trim()).digest("hex")
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@")
  if (!local || !domain) return "***@***"
  const masked = local.length <= 2 ? local[0] + "***" : local[0] + "***" + local[local.length - 1]
  return `${masked}@${domain}`
}

async function getBrandName(sql: ReturnType<typeof neon>, email: string): Promise<string> {
  try {
    const result = await sql`
      SELECT o."brandName"
      FROM organizations o
      JOIN synced_contacts sc ON sc."organizationId" = o.id
      WHERE LOWER(sc.email) = LOWER(${email})
      LIMIT 1
    `
    return result[0]?.brandName || "IFERP"
  } catch {
    return "IFERP"
  }
}

/**
 * GET /api/admin/newsletter/unsubscribe?email=xxx&campaign=yyy
 * Shows a simple confirmation page -- does NOT unsubscribe yet.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const email = searchParams.get("email")
  const campaign = searchParams.get("campaign") || ""

  if (!email) {
    return new NextResponse(
      renderPage("Invalid Link", "IFERP", `
        <div class="icon icon-warn"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg></div>
        <h2>Invalid Unsubscribe Link</h2>
        <p class="desc">This unsubscribe link appears to be invalid or expired.</p>
      `),
      { status: 400, headers: { "Content-Type": "text/html" } }
    )
  }

  if (!process.env.DATABASE_URL) {
    return new NextResponse(
      renderPage("Error", "IFERP", `<h2>Service Unavailable</h2><p class="desc">Please try again later.</p>`),
      { status: 500, headers: { "Content-Type": "text/html" } }
    )
  }

  try {
    const sql = neon(process.env.DATABASE_URL)
    const brandName = await getBrandName(sql, email)

    // Check if already unsubscribed
    const existing = await sql`
      SELECT unsubscribed_at FROM synced_contacts
      WHERE LOWER(email) = LOWER(${email}) AND unsubscribed_at IS NOT NULL
      LIMIT 1
    `

    if (existing.length > 0) {
      return new NextResponse(
        renderPage("Already Unsubscribed", brandName, `
          <div class="icon icon-warn"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg></div>
          <h2>Already Unsubscribed</h2>
          <p class="desc">The email <strong>${maskEmail(email)}</strong> is already unsubscribed from our mailing list.</p>
          <p class="desc" style="margin-bottom:8px;">Changed your mind?</p>
          <form method="POST" action="/api/admin/newsletter/unsubscribe">
            <input type="hidden" name="action" value="resubscribe" />
            <input type="hidden" name="email" value="${email}" />
            <button type="submit" class="btn btn-primary">Re-subscribe</button>
          </form>
        `),
        { headers: { "Content-Type": "text/html" } }
      )
    }

    // Show simple confirmation page with Yes/No
    return new NextResponse(
      renderPage("Unsubscribe", brandName, `
        <h2>Do you want to unsubscribe?</h2>
        <p class="desc">You will stop receiving newsletter emails from <strong>${brandName}</strong>.</p>
        <div class="email-badge">${maskEmail(email)}</div>

        <div class="btn-row">
          <form method="POST" action="/api/admin/newsletter/unsubscribe">
            <input type="hidden" name="action" value="unsubscribe" />
            <input type="hidden" name="email" value="${email}" />
            <input type="hidden" name="campaign" value="${campaign}" />
            <button type="submit" class="btn btn-danger">Yes, Unsubscribe</button>
          </form>
          <form method="POST" action="/api/admin/newsletter/unsubscribe">
            <input type="hidden" name="action" value="keep" />
            <input type="hidden" name="email" value="${email}" />
            <button type="submit" class="btn btn-secondary">No, Keep Me Subscribed</button>
          </form>
        </div>
      `),
      { headers: { "Content-Type": "text/html" } }
    )
  } catch (error) {
    console.error("[Unsubscribe] Error:", error)
    return new NextResponse(
      renderPage("Error", "IFERP", `<h2>Something went wrong</h2><p class="desc">Please try again later.</p>`),
      { status: 500, headers: { "Content-Type": "text/html" } }
    )
  }
}

/**
 * POST /api/admin/newsletter/unsubscribe
 * Processes actual unsubscribe, resubscribe, or keep-subscribed actions.
 */
export async function POST(request: NextRequest) {
  if (!process.env.DATABASE_URL) {
    return new NextResponse(
      renderPage("Error", "IFERP", `<h2>Service Unavailable</h2><p class="desc">Please try again later.</p>`),
      { status: 500, headers: { "Content-Type": "text/html" } }
    )
  }

  const sql = neon(process.env.DATABASE_URL)
  let formData: FormData

  try {
    formData = await request.formData()
  } catch {
    return new NextResponse(
      renderPage("Error", "IFERP", `<h2>Invalid Request</h2><p class="desc">Please try clicking the unsubscribe link in your email again.</p>`),
      { status: 400, headers: { "Content-Type": "text/html" } }
    )
  }

  const action = formData.get("action") as string
  const email = formData.get("email") as string

  if (!email) {
    return new NextResponse(
      renderPage("Error", "IFERP", `<h2>Missing Information</h2><p class="desc">No email address provided. Please try clicking the unsubscribe link in your email again.</p>`),
      { status: 400, headers: { "Content-Type": "text/html" } }
    )
  }

  const brandName = await getBrandName(sql, email)

  try {
    // ---- KEEP SUBSCRIBED ----
    if (action === "keep") {
      return new NextResponse(
        renderPage("Staying Subscribed", brandName, `
          <div class="icon icon-success"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg></div>
          <h2>You're Still Subscribed!</h2>
          <p class="desc">Great! You will continue receiving newsletter emails from <strong>${brandName}</strong>.</p>
          <p class="note">You can close this window now.</p>
        `),
        { headers: { "Content-Type": "text/html" } }
      )
    }

    // ---- RE-SUBSCRIBE ----
    if (action === "resubscribe") {
      await sql`
        UPDATE synced_contacts
        SET unsubscribed_at = NULL, "updatedAt" = NOW()
        WHERE LOWER(email) = LOWER(${email})
      `

      return new NextResponse(
        renderPage("Re-subscribed", brandName, `
          <div class="icon icon-success"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg></div>
          <h2>Welcome Back!</h2>
          <p class="desc">The email <strong>${maskEmail(email)}</strong> has been re-subscribed. You will start receiving newsletter emails from <strong>${brandName}</strong> again.</p>
        `),
        { headers: { "Content-Type": "text/html" } }
      )
    }

    // ---- UNSUBSCRIBE ----
    const campaign = formData.get("campaign") as string || ""
    const emailHash = hashEmail(email)

    // Step 1: Mark contact as unsubscribed
    const updated = await sql`
      UPDATE synced_contacts
      SET unsubscribed_at = NOW(), "updatedAt" = NOW()
      WHERE LOWER(email) = LOWER(${email})
        AND unsubscribed_at IS NULL
      RETURNING id
    `

    // Step 2: Log unsubscribe reason
    const contactOrg = await sql`
      SELECT "organizationId" FROM synced_contacts
      WHERE LOWER(email) = LOWER(${email}) LIMIT 1
    `
    const orgId = contactOrg.length > 0 ? contactOrg[0].organizationId : null
    const validCampaignId = campaign && campaign !== "undefined" && campaign !== "" ? campaign : null

    try {
      await sql`
        INSERT INTO newsletter_unsubscribe_reasons (
          id, organization_id, campaign_id, subscriber_email_hash,
          reason_category, reason, feedback, unsubscribed_at, created_at
        ) VALUES (
          gen_random_uuid(),
          ${orgId}::uuid,
          ${validCampaignId}::uuid,
          ${emailHash},
          'USER_INITIATED',
          'User clicked unsubscribe link',
          null,
          NOW(),
          NOW()
        )
      `
    } catch (logError) {
      console.error("[Unsubscribe] Failed to log reason:", logError)
    }

    // Step 3: Increment campaign unsubscribe count
    if (validCampaignId) {
      try {
        await sql`
          UPDATE newsletter_campaigns
          SET unsubscribed_count = COALESCE(unsubscribed_count, 0) + 1
          WHERE id = ${validCampaignId}::uuid
        `
      } catch (countError) {
        console.error("[Unsubscribe] Failed to increment campaign count:", countError)
      }
    }

    const didUnsubscribe = updated.length > 0

    return new NextResponse(
      renderPage("Unsubscribed", brandName, `
        <div class="icon icon-success"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg></div>
        <h2>You've Been Unsubscribed</h2>
        <p class="desc">${didUnsubscribe
          ? `The email <strong>${maskEmail(email)}</strong> has been removed from our mailing list. You will no longer receive newsletter emails from <strong>${brandName}</strong>.`
          : `The email <strong>${maskEmail(email)}</strong> was not found or was already unsubscribed.`
        }</p>
        <p class="note">It may take up to 24 hours for all scheduled emails to stop.</p>
        <p class="desc" style="margin-bottom:8px;">Changed your mind?</p>
        <form method="POST" action="/api/admin/newsletter/unsubscribe">
          <input type="hidden" name="action" value="resubscribe" />
          <input type="hidden" name="email" value="${email}" />
          <button type="submit" class="btn btn-primary">Re-subscribe</button>
        </form>
      `),
      { headers: { "Content-Type": "text/html" } }
    )
  } catch (error) {
    console.error("[Unsubscribe] Error:", error)
    return new NextResponse(
      renderPage("Error", brandName, `<h2>Something went wrong</h2><p class="desc">Please try again later.</p>`),
      { status: 500, headers: { "Content-Type": "text/html" } }
    )
  }
}

function renderPage(title: string, brandName: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} - ${brandName}</title>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; background:#f5f5f5; min-height:100vh; display:flex; align-items:center; justify-content:center; padding:20px; color:#333; }
    .card { background:#fff; border-radius:12px; box-shadow:0 2px 12px rgba(0,0,0,0.08); max-width:480px; width:100%; overflow:hidden; }
    .card-header { background:#1a1a2e; padding:20px 32px; text-align:center; }
    .card-header h1 { margin:0; color:#fff; font-size:20px; font-weight:700; letter-spacing:-0.5px; }
    .card-body { padding:32px; text-align:center; }
    .card-footer { background:#f9fafb; padding:16px 32px; text-align:center; border-top:1px solid #e5e7eb; }
    .card-footer p { margin:0; font-size:12px; color:#9ca3af; }
    h2 { font-size:22px; font-weight:700; margin-bottom:12px; color:#1a1a2e; }
    .desc { font-size:15px; color:#666; margin-bottom:20px; line-height:1.5; }
    .note { font-size:13px; color:#9ca3af; margin-bottom:20px; line-height:1.5; }
    .email-badge { display:inline-block; background:#f0f4ff; border:1px solid #dbe4ff; padding:8px 20px; border-radius:24px; font-size:14px; color:#3B82F6; font-weight:500; margin-bottom:28px; }
    .icon { width:56px; height:56px; border-radius:50%; display:flex; align-items:center; justify-content:center; margin:0 auto 20px; }
    .icon svg { width:28px; height:28px; }
    .icon-success { background:#DCFCE7; }
    .icon-success svg { color:#16A34A; }
    .icon-warn { background:#FEF3C7; }
    .icon-warn svg { color:#D97706; }
    .btn { display:inline-block; padding:12px 28px; border-radius:8px; font-size:15px; font-weight:600; cursor:pointer; border:none; transition:all 0.15s; text-decoration:none; }
    .btn-danger { background:#DC2626; color:#fff; }
    .btn-danger:hover { background:#B91C1C; }
    .btn-secondary { background:#f0f0f0; color:#555; border:1px solid #e0e0e0; }
    .btn-secondary:hover { background:#e0e0e0; }
    .btn-primary { background:#3B82F6; color:#fff; }
    .btn-primary:hover { background:#2563EB; }
    .btn-row { display:flex; gap:12px; justify-content:center; flex-wrap:wrap; margin-top:4px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="card-header"><h1>${brandName}</h1></div>
    <div class="card-body">${body}</div>
    <div class="card-footer"><p>&copy; ${new Date().getFullYear()} ${brandName}. All rights reserved.</p></div>
  </div>
</body>
</html>`
}
