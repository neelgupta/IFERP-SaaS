import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    // Mock data - replace with actual database query
    const stats = {
      activeFaculty: {
        total: 24,
        change: "+3 this month",
        percentage: 14.3,
      },
      activeStudents: {
        total: 142,
        change: "+8 this month",
        percentage: 6.0,
      },
      upcomingEvents: {
        total: 3,
        next: {
          name: "International AI Conference 2025",
          date: "March 15",
        },
      },
      benefitsUsed: {
        used: 15,
        total: 45,
        percentage: 33.33,
      },
    }

    return NextResponse.json(stats)
  } catch (error) {
    console.error("[v0] Error fetching stats:", error)
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 })
  }
}
