import { NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import { getTenantId } from "@/lib/tenant-context"

const sql = neon(process.env.DATABASE_URL!)

// Generate a unique QR code string
function generateQRCode(passId: string, recipientEmail: string): string {
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2, 15)
  const hash = Buffer.from(`${passId}-${recipientEmail}-${timestamp}`).toString("base64")
  return `PASS-${hash.substring(0, 20)}-${random}`.toUpperCase()
}

// GET - List passes for a submission or user
export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const submissionId = searchParams.get("submissionId")
    const conferenceId = searchParams.get("conferenceId")

    let passes
    if (submissionId) {
      passes = await sql`
        SELECT 
          p.*,
          s.title as "submissionTitle",
          c.name as "conferenceName",
          c."startDate" as "conferenceStartDate",
          c."endDate" as "conferenceEndDate",
          c.venue as "conferenceVenue"
        FROM "ConferencePass" p
        LEFT JOIN "Submission" s ON p."submissionId" = s.id
        LEFT JOIN "Conference" c ON p."conferenceId" = c.id
        WHERE p."submissionId" = ${submissionId}
        ORDER BY p."createdAt" DESC
      `
    } else if (conferenceId) {
      passes = await sql`
        SELECT 
          p.*,
          s.title as "submissionTitle",
          c.name as "conferenceName"
        FROM "ConferencePass" p
        LEFT JOIN "Submission" s ON p."submissionId" = s.id
        LEFT JOIN "Conference" c ON p."conferenceId" = c.id
        WHERE p."conferenceId" = ${conferenceId}
          AND p."userId" = ${session.id}
        ORDER BY p."createdAt" DESC
      `
    } else {
      // Get all passes for current user
      passes = await sql`
        SELECT 
          p.*,
          s.title as "submissionTitle",
          c.name as "conferenceName",
          c."startDate" as "conferenceStartDate",
          c."endDate" as "conferenceEndDate",
          c.venue as "conferenceVenue"
        FROM "ConferencePass" p
        LEFT JOIN "Submission" s ON p."submissionId" = s.id
        LEFT JOIN "Conference" c ON p."conferenceId" = c.id
        WHERE p."userId" = ${session.id}
        ORDER BY p."createdAt" DESC
      `
    }

    return NextResponse.json({ passes })
  } catch (error) {
    console.error("Error fetching passes:", error)
    return NextResponse.json({ error: "Failed to fetch passes" }, { status: 500 })
  }
}

// POST - Generate passes for a submission (after acceptance)
export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantId()
    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 })
    }

    const body = await request.json()
    const { submissionId, recipients } = body

    if (!submissionId || !recipients || !Array.isArray(recipients)) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Verify submission exists and is accepted
    const [submission] = await sql`
      SELECT s.*, c."conferenceId"
      FROM "Submission" s
      LEFT JOIN "ConferenceTrack" c ON s."trackId" = c.id
      WHERE s.id = ${submissionId}
    `

    if (!submission) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    // Check if passes already exist for this submission
    const existingPasses = await sql`
      SELECT COUNT(*) as count FROM "ConferencePass"
      WHERE "submissionId" = ${submissionId}
    `

    const existingCount = parseInt(existingPasses[0]?.count || "0")
    const maxFreePasses = 2 // 2 free passes per submission

    if (existingCount >= maxFreePasses && !body.isPaid) {
      return NextResponse.json({ 
        error: "Maximum free passes already generated. Additional passes require payment.",
        existingCount,
        maxFreePasses 
      }, { status: 400 })
    }

    // Generate passes for each recipient
    const createdPasses = []
    for (const recipient of recipients) {
      const passId = `pass-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
      const qrCode = generateQRCode(passId, recipient.email)

      const [pass] = await sql`
        INSERT INTO "ConferencePass" (
          id,
          "organizationId",
          "submissionId",
          "conferenceId",
          "userId",
          "recipientName",
          "recipientEmail",
          "recipientPhone",
          "recipientWhatsapp",
          "passType",
          "qrCode",
          "isPaid",
          "paymentId",
          "issuedAt",
          "createdAt",
          "updatedAt"
        ) VALUES (
          ${passId},
          ${tenant.id},
          ${submissionId},
          ${submission.conferenceId},
          ${session.id},
          ${recipient.name},
          ${recipient.email},
          ${recipient.phone || null},
          ${recipient.whatsapp || null},
          ${recipient.passType || "coauthor"},
          ${qrCode},
          ${body.isPaid || false},
          ${body.paymentId || null},
          NOW(),
          NOW(),
          NOW()
        )
        RETURNING *
      `

      createdPasses.push(pass)
    }

    return NextResponse.json({ 
      passes: createdPasses,
      message: `${createdPasses.length} pass(es) generated successfully`
    }, { status: 201 })
  } catch (error) {
    console.error("Error generating passes:", error)
    return NextResponse.json({ error: "Failed to generate passes" }, { status: 500 })
  }
}
