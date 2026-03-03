import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

// Save or update draft (auto-save endpoint)
// All data is stored in the formData JSONB column since the table only has:
// id, userId, conferenceId, organizationId, formData, currentStep, completedSteps,
// manuscriptUrl, manuscriptFileName, manuscriptFileSize, supplementaryFiles,
// status, lastSavedAt, leadCapturedAt, leadSentToEditorialAt, convertedAt, convertedToSubmissionId
export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    console.log("[v0] Draft API - session:", session ? { id: session.id, orgId: session.organizationId } : null)
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get the user's actual organizationId from the database to ensure RLS policies work
    const userResult = await sql`
      SELECT "organizationId" FROM "User" WHERE id = ${session.id}
    `
    const userOrgId = userResult[0]?.organizationId || session.organizationId
    console.log("[v0] Draft API - user organizationId from DB:", userOrgId)

    const body = await request.json()
    const { draftId, conferenceId, trackId, formData, authors, files, services, currentStep, conferenceName, conferenceAcronym, submissionType } = body
    console.log("[v0] Draft API - received:", { draftId, conferenceId, currentStep, hasFormData: !!formData })

    // Store all submission data in the formData JSONB column
    // Include conference info for easier retrieval when conferenceId FK isn't set
    const fullFormData = {
      ...(formData || {}),
      conferenceId: conferenceId || formData?.conferenceId || null,
      conferenceName: conferenceName || formData?.conferenceName || null,
      conferenceAcronym: conferenceAcronym || formData?.conferenceAcronym || null,
      submissionType: submissionType || formData?.submissionType || null,
      trackId: trackId || formData?.trackId || null,
      authors: authors || formData?.authors || [],
      files: files || formData?.files || {},
      services: services || formData?.services || [],
    }
    
    const formDataJson = JSON.stringify(fullFormData)
    console.log("[v0] Draft API - formData JSON length:", formDataJson.length)

    let finalDraftId: string

    if (draftId) {
      // Update existing draft - never touch conferenceId on update to avoid FK issues
      console.log("[v0] Draft API - updating existing draft:", draftId)
      finalDraftId = draftId
      const step = currentStep || 1
      
      await sql`
        UPDATE "SubmissionDraft"
        SET 
          "formData" = ${formDataJson}::jsonb,
          "currentStep" = ${step},
          "lastSavedAt" = NOW(),
          "updatedAt" = NOW()
        WHERE id = ${draftId} AND "userId" = ${session.id}
      `
      console.log("[v0] Draft API - update complete")
    } else {
      // Check if draft already exists for this user
      console.log("[v0] Draft API - checking for existing draft for user:", session.id)
      const existingDraft = await sql`
        SELECT id FROM "SubmissionDraft"
        WHERE "userId" = ${session.id}
        AND status = 'draft'
        ORDER BY "lastSavedAt" DESC
        LIMIT 1
      `
      console.log("[v0] Draft API - existing draft found:", existingDraft.length > 0 ? existingDraft[0].id : "none")

      if (existingDraft.length > 0) {
        // Update existing draft - never touch conferenceId to avoid FK issues
        finalDraftId = existingDraft[0].id
        const step = currentStep || 1
        await sql`
          UPDATE "SubmissionDraft"
          SET 
            "formData" = ${formDataJson}::jsonb,
            "currentStep" = ${step},
            "lastSavedAt" = NOW(),
            "updatedAt" = NOW()
          WHERE id = ${finalDraftId}
        `
        console.log("[v0] Draft API - updated existing draft")
      } else {
        // Create new draft - omit conferenceId entirely to avoid FK constraint
        // The formData already contains trackId which is what we need
        finalDraftId = `draft-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        const step = currentStep || 1
        console.log("[v0] Draft API - creating new draft:", finalDraftId)
        
        // Insert with organizationId from user's database record (required for RLS)
        // Use the actual user's organizationId from DB query above
        await sql`
          INSERT INTO "SubmissionDraft" (
            id, "userId", "organizationId", "formData", 
            "currentStep", status, "lastSavedAt", "createdAt", "updatedAt"
          ) VALUES (
            ${finalDraftId},
            ${session.id},
            ${userOrgId},
            ${formDataJson}::jsonb,
            ${step},
            'draft',
            NOW(),
            NOW(),
            NOW()
          )
        `
        console.log("[v0] Draft API - insert complete")

        // Capture lead if this is a new draft with meaningful data
        if (fullFormData?.title || authors?.some((a: { email?: string }) => a.email)) {
          await captureLeadIfNew(session.id, null, userOrgId, fullFormData, authors)
        }
      }
    }

    console.log("[v0] Draft API - success, returning draftId:", finalDraftId)
    return NextResponse.json({
      success: true,
      draftId: finalDraftId,
      savedAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error("[v0] Draft save error:", error)
    const errorMessage = error instanceof Error ? error.message : String(error)
    console.error("[v0] Draft save error message:", errorMessage)
    return NextResponse.json({ 
      error: "Failed to save draft",
      details: errorMessage
    }, { status: 500 })
  }
}

// Get existing draft
export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const conferenceId = searchParams.get("conferenceId")
    const draftId = searchParams.get("draftId")

    let draft

    if (draftId) {
      // Get specific draft by ID
      draft = await sql`
        SELECT * FROM "SubmissionDraft"
        WHERE id = ${draftId}
        AND "userId" = ${session.id}
        AND status = 'draft'
        LIMIT 1
      `
    } else if (conferenceId) {
      // Get draft for specific conference
      draft = await sql`
        SELECT * FROM "SubmissionDraft"
        WHERE "userId" = ${session.id}
        AND "conferenceId" = ${conferenceId}
        AND status = 'draft'
        ORDER BY "lastSavedAt" DESC
        LIMIT 1
      `
    } else {
      // Get most recent draft
      draft = await sql`
        SELECT * FROM "SubmissionDraft"
        WHERE "userId" = ${session.id}
        AND status = 'draft'
        ORDER BY "lastSavedAt" DESC
        LIMIT 1
      `
    }

    if (draft.length === 0) {
      return NextResponse.json({ draft: null })
    }

    return NextResponse.json({ draft: draft[0] })
  } catch (error) {
    console.error("Draft fetch error:", error)
    return NextResponse.json({ error: "Failed to fetch draft" }, { status: 500 })
  }
}

// Delete/mark draft as submitted
export async function DELETE(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const draftId = searchParams.get("draftId")

    if (!draftId) {
      return NextResponse.json({ error: "Draft ID required" }, { status: 400 })
    }

    await sql`
      UPDATE "SubmissionDraft"
      SET status = 'submitted', "updatedAt" = NOW()
      WHERE id = ${draftId} AND "userId" = ${session.id}
    `

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Draft delete error:", error)
    return NextResponse.json({ error: "Failed to delete draft" }, { status: 500 })
  }
}

// Update draft (PUT method for explicit updates)
export async function PUT(request: NextRequest) {
  // Delegate to POST for consistency
  return POST(request)
}

// Helper function to capture lead for editorial team notification
async function captureLeadIfNew(
  userId: string,
  conferenceId: string | null,
  organizationId: string,
  formData: { title?: string; abstract?: string; authors?: Array<{ firstName?: string; lastName?: string; email?: string; phone?: string }> } | null,
  authors: Array<{ firstName?: string; lastName?: string; name?: string; email?: string; mobile?: string; phone?: string }> | null
) {
  try {
    // Check if lead already captured for this user/conference
    const existingLead = await sql`
      SELECT id FROM "SubmissionLead"
      WHERE "userId" = ${userId}
      AND ("conferenceId" = ${conferenceId} OR (${conferenceId} IS NULL AND "conferenceId" IS NULL))
      LIMIT 1
    `

    if (existingLead.length > 0) {
      return // Lead already captured
    }

    // Get authors from either the authors array or from formData.authors
    const authorsList = authors || formData?.authors || []
    const primaryAuthor = authorsList?.[0]
    
    // Handle both name formats (name or firstName/lastName)
    const authorName = primaryAuthor?.name || 
      (primaryAuthor?.firstName && primaryAuthor?.lastName 
        ? `${primaryAuthor.firstName} ${primaryAuthor.lastName}` 
        : primaryAuthor?.firstName || null)

    const leadId = `lead-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    await sql`
      INSERT INTO "SubmissionLead" (
        id, "userId", "conferenceId", "organizationId", "authorName", "authorEmail", "authorPhone",
        "paperTitle", source, status, "capturedAt", "createdAt", "updatedAt"
      ) VALUES (
        ${leadId},
        ${userId},
        ${conferenceId},
        ${organizationId},
        ${authorName},
        ${primaryAuthor?.email || null},
        ${primaryAuthor?.mobile || primaryAuthor?.phone || null},
        ${formData?.title || null},
        'submission_draft',
        'new',
        NOW(),
        NOW(),
        NOW()
      )
    `
  } catch (error) {
    console.error("Lead capture error:", error)
    // Don't throw - lead capture failure shouldn't break draft save
  }
}
