import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id } = await params
  const sql = neon(process.env.DATABASE_URL!)

  try {
    const registrations = await sql(`
      SELECT
        r.*,
        c.name as "conferenceName",
        c.slug as "conferenceSlug",
        rc.name as "categoryName",
        rc."categoryType",
        u."firstName" as "userFirstName",
        u."lastName" as "userLastName",
        u.email as "userEmail"
      FROM "Registration" r
      LEFT JOIN "Conference" c ON r."conferenceId" = c.id
      LEFT JOIN "RegistrationCategory" rc ON r."categoryId" = rc.id
      LEFT JOIN "User" u ON r."userId" = u.id
      WHERE r.id = $1 AND r."organizationId" = $2
    `, [id, session.organizationId])

    if (registrations.length === 0) {
      return NextResponse.json({ error: "Registration not found" }, { status: 404 })
    }

    const registration = registrations[0]

    const participants = await sql(`
      SELECT * FROM "RegistrationParticipant"
      WHERE "registrationId" = $1
      ORDER BY "createdAt" ASC
    `, [id])

    const payments = await sql(`
      SELECT id, amount, currency, status, "paymentMethod", "transactionId", "createdAt"
      FROM "Payment"
      WHERE "registrationId" = $1
      ORDER BY "createdAt" DESC
    `, [id])

    const passes = await sql(`
      SELECT id, "passNumber", "passType", status, "participantMode", "recipientName", "recipientEmail", "checkedInAt"
      FROM "ConferencePass"
      WHERE "registrationId" = $1
      ORDER BY "createdAt" ASC
    `, [id])

    return NextResponse.json({
      registration,
      participants,
      payments,
      passes,
    })
  } catch (error) {
    console.error("Failed to fetch registration:", error)
    return NextResponse.json({ error: "Failed to fetch registration" }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id } = await params
  const body = await request.json()
  const sql = neon(process.env.DATABASE_URL!)

  try {
    const allowedFields = ["status", "isPaid", "notes"]
    const updates: string[] = []
    const values: any[] = []
    let paramIndex = 1

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates.push(`"${field}" = $${paramIndex}`)
        values.push(body[field])
        paramIndex++
      }
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: "No valid fields to update" }, { status: 400 })
    }

    updates.push(`"updatedAt" = NOW()`)
    values.push(id, session.organizationId)

    const result = await sql(`
      UPDATE "Registration"
      SET ${updates.join(", ")}
      WHERE id = $${paramIndex} AND "organizationId" = $${paramIndex + 1}
      RETURNING *
    `, values)

    if (result.length === 0) {
      return NextResponse.json({ error: "Registration not found" }, { status: 404 })
    }

    return NextResponse.json({ registration: result[0] })
  } catch (error) {
    console.error("Failed to update registration:", error)
    return NextResponse.json({ error: "Failed to update registration" }, { status: 500 })
  }
}
