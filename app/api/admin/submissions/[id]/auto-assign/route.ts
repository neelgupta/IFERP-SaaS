import { type NextRequest, NextResponse } from "next/server"
import { getSession, hasRole } from "@/lib/auth"
import { getTenantFromRequest } from "@/lib/api-helpers"
import { prisma } from "@/lib/db"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()

    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)
    const { id } = await params

    const submission = await prisma.submission.findFirst({
      where: {
        id,
        organizationId: tenant.id,
      },
      include: { reviews: true },
    })

    if (!submission) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    const assignedReviewerIds = submission.reviews.map((r) => r.reviewerId)

    const availableReviewers = await prisma.user.findMany({
      where: {
        organizationId: tenant.id,
        roles: { has: "REVIEWER" },
        id: { notIn: assignedReviewerIds },
        reviewerProfile: {
          isAvailable: true,
          currentWorkload: { lt: prisma.reviewerProfile.fields.maxAssignments },
        },
      },
      include: { reviewerProfile: true },
    })

    // Score reviewers based on keyword match
    const scoredReviewers = availableReviewers.map((reviewer) => {
      let score = 0
      const expertise = reviewer.reviewerProfile?.expertise || []
      const keywords = reviewer.reviewerProfile?.keywords || []

      submission.keywords.forEach((keyword) => {
        const keywordLower = keyword.toLowerCase()
        if (expertise.some((e) => e.toLowerCase().includes(keywordLower))) {
          score += 2
        }
        if (keywords.some((k) => k.toLowerCase().includes(keywordLower))) {
          score += 1
        }
      })

      score -= (reviewer.reviewerProfile?.currentWorkload || 0) * 0.5
      score += (reviewer.reviewerProfile?.avgRating || 3) * 0.3

      return { reviewer, score }
    })

    scoredReviewers.sort((a, b) => b.score - a.score)
    const selectedReviewers = scoredReviewers.slice(0, 3).map((s) => s.reviewer)

    if (selectedReviewers.length === 0) {
      return NextResponse.json({ error: "No suitable reviewers found" }, { status: 400 })
    }

    const reviews = await Promise.all(
      selectedReviewers.map(async (reviewer) => {
        const review = await prisma.review.create({
          data: {
            submissionId: id,
            reviewerId: reviewer.id,
            status: "PENDING",
            deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          },
        })

        await prisma.reviewerProfile.update({
          where: { userId: reviewer.id },
          data: { currentWorkload: { increment: 1 } },
        })

        await prisma.notification.create({
          data: {
            userId: reviewer.id,
            organizationId: tenant.id,
            type: "REVIEW",
            title: "New Review Assignment",
            message: `You have been automatically assigned to review: "${submission.title}"`,
            link: `/reviewer/assignments/${review.id}`,
          },
        })

        return review
      }),
    )

    if (submission.status === "SUBMITTED") {
      await prisma.submission.update({
        where: { id },
        data: { status: "UNDER_REVIEW" },
      })
    }

    return NextResponse.json({
      success: true,
      assignedCount: reviews.length,
      reviews,
    })
  } catch (error) {
    console.error("Auto-assign error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
