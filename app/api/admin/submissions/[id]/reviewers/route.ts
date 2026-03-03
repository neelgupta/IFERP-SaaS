import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { prisma } from "@/lib/db"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const { reviewerIds } = await request.json()

    const submission = await prisma.submission.findUnique({
      where: {
        id,
        organizationId: tenant.id,
      },
    })

    if (!submission) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    const reviewers = await prisma.user.findMany({
      where: {
        id: { in: reviewerIds },
        organizationId: tenant.id,
        role: "REVIEWER",
      },
    })

    if (reviewers.length !== reviewerIds.length) {
      return NextResponse.json({ error: "Some reviewers not found in your organization" }, { status: 400 })
    }

    // Create reviews for each reviewer
    const reviews = await Promise.all(
      reviewerIds.map(async (reviewerId: string) => {
        // Check if already assigned
        const existing = await prisma.review.findUnique({
          where: { submissionId_reviewerId: { submissionId: id, reviewerId } },
        })

        if (existing) return existing

        // Create review
        const review = await prisma.review.create({
          data: {
            submissionId: id,
            reviewerId,
            organizationId: tenant.id,
            status: "PENDING",
            deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days
          },
        })

        // Update reviewer workload
        await prisma.reviewerProfile.update({
          where: { userId: reviewerId },
          data: { currentWorkload: { increment: 1 } },
        })

        await prisma.notification.create({
          data: {
            userId: reviewerId,
            organizationId: tenant.id,
            type: "REVIEW",
            title: "New Review Assignment",
            message: `You have been assigned to review: "${submission.title}"`,
            link: `/reviewer/assignments/${review.id}`,
          },
        })

        return review
      }),
    )

    // Update submission status if not already under review
    if (submission.status === "SUBMITTED") {
      await prisma.submission.update({
        where: { id },
        data: { status: "UNDER_REVIEW" },
      })
    }

    return NextResponse.json({ success: true, reviews })
  } catch (error) {
    console.error("Assign reviewers error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
