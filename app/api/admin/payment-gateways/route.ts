import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { sql, DEMO_MODE } from "@/lib/db"
import { getDemoGateways } from "@/lib/data/payment-gateways"

function mapGatewayRow(row: Record<string, any>) {
  const credentials = row.credentials || {}
  const gatewayName = row.gateway || ""
  // Derive display name from gateway key
  const displayNameMap: Record<string, string> = {
    ccavenue_inr: "CCAvenue (INR)",
    ccavenue_usd: "CCAvenue (USD)",
    paypal_usd: "PayPal (USD)",
    razorpay: "Razorpay",
    stripe: "Stripe",
    paypal: "PayPal",
  }
  return {
    id: row.id,
    name: gatewayName,
    displayName: displayNameMap[gatewayName] || gatewayName,
    supportedCurrencies: row.supportedCurrencies || ["INR"],
    isEnabled: row.isEnabled ?? false,
    isDefault: row.isDefault ?? false,
    priority: 1,
    isTestMode: row.testMode ?? true,
    merchantId: credentials.merchantId || "",
    apiKey: credentials.accessCode || credentials.apiKey || "",
    apiSecret: credentials.workingKey || credentials.apiSecret || "",
    webhookSecret: row.webhookSecret || "",
  }
}

export async function GET(request: NextRequest) {
  try {
    if (DEMO_MODE) {
      const gateways = getDemoGateways("demo-org-id")
      return NextResponse.json({ gateways })
    }

    const { tenant, organizationId } = await getSessionAndTenant(request)
    const orgId = organizationId || tenant.id

    // Try with org filter first
    let rows = await sql`
      SELECT id, gateway, "supportedCurrencies", "isEnabled", "isDefault",
             "testMode", credentials, "webhookSecret", "organizationId"
      FROM "PaymentGatewayConfig"
      WHERE "organizationId" = ${orgId}
      ORDER BY gateway ASC
    `

    // If no results, the seed may have used a different org ID - reassign ownership
    if (rows.length === 0) {
      await sql`
        UPDATE "PaymentGatewayConfig"
        SET "organizationId" = ${orgId}, "updatedAt" = NOW()
        WHERE gateway IN ('ccavenue_inr', 'ccavenue_usd', 'paypal_usd')
      `
      rows = await sql`
        SELECT id, gateway, "supportedCurrencies", "isEnabled", "isDefault",
               "testMode", credentials, "webhookSecret", "organizationId"
        FROM "PaymentGatewayConfig"
        WHERE "organizationId" = ${orgId}
        ORDER BY gateway ASC
      `
    }

    const gateways = rows.map(mapGatewayRow)
    return NextResponse.json({ gateways })
  } catch (error) {
    console.error("Error fetching gateways:", error)
    return NextResponse.json({ error: "Failed to fetch gateways" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id } = body

    if (!id) {
      return NextResponse.json({ error: "Gateway ID required" }, { status: 400 })
    }

    if (DEMO_MODE) {
      const { updateDemoGateway } = await import("@/lib/data/payment-gateways")
      const gateway = updateDemoGateway("default-org-id", id, body)
      if (!gateway) return NextResponse.json({ error: "Gateway not found" }, { status: 404 })
      return NextResponse.json({ gateway })
    }

    const { tenant, organizationId } = await getSessionAndTenant(request)
    const orgId = organizationId || tenant.id

    // Verify gateway exists
    const existing = await sql`
      SELECT id, credentials FROM "PaymentGatewayConfig" WHERE id = ${id}
    `
    if (existing.length === 0) {
      return NextResponse.json({ error: "Gateway not found" }, { status: 404 })
    }

    // Update enabled status
    if (body.isEnabled !== undefined) {
      await sql`
        UPDATE "PaymentGatewayConfig"
        SET "isEnabled" = ${body.isEnabled}, "updatedAt" = NOW()
        WHERE id = ${id}
      `
    }

    // Update test mode
    if (body.isTestMode !== undefined) {
      await sql`
        UPDATE "PaymentGatewayConfig"
        SET "testMode" = ${body.isTestMode}, "updatedAt" = NOW()
        WHERE id = ${id}
      `
    }

    // Update credentials
    if (body.merchantId !== undefined || body.apiKey !== undefined || body.apiSecret !== undefined || body.webhookSecret !== undefined) {
      const currentCreds = existing[0]?.credentials || {}
      const updatedCreds = JSON.stringify({
        ...currentCreds,
        merchantId: body.merchantId ?? currentCreds.merchantId ?? "",
        accessCode: body.apiKey ?? currentCreds.accessCode ?? "",
        workingKey: body.apiSecret ?? currentCreds.workingKey ?? "",
        clientId: body.apiKey ?? currentCreds.clientId ?? "",
        clientSecret: body.apiSecret ?? currentCreds.clientSecret ?? "",
        webhookSecret: body.webhookSecret ?? currentCreds.webhookSecret ?? "",
      })

      await sql`
        UPDATE "PaymentGatewayConfig"
        SET credentials = ${updatedCreds}::jsonb, "updatedAt" = NOW()
        WHERE id = ${id}
      `
    }

    // Return updated record
    const updated = await sql`
      SELECT id, gateway, "supportedCurrencies", "isEnabled", "isDefault",
             "testMode", credentials, "webhookSecret"
      FROM "PaymentGatewayConfig"
      WHERE id = ${id}
    `

    return NextResponse.json({ gateway: mapGatewayRow(updated[0]), success: true })
  } catch (error) {
    console.error("Error updating gateway:", error)
    return NextResponse.json({ error: "Failed to update gateway" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    if (DEMO_MODE) {
      return NextResponse.json({
        success: true,
        message: "Payment gateways updated successfully (demo mode)",
      })
    }

    const { tenant, organizationId } = await getSessionAndTenant(request)
    const orgId = organizationId || tenant.id
    const body = await request.json()
    const { gateways } = body

    for (const gw of gateways) {
      const credentials = JSON.stringify({
        merchantId: gw.merchantId || "",
        accessCode: gw.apiKey || "",
        workingKey: gw.apiSecret || "",
        webhookSecret: gw.webhookSecret || "",
      })

      await sql`
        UPDATE "PaymentGatewayConfig"
        SET credentials = ${credentials}::jsonb,
            "isEnabled" = ${gw.isEnabled ?? false},
            "testMode" = ${gw.isTestMode ?? true},
            "updatedAt" = NOW()
        WHERE "organizationId" = ${orgId}
          AND gateway = ${gw.name}
      `
    }

    return NextResponse.json({
      success: true,
      message: "Payment gateways updated successfully",
    })
  } catch (error) {
    console.error("Update payment gateways error:", error)
    return NextResponse.json({ error: "Failed to update payment gateways" }, { status: 500 })
  }
}
