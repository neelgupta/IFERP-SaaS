import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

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
    const { registrationNumber } = await request.json()

    if (!registrationNumber) {
      return NextResponse.json({ error: "Registration number is required" }, { status: 400 })
    }

    // Find the registration by registrationNumber or pass QR code
    const registrations = await sql(`
      SELECT
        r.id,
        r."registrationNumber",
        r.status,
        r."registrationType",
        r."participationMode",
        r."checkedInAt",
        r."checkedInBy",
        r."organizationId",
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
      WHERE r."registrationNumber" = '${registrationNumber}'
        AND r."organizationId" = '${session.organizationId}'
      LIMIT 1
    `)

    if (registrations.length === 0) {
      return NextResponse.json({
        status: "invalid",
        message: "Registration not found",
      })
    }

    const registration = registrations[0]

    if (registration.status !== "CONFIRMED") {
      return NextResponse.json({
        status: "invalid",
        message: `Registration status is ${registration.status}. Only confirmed registrations can be checked in.`,
        registration,
      })
    }

    if (registration.checkedInAt) {
      return NextResponse.json({
        status: "duplicate",
        message: "Already checked in",
        registration,
        checkedInAt: registration.checkedInAt,
      })
    }

    // Perform check-in
    await sql(`
      UPDATE "Registration"
      SET "checkedInAt" = NOW(), "checkedInBy" = '${session.userId}'
      WHERE id = '${registration.id}'
    `)

    return NextResponse.json({
      status: "success",
      message: "Checked in successfully",
      registration: {
        ...registration,
        checkedInAt: new Date().toISOString(),
        checkedInBy: session.userId,
      },
    })
  } catch (error) {
    console.error("Check-in error:", error)
    return NextResponse.json({ error: "Check-in failed" }, { status: 500 })
  }
}
