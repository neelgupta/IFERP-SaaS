import { type NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"
import { fetchAndStoreAPIRate } from "@/lib/services/exchange-rate-service"

/**
 * Cron job to fetch exchange rates for all organizations with automatic mode enabled
 * Can be called by Vercel Cron, external services, or manually
 */
export async function GET(request: NextRequest) {
  try {
    console.log("[v0] Exchange rate cron job started")

    // Verify authorization - check for cron secret or internal request
    const authHeader = request.headers.get("authorization")
    const cronSecret = process.env.CRON_SECRET || "cron-secret"

    if (authHeader !== `Bearer ${cronSecret}` && process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get all organizations with automatic exchange rate mode enabled
    const configs = await prisma.exchangeRateConfig.findMany({
      where: {
        managementMode: "automatic",
        apiKey: { not: null },
      },
      select: {
        id: true,
        organizationId: true,
        apiKey: true,
        markupPercentage: true,
        changeThreshold: true,
        requireApproval: true,
        updateFrequency: true,
        updateTime: true,
      },
    })

    console.log("[v0] Found", configs.length, "organizations with automatic exchange rate enabled")

    const results = []

    // Process each organization
    for (const config of configs) {
      try {
        const result = await fetchAndStoreAPIRate(
          config.organizationId,
          config.apiKey || "",
          config.markupPercentage || 0,
          config.changeThreshold || 0,
          config.requireApproval || false,
        )

        results.push({
          organizationId: config.organizationId,
          ...result,
        })

        console.log("[v0] Processed org:", config.organizationId, result)
      } catch (error) {
        console.error("[v0] Error processing org:", config.organizationId, error)
        results.push({
          organizationId: config.organizationId,
          success: false,
          message: "Error: " + String(error),
        })
      }
    }

    return NextResponse.json({
      success: true,
      message: `Processed ${results.length} organizations`,
      results,
    })
  } catch (error) {
    console.error("[v0] Error in exchange rate cron job:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Cron job failed",
        message: String(error),
      },
      { status: 500 },
    )
  }
}
