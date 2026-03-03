import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { sql } from "@/lib/db"
import { getTenantFromRequest } from "@/lib/api-helpers"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)

    const { id } = await params

    console.log("[v0] GET Submissions API - tenant:", { id: tenant.id, subdomain: tenant.subdomain })
    console.log("[v0] GET Submissions API - looking for submission:", id)

    // Detect if param is UUID or submissionNumber (paper ID like 2026-02-02-000001)
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)

    // Query submission with conference data - use separate queries since Neon doesn't support nested sql tags
    let submissions
    if (isUUID) {
      submissions = await sql`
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
          s."plagiarismScore",
          s."plagiarismReportUrl",
          s."acceptanceLetterUrl",
          s.metadata,
          s."createdAt",
          s."updatedAt",
          c.id as "conferenceId",
          c.name as "conferenceName",
          c."shortDescription" as "conferenceShortName",
          c."logoUrl" as "conferenceLogo",
          c."websiteUrl" as "conferenceWebsite",
          c."startDate" as "conferenceStartDate",
          c."endDate" as "conferenceEndDate"
        FROM "Submission" s
        LEFT JOIN "Conference" c ON s."conferenceId" = c.id
        WHERE s.id = ${id}
          AND s."organizationId" = ${tenant.id}
        LIMIT 1
      `
    } else {
      submissions = await sql`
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
          s."plagiarismScore",
          s."plagiarismReportUrl",
          s."acceptanceLetterUrl",
          s.metadata,
          s."createdAt",
          s."updatedAt",
          c.id as "conferenceId",
          c.name as "conferenceName",
          c."shortDescription" as "conferenceShortName",
          c."logoUrl" as "conferenceLogo",
          c."websiteUrl" as "conferenceWebsite",
          c."startDate" as "conferenceStartDate",
          c."endDate" as "conferenceEndDate"
        FROM "Submission" s
        LEFT JOIN "Conference" c ON s."conferenceId" = c.id
        WHERE s."submissionNumber" = ${id}
          AND s."organizationId" = ${tenant.id}
        LIMIT 1
      `
    }

    if (submissions.length === 0) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    const s = submissions[0]

    // Check authorization
    const isAuthor = s.authorId === session.id
    // Check session.role - must match UserRole enum values from lib/auth.ts
    const userRole = session.role
    const isEditorialUser = ["ADMIN", "EDITORIAL", "SUPERADMIN"].includes(userRole)

    console.log("[v0] GET Submissions API - auth check:", { 
      isAuthor, 
      isEditorialUser, 
      userRole,
      authorId: s.authorId, 
      sessionId: session.id 
    })

    if (!isAuthor && !isEditorialUser) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Fetch reviews separately
    const reviews = await sql`
      SELECT 
        id,
        "reviewerId",
        recommendation,
        "commentsToAuthor",
        scores,
        "overallScore",
        "confidenceLevel",
        "completedAt",
        "createdAt"
      FROM "Review"
      WHERE "submissionId" = ${s.id}
        AND status = 'COMPLETED'
      ORDER BY "createdAt" DESC
    `

    // Format the response
    const submission = {
      id: s.id,
      organizationId: s.organizationId,
      conferenceId: s.conferenceId,
      authorId: s.authorId,
      submissionNumber: s.submissionNumber,
      paperId: s.submissionNumber,
      track: s.track,
      paperType: s.paperType,
      title: s.title,
      abstract: s.abstract,
      keywords: typeof s.keywords === 'string' ? JSON.parse(s.keywords) : (s.keywords || []),
      fileUrl: s.fileUrl,
      fileName: s.fileName,
      fileSize: s.fileSize,
      // Construct files array for the client
      files: s.fileUrl ? [{
        id: s.id,
        name: s.fileName || 'manuscript.pdf',
        url: s.fileUrl,
        size: s.fileSize || 0,
        type: 'manuscript',
        uploadedAt: s.submittedAt || s.createdAt,
      }] : [],
      authors: typeof s.authors === 'string' ? JSON.parse(s.authors) : (s.authors || []),
      status: s.status,
      submittedAt: s.submittedAt,
      acceptedAt: s.acceptedAt,
      rejectedAt: s.rejectedAt,
      reviewScore: s.reviewScore,
      reviewCount: s.reviewCount,
      plagiarismScore: s.plagiarismScore,
      plagiarismReportUrl: s.plagiarismReportUrl,
      acceptanceLetterUrl: s.acceptanceLetterUrl,
      metadata: typeof s.metadata === 'string' ? JSON.parse(s.metadata) : (s.metadata || {}),
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      conference: {
        id: s.conferenceId,
        name: s.conferenceName,
        shortName: s.conferenceShortName,
        logo: s.conferenceLogo,
        website: s.conferenceWebsite,
        startDate: s.conferenceStartDate,
        endDate: s.conferenceEndDate,
      },
      reviews: reviews,
      // Parse services from metadata
      services: (() => {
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
        return serviceIds.map((serviceId: string) => ({
          id: serviceId,
          name: serviceNameMap[serviceId] || serviceId,
          status: "pending" as const
        }))
      })(),
    }

    return NextResponse.json(submission)
  } catch (error) {
    console.error("Get submission error:", error)
    return NextResponse.json({ error: "Failed to fetch submission" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)

    const { id } = await params

    // Detect if param is UUID or submissionNumber (paper ID like 2026-02-02-000001)
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)

    // Query submission - use separate queries since Neon doesn't support nested sql tags
    let submissions
    if (isUUID) {
      submissions = await sql`
        SELECT id, "authorId", status
        FROM "Submission"
        WHERE id = ${id}
          AND "organizationId" = ${tenant.id}
        LIMIT 1
      `
    } else {
      submissions = await sql`
        SELECT id, "authorId", status
        FROM "Submission"
        WHERE "submissionNumber" = ${id}
          AND "organizationId" = ${tenant.id}
        LIMIT 1
      `
    }

    if (submissions.length === 0) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    const submission = submissions[0]

    if (submission.authorId !== session.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Only allow deletion of drafts
    if (submission.status !== "DRAFT") {
      return NextResponse.json({ error: "Only draft submissions can be deleted" }, { status: 400 })
    }

    await sql`DELETE FROM "Submission" WHERE id = ${submission.id}`

    return NextResponse.json({ message: "Submission deleted" })
  } catch (error) {
    console.error("Delete submission error:", error)
    return NextResponse.json({ error: "Failed to delete submission" }, { status: 500 })
  }
}
