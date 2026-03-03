import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import { nanoid } from "nanoid"

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = session.role?.toUpperCase()
  if (role !== "EVENT_MANAGER" && role !== "EVENT_OPS" && role !== "ADMIN" && role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const sql = neon(process.env.DATABASE_URL!)

  try {
    const body = await request.json()
    const { firstName, lastName, email, phone, affiliation, country, conferenceId, categoryId } = body

    if (!firstName || !lastName || !email || !conferenceId || !categoryId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Get the on-spot price for the category
    const categories = await sql(`
      SELECT id, name, "onSpotPrice", currency, "categoryType"
      FROM "RegistrationCategory"
      WHERE id = '${categoryId}' AND "conferenceId" = '${conferenceId}'
      LIMIT 1
    `)

    if (categories.length === 0) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 })
    }

    const category = categories[0]

    // Check if user already exists
    let userId: string
    const existingUsers = await sql(`
      SELECT id FROM "User" WHERE email = '${email}' LIMIT 1
    `)

    if (existingUsers.length > 0) {
      userId = existingUsers[0].id
    } else {
      // Create a minimal user record
      userId = nanoid()
      await sql(`
        INSERT INTO "User" (id, email, "firstName", "lastName", phone, affiliation, country, role, "organizationId", "createdAt", "updatedAt")
        VALUES ('${userId}', '${email}', '${firstName}', '${lastName}', ${phone ? `'${phone}'` : "NULL"}, ${affiliation ? `'${affiliation}'` : "NULL"}, ${country ? `'${country}'` : "NULL"}, 'AUTHOR', '${session.organizationId}', NOW(), NOW())
      `)
    }

    // Generate registration number
    const prefix = "WI"
    const timestamp = Date.now().toString(36).toUpperCase()
    const registrationNumber = `${prefix}-${timestamp}-${nanoid(4).toUpperCase()}`
    const registrationId = nanoid()

    // Create walk-in registration with ON_SPOT pricing, auto-confirmed and checked-in
    await sql(`
      INSERT INTO "Registration" (
        id, "registrationNumber", "userId", "conferenceId", "organizationId",
        "categoryId", status, "registrationType", "participationMode",
        "presentationType", "pricingTier", "totalAmount", currency,
        "groupSize", "isPaid", "registrationStep", "checkedInAt", "checkedInBy",
        "createdAt", "updatedAt"
      ) VALUES (
        '${registrationId}', '${registrationNumber}', '${userId}', '${conferenceId}', '${session.organizationId}',
        '${categoryId}', 'CONFIRMED', 'ATTENDEE', 'IN_PERSON',
        'LISTENER', 'ON_SPOT', ${category.onSpotPrice || 0}, '${category.currency || "INR"}',
        1, false, 'COMPLETED', NOW(), '${session.userId}',
        NOW(), NOW()
      )
    `)

    return NextResponse.json({
      success: true,
      registrationNumber,
      registrationId,
      amount: category.onSpotPrice || 0,
      currency: category.currency || "INR",
      categoryName: category.name,
    })
  } catch (error) {
    console.error("Walk-in registration error:", error)
    return NextResponse.json({ error: "Walk-in registration failed" }, { status: 500 })
  }
}
