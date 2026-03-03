import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import { nanoid } from "nanoid"

const sql = neon(process.env.DATABASE_URL!)

// GET - Retrieve user's drafts
export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    
    // getSession() returns user data at top level, not nested under .user
    const userId = session?.id
    if (!userId) {
      // Return empty drafts array for unauthenticated users
      return NextResponse.json({ drafts: [] })
    }

    const { searchParams } = new URL(request.url)
    const conferenceId = searchParams.get("conferenceId")

    // Use tagged template literals for Neon serverless driver
    // Query all drafts for the user, optionally filtered by conferenceId
    let drafts
    if (conferenceId) {
      // Check both the column and the formData JSON for conferenceId
      drafts = await sql`
        SELECT 
          d.id,
          d."userId",
          d."conferenceId",
          d."formData",
          d."currentStep",
          d.status,
          d."lastSavedAt",
          d."createdAt",
          d."updatedAt",
          COALESCE(c.name, d."formData"->>'conferenceName') as "conferenceName",
          COALESCE(c.slug, d."formData"->>'conferenceAcronym') as "conferenceShortName",
          d."formData"->>'title' as title,
          d."formData"->>'abstract' as abstract
        FROM "SubmissionDraft" d
        LEFT JOIN "Conference" c ON d."conferenceId" = c.id
        WHERE d."userId" = ${userId} 
          AND d.status = 'draft'
          AND (d."conferenceId" = ${conferenceId} OR d."formData"->>'conferenceId' = ${conferenceId})
        ORDER BY COALESCE(d."lastSavedAt", d."updatedAt") DESC
      `
    } else {
      // Return ALL drafts for the user (includes drafts with NULL conferenceId)
      drafts = await sql`
        SELECT 
          d.id,
          d."userId",
          d."conferenceId",
          d."formData",
          d."currentStep",
          d.status,
          d."lastSavedAt",
          d."createdAt",
          d."updatedAt",
          COALESCE(c.name, d."formData"->>'conferenceName') as "conferenceName",
          COALESCE(c.slug, d."formData"->>'conferenceAcronym') as "conferenceShortName",
          d."formData"->>'title' as title,
          d."formData"->>'abstract' as abstract
        FROM "SubmissionDraft" d
        LEFT JOIN "Conference" c ON d."conferenceId" = c.id
        WHERE d."userId" = ${userId} AND d.status = 'draft'
        ORDER BY COALESCE(d."lastSavedAt", d."updatedAt") DESC
      `
    }

    return NextResponse.json({ drafts })
  } catch (error) {
    console.error("Error fetching drafts:", error)
    return NextResponse.json({ error: "Failed to fetch drafts" }, { status: 500 })
  }
}

// POST - Create or update a draft
export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get the user's actual organizationId from the database to ensure RLS policies work
    const userResult = await sql`
      SELECT "organizationId" FROM "User" WHERE id = ${session.id}
    `
    const userOrgId = userResult[0]?.organizationId || session.organizationId

    const body = await request.json()
    const {
      draftId,
      conferenceId,
      trackId,
      formData,
      authors,
      files,
      currentStep,
      selectedServices,
    } = body

    // Validate required fields
    if (!conferenceId) {
      return NextResponse.json({ error: "Conference ID is required" }, { status: 400 })
    }

    const fullFormData = {
      ...formData,
      authors,
      files,
      currentStep,
      selectedServices,
    }

    const now = new Date().toISOString()

    if (draftId) {
      // Update existing draft (use session.id - getSession returns user data at top level)
      await sql`
        UPDATE "SubmissionDraft"
        SET 
          "trackId" = ${trackId},
          "formData" = ${JSON.stringify(fullFormData)},
          "currentStep" = ${currentStep || 1},
          "updatedAt" = ${now}
        WHERE id = ${draftId} AND "userId" = ${session.id}
      `

      return NextResponse.json({ 
        draftId, 
        message: "Draft saved",
        savedAt: now 
      })
    } else {
      // Create new draft using user's organizationId from DB for RLS
      const newDraftId = `draft_${nanoid(12)}`

      await sql`
        INSERT INTO "SubmissionDraft" (
          id, "userId", "organizationId", "formData", 
          "currentStep", status, "lastSavedAt", "createdAt", "updatedAt"
        )
        VALUES (
          ${newDraftId}, ${session.id}, ${userOrgId},
          ${JSON.stringify(fullFormData)}, ${currentStep || 1}, 'draft', ${now}, ${now}, ${now}
        )
      `

      // Check if this is a new lead (first draft for this user)
      const existingLeads = await sql`
        SELECT id FROM "SubmissionLead"
        WHERE "userId" = ${session.id}
        LIMIT 1
      `

      if (existingLeads.length === 0) {
        // Create lead capture
        const leadId = `lead_${nanoid(12)}`
        await sql`
          INSERT INTO "SubmissionLead" (
            id, "userId", "organizationId", "draftId", "capturedAt",
            "authorName", "authorEmail", status, "createdAt", "updatedAt"
          )
          VALUES (
            ${leadId}, ${session.id}, ${userOrgId}, ${newDraftId}, ${now},
            ${session.firstName || ''}, ${session.email || ''}, 'new', ${now}, ${now}
          )
        `
      }

      return NextResponse.json({ 
        draftId: newDraftId, 
        message: "Draft created",
        savedAt: now,
        isNewDraft: true
      })
    }
  } catch (error) {
    console.error("Error saving draft:", error)
    return NextResponse.json({ error: "Failed to save draft" }, { status: 500 })
  }
}

// DELETE - Delete a draft
export async function DELETE(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const draftId = searchParams.get("draftId")

    if (!draftId) {
      return NextResponse.json({ error: "Draft ID is required" }, { status: 400 })
    }

    // getSession() returns user data at top level, not nested under .user
    await sql`
      UPDATE "SubmissionDraft"
      SET status = 'abandoned', "updatedAt" = ${new Date().toISOString()}
      WHERE id = ${draftId} AND "userId" = ${session.id}
    `

    return NextResponse.json({ message: "Draft deleted" })
  } catch (error) {
    console.error("Error deleting draft:", error)
    return NextResponse.json({ error: "Failed to delete draft" }, { status: 500 })
  }
}
