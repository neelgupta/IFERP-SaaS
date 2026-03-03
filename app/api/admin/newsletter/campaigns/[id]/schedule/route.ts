import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { DEMO_MODE } from "@/lib/db"
import { neon } from "@neondatabase/serverless"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const { scheduledAt, scheduledTimezone: timezone = "UTC" } = body

    if (!scheduledAt) {
      return NextResponse.json({ error: "Scheduled date is required" }, { status: 400 })
    }

    try {
      Intl.DateTimeFormat("en-US", { timeZone: timezone })
    } catch (_e) {
      return NextResponse.json({ error: "Invalid timezone" }, { status: 400 })
    }

    // Parse the date string considering the timezone
    // scheduledAt is the local time in the selected timezone
    // We need to convert it to UTC for storage
    const parts = scheduledAt.split("T")
    const dateParts = parts[0].split("-")
    const timeParts = parts[1] ? parts[1].replace("Z", "").split(":") : ["0", "0"]

    const year = Number.parseInt(dateParts[0])
    const month = Number.parseInt(dateParts[1]) - 1
    const day = Number.parseInt(dateParts[2])
    const hour = Number.parseInt(timeParts[0])
    const minute = Number.parseInt(timeParts[1])

    // Use Intl.DateTimeFormat to properly convert timezone
    const tempDate = new Date(Date.UTC(year, month, day, hour, minute))
    const utcOffset = getTimezoneOffset(timezone, tempDate)
    const scheduleDate = new Date(tempDate.getTime() - utcOffset)

    if (scheduleDate <= new Date()) {
      return NextResponse.json({ error: "Scheduled date must be in the future" }, { status: 400 })
    }

    if (DEMO_MODE) {
      return NextResponse.json({
        campaign: {
          id,
          status: "SCHEDULED",
          scheduledAt: scheduleDate.toISOString(),
          scheduledTimezone: timezone,
        },
      })
    }

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, ["ADMIN", "SALES_TEAM"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const sql = neon(process.env.DATABASE_URL!)

    // Check campaign exists, belongs to this org, and is in DRAFT status
    const campaigns = await sql`
      SELECT id, status FROM newsletter_campaigns
      WHERE id = ${id}
        AND organization_id = ${tenant.id}
        AND status = 'DRAFT'
      LIMIT 1
    `

    if (campaigns.length === 0) {
      return NextResponse.json({ error: "Campaign not found or cannot be scheduled" }, { status: 404 })
    }

    // Update campaign to SCHEDULED
    const updated = await sql`
      UPDATE newsletter_campaigns
      SET status = 'SCHEDULED',
          scheduled_at = ${scheduleDate.toISOString()},
          scheduled_timezone = ${timezone},
          updated_at = NOW()
      WHERE id = ${id}
        AND organization_id = ${tenant.id}
      RETURNING id, status, scheduled_at, scheduled_timezone, title, subject
    `

    return NextResponse.json({ campaign: updated[0] })
  } catch (error) {
    console.error("[Schedule Campaign] Error:", error)
    return NextResponse.json({ error: "Failed to schedule campaign" }, { status: 500 })
  }
}

function getTimezoneOffset(timezone: string, date: Date): number {
  const utcDate = new Date(date.toLocaleString("en-US", { timeZone: "UTC" }))
  const tzDate = new Date(date.toLocaleString("en-US", { timeZone: timezone }))
  return tzDate.getTime() - utcDate.getTime()
}
