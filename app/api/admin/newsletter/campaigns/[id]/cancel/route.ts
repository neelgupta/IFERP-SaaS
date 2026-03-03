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

    // Verify campaign exists, belongs to org, and is SCHEDULED
    const campaigns = await sql`
      SELECT id, status FROM newsletter_campaigns
      WHERE id = ${id}::uuid AND organization_id = ${tenant.id}::uuid AND status = 'SCHEDULED'
      LIMIT 1
    `

    if (!campaigns || campaigns.length === 0) {
      return NextResponse.json({ error: "Campaign not found or cannot be cancelled" }, { status: 404 })
    }

    // Update to CANCELLED and clear scheduled_at
    const result = await sql`
      UPDATE newsletter_campaigns
      SET status = 'CANCELLED', scheduled_at = NULL, updated_at = NOW()
      WHERE id = ${id}::uuid AND organization_id = ${tenant.id}::uuid
      RETURNING id, status, title, scheduled_at, updated_at
    `

    return NextResponse.json({
      campaign: {
        id: result[0].id,
        status: result[0].status,
        title: result[0].title,
        scheduledAt: result[0].scheduled_at,
        updatedAt: result[0].updated_at,
      },
    })
  } catch (error) {
    console.error("[v0] Cancel campaign error:", error)
    return NextResponse.json({ error: "Failed to cancel campaign" }, { status: 500 })
  }
}
