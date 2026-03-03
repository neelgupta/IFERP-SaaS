import { getRequestContext } from "@/lib/api-helpers"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  try {
    const { organizationId } = await getRequestContext(request)

    if (!organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Mock data - Replace with real database queries
    const healthData = {
      uptime: 99.8,
      errorCount: 5,
      avgResponseTime: 245,
      status: "healthy" as const,
      lastSyncAt: new Date().toISOString(),
    }

    return NextResponse.json(healthData)
  } catch (error) {
    console.error("[v0] Health summary error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
