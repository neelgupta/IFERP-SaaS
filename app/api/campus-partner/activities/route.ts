import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    // Mock data - replace with actual database query
    const activities = [
      {
        id: "1",
        type: "enrollment",
        title: "Faculty Enrollment",
        description: "Dr. Sarah Johnson enrolled in Research Methodology Workshop",
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        metadata: {
          facultyName: "Dr. Sarah Johnson",
          workshopName: "Research Methodology Workshop",
        },
      },
      {
        id: "2",
        type: "registration",
        title: "Conference Registration",
        description: "Registered for International AI Conference 2025",
        timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        metadata: {
          conferenceName: "International AI Conference 2025",
          registrationDate: "2025-01-05",
        },
      },
      {
        id: "3",
        type: "publication",
        title: "Publication Submitted",
        description: "Research paper submitted to IFERP Journal",
        timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        metadata: {
          paperTitle: "AI in Healthcare: A Comprehensive Study",
          author: "John Doe",
          journal: "IFERP Journal",
        },
      },
      {
        id: "4",
        type: "invitation",
        title: "Membership Invitation",
        description: "Invited 2 faculty members for Prime Membership",
        timestamp: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
        metadata: {
          invitedCount: 2,
          invitationType: "Prime Membership",
        },
      },
    ]

    return NextResponse.json(activities)
  } catch (error) {
    console.error("[v0] Error fetching activities:", error)
    return NextResponse.json({ error: "Failed to fetch activities" }, { status: 500 })
  }
}
