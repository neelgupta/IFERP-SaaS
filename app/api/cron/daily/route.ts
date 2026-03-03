import { type NextRequest, NextResponse } from "next/server"
import { runAllCronTasks } from "@/lib/cron"

export async function GET(request: NextRequest) {
  try {
    // Verify cron secret in production
    const authHeader = request.headers.get("authorization")
    const cronSecret = process.env.CRON_SECRET

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const results = await runAllCronTasks()

    return NextResponse.json({
      success: true,
      results,
      executedAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Cron error:", error)
    return NextResponse.json({ error: "Cron job failed" }, { status: 500 })
  }
}
