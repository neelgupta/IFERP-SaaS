import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { syncPaymentResultToZoho } from "@/lib/zoho-sync"

const PAYPAL_SANDBOX_URL = "https://api-m.sandbox.paypal.com"
const PAYPAL_LIVE_URL = "https://api-m.paypal.com"

async function getPayPalConfig() {
  const rows = await sql`
    SELECT credentials, "testMode"
    FROM "PaymentGatewayConfig"
    WHERE gateway = 'paypal_usd'
    LIMIT 1
  `
  if (rows.length === 0) return null
  const row = rows[0]
  return {
    clientId: row.credentials?.clientId || row.credentials?.apiKey || "",
    clientSecret: row.credentials?.clientSecret || row.credentials?.apiSecret || "",
    baseUrl: row.testMode ? PAYPAL_SANDBOX_URL : PAYPAL_LIVE_URL,
  }
}

async function getAccessToken(config: { clientId: string; clientSecret: string; baseUrl: string }) {
  const auth = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64")
  const res = await fetch(`${config.baseUrl}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      "Authorization": `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  })
  if (!res.ok) throw new Error("PayPal auth failed")
  const data = await res.json()
  return data.access_token as string
}

// PayPal redirects here after successful payment
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const token = searchParams.get("token") // PayPal order ID
  const origin = request.nextUrl.origin

  if (!token) {
    return NextResponse.redirect(`${origin}?paypal_error=missing_token`)
  }

  try {
    const config = await getPayPalConfig()
    if (!config) {
      return NextResponse.redirect(`${origin}?paypal_error=no_config`)
    }

    const accessToken = await getAccessToken(config)

    // Capture the payment
    const captureRes = await fetch(`${config.baseUrl}/v2/checkout/orders/${token}/capture`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    })

    if (!captureRes.ok) {
      const err = await captureRes.text()
      console.error("PayPal capture failed:", err)
      return NextResponse.redirect(`${origin}?paypal_error=capture_failed`)
    }

    const captureData = await captureRes.json()
    const status = captureData.status

    if (status === "COMPLETED") {
      // Update registration as paid
      const referenceId = captureData.purchase_units?.[0]?.reference_id
      if (referenceId) {
        await sql`
          UPDATE "Registration"
          SET "isPaid" = true,
              "paidAt" = NOW(),
              status = 'CONFIRMED',
              "updatedAt" = NOW()
          WHERE id = ${referenceId}
        `
      }

      // Find the conference slug and participant info for Zoho sync
      const regRows = await sql`
        SELECT r.id, r."organizationId", c.slug,
               rp."fullName", rp.email
        FROM "Registration" r
        JOIN "Conference" c ON c.id = r."conferenceId"
        LEFT JOIN "RegistrationParticipant" rp ON rp."registrationId" = r.id AND rp."isPrimary" = true
        WHERE r.id = ${referenceId}
        LIMIT 1
      `
      const slug = regRows[0]?.slug || ""

      // Fire-and-forget: Sync payment success to Zoho CRM
      if (regRows.length > 0) {
        const reg = regRows[0]
        const capturedAmount = captureData.purchase_units?.[0]?.payments?.captures?.[0]?.amount
        syncPaymentResultToZoho(reg.organizationId, {
          registrationId: referenceId,
          email: reg.email || "",
          fullName: reg.fullName || "",
          status: "SUCCESS",
          amount: parseFloat(capturedAmount?.value || "0"),
          currency: capturedAmount?.currency_code || "USD",
          transactionId: token,
          paymentMethod: "PayPal",
        })
      }

      return NextResponse.redirect(
        `${origin}/submit/${slug}/success?registrationId=${referenceId}&payment=paypal&status=completed`
      )
    }

    return NextResponse.redirect(`${origin}?paypal_error=not_completed&status=${status}`)
  } catch (error) {
    console.error("PayPal capture error:", error)
    return NextResponse.redirect(`${origin}?paypal_error=server_error`)
  }
}
