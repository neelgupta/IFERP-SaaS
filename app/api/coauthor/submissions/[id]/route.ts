import { neon } from "@neondatabase/serverless"
import { NextResponse } from "next/server"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: submissionId } = await params
    const authHeader = request.headers.get("Authorization")
    const sessionToken = authHeader?.replace("Bearer ", "")

    if (!sessionToken) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    // Verify session and get author info
    const sessions = await sql`
      SELECT cs.*, sa.email as "authorEmail", sa.role, sa."canMakePayment", sa."canViewComments"
      FROM "CoAuthorSession" cs
      JOIN "SubmissionAuthor" sa ON cs."submissionAuthorId" = sa.id
      WHERE cs."sessionToken" = ${sessionToken}
        AND cs."expiresAt" > NOW()
    `

    if (sessions.length === 0) {
      return NextResponse.json({ error: "Invalid or expired session" }, { status: 401 })
    }

    const session = sessions[0]

    // Verify co-author has access to this submission
    const authorAccess = await sql`
      SELECT * FROM "SubmissionAuthor"
      WHERE "submissionId" = ${submissionId}
        AND email = ${session.authorEmail}
    `

    if (authorAccess.length === 0) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const authorRole = authorAccess[0]

    // Get submission details
    const submissions = await sql`
      SELECT 
        s.*,
        c.name as "conferenceName",
        c.id as "conferenceId",
        c."startDate" as "conferenceStartDate",
        c."endDate" as "conferenceEndDate",
        c.venue as "conferenceVenue",
        s.track as "trackName"
      FROM "Submission" s
      LEFT JOIN "Conference" c ON s."conferenceId" = c.id
      WHERE s.id = ${submissionId}
    `

    if (submissions.length === 0) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    const submission = submissions[0]

    // Get all authors
    const authors = await sql`
      SELECT "firstName", "lastName", email, role, affiliation, country
      FROM "SubmissionAuthor"
      WHERE "submissionId" = ${submissionId}
      ORDER BY "authorOrder"
    `

    // Get payment info
    const payments = await sql`
      SELECT id, status, amount, currency, "createdAt", "paidByCoAuthorId"
      FROM "Payment"
      WHERE "submissionId" = ${submissionId}
      ORDER BY "createdAt" DESC
      LIMIT 1
    `

    // Get conference pass if exists
    const passes = await sql`
      SELECT cp.*
      FROM "ConferencePass" cp
      JOIN "SubmissionAuthor" sa ON cp."coAuthorId" = sa.id
      WHERE sa.email = ${session.authorEmail}
        AND sa."submissionId" = ${submissionId}
    `

    // Get reviewer comments if allowed
    let comments: Array<{ id: string; comment: string; createdAt: Date; reviewerName: string }> = []
    if (authorRole.canViewComments && (submission.status === 'ACCEPTED' || submission.status === 'REVISION_REQUESTED')) {
      comments = await sql`
        SELECT r.id, r.comments as comment, r."createdAt", 
               COALESCE(u."firstName" || ' ' || u."lastName", 'Anonymous Reviewer') as "reviewerName"
        FROM "Review" r
        LEFT JOIN "User" u ON r."reviewerId" = u.id
        WHERE r."submissionId" = ${submissionId}
          AND r.status = 'COMPLETED'
        ORDER BY r."createdAt" DESC
      `
    }

    // Get certificate if available
    let certificate = null
    if (authorRole.canDownloadCertificate) {
      const certs = await sql`
        SELECT c.*
        FROM "Certificate" c
        JOIN "SubmissionAuthor" sa ON c."coAuthorId" = sa.id
        WHERE sa.email = ${session.authorEmail}
          AND sa."submissionId" = ${submissionId}
      `
      certificate = certs[0] || null
    }

    return NextResponse.json({
      success: true,
      submission: {
        ...submission,
        authors,
      },
      authorRole: {
        role: authorRole.role,
        canMakePayment: authorRole.canMakePayment,
        canViewComments: authorRole.canViewComments,
        canDownloadCertificate: authorRole.canDownloadCertificate,
      },
      payment: payments[0] || null,
      pass: passes[0] || null,
      comments,
      certificate,
    })
  } catch (error) {
    console.error("Error fetching submission:", error)
    return NextResponse.json(
      { error: "Failed to fetch submission" },
      { status: 500 }
    )
  }
}
