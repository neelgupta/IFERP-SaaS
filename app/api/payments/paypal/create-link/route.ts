import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"

// PayPal API endpoints
const PAYPAL_SANDBOX_URL = "https://api-m.sandbox.paypal.com"
const PAYPAL_LIVE_URL = "https://api-m.paypal.com"

async function getPayPalConfig(organizationId: string) {
  const rows = await sql`
    SELECT credentials, "testMode", "isEnabled"
    FROM "PaymentGatewayConfig"
    WHERE gateway = 'paypal_usd'
      AND "organizationId" = ${organizationId}
    LIMIT 1
  `
  if (rows.length === 0) return null
  const row = rows[0]
  return {
    clientId: row.credentials?.clientId || row.credentials?.apiKey || "",
    clientSecret: row.credentials?.clientSecret || row.credentials?.apiSecret || "",
    webhookId: row.credentials?.webhookId || row.credentials?.webhookSecret || "",
    isTestMode: row.testMode ?? true,
    isEnabled: row.isEnabled ?? false,
    baseUrl: row.testMode ? PAYPAL_SANDBOX_URL : PAYPAL_LIVE_URL,
  }
}

async function getPayPalAccessToken(config: { clientId: string; clientSecret: string; baseUrl: string }) {
  const auth = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64")
  const response = await fetch(`${config.baseUrl}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      "Authorization": `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`PayPal auth failed: ${err}`)
  }

  const data = await response.json()
  return data.access_token as string
}

// Create a PayPal payment link (order) and return the approval URL
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      organizationId,
      registrationId,
      amount,
      currency = "USD",
      description,
      customerEmail,
      customerName,
      returnUrl,
      cancelUrl,
    } = body

    if (!organizationId || !amount || !registrationId) {
      return NextResponse.json(
        { error: "Missing required fields: organizationId, amount, registrationId" },
        { status: 400 }
      )
    }

    const config = await getPayPalConfig(organizationId)

    if (!config || !config.isEnabled) {
      return NextResponse.json(
        { error: "PayPal gateway is not configured or not enabled" },
        { status: 400 }
      )
    }

    if (!config.clientId || !config.clientSecret) {
      return NextResponse.json(
        { error: "PayPal credentials are not configured" },
        { status: 400 }
      )
    }

    const accessToken = await getPayPalAccessToken(config)

    // Create a PayPal order with a payment link
    const orderPayload = {
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: registrationId,
          description: description || "Conference Registration",
          amount: {
            currency_code: currency,
            value: parseFloat(amount).toFixed(2),
          },
          payee: {
            email_address: undefined, // PayPal fills this from the merchant account
          },
        },
      ],
      payment_source: {
        paypal: {
          experience_context: {
            payment_method_preference: "IMMEDIATE_PAYMENT_REQUIRED",
            brand_name: "IFERP Conference Management",
            locale: "en-US",
            landing_page: "LOGIN",
            user_action: "PAY_NOW",
            return_url: returnUrl || `${request.nextUrl.origin}/api/payments/paypal/capture`,
            cancel_url: cancelUrl || `${request.nextUrl.origin}/api/payments/paypal/cancel`,
          },
        },
      },
    }

    const orderResponse = await fetch(`${config.baseUrl}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "PayPal-Request-Id": `reg-${registrationId}-${Date.now()}`,
      },
      body: JSON.stringify(orderPayload),
    })

    if (!orderResponse.ok) {
      const err = await orderResponse.text()
      console.error("PayPal order creation failed:", err)
      return NextResponse.json({ error: "Failed to create PayPal order" }, { status: 500 })
    }

    const order = await orderResponse.json()
    const approvalLink = order.links?.find((l: any) => l.rel === "payer-action" || l.rel === "approve")

    // Store the PayPal order ID in Registration metadata
    await sql`
      UPDATE "Registration"
      SET metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{paypalOrderId}', ${JSON.stringify(order.id)}::jsonb),
          "updatedAt" = NOW()
      WHERE id = ${registrationId}
    `

    return NextResponse.json({
      success: true,
      orderId: order.id,
      approvalUrl: approvalLink?.href || null,
      status: order.status,
    })
  } catch (error) {
    console.error("PayPal create-link error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create PayPal payment link" },
      { status: 500 }
    )
  }
}
