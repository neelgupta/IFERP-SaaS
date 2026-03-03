import { neon } from "@neondatabase/serverless"
import { NextResponse } from "next/server"

const sql = neon(process.env.DATABASE_URL!)

// Verify session token and return co-author info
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

    // Get session and author info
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

    return NextResponse.json({
      success: true,
      author: {
        id: session.authorId,
        email: session.email,
        firstName: session.firstName,
        lastName: session.lastName,
        role: session.role,
        canMakePayment: session.canMakePayment,
        canViewComments: session.canViewComments,
        canDownloadCertificate: session.canDownloadCertificate,
        submissionId: session.submissionId,
      },
    })
  } catch (error) {
    console.error("Error verifying session:", error)
    return NextResponse.json(
      { error: "Failed to verify session" },
      { status: 500 }
    )
  }
}
