import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    // Use same auth method as stats API for consistency
    const session = await getSession()
    
    console.log("[v0] Editorial Submissions API: Session:", {
      id: session?.id,
      organizationId: session?.organizationId,
      role: session?.role,
    })

    if (!session) {
      console.log("[v0] Editorial Submissions API: No session")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if user has editorial access - must match UserRole enum values from lib/auth.ts
    if (!["ADMIN", "EDITORIAL", "SUPERADMIN"].includes(session.role)) {
      console.log("[v0] Editorial Submissions API: Forbidden, role:", session.role)
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const orgId = session.organizationId
    console.log("[v0] Editorial Submissions API: Querying for orgId:", orgId)

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const conferenceId = searchParams.get("conferenceId")
    const search = searchParams.get("search")
    const limit = parseInt(searchParams.get("limit") || "100")
    const offset = parseInt(searchParams.get("offset") || "0")

    // Get all submissions with author and conference info
    // Using parameterized query - filter in JS for now due to Neon template limitations
    const submissions = await sql`
      SELECT 
        s.id,
        s."submissionNumber",
        s.title,
        s.abstract,
        s.status,
        s.track,
        s."paperType",
        s.keywords,
        s.authors,
        s."fileUrl",
        s."fileName",
        s."reviewScore",
        s."reviewCount",
        s."submittedAt",
        s."createdAt",
        s."updatedAt",
        s."acceptedAt",
        s."rejectedAt",
        s."lastRevisionAt",
        s."internalNotes",
        s.metadata,
        c.id as "conferenceId",
        c.name as "conferenceName",
        c."shortDescription" as "conferenceShortName",
        u.id as "authorUserId",
        u."firstName" as "authorFirstName",
        u."lastName" as "authorLastName",
        u.email as "authorEmail",
        reg.status as "registrationStatus",
        reg."isPaid" as "registrationPaid"
      FROM "Submission" s
      LEFT JOIN "Conference" c ON s."conferenceId" = c.id
      LEFT JOIN "User" u ON s."authorId" = u.id
      LEFT JOIN "Registration" reg ON reg."userId" = s."authorId" AND reg."conferenceId" = s."conferenceId"
      WHERE s."organizationId" = ${orgId}
      ORDER BY s."createdAt" DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `
    
    console.log("[v0] Editorial Submissions API: Raw query returned", submissions.length, "submissions")

    // Get review counts and reviewer info for each submission
    const submissionIds = submissions.map((s: any) => s.id)
    
    let reviews: any[] = []
    if (submissionIds.length > 0) {
      reviews = await sql`
        SELECT 
          r."submissionId",
          r.id as "reviewId",
          r.status as "reviewStatus",
          r."reviewerId",
          r."overallScore",
          r.recommendation,
          r."completedAt",
          r."dueDate",
          u."firstName" as "reviewerFirstName",
          u."lastName" as "reviewerLastName"
        FROM "Review" r
        LEFT JOIN "User" u ON r."reviewerId" = u.id
        WHERE r."submissionId" = ANY(${submissionIds})
      `
    }

    // Group reviews by submission
    const reviewsBySubmission: Record<string, any[]> = {}
    for (const review of reviews) {
      if (!reviewsBySubmission[review.submissionId]) {
        reviewsBySubmission[review.submissionId] = []
      }
      reviewsBySubmission[review.submissionId].push(review)
    }

    // Transform submissions with review data
    const transformedSubmissions = submissions.map((s: any) => {
      const submissionReviews = reviewsBySubmission[s.id] || []
      const completedReviews = submissionReviews.filter((r: any) => r.reviewStatus === "COMPLETED")
      const totalReviewers = submissionReviews.length
      const completedCount = completedReviews.length

      // Calculate average score from completed reviews
      let avgScore = null
      if (completedReviews.length > 0) {
        const totalScore = completedReviews.reduce((sum: number, r: any) => sum + (r.overallScore || 0), 0)
        avgScore = (totalScore / completedReviews.length).toFixed(1)
      }

      // Get author display name
      const authors = typeof s.authors === "string" ? JSON.parse(s.authors) : (s.authors || [])
      const primaryAuthor = authors[0] || {}
      const authorName = primaryAuthor.name || primaryAuthor.fullName || 
        `${s.authorFirstName || ""} ${s.authorLastName || ""}`.trim() || "Unknown Author"
      const additionalAuthors = authors.length > 1 ? authors.length - 1 : 0

      return {
        id: s.id,
        submissionNumber: s.submissionNumber,
        title: s.title,
        abstract: s.abstract,
        status: s.status,
        track: s.track,
        paperType: s.paperType,
        keywords: typeof s.keywords === "string" ? JSON.parse(s.keywords) : (s.keywords || []),
        fileUrl: s.fileUrl,
        fileName: s.fileName,
        author: {
          name: authorName,
          email: s.authorEmail || primaryAuthor.email,
          additionalCount: additionalAuthors,
        },
        conference: {
          id: s.conferenceId,
          name: s.conferenceName,
          shortName: s.conferenceShortName,
        },
        reviews: {
          total: totalReviewers,
          completed: completedCount,
          pending: totalReviewers - completedCount,
          allCompleted: totalReviewers > 0 && completedCount === totalReviewers,
          avgScore: avgScore,
        },
        reviewers: submissionReviews.map((r: any) => ({
          id: r.reviewerId,
          name: `${r.reviewerFirstName || ""} ${r.reviewerLastName || ""}`.trim(),
          status: r.reviewStatus,
          score: r.overallScore,
          recommendation: r.recommendation,
          completedAt: r.completedAt,
          dueDate: r.dueDate,
        })),
        submittedAt: s.submittedAt,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
        acceptedAt: s.acceptedAt,
        rejectedAt: s.rejectedAt,
        lastRevisionAt: s.lastRevisionAt,
        metadata: typeof s.metadata === "string" ? JSON.parse(s.metadata) : (s.metadata || {}),
        registrationStatus: s.registrationPaid ? "CONFIRMED" : (s.registrationStatus || null),
      }
    })

    // Get total count for pagination
    const countResult = await sql`
      SELECT COUNT(*) as total
      FROM "Submission" s
      WHERE s."organizationId" = ${orgId}
    `

    // Group submissions by status for Kanban view
    const groupedByStatus = {
      SUBMITTED: transformedSubmissions.filter((s: any) => s.status === "SUBMITTED"),
      UNDER_REVIEW: transformedSubmissions.filter((s: any) => s.status === "UNDER_REVIEW"),
      AWAITING_DECISION: transformedSubmissions.filter((s: any) => 
        s.status === "UNDER_REVIEW" && s.reviews.allCompleted
      ),
      REVISION_REQUESTED: transformedSubmissions.filter((s: any) => s.status === "REVISION_REQUESTED"),
      ACCEPTED: transformedSubmissions.filter((s: any) => s.status === "ACCEPTED"),
      REJECTED: transformedSubmissions.filter((s: any) => s.status === "REJECTED"),
    }

    return NextResponse.json({
      submissions: transformedSubmissions,
      grouped: groupedByStatus,
      total: parseInt(countResult[0].total),
      limit,
      offset,
    })
  } catch (error) {
    console.error("Error fetching editorial submissions:", error)
    return NextResponse.json(
      { error: "Failed to fetch submissions" },
      { status: 500 }
    )
  }
}
