import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant, hasRole } from "@/lib/auth"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !hasRole(session, "REVIEWER")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const review = await prisma.review.findFirst({
      where: {
        id,
        reviewerId: session.id,
        organizationId: tenant.id,
      },
      include: {
        submission: {
          include: {
            conference: true,
            track: true,
            files: {
              where: { fileType: "manuscript" },
              orderBy: { uploadedAt: "desc" },
              take: 1,
            },
          },
        },
      },
    })

    if (!review) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 })
    }

    return NextResponse.json({ review })
  } catch (error) {
    console.error("Fetch review error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !hasRole(session, "REVIEWER")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const data = await request.json()

    const existingReview = await prisma.review.findFirst({
      where: {
        id,
        reviewerId: session.id,
        organizationId: tenant.id,
      },
    })

    if (!existingReview) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 })
    }

    if (existingReview.status === "COMPLETED" && data.status !== "COMPLETED") {
      return NextResponse.json({ error: "Cannot modify a completed review" }, { status: 400 })
    }

    const wasCompleted = existingReview.status === "COMPLETED"
    const isNowCompleted = data.status === "COMPLETED"

    // Update the review
    const review = await prisma.review.update({
      where: { id },
      data: {
        originality: data.originality,
        contribution: data.contribution,
        technicalQuality: data.technicalQuality,
        clarity: data.clarity,
        depthOfResearch: data.depthOfResearch,
        overallScore: data.overallScore,
        strengths: data.strengths,
        weaknesses: data.weaknesses,
        suggestions: data.suggestions,
        confidentialComments: data.confidentialComments,
        recommendation: data.recommendation,
        confidenceLevel: data.confidenceLevel,
        status: data.status,
        submittedAt: data.submittedAt ? new Date(data.submittedAt) : undefined,
      },
    })

    // If review is being completed for the first time
    if (!wasCompleted && isNowCompleted) {
      // Update reviewer stats
      const reviewerProfile = await prisma.reviewerProfile.findUnique({
        where: { userId: session.id },
      })

      if (reviewerProfile) {
        const newTotalReviews = reviewerProfile.totalReviews + 1
        await prisma.reviewerProfile.update({
          where: { userId: session.id },
          data: {
            totalReviews: newTotalReviews,
            currentWorkload: { decrement: 1 },
          },
        })
      }

      // Create notification for admin
      const submission = await prisma.submission.findUnique({
        where: { id: existingReview.submissionId },
        select: { title: true, authorId: true },
      })

      if (submission) {
        // Notify admin
        const admins = await prisma.user.findMany({
          where: {
            roles: { has: "ADMIN" },
            organizationId: tenant.id,
          },
          select: { id: true },
        })

        await prisma.notification.createMany({
          data: admins.map((admin) => ({
            userId: admin.id,
            organizationId: tenant.id,
            type: "REVIEW" as const,
            title: "Review Completed",
            message: `A review has been submitted for "${submission.title}"`,
            link: `/admin/submissions/${existingReview.submissionId}`,
          })),
        })
      }
    }

    return NextResponse.json({ success: true, review })
  } catch (error) {
    console.error("Update review error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
