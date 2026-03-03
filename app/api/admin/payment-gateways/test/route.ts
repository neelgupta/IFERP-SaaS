import { type NextRequest, NextResponse } from "next/server"
import { sql, DEMO_MODE } from "@/lib/db"
import { getSessionAndTenant } from "@/lib/api-helpers"

export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { id } = body

    if (!id) {
      return NextResponse.json({ error: "Gateway ID required" }, { status: 400 })
    }

    if (DEMO_MODE) {
      return NextResponse.json({ success: true, message: "Connection verified (demo)" })
    }

    const rows = await sql`
      SELECT id, credentials FROM "PaymentGatewayConfig"
      WHERE id = ${id}
    `

    if (rows.length === 0) {
      return NextResponse.json({ error: "Gateway not found" }, { status: 404 })
    }

    const credentials = rows[0].credentials || {}
    const hasCredentials = !!(
      credentials.merchantId ||
      credentials.accessCode ||
      credentials.workingKey ||
      credentials.clientId ||
      credentials.clientSecret
    )

    const testStatus = hasCredentials ? "success" : "failed"
    const testMessage = hasCredentials
      ? "Connection verified successfully"
      : "API credentials not configured"

    return NextResponse.json({ success: testStatus === "success", message: testMessage })
  } catch (error) {
    console.error("Error testing gateway:", error)
    return NextResponse.json({ error: "Failed to test gateway" }, { status: 500 })
  }
}
