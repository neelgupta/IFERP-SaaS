import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const sql = neon(process.env.DATABASE_URL!)
  const { searchParams } = new URL(request.url)
  const search = searchParams.get("search") || ""
  const status = searchParams.get("status") || "all"
  const category = searchParams.get("category") || "all"
  const conferenceId = searchParams.get("conferenceId") || "all"
  const page = Number.parseInt(searchParams.get("page") || "1")
  const limit = Number.parseInt(searchParams.get("limit") || "20")
  const offset = (page - 1) * limit

  try {
    let whereConditions = [`r."organizationId" = '${session.organizationId}'`]

    if (search) {
      whereConditions.push(`(
        r."registrationNumber" ILIKE '%${search}%'
        OR u."firstName" ILIKE '%${search}%'
        OR u."lastName" ILIKE '%${search}%'
        OR u."email" ILIKE '%${search}%'
      )`)
    }
    if (status !== "all") {
      whereConditions.push(`r."status" = '${status}'`)
    }
    if (category !== "all") {
      whereConditions.push(`r."categoryId" = '${category}'`)
    }
    if (conferenceId !== "all") {
      whereConditions.push(`r."conferenceId" = '${conferenceId}'`)
    }

    const whereClause = whereConditions.length > 0
      ? `WHERE ${whereConditions.join(" AND ")}`
      : ""

    const registrations = await sql(`
      SELECT
        r.id,
        r."registrationNumber",
        r.status,
        r."registrationType",
        r."participationMode",
        r."presentationType",
        r."pricingTier",
        r."totalAmount",
        r.currency,
        r."groupSize",
        r."isPaid",
        r."referralSource",
        r."utmSource",
        r."registrationStep",
        r."createdAt",
        r."updatedAt",
        u."firstName",
        u."lastName",
        u.email,
        u.phone,
        u.affiliation,
        u.country,
        c.name as "conferenceName",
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

    const categories = await sql(`
      SELECT DISTINCT rc.id, rc.name
      FROM "RegistrationCategory" rc
      JOIN "Conference" c ON rc."conferenceId" = c.id
      WHERE c."organizationId" = '${session.organizationId}'
      ORDER BY rc.name
    `)

    return NextResponse.json({
      registrations,
      total: Number(countResult[0]?.total || 0),
      page,
      limit,
      conferences,
      categories,
    })
  } catch (error) {
    console.error("Failed to fetch registrations:", error)
    return NextResponse.json({ error: "Failed to fetch registrations" }, { status: 500 })
  }
}
