import { NextResponse, type NextRequest } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { getExchangeRateHistory } from "@/lib/services/exchange-rate-service"

export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const history = await getExchangeRateHistory(tenant.id, 30)

    return NextResponse.json({ history })
  } catch (error) {
    console.error("Error fetching history:", error)
    return NextResponse.json({ error: "Failed to fetch history" }, { status: 500 })
  }
}
