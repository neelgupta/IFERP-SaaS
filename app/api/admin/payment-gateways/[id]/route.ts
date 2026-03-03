import { type NextRequest, NextResponse } from "next/server"
import { sql, DEMO_MODE } from "@/lib/db"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { updateDemoGateway } from "@/lib/data/payment-gateways"

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return PUT(request, context)
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const body = await request.json()
    const { id } = await params
    if (DEMO_MODE) {
      const gateway = updateDemoGateway("default-org-id", id, body)
      if (!gateway) {
        return NextResponse.json({ error: "Gateway not found" }, { status: 404 })
      }
      return NextResponse.json({ gateway })
    }

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check gateway exists (use organizationId from session context)
    const orgId = (await sql`SELECT "organizationId" FROM "PaymentGatewayConfig" WHERE id = ${id}`)[0]?.organizationId
    if (!orgId) {
      return NextResponse.json({ error: "Gateway not found" }, { status: 404 })
    }

    // Build update based on what was sent
    if (body.isEnabled !== undefined) {
      await sql`
        UPDATE "PaymentGatewayConfig"
        SET "isEnabled" = ${body.isEnabled}, "updatedAt" = NOW()
        WHERE id = ${id}
      `
    }

    if (body.isTestMode !== undefined) {
      await sql`
        UPDATE "PaymentGatewayConfig"
        SET "testMode" = ${body.isTestMode}, "updatedAt" = NOW()
        WHERE id = ${id}
      `
    }

    // Update credentials if any credential fields are sent
    if (body.merchantId !== undefined || body.apiKey !== undefined || body.apiSecret !== undefined || body.webhookSecret !== undefined) {
      // First get current credentials
      const current = await sql`
        SELECT credentials FROM "PaymentGatewayConfig" WHERE id = ${id}
      `
      const currentCreds = current[0]?.credentials || {}

      const updatedCreds = JSON.stringify({
        ...currentCreds,
        merchantId: body.merchantId ?? currentCreds.merchantId ?? "",
        accessCode: body.apiKey ?? currentCreds.accessCode ?? "",
        workingKey: body.apiSecret ?? currentCreds.workingKey ?? "",
        webhookSecret: body.webhookSecret ?? currentCreds.webhookSecret ?? "",
      })

      await sql`
        UPDATE "PaymentGatewayConfig"
        SET credentials = ${updatedCreds}::jsonb, "updatedAt" = NOW()
        WHERE id = ${id}
      `
    }

    // Fetch updated record
    const updated = await sql`
      SELECT id, gateway, "supportedCurrencies", "isEnabled", "isDefault",
             "testMode", credentials, "webhookSecret"
      FROM "PaymentGatewayConfig"
      WHERE id = ${id}
    `

    return NextResponse.json({ gateway: updated[0], success: true })
  } catch (error) {
    console.error("Error updating gateway:", error)
    return NextResponse.json({ error: "Failed to update gateway" }, { status: 500 })
  }
}
