import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { fetchAndStoreAPIRate, getExchangeRateConfig } from "@/lib/services/exchange-rate-service"

/**
 * New endpoint to manually trigger API rate fetch (for testing or manual triggers)
 */
export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get config to get API key
    const config = await getExchangeRateConfig(tenant.id)

    if (!config.apiKey) {
      return NextResponse.json({ error: "No API key configured" }, { status: 400 })
    }

    if (config.managementMode !== "automatic") {
      return NextResponse.json({ error: "Automatic mode not enabled" }, { status: 400 })
    }

    // Fetch and store rate
    const result = await fetchAndStoreAPIRate(
      tenant.id,
      config.apiKey,
      config.markupPercentage || 0,
      config.changeThreshold || 0,
      config.requireApproval || false,
    )

    return NextResponse.json(result)
  } catch (error) {
    console.error("[v0] Error fetching exchange rate:", error)
    return NextResponse.json({ error: "Failed to fetch exchange rate", success: false }, { status: 500 })
  }
}
