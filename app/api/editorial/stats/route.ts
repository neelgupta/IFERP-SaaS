import { neon } from "@neondatabase/serverless"
import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth"

export async function GET() {
  try {
    const session = await getSession()
    console.log("[v0] Editorial Stats API: Session:", session?.id, session?.organizationId, session?.role)

    if (!session) {
      console.log("[v0] Editorial Stats API: No session, returning 401")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const sql = neon(process.env.DATABASE_URL!)
    const orgId = session.organizationId

    console.log("[v0] Editorial Stats API: Querying for orgId:", orgId)

    // Fetch all stats in parallel for efficiency
    const [
      totalSubmissionsResult,
      pendingReviewResult,
      underReviewResult,
      awaitingDecisionResult,
      acceptedResult,
      rejectedResult,
      activeReviewersResult,
      overdueReviewsResult,
      recentSubmissionsResult,
      needsAssignmentResult,
      readyForDecisionResult,
      cameraReadyPendingResult,
    ] = await Promise.all([
      // Total submissions
      sql`SELECT COUNT(*) as count FROM "Submission" WHERE "organizationId" = ${orgId}`,
      // Pending review (SUBMITTED status, not yet assigned)
      sql`SELECT COUNT(*) as count FROM "Submission" WHERE "organizationId" = ${orgId} AND status = 'SUBMITTED'`,
      // Under review
      sql`SELECT COUNT(*) as count FROM "Submission" WHERE "organizationId" = ${orgId} AND status = 'UNDER_REVIEW'`,
      // Awaiting decision (reviews complete)
      sql`SELECT COUNT(*) as count FROM "Submission" WHERE "organizationId" = ${orgId} AND status = 'REVIEWS_COMPLETE'`,
      // Accepted
      sql`SELECT COUNT(*) as count FROM "Submission" WHERE "organizationId" = ${orgId} AND status = 'ACCEPTED'`,
      // Rejected
      sql`SELECT COUNT(*) as count FROM "Submission" WHERE "organizationId" = ${orgId} AND status = 'REJECTED'`,
      // Active reviewers (distinct reviewers with active assignments)
      sql`SELECT COUNT(DISTINCT "reviewerId") as count FROM "Review" WHERE "organizationId" = ${orgId} AND status IN ('ASSIGNED', 'IN_PROGRESS')`,
      // Overdue reviews
      sql`SELECT COUNT(*) as count FROM "Review" WHERE "organizationId" = ${orgId} AND "dueDate" < NOW() AND status NOT IN ('COMPLETED', 'DECLINED')`,
      // Recent submissions with author info
      sql`
        SELECT 
          s.id,
          s.title,
          s.status,
          s."submittedAt",
          s."submissionNumber",
          u."firstName",
          u."lastName",
          u.email,
          s."coAuthors",
          (SELECT COUNT(*) FROM "Review" r WHERE r."submissionId" = s.id) as "reviewerCount",
          3 as "maxReviewers"
        FROM "Submission" s
        LEFT JOIN "User" u ON s."authorId" = u.id
        WHERE s."organizationId" = ${orgId}
        ORDER BY s."createdAt" DESC
        LIMIT 5
      `,
      // Papers needing reviewer assignment (submitted but no reviews)
      sql`
        SELECT COUNT(*) as count 
        FROM "Submission" s 
        WHERE s."organizationId" = ${orgId} 
        AND s.status = 'SUBMITTED'
        AND (SELECT COUNT(*) FROM "Review" r WHERE r."submissionId" = s.id) = 0
      `,
      // Papers ready for decision (all reviews complete)
      sql`SELECT COUNT(*) as count FROM "Submission" WHERE "organizationId" = ${orgId} AND status = 'REVIEWS_COMPLETE'`,
      // Camera-ready pending approval
      sql`SELECT COUNT(*) as count FROM "Submission" WHERE "organizationId" = ${orgId} AND status = 'CAMERA_READY_PENDING'`,
    ])

    const stats = {
      totalSubmissions: Number.parseInt(totalSubmissionsResult[0]?.count || "0"),
      pendingReview: Number.parseInt(pendingReviewResult[0]?.count || "0"),
      underReview: Number.parseInt(underReviewResult[0]?.count || "0"),
      awaitingDecision: Number.parseInt(awaitingDecisionResult[0]?.count || "0"),
      accepted: Number.parseInt(acceptedResult[0]?.count || "0"),
      rejected: Number.parseInt(rejectedResult[0]?.count || "0"),
      activeReviewers: Number.parseInt(activeReviewersResult[0]?.count || "0"),
      overdueReviews: Number.parseInt(overdueReviewsResult[0]?.count || "0"),
    }

    console.log("[v0] Editorial Stats API: Stats computed:", stats)

    const pendingActions = [
      {
        type: "assign",
        count: Number.parseInt(needsAssignmentResult[0]?.count || "0"),
        label: "Papers need reviewer assignment",
      },
      {
        type: "decision",
        count: Number.parseInt(readyForDecisionResult[0]?.count || "0"),
        label: "Papers ready for decision",
      },
      { type: "overdue", count: Number.parseInt(overdueReviewsResult[0]?.count || "0"), label: "Overdue reviews" },
      {
        type: "camera-ready",
        count: Number.parseInt(cameraReadyPendingResult[0]?.count || "0"),
        label: "Camera-ready pending approval",
      },
    ]

    const recentSubmissions = recentSubmissionsResult.map((s: any) => ({
      id: s.id,
      submissionNumber: s.submissionNumber || s.id,
      title: s.title,
      authors:
        s.firstName && s.lastName
          ? `${s.firstName} ${s.lastName}${s.coAuthors?.length ? ", et al." : ""}`
          : s.email || "Unknown Author",
      status: s.status,
      reviewers: Number.parseInt(s.reviewerCount || "0"),
      maxReviewers: 3,
      submittedAt: s.submittedAt ? new Date(s.submittedAt).toISOString().split("T")[0] : "N/A",
    }))

    return NextResponse.json({
      stats,
      pendingActions,
      recentSubmissions,
    })
  } catch (error) {
    console.error("[v0] Editorial Stats API: Error:", error)
    return NextResponse.json({ error: "Failed to fetch editorial stats" }, { status: 500 })
  }
}
