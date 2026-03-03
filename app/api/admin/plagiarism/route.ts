import { NextResponse, type NextRequest } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { prisma } from "@/lib/db"
import { mockPlagiarismData } from "@/lib/data/admin-plagiarism-stats"

export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!prisma) {
      return NextResponse.json({
        submissions: mockPlagiarismData.submissions,
        recentReports: [],
        stats: mockPlagiarismData.stats,
      })
    }

    // Fetch plagiarism reports scoped to organization
    const submissions = await prisma.submission.findMany({
      where: {
        organizationId: tenant.id,
        plagiarismScore: { not: null },
      },
      include: {
        author: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        conference: {
          select: {
            shortName: true,
          },
        },
      },
      orderBy: {
        plagiarismScore: "desc",
      },
    })

    const stats = {
      totalChecked: submissions.length,
      highSimilarity: submissions.filter((s) => (s.plagiarismScore || 0) > 25).length,
      mediumSimilarity: submissions.filter((s) => (s.plagiarismScore || 0) >= 15 && (s.plagiarismScore || 0) <= 25)
        .length,
      lowSimilarity: submissions.filter((s) => (s.plagiarismScore || 0) < 15).length,
    }

    return NextResponse.json({
      submissions,
      recentReports: [],
      stats,
    })
  } catch (error) {
    console.error("Error fetching plagiarism data:", error)
    return NextResponse.json({ error: "Failed to fetch plagiarism data" }, { status: 500 })
  }
}
