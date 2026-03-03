import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { getTenantFromRequest } from "@/lib/api-helpers"
import { sql } from "@/lib/db"
import { syncSubmissionToZoho } from "@/lib/zoho-sync"

// Helper to generate submission number in format: YYYY-MM-DD-NNNNNN
// The counter resets each day, allowing up to 999,999 papers per day
async function generateSubmissionNumber(): Promise<string> {
  // Get today's date in YYYY-MM-DD format (UTC for consistency)
  const now = new Date()
  const year = now.getUTCFullYear()
  const month = String(now.getUTCMonth() + 1).padStart(2, '0')
  const day = String(now.getUTCDate()).padStart(2, '0')
  const today = `${year}-${month}-${day}`
  
  // Atomically increment the counter for today using UPSERT
  const result = await sql`
    INSERT INTO "PaperIdCounter" ("date", "lastNumber", "updatedAt")
    VALUES (${today}::date, 1, NOW())
    ON CONFLICT ("date") 
    DO UPDATE SET 
      "lastNumber" = "PaperIdCounter"."lastNumber" + 1,
      "updatedAt" = NOW()
    RETURNING "lastNumber"
  `
  
  const sequentialNumber = result[0].lastNumber
  const paddedNumber = String(sequentialNumber).padStart(6, '0')
  
  // Format: YYYY-MM-DD-NNNNNN (e.g., 2024-01-15-000001)
  return `${today}-${paddedNumber}`
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)

    const body = await request.json()
    const { id, conferenceId, trackId, type, title, abstract, keywords, allAuthors, coAuthors, files, draftId, primaryAuthor } = body

    // Validate required fields with specific error messages
    const missingFields: string[] = []
    if (!conferenceId) missingFields.push("conferenceId")
    if (!trackId) missingFields.push("trackId")
    if (!title) missingFields.push("title")
    if (!abstract) missingFields.push("abstract")
    if (!keywords || !Array.isArray(keywords)) missingFields.push("keywords")
    else if (keywords.length < 3) missingFields.push("keywords (need at least 3)")
    
    if (missingFields.length > 0) {
      console.error("[v0] Missing fields:", missingFields, "Body:", body)
      return NextResponse.json({ 
        error: `Missing required fields: ${missingFields.join(", ")}` 
      }, { status: 400 })
    }

    // Check for manuscript
    const hasManuscript = files?.some((f: any) => f.fileType === "manuscript")
    if (!hasManuscript) {
      return NextResponse.json({ error: "Manuscript file is required" }, { status: 400 })
    }

    // Get conference and validate
    const conferenceResult = await sql`
      SELECT id, name, "organizationId", tracks
      FROM "Conference"
      WHERE id = ${conferenceId}
      LIMIT 1
    `
    
    if (conferenceResult.length === 0) {
      return NextResponse.json({ error: "Conference not found" }, { status: 404 })
    }

    const conference = conferenceResult[0]
    
    // Get track name from the conference tracks JSONB
    let trackName = ""
    if (conference.tracks && Array.isArray(conference.tracks)) {
      const track = conference.tracks.find((t: any) => t.id === trackId)
      trackName = track?.name || ""
    }
    
    // Use the conference's organizationId for the submission
    const submissionOrgId = tenant.id === 'default' ? conference.organizationId : tenant.id

    // Get manuscript file details
    const manuscriptFile = files.find((f: any) => f.fileType === "manuscript")
    const fileUrl = manuscriptFile?.fileUrl || null
    const fileName = manuscriptFile?.fileName || null
    const fileSize = manuscriptFile?.fileSize || null

    // Map submission type
    const paperType = type === "ABSTRACT" ? "ABSTRACT" : "FULL_PAPER"

    // Generate submission number in YYYY-MM-DD-NNNNNN format
    const submissionNumber = await generateSubmissionNumber()

    // Format ALL authors (primary + co-authors) as JSONB for display in My Submissions
    // Use allAuthors from the form submission which contains full author details
    const allAuthorsArray = (allAuthors && allAuthors.length > 0)
      ? allAuthors.map((author: any, index: number) => ({
          salutation: author.salutation || "",
          firstName: author.firstName || "",
          lastName: author.lastName || "",
          name: `${author.salutation ? author.salutation + ' ' : ''}${author.firstName || ""} ${author.lastName || ""}`.trim() || (author.isPrimary ? "Primary Author" : "Co-Author"),
          email: author.email || "",
          affiliation: author.affiliation || "",
          country: author.country || "",
          mobile: author.mobile || "",
          mobileCountryCode: author.mobileCountryCode || "",
          whatsapp: author.whatsapp || "",
          whatsappCountryCode: author.whatsappCountryCode || "",
          orcid: author.orcid || "",
          scopusId: author.scopusId || "",
          category: author.category || "",
          isPrimary: author.isPrimary || false,
          isCorresponding: author.isCorresponding || false,
          sortOrder: index,
        }))
      : []
    
    const authorsJson = JSON.stringify(allAuthorsArray)
    
    // Format co-authors as JSONB (for backwards compatibility)
    const coAuthorsJson = coAuthors && coAuthors.length > 0 
      ? JSON.stringify(coAuthors.map((author: any, index: number) => ({
          firstName: author.firstName || "",
          lastName: author.lastName || "",
          email: author.email || "",
          affiliation: author.affiliation || "",
          country: author.country || "",
          orcid: author.orcid || "",
          isCorresponding: author.isCorresponding || false,
          sortOrder: index,
        })))
      : null

    // Format supplementary files
    const supplementaryFiles = files
      .filter((f: any) => f.fileType !== "manuscript")
      .map((f: any) => ({
        fileUrl: f.fileUrl,
        fileName: f.fileName,
        fileSize: f.fileSize,
        fileType: f.fileType,
        mimeType: f.mimeType || "application/octet-stream",
      }))

    const supplementaryFilesJson = supplementaryFiles.length > 0 
      ? JSON.stringify(supplementaryFiles) 
      : null

    // Create submission using raw SQL to match actual database schema
    let submissionId: string

    console.log("[v0] Creating submission with data:", {
      conferenceId,
      trackId,
      trackName,
      type: paperType,
      title: title?.substring(0, 50),
      keywordsCount: keywords?.length,
      coAuthorsCount: coAuthors?.length,
      filesCount: files?.length,
      submissionOrgId,
      authorId: session.id,
    })

    if (id) {
      // Update existing submission
      const updateResult = await sql`
        UPDATE "Submission"
        SET
          "conferenceId" = ${conferenceId},
          track = ${trackName},
          "paperType" = ${paperType},
          title = ${title},
          abstract = ${abstract},
          keywords = ${JSON.stringify(keywords)}::jsonb,
          "fileUrl" = ${fileUrl},
          "fileName" = ${fileName},
          "fileSize" = ${fileSize},
          "coAuthors" = ${coAuthorsJson}::jsonb,
          "supplementaryFiles" = ${supplementaryFilesJson}::jsonb,
          status = 'UNDER_REVIEW',
          "submittedAt" = NOW(),
          "updatedAt" = NOW()
        WHERE id = ${id}
        RETURNING id
      `
      submissionId = updateResult[0]?.id || id
    } else {
      // Create new submission
      const insertResult = await sql`
        INSERT INTO "Submission" (
          id,
          "organizationId",
          "conferenceId",
          "authorId",
          "submissionNumber",
          track,
          "paperType",
          title,
          abstract,
          keywords,
          "fileUrl",
          "fileName",
          "fileSize",
          authors,
          "coAuthors",
          "supplementaryFiles",
          status,
          "submittedAt",
          "createdAt",
          "updatedAt"
        ) VALUES (
          gen_random_uuid()::text,
          ${submissionOrgId},
          ${conferenceId},
          ${session.id},
          ${submissionNumber},
          ${trackName},
          ${paperType},
          ${title},
          ${abstract},
          ${JSON.stringify(keywords)}::jsonb,
          ${fileUrl},
          ${fileName},
          ${fileSize},
          ${authorsJson}::jsonb,
          ${coAuthorsJson}::jsonb,
          ${supplementaryFilesJson}::jsonb,
          'UNDER_REVIEW',
          NOW(),
          NOW(),
          NOW()
        )
        RETURNING id
      `
      submissionId = insertResult[0].id
    }

    // Create SubmissionAuthor entry for the primary author
    await sql`
      INSERT INTO "SubmissionAuthor" (
        id,
        "submissionId",
        "organizationId",
        "userId",
        email,
        "firstName",
        "lastName",
        role,
        "authorOrder",
        "isCorresponding",
        "invitationStatus",
        "createdAt",
        "updatedAt"
      )
      SELECT
        gen_random_uuid()::text,
        ${submissionId},
        ${submissionOrgId},
        ${session.id},
        u.email,
        u."firstName",
        u."lastName",
        'primary',
        0,
        true,
        'accepted',
        NOW(),
        NOW()
      FROM "User" u
      WHERE u.id = ${session.id}
      ON CONFLICT DO NOTHING
    `

    // Create SubmissionAuthor entries for co-authors
    if (coAuthors && coAuthors.length > 0) {
      for (let i = 0; i < coAuthors.length; i++) {
        const author = coAuthors[i]
        await sql`
          INSERT INTO "SubmissionAuthor" (
            id,
            "submissionId",
            "organizationId",
            email,
            "firstName",
            "lastName",
            affiliation,
            country,
            orcid,
            role,
            "authorOrder",
            "isCorresponding",
            "invitationStatus",
            "createdAt",
            "updatedAt"
          ) VALUES (
            gen_random_uuid()::text,
            ${submissionId},
            ${submissionOrgId},
            ${author.email || ""},
            ${author.firstName || ""},
            ${author.lastName || ""},
            ${author.affiliation || null},
            ${author.country || null},
            ${author.orcid || null},
            'co-author',
            ${i + 1},
            ${author.isCorresponding || false},
            'pending',
            NOW(),
            NOW()
          )
          ON CONFLICT DO NOTHING
        `
      }
    }

    // Create notification
    await sql`
      INSERT INTO "Notification" (
        id,
        "organizationId",
        "userId",
        type,
        title,
        message,
        "actionUrl",
        "isRead",
        "createdAt",
        "updatedAt"
      ) VALUES (
        gen_random_uuid()::text,
        ${submissionOrgId},
        ${session.id},
        'SUBMISSION',
        'Paper Submitted',
        ${'Your paper "' + title + '" has been submitted successfully.'},
        ${'/submissions/' + submissionId},
        false,
        NOW(),
        NOW()
      )
    `

    // Delete the draft after successful submission
    if (draftId) {
      await sql`
        DELETE FROM "SubmissionDraft" WHERE id = ${draftId}
      `
    }

    // Fire-and-forget: Sync to Zoho CRM
    const primaryAuth = allAuthorsArray.find((a: any) => a.isPrimary) || allAuthorsArray[0]
    syncSubmissionToZoho(submissionOrgId, {
      id: submissionId,
      title,
      status: "UNDER_REVIEW",
      authorEmail: primaryAuth?.email || session.email || "",
      authorName: primaryAuth ? `${primaryAuth.firstName} ${primaryAuth.lastName}`.trim() : session.name || "",
      conferenceName: conference.name,
    })

    return NextResponse.json({
      id: submissionId,
      submissionNumber: submissionNumber,
      message: "Submission successful",
    })
  } catch (error: any) {
    console.error("Submission error:", error)
    console.error("Error message:", error?.message)
    console.error("Error stack:", error?.stack)
    
    // Include more detail in the response for debugging
    const errorMessage = error?.message || "Unknown error"
    const errorDetail = errorMessage.includes("violates") 
      ? errorMessage 
      : "Failed to submit paper"
      
    return NextResponse.json({ 
      error: errorDetail, 
      details: errorMessage 
    }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      // Return empty array for unauthenticated users
      return NextResponse.json([])
    }

    let tenantId: string | null = null
    try {
      const tenant = await getTenantFromRequest(request)
      tenantId = tenant?.id || null
    } catch {
      // If no tenant, just filter by authorId
      tenantId = null
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")

    // Build status filter
    let statusFilter = ""
    if (status && status !== "all") {
      statusFilter = `AND s.status = '${status}'`
    }

    // Build tenant filter
    let tenantFilter = ""
    if (tenantId) {
      tenantFilter = `AND s."organizationId" = '${tenantId}'`
    }

    const submissions = await sql`
      SELECT 
        s.id,
        s."organizationId",
        s."conferenceId",
        s."authorId",
        s."submissionNumber",
        s.track,
        s."paperType",
        s.title,
        s.abstract,
        s.keywords,
        s."fileUrl",
        s."fileName",
        s."fileSize",
        s.authors,
        s.status,
        s."submittedAt",
        s."acceptedAt",
        s."rejectedAt",
        s."reviewScore",
        s."reviewCount",
        s."createdAt",
        s."updatedAt",
        c.name as "conferenceName",
        c."shortDescription" as "conferenceShortName",
        (SELECT COUNT(*) FROM "Review" r WHERE r."submissionId" = s.id) as "reviewsCount",
        s.metadata
      FROM "Submission" s
      LEFT JOIN "Conference" c ON s."conferenceId" = c.id
      WHERE s."authorId" = ${session.id}
      ${tenantId ? sql`AND s."organizationId" = ${tenantId}` : sql``}
      ${status && status !== "all" ? sql`AND s.status = ${status}` : sql``}
      ORDER BY s."createdAt" DESC
    `

    // Transform to match expected format
    const formattedSubmissions = submissions.map((s: any) => ({
      ...s,
      // Use submissionNumber as paperId for display
      paperId: s.submissionNumber || `#${s.id.slice(0, 8)}`,
      // Parse authors from JSONB and format with name property for display
      authors: (() => {
        const authorsData = typeof s.authors === 'string' ? JSON.parse(s.authors) : (s.authors || [])
        return authorsData.map((a: any) => ({
          ...a,
          // Create name from firstName + lastName if not already present
          name: a.name || `${a.firstName || ''} ${a.lastName || ''}`.trim() || 'Unknown'
        }))
      })(),
      // Parse services from submission metadata
      services: (() => {
        // Service ID to name mapping
        const serviceNameMap: Record<string, string> = {
          "manuscript-editing": "Manuscript Editing",
          "plagiarism-check": "Plagiarism Check + Detailed Report",
          "journal-matching": "Journal Scope Matching",
          "proofreading": "Proofreading + Formatting",
          "peer-review": "Pre-submission Peer Review Feedback",
          "submission-assistance": "Journal Submission Assistance",
          "publication-pathway": "Publication Pathway - Scopus/WoS",
        }
        const metadata = typeof s.metadata === 'string' ? JSON.parse(s.metadata) : (s.metadata || {})
        const serviceIds = metadata.selectedServices || []
        // Return service IDs as objects with name and status for display
        return serviceIds.map((id: string) => ({ 
          id, 
          name: serviceNameMap[id] || id,
          status: "pending" as const
        }))
      })(),
      conference: {
        id: s.conferenceId,
        name: s.conferenceName,
        shortName: s.conferenceShortName,
      },
      track: {
        name: s.track,
      },
      _count: {
        reviews: Number(s.reviewsCount) || 0,
        coAuthors: (() => {
          const authorsData = typeof s.authors === 'string' ? JSON.parse(s.authors) : (s.authors || [])
          return Math.max(0, authorsData.length - 1)
        })(),
      },
    }))

    return NextResponse.json(formattedSubmissions || [])
  } catch (error) {
    console.error("Get submissions error:", error)
    // Return empty array on error to prevent client-side crashes
    return NextResponse.json([])
  }
}
