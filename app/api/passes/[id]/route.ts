import { NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

// GET - Get a single pass
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Fetch pass with all related details
    const [pass] = await sql`
      SELECT 
        p.*,
        s.title as "submissionTitle",
        c.name as "conferenceName",
        c."startDate" as "conferenceStartDate",
        c."endDate" as "conferenceEndDate",
        c.venue as "conferenceVenue",
        c.city as "conferenceCity"
      FROM "ConferencePass" p
      LEFT JOIN "Submission" s ON p."submissionId" = s.id
      LEFT JOIN "Conference" c ON p."conferenceId" = c.id
      WHERE p.id = ${id}
    `

    if (!pass) {
      return NextResponse.json({ error: "Pass not found" }, { status: 404 })
    }

    return NextResponse.json({ pass })
  } catch (error) {
    console.error("Error fetching pass:", error)
    return NextResponse.json({ error: "Failed to fetch pass" }, { status: 500 })
  }
}

// PATCH - Update pass details (e.g., add WhatsApp number)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const { recipientWhatsapp } = body

    const [pass] = await sql`
      UPDATE "ConferencePass"
      SET 
        "recipientWhatsapp" = COALESCE(${recipientWhatsapp}, "recipientWhatsapp"),
        "updatedAt" = NOW()
      WHERE id = ${id}
      RETURNING *
    `

    if (!pass) {
      return NextResponse.json({ error: "Pass not found" }, { status: 404 })
    }

    return NextResponse.json({ pass })
  } catch (error) {
    console.error("Error updating pass:", error)
    return NextResponse.json({ error: "Failed to update pass" }, { status: 500 })
  }
}
