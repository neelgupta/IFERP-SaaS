import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params

    if (!token || token.length < 32) {
      return NextResponse.json({ error: "Invalid token" }, { status: 400 })
    }

    // Find the submission author by invitation token
    const authors = await sql`
      SELECT 
        sa.id,
        sa.email,
        sa."firstName",
        sa."lastName",
        sa.role,
        sa."invitationStatus",
        sa."submissionId",
        s.title as "paperTitle",
        s.status as "paperStatus",
        c.name as "conferenceName",
        c."shortName" as "conferenceShortName",
        c.id as "conferenceId",
        s.track as "trackName"
      FROM "SubmissionAuthor" sa
      JOIN "Submission" s ON s.id = sa."submissionId"
      JOIN "Conference" c ON c.id = s."conferenceId"
      WHERE sa."invitationToken" = ${token}
    `

    if (authors.length === 0) {
      return NextResponse.json({ 
        error: "Invalid or expired invitation link",
        code: "INVALID_TOKEN"
      }, { status: 404 })
    }

    const author = authors[0]

    // Check if already accepted
    if (author.invitationStatus === "ACCEPTED") {
      return NextResponse.json({
        status: "already_accepted",
        email: author.email,
        message: "You have already verified your identity. Please log in to access your paper.",
      })
    }

    // Check if user already exists in the system
    const existingUsers = await sql`
      SELECT id, email, "firstName", "lastName", "userType"
      FROM "User"
      WHERE email = ${author.email}
    `

    const isExistingUser = existingUsers.length > 0

    return NextResponse.json({
      status: "pending",
      email: author.email,
      firstName: author.firstName,
      lastName: author.lastName,
      role: author.role,
      paperTitle: author.paperTitle,
      paperStatus: author.paperStatus,
      conferenceName: author.conferenceName,
      conferenceShortName: author.conferenceShortName,
      isExistingUser,
      existingUserDetails: isExistingUser ? {
        firstName: existingUsers[0].firstName,
        lastName: existingUsers[0].lastName,
        userType: existingUsers[0].userType,
      } : null,
    })

  } catch (error) {
    console.error("Verify token error:", error)
    return NextResponse.json({ error: "Failed to verify invitation" }, { status: 500 })
  }
}
