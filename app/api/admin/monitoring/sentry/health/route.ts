import { type NextRequest, NextResponse } from "next/server"
import { getRequestContext } from "@/lib/api-helpers"

export async function GET(request: NextRequest) {
  try {
    const { organizationId } = await getRequestContext(request)
    if (!organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Mock data for demo - in production would fetch from Sentry API
    const health = {
      errorCount: 12,
      criticalErrors: 2,
      warningCount: 5,
      errorRate: 0.8,
      avgResponseTime: 245,
      p95ResponseTime: 512,
      p99ResponseTime: 1024,
      usersAffected: 8,
      topErrors: [
        {
          id: "error_1",
          message: "SendGrid API timeout",
          type: "TimeoutError",
          occurrences: 12,
          severity: "ERROR",
          affectedUsers: 3,
        },
        {
          id: "error_2",
          message: "Database connection pool exhausted",
          type: "PoolError",
          occurrences: 5,
          severity: "WARNING",
          affectedUsers: 2,
        },
      ],
    }

    return NextResponse.json(health)
  } catch (error) {
    console.error("[v0] Sentry health error:", error)
    return NextResponse.json({ error: "Failed to fetch health data" }, { status: 500 })
  }
}
