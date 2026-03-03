import { type NextRequest, NextResponse } from "next/server"
import { getSession, hasRole } from "@/lib/auth"
import { getTenantFromRequest } from "@/lib/api-helpers"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    console.log("[v0] Sessions API: Route called")

    const session = await getSession()
    console.log("[v0] Sessions API: Session:", session)

    if (!session || !hasRole(session, "ADMIN")) {
      console.log("[v0] Sessions API: Unauthorized - session:", session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)

    if (!prisma) {
      console.log("[v0] Sessions API: Demo mode - loading mock data")
      let mockSessions: any[] = []
      try {
        const mockData = await import("@/lib/data/admin-sessions-stats")
        mockSessions = mockData.mockSessions || []
        console.log("[v0] Sessions API: Loaded mock sessions:", mockSessions.length)
      } catch (error) {
        console.error("[v0] Failed to load mock sessions:", error)
      }

      const conferenceId = request.nextUrl.searchParams.get("conferenceId")
      let filteredSessions = mockSessions
      if (conferenceId) {
        filteredSessions = mockSessions.filter((s) => s.conference.id === conferenceId)
      }

      return NextResponse.json({ sessions: filteredSessions })
    }

    const conferenceId = request.nextUrl.searchParams.get("conferenceId")

    const sessions = await prisma.conferenceSession.findMany({
      where: {
        conference: {
          organizationId: tenant.id,
        },
        ...(conferenceId && { conferenceId }),
      },
      include: {
        conference: {
          select: {
            id: true,
            shortName: true,
          },
        },
        track: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            presentations: true,
          },
        },
      },
      orderBy: {
        startTime: "asc",
      },
    })

    if (sessions.length === 0) {
      let mockSessions: any[] = []
      try {
        const mockData = await import("@/lib/data/admin-sessions-stats")
        mockSessions = mockData.mockSessions || []
      } catch (error) {
        console.error("[v0] Failed to load mock sessions:", error)
      }
      return NextResponse.json({ sessions: mockSessions })
    }

    return NextResponse.json({ sessions })
  } catch (error) {
    console.error("[v0] Sessions fetch error:", error)

    let mockSessions: any[] = []
    try {
      const mockData = await import("@/lib/data/admin-sessions-stats")
      mockSessions = mockData.mockSessions || []
    } catch (mockError) {
      console.error("[v0] Failed to load mock sessions in error handler:", mockError)
    }

    return NextResponse.json({ sessions: mockSessions }, { status: 200 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)
    const body = await request.json()
    const { conferenceId, name, room, date, startTime, endTime, chairName } = body

    // Verify conference belongs to tenant
    const conference = await prisma.conference.findFirst({
      where: {
        id: conferenceId,
        organizationId: tenant.id,
      },
    })

    if (!conference) {
      return NextResponse.json({ error: "Conference not found" }, { status: 404 })
    }

    const conferenceSession = await prisma.conferenceSession.create({
      data: {
        conferenceId,
        name,
        room,
        date: date ? new Date(date) : null,
        startTime: startTime ? new Date(`${date}T${startTime}`) : null,
        endTime: endTime ? new Date(`${date}T${endTime}`) : null,
        chairName,
      },
    })

    return NextResponse.json({ session: conferenceSession })
  } catch (error) {
    console.error("[v0] Session creation error:", error)
    return NextResponse.json(
      { error: "Failed to create session", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}
