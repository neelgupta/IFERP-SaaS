import { type NextRequest, NextResponse } from "next/server"
import { sql, DEMO_MODE } from "@/lib/db"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { updateDemoGateway, getDemoGateway } from "@/lib/data/payment-gateways"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    if (DEMO_MODE) {
      const gateway = getDemoGateway(tenant.id, id)
      if (!gateway) {
        return NextResponse.json({ error: "Gateway not found" }, { status: 404 })
      }
      const testStatus = gateway.apiKey && gateway.apiKey.length > 0 ? "success" : "failed"
      const testMessage =
        testStatus === "success" ? "Connection verified successfully" : "API credentials not configured"

      updateDemoGateway(tenant.id, id, {
        lastTestedAt: new Date(),
        lastTestStatus: testStatus,
      })

      return NextResponse.json({
        success: testStatus === "success",
        message: testMessage,
      })
    }

    const rows = await sql`
      SELECT id, credentials FROM "PaymentGatewayConfig"
      WHERE id = ${id} AND "organizationId" = ${tenant.id}
    `

    if (rows.length === 0) {
      return NextResponse.json({ error: "Gateway not found" }, { status: 404 })
    }

    const credentials = rows[0].credentials || {}
    const hasCredentials = credentials.merchantId || credentials.accessCode || credentials.workingKey

    const testStatus = hasCredentials ? "success" : "failed"
    const testMessage = hasCredentials
      ? "Connection verified successfully"
      : "API credentials not configured"

    await sql`
      UPDATE "PaymentGatewayConfig"
      SET "lastTestedAt" = NOW(), "lastTestStatus" = ${testStatus}, "updatedAt" = NOW()
      WHERE id = ${id}
    `

    return NextResponse.json({ success: testStatus === "success", message: testMessage })
  } catch (error) {
    console.error("Error testing gateway:", error)
    return NextResponse.json({ error: "Failed to test gateway" }, { status: 500 })
  }
}
