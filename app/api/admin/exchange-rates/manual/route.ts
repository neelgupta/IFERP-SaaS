import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { saveManualExchangeRate } from "@/lib/services/exchange-rate-service"

export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { rate, notes } = body

    if (!rate || typeof rate !== "number" || rate <= 0) {
      return NextResponse.json({ error: "Invalid rate value. Must be a positive number." }, { status: 400 })
    }

    console.log("[v0] Saving manual exchange rate:", { rate, notes, email: session.email })

    await saveManualExchangeRate(tenant.id, rate, session.email, notes)

    return NextResponse.json({ success: true, message: "Exchange rate updated successfully" })
  } catch (error) {
    console.error("[v0] Error saving manual rate:", error)
    return NextResponse.json({ error: "Failed to save rate", success: false }, { status: 500 })
  }
}
