import { NextResponse } from "next/server"
import { getSession, hasRole } from "@/lib/auth"
import { getMockData } from "@/lib/db"

export async function GET() {
  try {
    const session = await getSession()

    if (!session || !hasRole(session, "REVIEWER")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.id
    const organizationId = session.organizationId

    const mockData = getMockData()

    const orgReviews = mockData.reviews.filter((r) => r.reviewerId === userId)

    // Get review stats from mock data (already filtered by user)
    const pendingReviews = orgReviews.filter((r) => r.status === "PENDING").length
    const inProgressReviews = orgReviews.filter((r) => r.status === "IN_PROGRESS").length
    const completedReviews = orgReviews.filter((r) => r.status === "COMPLETED").length
    const overdueReviews = orgReviews.filter(
      (r) => (r.status === "PENDING" || r.status === "IN_PROGRESS") && r.deadline && new Date(r.deadline) < new Date(),
    ).length

    // Get reviewer profile
    const profile = mockData.reviewerProfiles.find((p) => p.userId === userId)

    // Get pending review assignments
    const pendingReviewsList = orgReviews
      .filter((r) => r.status === "PENDING" || r.status === "IN_PROGRESS")
      .sort((a, b) => {
        if (a.deadline && b.deadline) {
          return new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
        }
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      })
      .slice(0, 5)
      .map((review) => {
        const submission = mockData.submissions.find((s) => s.id === review.submissionId)
        const conference = submission ? mockData.conferences.find((c) => c.id === submission.conferenceId) : null

        return {
          id: review.id,
          status: review.status,
          deadline: review.deadline,
          submission: {
            id: submission?.id || "",
            title: submission?.title || "Unknown Submission",
            type: submission?.type || "RESEARCH_PAPER",
            conference: {
              shortName: conference?.shortName || "Unknown",
            },
          },
        }
      })

    return NextResponse.json({
      stats: {
        pendingReviews,
        inProgressReviews,
        completedReviews,
        overdueReviews,
        totalReviews: profile?.totalReviews || 0,
        avgRating: profile?.avgRating || null,
        currentWorkload: profile?.currentWorkload || 0,
        maxAssignments: profile?.maxAssignments || 5,
      },
      pendingReviews: pendingReviewsList,
    })
  } catch (error) {
    console.error("Reviewer dashboard error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
