import { NextResponse } from "next/server"
import { getSession, hasRole } from "@/lib/auth"
import { prisma, getMockData } from "@/lib/db"

export async function GET() {
  try {
    const session = await getSession()

    if (!session || !hasRole(session, "REVIEWER")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!prisma) {
      const mockData = getMockData()

      // Filter reviews for this reviewer
      const assignments = mockData.reviews
        .filter((review) => review.reviewerId === session.id)
        .map((review) => {
          const submission = mockData.submissions.find((s) => s.id === review.submissionId)
          const conference = mockData.conferences.find((c) => c.id === submission?.conferenceId)

          return {
            ...review,
            submission: submission
              ? {
                  id: submission.id,
                  title: submission.title,
                  type: submission.type || "FULL_PAPER",
                  abstract: submission.abstract,
                  keywords: submission.keywords || [],
                  conference: conference
                    ? {
                        shortName: conference.shortName,
                        name: conference.name,
                      }
                    : null,
                  track: submission.track
                    ? {
                        name: submission.track,
                      }
                    : null,
                }
              : null,
          }
        })
        .sort((a, b) => {
          if (a.status !== b.status) {
            return a.status.localeCompare(b.status)
          }
          if (a.deadline && b.deadline) {
            return new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
          }
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        })

      return NextResponse.json({ assignments })
    }

    const assignments = await prisma.review.findMany({
      where: {
        reviewerId: session.id,
        submission: {
          organizationId: session.organizationId,
        },
      },
      include: {
        submission: {
          select: {
            id: true,
            title: true,
            type: true,
            abstract: true,
            keywords: true,
            conference: {
              select: { shortName: true, name: true },
            },
            track: {
              select: { name: true },
            },
          },
        },
      },
      orderBy: [{ status: "asc" }, { deadline: "asc" }, { createdAt: "desc" }],
    })

    return NextResponse.json({ assignments })
  } catch (error) {
    console.error("Fetch assignments error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
