import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

export async function GET() {
  const session = await getSession()
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const sql = neon(process.env.DATABASE_URL!)
  const orgId = session.organizationId

  try {
    const totals = await sql(`
      SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'CONFIRMED') as confirmed,
        COUNT(*) FILTER (WHERE status = 'PENDING') as pending,
        COUNT(*) FILTER (WHERE status = 'CANCELLED') as cancelled,
        COUNT(*) FILTER (WHERE status = 'CHECKED_IN') as "checkedIn",
        COUNT(*) FILTER (WHERE "isPaid" = true) as paid,
        COALESCE(SUM("totalAmount") FILTER (WHERE "isPaid" = true), 0) as revenue,
        COUNT(*) FILTER (WHERE "participationMode" = 'IN_PERSON') as "inPerson",
        COUNT(*) FILTER (WHERE "participationMode" = 'VIRTUAL') as virtual
      FROM "Registration"
      WHERE "organizationId" = $1
    `, [orgId])

    const byCategory = await sql(`
      SELECT
        rc.name as category,
        rc."categoryType",
        COUNT(r.id) as count,
        COALESCE(SUM(r."totalAmount") FILTER (WHERE r."isPaid" = true), 0) as revenue
      FROM "RegistrationCategory" rc
      LEFT JOIN "Registration" r ON r."categoryId" = rc.id
      JOIN "Conference" c ON rc."conferenceId" = c.id
      WHERE c."organizationId" = $1
      GROUP BY rc.id, rc.name, rc."categoryType"
      ORDER BY count DESC
    `, [orgId])

    const byConference = await sql(`
      SELECT
        c.name as conference,
        COUNT(r.id) as count,
        COALESCE(SUM(r."totalAmount") FILTER (WHERE r."isPaid" = true), 0) as revenue
      FROM "Conference" c
      LEFT JOIN "Registration" r ON r."conferenceId" = c.id
      WHERE c."organizationId" = $1
      GROUP BY c.id, c.name
      ORDER BY count DESC
    `, [orgId])

    const byDay = await sql(`
      SELECT
        DATE(r."createdAt") as date,
        COUNT(*) as count
      FROM "Registration" r
      WHERE r."organizationId" = $1
        AND r."createdAt" >= NOW() - INTERVAL '30 days'
      GROUP BY DATE(r."createdAt")
      ORDER BY date ASC
    `, [orgId])

    const bySource = await sql(`
      SELECT
        COALESCE(r."referralSource", 'Direct') as source,
        COUNT(*) as count
      FROM "Registration" r
      WHERE r."organizationId" = $1
      GROUP BY r."referralSource"
      ORDER BY count DESC
      LIMIT 10
    `, [orgId])

    const funnel = await sql(`
      SELECT
        COUNT(*) FILTER (WHERE "registrationStep" >= 1) as "personalInfo",
        COUNT(*) FILTER (WHERE "registrationStep" >= 2) as participation,
        COUNT(*) FILTER (WHERE "registrationStep" >= 3) as presentation,
        COUNT(*) FILTER (WHERE "registrationStep" >= 4) as category,
        COUNT(*) FILTER (WHERE "registrationStep" >= 5) as participants,
        COUNT(*) FILTER (WHERE "registrationStep" >= 6) as payment,
        COUNT(*) FILTER (WHERE "isPaid" = true) as completed
      FROM "Registration"
      WHERE "organizationId" = $1
    `, [orgId])

    return NextResponse.json({
      totals: totals[0],
      byCategory,
      byConference,
      byDay,
      bySource,
      funnel: funnel[0],
    })
  } catch (error) {
    console.error("Failed to fetch registration analytics:", error)
    return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 })
  }
}
