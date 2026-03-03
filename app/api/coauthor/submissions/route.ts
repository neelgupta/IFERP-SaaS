import { neon } from "@neondatabase/serverless"
import { NextResponse } from "next/server"

const sql = neon(process.env.DATABASE_URL!)

// Get all submissions for a co-author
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

    // Verify session
    const sessions = await sql`
      SELECT cs.*, sa.email as "authorEmail"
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

    const authorEmail = sessions[0].authorEmail

    // Get all submissions where this email is a co-author
    const submissions = await sql`
      SELECT 
        s.id,
        s.title,
        s."paperType",
        s.status,
        s."createdAt",
        s."updatedAt",
        c.name as "conferenceName",
        c.id as "conferenceId",
        sa.role as "authorRole",
        sa."canMakePayment",
        sa."canViewComments",
        sa."canDownloadCertificate",
        (SELECT COUNT(*) FROM "Payment" p WHERE p."submissionId" = s.id AND p.status = 'COMPLETED') > 0 as "isPaid"
      FROM "Submission" s
      JOIN "SubmissionAuthor" sa ON sa."submissionId" = s.id
      JOIN "Conference" c ON s."conferenceId" = c.id
      WHERE sa.email = ${authorEmail}
      ORDER BY s."createdAt" DESC
    `

    return NextResponse.json({
      success: true,
      submissions,
    })
  } catch (error) {
    console.error("Error fetching submissions:", error)
    return NextResponse.json(
      { error: "Failed to fetch submissions" },
      { status: 500 }
    )
  }
}
