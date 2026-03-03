import { type NextRequest, NextResponse } from "next/server"
import { getRequestContext } from "@/lib/api-helpers"

export async function GET(request: NextRequest) {
  try {
    const { organizationId } = await getRequestContext(request)
    if (!organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Mock data - in production would query database
    const integration = {
      betterStackEnabled: true,
      sentryEnabled: true,
      status: "ACTIVE",
      betterStackSyncedAt: new Date(Date.now() - 5 * 60000).toISOString(), // 5 mins ago
      sentrySyncedAt: new Date(Date.now() - 3 * 60000).toISOString(), // 3 mins ago
    }

    return NextResponse.json(integration)
  } catch (error) {
    console.error("[v0] Monitoring integration error:", error)
    return NextResponse.json({ error: "Failed to fetch integration status" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { organizationId } = await getRequestContext(request)
    if (!organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { betterStackApiKey, sentryDsn, betterStackEnabled, sentryEnabled } = body

    // In production, would validate and encrypt keys before saving to database
    if (betterStackEnabled && !betterStackApiKey) {
      return NextResponse.json({ error: "Better Stack API key required when enabled" }, { status: 400 })
    }

    if (sentryEnabled && !sentryDsn) {
      return NextResponse.json({ error: "Sentry DSN required when enabled" }, { status: 400 })
    }

    // Mock save
    console.log("[v0] Monitoring config updated:", {
      betterStackEnabled,
      sentryEnabled,
      hasApiKey: !!betterStackApiKey,
      hasDsn: !!sentryDsn,
    })

    return NextResponse.json({
      success: true,
      betterStackEnabled,
      sentryEnabled,
      message: "Monitoring configuration updated",
    })
  } catch (error) {
    console.error("[v0] Monitoring integration save error:", error)
    return NextResponse.json({ error: "Failed to save configuration" }, { status: 500 })
  }
}
