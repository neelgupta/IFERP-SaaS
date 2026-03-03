import { type NextRequest, NextResponse } from "next/server"
import { checkUpcomingDeadlines, checkOverdueReviews } from "@/lib/cron"

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    const cronSecret = process.env.CRON_SECRET

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const deadlines = await checkUpcomingDeadlines()
    const overdueReviews = await checkOverdueReviews()

    return NextResponse.json({
      success: true,
      deadlinesChecked: deadlines,
      overdueReviewsNotified: overdueReviews,
    })
  } catch (error) {
    console.error("Deadline check error:", error)
    return NextResponse.json({ error: "Check failed" }, { status: 500 })
  }
}
