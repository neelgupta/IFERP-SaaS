import { NextResponse } from "next/server"
import { getSession, hasRole } from "@/lib/auth"
import { sql } from "@/lib/db"
import { mockAdminDashboardStats } from "@/lib/data/admin-dashboard-stats"
import { getTenantFromRequest } from "@/lib/api-helpers"

export async function GET(request: Request) {
  try {
    const session = await getSession()

    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)

    const [
      totalSubmissionsResult,
      pendingReviewsResult,
      acceptedPapersResult,
      activeReviewersResult,
      totalRevenueResult,
      activeConferencesResult,
      overdueReviewsResult,
      recentSubmissionsResult,
    ] = await Promise.all([
      sql`SELECT COUNT(*)::int as count FROM "Submission" WHERE "organizationId" = ${tenant.id}`,
      sql`SELECT COUNT(*)::int as count FROM "Review" WHERE "organizationId" = ${tenant.id} AND "status" = 'PENDING'`,
      sql`SELECT COUNT(*)::int as count FROM "Submission" WHERE "organizationId" = ${tenant.id} AND "status" = 'ACCEPTED'`,
      sql`SELECT COUNT(*)::int as count FROM "Reviewer" WHERE "organizationId" = ${tenant.id} AND "isAvailable" = true`,
      sql`SELECT COALESCE(SUM("amount"), 0)::numeric as total FROM "Payment" WHERE "organizationId" = ${tenant.id} AND "status" = 'COMPLETED'`,
      sql`SELECT COUNT(*)::int as count FROM "Conference" WHERE "organizationId" = ${tenant.id} AND "status" = 'PUBLISHED'`,
      sql`SELECT COUNT(*)::int as count FROM "Review" WHERE "organizationId" = ${tenant.id} AND "status" IN ('PENDING', 'IN_PROGRESS') AND "dueDate" < NOW()`,
      sql`SELECT COUNT(*)::int as count FROM "Submission" WHERE "organizationId" = ${tenant.id} AND "createdAt" >= NOW() - INTERVAL '7 days'`,
    ])

    const totalSubmissions = totalSubmissionsResult[0]?.count || 0
    const pendingReviews = pendingReviewsResult[0]?.count || 0
    const acceptedPapers = acceptedPapersResult[0]?.count || 0
    const activeReviewers = activeReviewersResult[0]?.count || 0
    const totalRevenue = totalRevenueResult[0]?.total || 0
    const activeConferences = activeConferencesResult[0]?.count || 0
    const overdueReviews = overdueReviewsResult[0]?.count || 0
    const recentSubmissions = recentSubmissionsResult[0]?.count || 0

    // If no data, return mock data for demo purposes
    if (totalSubmissions === 0) {
      return NextResponse.json({
        stats: mockAdminDashboardStats.overview,
        submissionsByStatus: mockAdminDashboardStats.submissionsByStatus,
        submissionsTrend: mockAdminDashboardStats.submissionTrend.map((item) => ({
          date: item.month,
          submissions: item.submitted,
        })),
      })
    }

    // Get submissions by status
    const submissionsByStatusRaw = await sql`
      SELECT "status", COUNT(*)::int as count 
      FROM "Submission" 
      WHERE "organizationId" = ${tenant.id}
      GROUP BY "status"
    `

    const submissionsByStatus = submissionsByStatusRaw.map((item: any) => ({
      status: item.status.replace(/_/g, " "),
      count: item.count,
    }))

    // Get submissions trend (last 30 days)
    const submissionsTrendRaw = await sql`
      SELECT DATE("createdAt") as date, COUNT(*)::int as submissions
      FROM "Submission"
      WHERE "organizationId" = ${tenant.id}
        AND "createdAt" >= NOW() - INTERVAL '30 days'
      GROUP BY DATE("createdAt")
      ORDER BY date ASC
    `

    // Fill in missing dates
    const trendMap = new Map<string, number>()
    for (let i = 29; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
      const key = date.toISOString().split("T")[0]
      trendMap.set(key, 0)
    }

    submissionsTrendRaw.forEach((row: any) => {
      const key = new Date(row.date).toISOString().split("T")[0]
      if (trendMap.has(key)) {
        trendMap.set(key, row.submissions)
      }
    })

    const submissionsTrend = Array.from(trendMap.entries()).map(([date, submissions]) => ({
      date,
      submissions,
    }))

    return NextResponse.json({
      stats: {
        totalSubmissions,
        pendingReviews,
        acceptedPapers,
        activeReviewers,
        totalRevenue: Number(totalRevenue),
        activeConferences,
        overdueReviews,
        recentSubmissions,
      },
      submissionsByStatus,
      submissionsTrend,
    })
  } catch (error) {
    console.error("Admin dashboard error:", error)
    return NextResponse.json({
      stats: mockAdminDashboardStats.overview,
      submissionsByStatus: mockAdminDashboardStats.submissionsByStatus,
      submissionsTrend: mockAdminDashboardStats.submissionTrend.map((item) => ({
        date: item.month,
        submissions: item.submitted,
      })),
    })
  }
}
