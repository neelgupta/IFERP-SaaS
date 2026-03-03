import { neon } from "@neondatabase/serverless"
import { NextResponse } from "next/server"
import crypto from "crypto"

const sql = neon(process.env.DATABASE_URL!)

export async function POST(request: Request) {
  try {
    const { email, otp, invitationToken } = await request.json()

    if (!email || !otp || !invitationToken) {
      return NextResponse.json(
        { error: "Email, OTP, and invitation token are required" },
        { status: 400 }
      )
    }

    // Verify the OTP
    const otpRecords = await sql`
      SELECT * FROM "CoAuthorOTP"
      WHERE email = ${email}
        AND code = ${otp}
        AND "expiresAt" > NOW()
        AND "usedAt" IS NULL
      ORDER BY "createdAt" DESC
      LIMIT 1
    `

    if (otpRecords.length === 0) {
      return NextResponse.json(
        { error: "Invalid or expired OTP" },
        { status: 400 }
      )
    }

    // Mark OTP as used
    await sql`
      UPDATE "CoAuthorOTP"
      SET "usedAt" = NOW()
      WHERE id = ${otpRecords[0].id}
    `

    // Get the submission author record
    const authorRecords = await sql`
      SELECT sa.*, s.title as "submissionTitle", s.id as "submissionId"
      FROM "SubmissionAuthor" sa
      JOIN "Submission" s ON sa."submissionId" = s.id
      WHERE sa."invitationToken" = ${invitationToken}
        AND sa.email = ${email}
    `

    if (authorRecords.length === 0) {
      return NextResponse.json(
        { error: "Invalid invitation" },
        { status: 400 }
      )
    }

    const author = authorRecords[0]

    // Check if user exists in the system
    const existingUsers = await sql`
      SELECT id, email, name FROM "User"
      WHERE email = ${email}
      LIMIT 1
    `

    // Create a session token
    const sessionToken = crypto.randomBytes(32).toString("hex")
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

    // Get the organization ID from the submission
    const orgResult = await sql`
      SELECT s."organizationId" FROM "Submission" s WHERE s.id = ${author.submissionId}
    `
    const organizationId = orgResult[0]?.organizationId

    // Create or update session
    await sql`
      INSERT INTO "CoAuthorSession" (
        "submissionAuthorId", "sessionToken", email, "authMethod", "organizationId", "expiresAt", "createdAt"
      ) VALUES (
        ${author.id}, ${sessionToken}, ${email}, 'email_otp', ${organizationId}, ${expiresAt.toISOString()}, NOW()
      )
      ON CONFLICT ("submissionAuthorId") 
      DO UPDATE SET 
        "sessionToken" = ${sessionToken},
        "expiresAt" = ${expiresAt.toISOString()}
    `

    // Mark invitation as accepted
    await sql`
      UPDATE "SubmissionAuthor"
      SET "invitationStatus" = 'ACCEPTED',
          "invitationAcceptedAt" = NOW(),
          "userId" = ${existingUsers.length > 0 ? existingUsers[0].id : null}
      WHERE id = ${author.id}
    `

    return NextResponse.json({
      success: true,
      sessionToken,
      author: {
        id: author.id,
        email: author.email,
        firstName: author.firstName,
        lastName: author.lastName,
        role: author.role,
        submissionId: author.submissionId,
        submissionTitle: author.submissionTitle,
      },
      existingUser: existingUsers.length > 0 ? existingUsers[0] : null,
    })
  } catch (error) {
    console.error("Error verifying OTP:", error)
    return NextResponse.json(
      { error: "Failed to verify OTP" },
      { status: 500 }
    )
  }
}
