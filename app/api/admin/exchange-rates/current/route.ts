import { NextResponse, type NextRequest } from "next/server"
import { getCurrentExchangeRate } from "@/lib/services/exchange-rate-service"
import { getSessionAndTenant } from "@/lib/api-helpers"

export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const rate = await getCurrentExchangeRate(tenant.id)

    return NextResponse.json({ rate })
  } catch (error) {
    console.error("Error fetching current rate:", error)
    return NextResponse.json({ error: "Failed to fetch rate" }, { status: 500 })
  }
}
