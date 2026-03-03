import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import crypto from "crypto"

function encrypt(plainText: string, workingKey: string): string {
  const m = crypto.createHash("md5")
  m.update(workingKey)
  const key = m.digest()
  const iv = Buffer.from([
    0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e,
    0x0f,
  ])
  const cipher = crypto.createCipheriv("aes-128-cbc", key, iv)
  let encoded = cipher.update(plainText, "utf8", "hex")
  encoded += cipher.final("hex")
  return encoded
}

export async function POST(request: NextRequest) {
  try {
    const sql = neon(process.env.DATABASE_URL!)
    const body = await request.json()

    const {
      registrationId,
      orderId,
      amount,
      currency,
      fullName,
      email,
      phone,
      country,
      conferenceId,
      organizationId,
      slug,
    } = body

    if (!orderId || !amount || !currency) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Determine which gateway config to use based on currency
    const gatewayName = currency === "INR" ? "ccavenue_inr" : "ccavenue_usd"

    const gateways = await sql`
      SELECT id, credentials, "testMode"
      FROM "PaymentGatewayConfig"
      WHERE gateway = ${gatewayName}
        AND "isEnabled" = true
        AND "organizationId" = ${organizationId}
      LIMIT 1
    `

    if (gateways.length === 0) {
      return NextResponse.json(
        { error: `No active ${currency} payment gateway configured` },
        { status: 400 }
      )
    }

    const gateway = gateways[0]
    const credentials = gateway.credentials as {
      merchantId?: string
      accessCode?: string
      workingKey?: string
    }

    if (!credentials.merchantId || !credentials.accessCode || !credentials.workingKey) {
      return NextResponse.json(
        { error: "Payment gateway not fully configured" },
        { status: 400 }
      )
    }

    // Create payment record in DB
    await sql`
      INSERT INTO "Payment" (
        id, "organizationId", "conferenceId", "registrationId",
        amount, currency, status, gateway, "paymentMethod",
        metadata, "createdAt", "updatedAt"
      ) VALUES (
        gen_random_uuid()::text,
        ${organizationId},
        ${conferenceId},
        ${registrationId || null},
        ${amount},
        ${currency},
        'PENDING',
        'ccavenue',
        'ccavenue',
        ${JSON.stringify({ orderId, type: "registration" })},
        NOW(),
        NOW()
      )
    `

    // Build CCAvenue order parameters
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
    const redirectUrl = `${baseUrl}/api/payments/ccavenue/callback`
    const cancelUrl = `${baseUrl}/api/payments/ccavenue/callback`

    const [firstName, ...lastParts] = (fullName || "").split(" ")
    const lastName = lastParts.join(" ") || firstName

    const orderParams = [
      `merchant_id=${credentials.merchantId}`,
      `order_id=${orderId}`,
      `currency=${currency}`,
      `amount=${amount}`,
      `redirect_url=${redirectUrl}`,
      `cancel_url=${cancelUrl}`,
      `language=EN`,
      `billing_name=${encodeURIComponent(fullName || "")}`,
      `billing_email=${encodeURIComponent(email || "")}`,
      `billing_tel=${encodeURIComponent(phone || "")}`,
      `billing_country=${encodeURIComponent(country || "India")}`,
      `merchant_param1=${registrationId || ""}`,
      `merchant_param2=${slug || ""}`,
    ].join("&")

    const encryptedData = encrypt(orderParams, credentials.workingKey)

    // Determine CCAvenue URL based on test mode
    const ccavenueUrl = gateway.testMode
      ? "https://test.ccavenue.com/transaction/transaction.do?command=initiateTransaction"
      : "https://secure.ccavenue.com/transaction/transaction.do?command=initiateTransaction"

    return NextResponse.json({
      ccavenueUrl,
      encRequest: encryptedData,
      accessCode: credentials.accessCode,
    })
  } catch (error) {
    console.error("CCAvenue initiate error:", error)
    return NextResponse.json({ error: "Payment initiation failed" }, { status: 500 })
  }
}
