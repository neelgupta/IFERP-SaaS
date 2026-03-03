import { neon } from "@neondatabase/serverless"
import { NextResponse } from "next/server"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("Authorization")
    const sessionToken = authHeader?.replace("Bearer ", "")

    if (!sessionToken) {
      return NextResponse.json(
        { error: "Session token required" },
        { status: 401 }
      )
    }

    // Verify session and get author info
    const sessions = await sql`
      SELECT 
        cs.*,
        sa.id as "authorId",
        sa.email,
        sa."firstName",
        sa."lastName",
        sa.role,
        sa."canMakePayment",
        sa."canViewComments",
        sa."canDownloadCertificate",
        sa."submissionId"
      FROM "CoAuthorSession" cs
      JOIN "SubmissionAuthor" sa ON cs."submissionAuthorId" = sa.id
      WHERE cs."sessionToken" = ${sessionToken}
        AND cs."expiresAt" > NOW()
    `

    if (sessions.length === 0) {
      return NextResponse.json(
        { error: "Invalid or expired session" },
        { status: 401 }
      )
    }

    const session = sessions[0]
    const submissionId = session.submissionId

    // Get submission details with conference info
    const submissions = await sql`
      SELECT 
        s.id,
        s."paperId",
        s.title,
        s.abstract,
        s.status,
        s."paperType" as "submissionType",
        s.track,
        s."createdAt",
        c.id as "conferenceId",
        c.name as "conferenceName",
        c."startDate" as "conferenceStartDate",
        c."endDate" as "conferenceEndDate",
        c.venue as "conferenceVenue"
      FROM "Submission" s
      LEFT JOIN "Conference" c ON s."conferenceId" = c.id
      WHERE s.id = ${submissionId}
    `

    if (submissions.length === 0) {
      return NextResponse.json(
        { error: "Submission not found" },
        { status: 404 }
      )
    }

    const sub = submissions[0]

    // Get all authors for this submission
    const authors = await sql`
      SELECT 
        id, "firstName", "lastName", email, role, 
        affiliation, country, "isCorresponding"
      FROM "SubmissionAuthor"
      WHERE "submissionId" = ${submissionId}
      ORDER BY "authorOrder" ASC
    `

    // Get payment info
    const payments = await sql`
      SELECT id, amount, currency, status, "createdAt" as "paidAt"
      FROM "Payment"
      WHERE "submissionId" = ${submissionId}
        AND status = 'COMPLETED'
      ORDER BY "createdAt" DESC
      LIMIT 1
    `

    // Get conference pass
    const passes = await sql`
      SELECT cp.id, cp."passNumber", cp.status, cp."createdAt" as "issuedAt"
      FROM "ConferencePass" cp
      WHERE cp."submissionId" = ${submissionId}
      LIMIT 1
    `

    // Get certificate if allowed
    let certificate = null
    if (session.canDownloadCertificate) {
      const certs = await sql`
        SELECT 
          c.id, c."certificateType" as type, c."certificateNumber", 
          c."issuedAt", c."pdfUrl" as "downloadUrl"
        FROM "Certificate" c
        WHERE c."submissionId" = ${submissionId}
          AND c."recipientEmail" = ${session.email}
        LIMIT 1
      `
      certificate = certs[0] || null
    }

    return NextResponse.json({
      author: {
        id: session.authorId,
        firstName: session.firstName,
        lastName: session.lastName,
        email: session.email,
        role: session.role,
        canMakePayment: session.canMakePayment,
        canViewCertificate: session.canDownloadCertificate,
        submissionId: session.submissionId,
      },
      submission: {
        id: sub.id,
        paperId: sub.paperId,
        title: sub.title,
        abstract: sub.abstract,
        status: sub.status,
        submissionType: sub.submissionType,
        createdAt: sub.createdAt,
        conference: {
          id: sub.conferenceId,
          name: sub.conferenceName,
          startDate: sub.conferenceStartDate,
          endDate: sub.conferenceEndDate,
          venue: sub.conferenceVenue,
        },
        track: {
          id: sub.track || "",
          name: sub.track || "N/A",
        },
        authors,
      },
      payment: payments[0] || null,
      pass: passes[0] || null,
      certificate,
    })
  } catch (error) {
    console.error("Error fetching co-author dashboard:", error)
    return NextResponse.json(
      { error: "Failed to load dashboard data" },
      { status: 500 }
    )
  }
}
