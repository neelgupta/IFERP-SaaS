import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import { sendEmail } from "@/lib/nodemailer-service"

const sql = neon(process.env.DATABASE_URL!)

export const dynamic = "force-dynamic"

// POST /api/editorial/decisions - Submit a decision for a submission
export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if user has editorial permissions
    if (!["ADMIN", "SUPERADMIN", "EDITORIAL"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const { submissionId, decision, comments } = body

    if (!submissionId || !decision) {
      return NextResponse.json(
        { error: "Submission ID and decision are required" },
        { status: 400 }
      )
    }

    const orgId = session.organizationId

    // Verify submission exists and user has access, include author email
    const submissions = await sql`
      SELECT s.id, s.status, s."internalNotes", s.title, s."authorId",
             u.email as "authorEmail", u."firstName" as "authorFirstName", u."lastName" as "authorLastName"
      FROM "Submission" s
      LEFT JOIN "User" u ON s."authorId" = u.id
      WHERE s.id = ${submissionId} AND s."organizationId" = ${orgId}
      LIMIT 1
    `

    if (submissions.length === 0) {
      return NextResponse.json(
        { error: "Submission not found" },
        { status: 404 }
      )
    }

    const submission = submissions[0]

    // Check registration status if accepting
    let registrationWarning: string | null = null
    if (["ACCEPT", "ACCEPTED"].includes(decision)) {
      const regCheck = await sql`
        SELECT r.id, r.status, r."isPaid"
        FROM "Registration" r
        WHERE r."userId" = ${submission.authorId}
          AND r."conferenceId" = (SELECT "conferenceId" FROM "Submission" WHERE id = ${submissionId} LIMIT 1)
        LIMIT 1
      `
      if (regCheck.length === 0) {
        registrationWarning = "Warning: The author has not registered for this conference."
      } else if (!regCheck[0].isPaid) {
        registrationWarning = "Warning: The author's registration payment is still pending."
      }
    }

    // Map decision to status - handle both short form (ACCEPT) and full form (ACCEPTED)
    const statusMap: Record<string, string> = {
      ACCEPT: "ACCEPTED",
      ACCEPTED: "ACCEPTED",
      REJECT: "REJECTED",
      REJECTED: "REJECTED",
      REVISION: "REVISION_REQUESTED",
      REVISION_REQUESTED: "REVISION_REQUESTED",
    }

    const newStatus = statusMap[decision] || "UNDER_REVIEW"
    
    // Normalize decision to short form for internal processing
    const normalizedDecision = decision === "ACCEPTED" ? "ACCEPT" 
      : decision === "REJECTED" ? "REJECT"
      : decision === "REVISION_REQUESTED" ? "REVISION"
      : decision
    const now = new Date().toISOString()

    // Map decision to readable label (using normalized decision)
    const decisionLabels: Record<string, string> = {
      ACCEPT: "Accepted",
      REJECT: "Rejected",
      REVISION: "Revision Requested",
    }
    const decisionLabel = decisionLabels[normalizedDecision] || decision

    // Build new internal notes with decision comment - format: [Decision:TYPE - TIMESTAMP]: comments
    const existingNotes = submission.internalNotes || ""
    const newNotes = comments 
      ? `${existingNotes}\n\n[Decision:${decisionLabel} - ${now}]: ${comments}`.trim() 
      : `${existingNotes}\n\n[Decision:${decisionLabel} - ${now}]: No comments provided`.trim()

    // Update based on decision type (using normalized decision)
    let updatedSubmission
    if (normalizedDecision === "ACCEPT") {
      updatedSubmission = await sql`
        UPDATE "Submission"
        SET status = ${newStatus}, 
            "internalNotes" = ${newNotes},
            "acceptedAt" = ${now},
            "updatedAt" = ${now}
        WHERE id = ${submissionId}
        RETURNING id, status, "acceptedAt", "updatedAt"
      `
    } else if (normalizedDecision === "REJECT") {
      updatedSubmission = await sql`
        UPDATE "Submission"
        SET status = ${newStatus}, 
            "internalNotes" = ${newNotes},
            "rejectedAt" = ${now},
            "updatedAt" = ${now}
        WHERE id = ${submissionId}
        RETURNING id, status, "rejectedAt", "updatedAt"
      `
    } else if (normalizedDecision === "REVISION") {
      updatedSubmission = await sql`
        UPDATE "Submission"
        SET status = ${newStatus}, 
            "internalNotes" = ${newNotes},
            "lastRevisionAt" = ${now},
            "updatedAt" = ${now}
        WHERE id = ${submissionId}
        RETURNING id, status, "lastRevisionAt", "updatedAt"
      `
    } else {
      updatedSubmission = await sql`
        UPDATE "Submission"
        SET status = ${newStatus}, 
            "internalNotes" = ${newNotes},
            "updatedAt" = ${now}
        WHERE id = ${submissionId}
        RETURNING id, status, "updatedAt"
      `
    }

    console.log("[v0] Update result:", updatedSubmission)

    // Send email notification to author
    const authorEmail = submission.authorEmail
    const authorName = [submission.authorFirstName, submission.authorLastName].filter(Boolean).join(" ") || "Author"
    
    if (authorEmail) {
      const emailDecisionLabels: Record<string, string> = {
        ACCEPT: "Accepted",
        REJECT: "Rejected", 
        REVISION: "Revision Requested",
      }
      
      const emailDecisionLabel = emailDecisionLabels[normalizedDecision] || decision
      
      try {
        await sendEmail({
          to: authorEmail,
          subject: `Decision on Your Submission: ${submission.title}`,
          html: `
            <h2>Submission Decision</h2>
            <p>Dear ${authorName},</p>
            <p>A decision has been made on your submission "<strong>${submission.title}</strong>".</p>
            <p><strong>Decision: ${emailDecisionLabel}</strong></p>
            ${comments ? `<p><strong>Comments from the editor:</strong></p><p>${comments}</p>` : ""}
            <p>Please log in to your dashboard to view more details.</p>
            <p>Best regards,<br>Editorial Team</p>
          `,
        })
        console.log("[v0] Email notification sent to:", authorEmail)
      } catch (emailError) {
        console.error("[v0] Failed to send email notification:", emailError)
        // Don't fail the request if email fails
      }
    }

    return NextResponse.json({
      success: true,
      submission: updatedSubmission[0],
      message: `Submission ${decision.toLowerCase()} successfully`,
      ...(registrationWarning ? { registrationWarning } : {}),
    })
  } catch (error) {
    console.error("Error submitting decision:", error)
    return NextResponse.json(
      { error: "Failed to submit decision" },
      { status: 500 }
    )
  }
}

