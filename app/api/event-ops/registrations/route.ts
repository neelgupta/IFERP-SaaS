import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = session.role?.toUpperCase()
  if (role !== "EVENT_MANAGER" && role !== "EVENT_OPS" && role !== "ADMIN" && role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const sql = neon(process.env.DATABASE_URL!)
  const { searchParams } = new URL(request.url)
  const search = searchParams.get("search") || ""
  const status = searchParams.get("status") || "all"
  const conferenceId = searchParams.get("conferenceId") || "all"
  const checkedIn = searchParams.get("checkedIn") || "all"
  const page = Number.parseInt(searchParams.get("page") || "1")
  const limit = Number.parseInt(searchParams.get("limit") || "20")
  const offset = (page - 1) * limit

  try {
    const whereConditions = [`r."organizationId" = '${session.organizationId}'`]
    whereConditions.push(`r.status = 'CONFIRMED'`)

    if (search) {
      whereConditions.push(`(
        r."registrationNumber" ILIKE '%${search}%'
        OR u."firstName" ILIKE '%${search}%'
        OR u."lastName" ILIKE '%${search}%'
        OR u.email ILIKE '%${search}%'
      )`)
    }
    if (status !== "all") {
      whereConditions.push(`r.status = '${status}'`)
    }
    if (conferenceId !== "all") {
      whereConditions.push(`r."conferenceId" = '${conferenceId}'`)
    }
    if (checkedIn === "yes") {
      whereConditions.push(`r."checkedInAt" IS NOT NULL`)
    } else if (checkedIn === "no") {
      whereConditions.push(`r."checkedInAt" IS NULL`)
    }

    const whereClause = `WHERE ${whereConditions.join(" AND ")}`

    const registrations = await sql(`
      SELECT
        r.id,
        r."registrationNumber",
        r.status,
        r."registrationType",
        r."participationMode",
        r."groupSize",
        r."checkedInAt",
        r."checkedInBy",
        r."createdAt",
        u."firstName",
        u."lastName",
        u.email,
        u.phone,
        u.affiliation,
        u.country,
        c.name as "conferenceName",
        c.id as "conferenceId",
        rc.name as "categoryName"
      FROM "Registration" r
      LEFT JOIN "User" u ON r."userId" = u.id
      LEFT JOIN "Conference" c ON r."conferenceId" = c.id
      LEFT JOIN "RegistrationCategory" rc ON r."categoryId" = rc.id
      ${whereClause}
      ORDER BY r."createdAt" DESC
      LIMIT ${limit} OFFSET ${offset}
    `)

    const countResult = await sql(`
      SELECT COUNT(*) as total
      FROM "Registration" r
      LEFT JOIN "User" u ON r."userId" = u.id
      ${whereClause}
    `)

    const conferences = await sql(`
      SELECT id, name FROM "Conference"
      WHERE "organizationId" = '${session.organizationId}'
      ORDER BY name
    `)

    const statsResult = await sql(`
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN r."checkedInAt" IS NOT NULL THEN 1 END) as "checkedIn",
        COUNT(CASE WHEN r."checkedInAt" IS NULL THEN 1 END) as "notCheckedIn"
      FROM "Registration" r
      WHERE r."organizationId" = '${session.organizationId}' AND r.status = 'CONFIRMED'
    `)

    return NextResponse.json({
      registrations,
      total: Number(countResult[0]?.total || 0),
      page,
      limit,
      conferences,
      stats: statsResult[0] || { total: 0, checkedIn: 0, notCheckedIn: 0 },
    })
  } catch (error) {
    console.error("Failed to fetch event-ops registrations:", error)
    return NextResponse.json({ error: "Failed to fetch registrations" }, { status: 500 })
  }
}
