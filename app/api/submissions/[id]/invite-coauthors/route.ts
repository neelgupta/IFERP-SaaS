import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import { getTenantFromRequest } from "@/lib/api-helpers"
import { sendEmail } from "@/lib/email"
import { randomBytes } from "crypto"
import { getSuggestedActions, generateCoAuthorEmail } from "@/lib/coauthor-utils"

const sql = neon(process.env.DATABASE_URL!)

function generateInvitationToken(): string {
  return randomBytes(32).toString("hex")
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id: submissionId } = await params
    const tenant = await getTenantFromRequest(request)

    // Get the submission with co-authors
    const submissions = await sql`
      SELECT s.*, c.name as "conferenceName", c."shortName" as "conferenceShortName",
             s.track as "trackName"
      FROM "Submission" s
      JOIN "Conference" c ON c.id = s."conferenceId"
      WHERE s.id = ${submissionId}
        AND s."organizationId" = ${tenant.id}
        AND s."authorId" = ${session.id}
    `

    if (submissions.length === 0) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    const submission = submissions[0]

    // Get co-authors from SubmissionAuthor table (exclude primary author)
    const coAuthors = await sql`
      SELECT * FROM "SubmissionAuthor"
      WHERE "submissionId" = ${submissionId}
        AND role != 'PRIMARY'
      ORDER BY "authorOrder" ASC
    `

    if (coAuthors.length === 0) {
      return NextResponse.json({ error: "No co-authors to invite" }, { status: 400 })
    }

    // Get primary author details
    const primaryAuthors = await sql`
      SELECT "firstName", "lastName", email FROM "User"
      WHERE id = ${session.id}
    `
    const primaryAuthor = primaryAuthors[0]

    const invitedAuthors: any[] = []
    const errors: any[] = []

    for (let index = 0; index < coAuthors.length; index++) {
      const coAuthor = coAuthors[index]
      
      // Determine role based on position
      const role = index === 0 ? "SECONDARY" : "COAUTHOR"
      
      try {
        // Check if already invited
        const existing = await sql`
          SELECT id, "invitationStatus" FROM "SubmissionAuthor"
          WHERE "submissionId" = ${submissionId}
            AND email = ${coAuthor.email}
        `

        let invitationToken: string
        let submissionAuthorId: string
        let isExistingUser = false

        // Check if co-author has existing user account (by email, phone, OR whatsapp)
        const existingUsers = await sql`
          SELECT id, email, "firstName", "lastName" FROM "User" 
          WHERE email = ${coAuthor.email}
             OR (phone = ${coAuthor.phone} AND "phoneCountryCode" = ${coAuthor.phoneCountryCode} AND phone IS NOT NULL AND phone != '')
             OR ("whatsappNumber" = ${coAuthor.whatsapp} AND "whatsappCountryCode" = ${coAuthor.whatsappCountryCode} AND "whatsappNumber" IS NOT NULL AND "whatsappNumber" != '')
          LIMIT 1
        `
        const existingUserId = existingUsers.length > 0 ? existingUsers[0].id : null
        isExistingUser = existingUsers.length > 0

        if (existing.length > 0) {
          // Already exists - regenerate token if not accepted
          if (existing[0].invitationStatus === "ACCEPTED") {
            invitedAuthors.push({
              email: coAuthor.email,
              status: "already_accepted",
            })
            continue
          }
          
          invitationToken = generateInvitationToken()
          await sql`
            UPDATE "SubmissionAuthor"
            SET "invitationToken" = ${invitationToken},
                "invitationSentAt" = NOW(),
                "invitationStatus" = 'PENDING',
                "userId" = ${existingUserId}
            WHERE id = ${existing[0].id}
          `
          submissionAuthorId = existing[0].id
        } else {
          invitationToken = generateInvitationToken()
          
          // Create SubmissionAuthor record
          const insertResult = await sql`
            INSERT INTO "SubmissionAuthor" (
              id, "submissionId", "userId", email, "firstName", "lastName",
              affiliation, country, orcid, role, "sortOrder",
              "isCorresponding", "invitationToken", "invitationSentAt",
              "invitationStatus", "canMakePayment", "canViewComments",
              "canDownloadCertificate", "createdAt", "updatedAt"
            )
            VALUES (
              gen_random_uuid(),
              ${submissionId},
              ${existingUserId},
              ${coAuthor.email},
              ${coAuthor.firstName},
              ${coAuthor.lastName},
              ${coAuthor.affiliation},
              ${coAuthor.country},
              ${coAuthor.orcid},
              ${role},
              ${index + 1},
              ${coAuthor.isCorresponding || false},
              ${invitationToken},
              NOW(),
              'PENDING',
              ${role === "SECONDARY"},
              true,
              true,
              NOW(),
              NOW()
            )
            RETURNING id
          `
          submissionAuthorId = insertResult[0].id
        }

        // Build appropriate email based on whether user exists
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://cms.iferp.in"
        const inviteUrl = `${baseUrl}/coauthor/invite/${invitationToken}`
        const loginUrl = `${baseUrl}/login`
        const registerUrl = `${baseUrl}/register?email=${encodeURIComponent(coAuthor.email)}&name=${encodeURIComponent(`${coAuthor.firstName} ${coAuthor.lastName}`)}&affiliation=${encodeURIComponent(coAuthor.affiliation || '')}`
        
        // Determine suggested actions based on submission status
        const suggestedActions = getSuggestedActions(submission.status, isExistingUser, role)
        
        const emailHtml = generateCoAuthorEmail({
          coAuthorName: `${coAuthor.firstName} ${coAuthor.lastName}`,
          role,
          paperTitle: submission.title,
          conferenceName: submission.conferenceName,
          conferenceShortName: submission.conferenceShortName,
          trackName: submission.trackName,
          primaryAuthorName: `${primaryAuthor.firstName} ${primaryAuthor.lastName}`,
          isExistingUser,
          inviteUrl,
          loginUrl,
          registerUrl,
          suggestedActions,
          submissionStatus: submission.status,
        })

        await sendEmail({
          to: coAuthor.email,
          subject: `[${submission.conferenceShortName || submission.conferenceName}] You've been added as a co-author`,
          html: emailHtml,
        })

        // Create in-app notification for existing users
        if (isExistingUser && existingUserId) {
          await sql`
            INSERT INTO "Notification" (
              id, "userId", type, title, message, metadata, "createdAt"
            )
            VALUES (
              gen_random_uuid(),
              ${existingUserId},
              'COAUTHOR_ADDED',
              ${'Added as Co-Author'},
              ${`${primaryAuthor.firstName} ${primaryAuthor.lastName} added you as a ${role === 'SECONDARY' ? 'secondary author' : 'co-author'} on "${submission.title}"`},
              ${JSON.stringify({
                submissionId,
                paperTitle: submission.title,
                conferenceName: submission.conferenceName,
                conferenceShortName: submission.conferenceShortName,
                primaryAuthorName: `${primaryAuthor.firstName} ${primaryAuthor.lastName}`,
                role,
                suggestedActions,
              })},
              NOW()
            )
          `
        }

        invitedAuthors.push({
          email: coAuthor.email,
          role,
          status: "invited",
          isExistingUser,
        })

      } catch (error) {
        console.error(`Failed to invite ${coAuthor.email}:`, error)
        errors.push({
          email: coAuthor.email,
          error: "Failed to send invitation",
        })
      }
    }

    // Also create a record for the primary author
    const existingPrimary = await sql`
      SELECT id FROM "SubmissionAuthor"
      WHERE "submissionId" = ${submissionId}
        AND email = ${primaryAuthor.email}
    `

    if (existingPrimary.length === 0) {
      await sql`
        INSERT INTO "SubmissionAuthor" (
          id, "submissionId", "userId", email, "firstName", "lastName",
          role, "sortOrder", "isCorresponding", "invitationStatus",
          "canMakePayment", "canViewComments", "canDownloadCertificate",
          "createdAt", "updatedAt"
        )
        VALUES (
          gen_random_uuid(),
          ${submissionId},
          ${session.id},
          ${primaryAuthor.email},
          ${primaryAuthor.firstName},
          ${primaryAuthor.lastName},
          'PRIMARY',
          0,
          true,
          'ACCEPTED',
          true,
          true,
          true,
          NOW(),
          NOW()
        )
      `
    }

    return NextResponse.json({
      success: true,
      invited: invitedAuthors,
      errors: errors.length > 0 ? errors : undefined,
    })

  } catch (error) {
    console.error("Invite co-authors error:", error)
    return NextResponse.json({ error: "Failed to invite co-authors" }, { status: 500 })
  }
}

// GET - Get invitation status for all co-authors
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id: submissionId } = await params
    const tenant = await getTenantFromRequest(request)

    // Verify user owns the submission
    const submissions = await sql`
      SELECT id FROM "Submission"
      WHERE id = ${submissionId}
        AND "organizationId" = ${tenant.id}
        AND "authorId" = ${session.id}
    `

    if (submissions.length === 0) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    // Get all submission authors with their status
    const authors = await sql`
      SELECT 
        sa.id,
        sa.email,
        sa."firstName",
        sa."lastName",
        sa.role,
        sa."sortOrder",
        sa."invitationStatus",
        sa."invitationSentAt",
        sa."invitationAcceptedAt",
        sa."canMakePayment",
        u.id as "linkedUserId"
      FROM "SubmissionAuthor" sa
      LEFT JOIN "User" u ON u.id = sa."userId"
      WHERE sa."submissionId" = ${submissionId}
      ORDER BY sa."sortOrder" ASC
    `

    return NextResponse.json({ authors })

  } catch (error) {
    console.error("Get co-authors error:", error)
    return NextResponse.json({ error: "Failed to fetch co-authors" }, { status: 500 })
  }
}
