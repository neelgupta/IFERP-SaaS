import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { getExchangeRateConfig, updateExchangeRateConfig } from "@/lib/services/exchange-rate-service"

export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    const config = await getExchangeRateConfig(tenant.id)

    return NextResponse.json({ config })
  } catch (error) {
    console.error("[v0] Error fetching config:", error)
    return NextResponse.json({ error: "Failed to fetch config" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    const body = await request.json()

    const config = await updateExchangeRateConfig(tenant.id, body)

    return NextResponse.json({ config })
  } catch (error) {
    console.error("[v0] Error updating config:", error)
    return NextResponse.json({ error: "Failed to update config" }, { status: 500 })
  }
}
