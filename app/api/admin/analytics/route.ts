import { type NextRequest, NextResponse } from "next/server"
import { getSession, hasRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { mockAnalyticsData } from "@/lib/data/admin-analytics-stats"
import { getTenantFromRequest } from "@/lib/api-helpers"

export async function GET(request: NextRequest) {
  try {
    const isDemoMode = !prisma

    if (isDemoMode) {
      // Return mock data in demo mode
      return NextResponse.json(mockAnalyticsData)
    }

    const session = await getSession()

    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)

    const searchParams = request.nextUrl.searchParams
    const range = searchParams.get("range") || "30d"

    const days = range === "7d" ? 7 : range === "30d" ? 30 : range === "90d" ? 90 : 365
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    const previousStartDate = new Date(startDate.getTime() - days * 24 * 60 * 60 * 1000)

    // Submission stats
    const [totalSubmissions, thisMonthSubmissions, lastMonthSubmissions] = await Promise.all([
      prisma.submission.count({ where: { organizationId: tenant.id } }),
      prisma.submission.count({
        where: {
          organizationId: tenant.id,
          createdAt: { gte: startDate },
        },
      }),
      prisma.submission.count({
        where: {
          organizationId: tenant.id,
          createdAt: { gte: previousStartDate, lt: startDate },
        },
      }),
    ])

    if (totalSubmissions === 0) {
      return NextResponse.json(mockAnalyticsData)
    }

    const submissionTrend =
      lastMonthSubmissions > 0
        ? Math.round(((thisMonthSubmissions - lastMonthSubmissions) / lastMonthSubmissions) * 100)
        : 0

    // Acceptance rate
    const [acceptedCurrent, totalCurrent, acceptedPrevious, totalPrevious] = await Promise.all([
      prisma.submission.count({
        where: {
          organizationId: tenant.id,
          status: "ACCEPTED",
          createdAt: { gte: startDate },
        },
      }),
      prisma.submission.count({
        where: {
          organizationId: tenant.id,
          status: { not: "DRAFT" },
          createdAt: { gte: startDate },
        },
      }),
      prisma.submission.count({
        where: {
          organizationId: tenant.id,
          status: "ACCEPTED",
          createdAt: { gte: previousStartDate, lt: startDate },
        },
      }),
      prisma.submission.count({
        where: {
          organizationId: tenant.id,
          status: { not: "DRAFT" },
          createdAt: { gte: previousStartDate, lt: startDate },
        },
      }),
    ])

    const currentAcceptanceRate = totalCurrent > 0 ? Math.round((acceptedCurrent / totalCurrent) * 100) : 0
    const previousAcceptanceRate = totalPrevious > 0 ? Math.round((acceptedPrevious / totalPrevious) * 100) : 0

    // Review stats
    const completedReviews = await prisma.review.count({
      where: {
        organizationId: tenant.id,
        status: "COMPLETED",
      },
    })
    const totalReviews = await prisma.review.count({ where: { organizationId: tenant.id } })
    const overdueReviews = await prisma.review.count({
      where: {
        organizationId: tenant.id,
        status: { in: ["PENDING", "IN_PROGRESS"] },
        deadline: { lt: new Date() },
      },
    })

    // Revenue stats
    const [totalRevenue, thisMonthRevenue] = await Promise.all([
      prisma.payment.aggregate({
        where: {
          organizationId: tenant.id,
          status: "COMPLETED",
        },
        _sum: { amount: true },
      }),
      prisma.payment.aggregate({
        where: {
          organizationId: tenant.id,
          status: "COMPLETED",
          createdAt: { gte: startDate },
        },
        _sum: { amount: true },
      }),
    ])

    // Submissions by type
    const submissionsByType = await prisma.submission.groupBy({
      by: ["type"],
      where: { organizationId: tenant.id },
      _count: { type: true },
    })

    // Submissions by track
    const submissionsByTrack = await prisma.submission.groupBy({
      by: ["trackId"],
      where: {
        organizationId: tenant.id,
        trackId: { not: null },
      },
      _count: { trackId: true },
    })

    const tracks = await prisma.track.findMany({
      where: {
        organizationId: tenant.id,
        id: { in: submissionsByTrack.map((s) => s.trackId!).filter(Boolean) },
      },
    })

    const trackMap = new Map(tracks.map((t) => [t.id, t.name]))

    // Monthly submissions (last 6 months)
    const monthlyData: { month: string; submissions: number; accepted: number }[] = []
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date()
      monthStart.setMonth(monthStart.getMonth() - i)
      monthStart.setDate(1)
      monthStart.setHours(0, 0, 0, 0)

      const monthEnd = new Date(monthStart)
      monthEnd.setMonth(monthEnd.getMonth() + 1)

      const [submissions, accepted] = await Promise.all([
        prisma.submission.count({
          where: {
            organizationId: tenant.id,
            createdAt: { gte: monthStart, lt: monthEnd },
          },
        }),
        prisma.submission.count({
          where: {
            organizationId: tenant.id,
            status: "ACCEPTED",
            createdAt: { gte: monthStart, lt: monthEnd },
          },
        }),
      ])

      monthlyData.push({
        month: monthStart.toLocaleDateString("en-US", { month: "short" }),
        submissions,
        accepted,
      })
    }

    // Reviewer performance
    const reviewerPerformance = await prisma.review.groupBy({
      by: ["reviewerId"],
      where: {
        organizationId: tenant.id,
        status: "COMPLETED",
      },
      _count: { id: true },
      _avg: { overallScore: true },
      orderBy: { _count: { id: "desc" } },
      take: 10,
    })

    const reviewerIds = reviewerPerformance.map((r) => r.reviewerId)
    const reviewerUsers = await prisma.user.findMany({
      where: {
        organizationId: tenant.id,
        id: { in: reviewerIds },
      },
      select: { id: true, firstName: true, lastName: true },
    })

    const reviewerMap = new Map(reviewerUsers.map((u) => [u.id, `${u.firstName} ${u.lastName}`]))

    return NextResponse.json({
      submissionStats: {
        total: totalSubmissions,
        thisMonth: thisMonthSubmissions,
        lastMonth: lastMonthSubmissions,
        trend: submissionTrend,
      },
      acceptanceRate: {
        current: currentAcceptanceRate,
        previous: previousAcceptanceRate,
        trend: currentAcceptanceRate - previousAcceptanceRate,
      },
      reviewStats: {
        avgTime: 7, // Placeholder
        completionRate: totalReviews > 0 ? Math.round((completedReviews / totalReviews) * 100) : 0,
        overdueCount: overdueReviews,
      },
      revenueStats: {
        total: totalRevenue._sum.amount || 0,
        thisMonth: thisMonthRevenue._sum.amount || 0,
        trend: 0,
      },
      submissionsByType: submissionsByType.map((s) => ({
        type: s.type.replace(/_/g, " "),
        count: s._count.type,
      })),
      submissionsByTrack: submissionsByTrack.map((s) => ({
        track: trackMap.get(s.trackId!) || "Unknown",
        count: s._count.trackId,
      })),
      monthlySubmissions: monthlyData,
      reviewerPerformance: reviewerPerformance.map((r) => ({
        name: reviewerMap.get(r.reviewerId) || "Unknown",
        completed: r._count.id,
        avgScore: r._avg.overallScore || 0,
      })),
    })
  } catch (error) {
    console.error("Analytics error:", error)
    return NextResponse.json(mockAnalyticsData)
  }
}
