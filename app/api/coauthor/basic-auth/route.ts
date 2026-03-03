import { neon } from "@neondatabase/serverless"
import { NextResponse } from "next/server"
import crypto from "crypto"

const sql = neon(process.env.DATABASE_URL!)

// Basic authentication with just name and user type (fallback when OTP not available)
export async function POST(request: Request) {
  try {
    const { invitationToken, firstName, lastName, userType } = await request.json()

    if (!invitationToken || !firstName || !lastName || !userType) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      )
    }

    // Validate user type
    if (!["STUDENT", "PROFESSIONAL"].includes(userType)) {
      return NextResponse.json(
        { error: "Invalid user type" },
        { status: 400 }
      )
    }

    // Get the submission author record
    const authorRecords = await sql`
      SELECT sa.*, s.title as "submissionTitle", s.id as "submissionId"
      FROM "SubmissionAuthor" sa
      JOIN "Submission" s ON sa."submissionId" = s.id
      WHERE sa."invitationToken" = ${invitationToken}
        AND sa."invitationAcceptedAt" IS NULL
    `

    if (authorRecords.length === 0) {
      return NextResponse.json(
        { error: "Invalid or already used invitation" },
        { status: 400 }
      )
    }

    const author = authorRecords[0]

    // Create a session token
    const sessionToken = crypto.randomBytes(32).toString("hex")
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

    // Get the organization ID from the submission
    const submissions = await sql`
      SELECT s."organizationId" FROM "Submission" s WHERE s.id = ${author.submissionId}
    `
    const organizationId = submissions[0]?.organizationId

    // Create session
    await sql`
      INSERT INTO "CoAuthorSession" (
        "submissionAuthorId", "sessionToken", email, "authMethod", "organizationId", "expiresAt", "createdAt"
      ) VALUES (
        ${author.id}, ${sessionToken}, ${author.email}, 'basic_details', ${organizationId}, ${expiresAt.toISOString()}, NOW()
      )
      ON CONFLICT ("submissionAuthorId") 
      DO UPDATE SET 
        "sessionToken" = ${sessionToken},
        "expiresAt" = ${expiresAt.toISOString()}
    `

    // Update author with provided details and mark invitation as accepted
    await sql`
      UPDATE "SubmissionAuthor"
      SET 
        "firstName" = ${firstName},
        "lastName" = ${lastName},
        "invitationStatus" = 'ACCEPTED',
        "invitationAcceptedAt" = NOW()
      WHERE id = ${author.id}
    `

    return NextResponse.json({
      success: true,
      sessionToken,
      author: {
        id: author.id,
        email: author.email,
        firstName,
        lastName,
        role: author.role,
        submissionId: author.submissionId,
        submissionTitle: author.submissionTitle,
      },
    })
  } catch (error) {
    console.error("Error with basic auth:", error)
    return NextResponse.json(
      { error: "Failed to authenticate" },
      { status: 500 }
    )
  }
}
