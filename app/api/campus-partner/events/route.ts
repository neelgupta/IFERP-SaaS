import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    // Mock data - replace with actual database query
    const events = [
      {
        id: "1",
        title: "International AI Conference 2025",
        date: "2025-03-15",
        endDate: "2025-03-17",
        format: "virtual",
        status: "registration-open",
        description: "Leading conference on artificial intelligence and machine learning applications",
        registrationFee: "$299",
        earlyBird: true,
      },
      {
        id: "2",
        title: "Research Methodology Workshop",
        date: "2025-04-05",
        format: "online",
        status: "upcoming",
        description: "Comprehensive workshop on research methodologies and best practices",
        registrationFee: "$149",
        earlyBird: false,
      },
      {
        id: "3",
        title: "SDG Innovation Summit",
        date: "2025-05-20",
        endDate: "2025-05-22",
        format: "hybrid",
        status: "early-bird",
        description: "Innovation summit focused on sustainable development goals",
        registrationFee: "$399",
        earlyBird: true,
      },
    ]

    return NextResponse.json(events)
  } catch (error) {
    console.error("[v0] Error fetching events:", error)
    return NextResponse.json({ error: "Failed to fetch events" }, { status: 500 })
  }
}
