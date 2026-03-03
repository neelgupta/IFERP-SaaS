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

    // Verify session
    const sessions = await sql`
      SELECT cs.*, sa.email as "authorEmail"
      FROM "CoAuthorSession" cs
      JOIN "SubmissionAuthor" sa ON cs."submissionAuthorId" = sa.id
      WHERE cs."sessionToken" = ${sessionToken}
        AND cs."expiresAt" > NOW()
    `

    if (sessions.length === 0) {
      return NextResponse.json({ error: "Invalid or expired session" }, { status: 401 })
    }

    // Verify co-author is linked to this submission
    const authorAccess = await sql`
      SELECT * FROM "SubmissionAuthor"
      WHERE "submissionId" = ${submissionId}
        AND email = ${sessions[0].authorEmail}
    `

    if (authorAccess.length === 0) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Get conference ID from submission
    const submissions = await sql`
      SELECT s."conferenceId" FROM "Submission" s WHERE s.id = ${submissionId}
    `

    if (submissions.length === 0) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    const conferenceId = submissions[0].conferenceId

    // Get registration categories for this conference
    const categories = await sql`
      SELECT 
        id, name, description, price, "earlyBirdPrice", "earlyBirdDeadline",
        currency, "categoryType", "allowedForPaperPresentation"
      FROM "RegistrationCategory"
      WHERE "conferenceId" = ${conferenceId}
        AND "isActive" = true
      ORDER BY "sortOrder" ASC, name ASC
    `

    return NextResponse.json({ categories })
  } catch (error) {
    console.error("Error fetching categories:", error)
    return NextResponse.json(
      { error: "Failed to fetch categories" },
      { status: 500 }
    )
  }
}
