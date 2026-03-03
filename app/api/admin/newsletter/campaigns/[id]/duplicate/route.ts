import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, ["ADMIN", "SALES_TEAM"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 })
    }

    const sql = neon(process.env.DATABASE_URL)

    // Find original campaign
    const originals = await sql`
      SELECT id, title, subject, html_content, from_name, from_email, reply_to, preview_text
      FROM newsletter_campaigns
      WHERE id = ${id}::uuid AND organization_id = ${tenant.id}::uuid
      LIMIT 1
    `

    if (!originals || originals.length === 0) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 })
    }

    const original = originals[0]

    // Create duplicate as DRAFT
    const result = await sql`
      INSERT INTO newsletter_campaigns (
        organization_id, title, subject, html_content, from_name, from_email,
        reply_to, preview_text, status, created_at, updated_at
      ) VALUES (
        ${tenant.id}::uuid,
        ${'Copy of ' + (original.title || 'Untitled')},
        ${original.subject},
        ${original.html_content},
        ${original.from_name},
        ${original.from_email},
        ${original.reply_to},
        ${original.preview_text},
        'DRAFT',
        NOW(), NOW()
      )
      RETURNING id, title, subject, status, created_at
    `

    // Copy group associations from original
    await sql`
      INSERT INTO newsletter_campaign_groups (campaign_id, group_id, created_at)
      SELECT ${result[0].id}::uuid, group_id, NOW()
      FROM newsletter_campaign_groups
      WHERE campaign_id = ${id}::uuid
    `

    // Create empty stats row
    await sql`
      INSERT INTO newsletter_campaign_stats (campaign_id, created_at, updated_at)
      VALUES (${result[0].id}::uuid, NOW(), NOW())
    `

    return NextResponse.json({
      campaign: {
        id: result[0].id,
        title: result[0].title,
        subject: result[0].subject,
        status: result[0].status,
        createdAt: result[0].created_at,
      },
    })
  } catch (error) {
    console.error("[v0] Duplicate campaign error:", error)
    return NextResponse.json({ error: "Failed to duplicate campaign" }, { status: 500 })
  }
}
