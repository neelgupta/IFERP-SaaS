import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    // Mock data - replace with actual database query
    const subscription = {
      plan: "Campus Spark",
      status: "trial",
      trialStartDate: "2025-01-18",
      trialEndDate: "2025-02-28",
      daysRemaining: 10,
      benefits: {
        primeMemberships: { total: 5, used: 2 },
        conferenceParticipation: { total: 3, used: 1 },
        facultyDevelopment: { total: 10, used: 10 },
        studentSubmissions: { total: 5, used: 3 },
      },
      totalBenefits: 45,
      usedBenefits: 15,
    }

    return NextResponse.json(subscription)
  } catch (error) {
    console.error("[v0] Error fetching subscription:", error)
    return NextResponse.json({ error: "Failed to fetch subscription" }, { status: 500 })
  }
}