// GET /api/editorial/decisions - Get decision history
export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if user has editorial permissions
    if (!["ADMIN", "SUPERADMIN", "EDITORIAL"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const orgId = session.organizationId
    const { searchParams } = new URL(request.url)
    const submissionId = searchParams.get("submissionId")

    if (submissionId) {
      // Get decision for a specific submission
      const submissions = await sql`
        SELECT id, status, "acceptedAt", "rejectedAt", "lastRevisionAt", "internalNotes"
        FROM "Submission"
        WHERE id = ${submissionId} AND "organizationId" = ${orgId}
        LIMIT 1
      `

      if (submissions.length === 0) {
        return NextResponse.json(
          { error: "Submission not found" },
          { status: 404 }
        )
      }

      return NextResponse.json({ decision: submissions[0] })
    }

    // Get all submissions with decisions
    const submissions = await sql`
      SELECT id, title, status, "acceptedAt", "rejectedAt", "lastRevisionAt", "updatedAt"
      FROM "Submission"
      WHERE "organizationId" = ${orgId}
        AND status IN ('ACCEPTED', 'REJECTED', 'REVISION_REQUESTED')
      ORDER BY "updatedAt" DESC
      LIMIT 100
    `

    return NextResponse.json({ decisions: submissions })
  } catch (error) {
    console.error("Error fetching decisions:", error)
    return NextResponse.json(
      { error: "Failed to fetch decisions" },
      { status: 500 }
    )
  }
}
