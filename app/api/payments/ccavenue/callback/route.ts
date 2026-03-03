import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import crypto from "crypto"
import { syncPaymentResultToZoho } from "@/lib/zoho-sync"

function decrypt(encryptedText: string, workingKey: string): string {
  const m = crypto.createHash("md5")
  m.update(workingKey)
  const key = m.digest()
  const iv = Buffer.from([
    0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e,
    0x0f,
  ])
  const decipher = crypto.createDecipheriv("aes-128-cbc", key, iv)
  let decoded = decipher.update(encryptedText, "hex", "utf8")
  decoded += decipher.final("utf8")
  return decoded
}

export async function POST(request: NextRequest) {
  try {
    const sql = neon(process.env.DATABASE_URL!)
    const formData = await request.formData()
    const encResp = formData.get("encResp") as string

    if (!encResp) {
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
      return NextResponse.redirect(`${baseUrl}/payments/failed?error=No response from gateway`)
    }

    // Try to find the gateway config to get the working key
    // We check both INR and USD gateways since we don't know which was used
    const gateways = await sql`
      SELECT credentials, gateway
      FROM "PaymentGatewayConfig"
      WHERE gateway IN ('ccavenue_inr', 'ccavenue_usd')
        AND "isEnabled" = true
      ORDER BY gateway ASC
    `

    let decryptedParams = ""
    let usedGateway = ""

    for (const gw of gateways) {
      try {
        const creds = gw.credentials as { workingKey?: string }
        if (creds.workingKey) {
          decryptedParams = decrypt(encResp, creds.workingKey)
          usedGateway = gw.gateway
          break
        }
      } catch {
        // Try next gateway
        continue
      }
    }

    if (!decryptedParams) {
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
      return NextResponse.redirect(`${baseUrl}/payments/failed?error=Decryption failed`)
    }

    // Parse the decrypted response
    const params = new URLSearchParams(decryptedParams)
    const orderId = params.get("order_id") || ""
    const orderStatus = params.get("order_status") || ""
    const trackingId = params.get("tracking_id") || ""
    const bankRefNo = params.get("bank_ref_no") || ""
    const amount = params.get("amount") || ""
    const currency = params.get("currency") || ""
    const paymentMode = params.get("payment_mode") || ""
    const statusMessage = params.get("status_message") || ""
    const registrationId = params.get("merchant_param1") || ""
    const slug = params.get("merchant_param2") || ""

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin

    if (orderStatus === "Success") {
      // Update payment record (orderId is stored in metadata jsonb)
      await sql`
        UPDATE "Payment"
        SET status = 'COMPLETED',
            "gatewayTransactionId" = ${trackingId},
            "paymentMethod" = ${`ccavenue_${paymentMode}`},
            "gatewayResponse" = ${JSON.stringify(Object.fromEntries(params.entries()))},
            "paidAt" = NOW(),
            "updatedAt" = NOW()
        WHERE metadata->>'orderId' = ${orderId}
      `

      // Update registration record
      if (registrationId) {
        await sql`
          UPDATE "Registration"
          SET "isPaid" = true,
              "paidAt" = NOW(),
              status = 'CONFIRMED',
              "updatedAt" = NOW()
          WHERE id = ${registrationId}
        `
      }

      // Fire-and-forget: Sync payment success to Zoho CRM
      if (registrationId) {
        const regRows = await sql`
          SELECT r."organizationId", rp.email, rp."fullName"
          FROM "Registration" r
          LEFT JOIN "RegistrationParticipant" rp ON rp."registrationId" = r.id AND rp."isPrimary" = true
          WHERE r.id = ${registrationId} LIMIT 1
        `
        if (regRows.length > 0) {
          const reg = regRows[0]
          syncPaymentResultToZoho(reg.organizationId, {
            registrationId,
            email: reg.email || "",
            fullName: reg.fullName || "",
            status: "SUCCESS",
            amount: parseFloat(amount),
            currency,
            transactionId: trackingId,
            paymentMethod: `CCAvenue (${paymentMode})`,
          })
        }
      }

      // Redirect to success page
      const successUrl = slug
        ? `${baseUrl}/submit/${slug}?type=registration&status=success&orderId=${orderId}&regId=${registrationId}`
        : `${baseUrl}/payments/success?orderId=${orderId}`
      return NextResponse.redirect(successUrl)
    } else {
      // Payment failed or was cancelled
      await sql`
        UPDATE "Payment"
        SET status = ${orderStatus === "Aborted" ? "CANCELLED" : "FAILED"},
            "gatewayResponse" = ${JSON.stringify(Object.fromEntries(params.entries()))},
            "updatedAt" = NOW()
        WHERE metadata->>'orderId' = ${orderId}
      `

      // Fire-and-forget: Sync payment failure to Zoho CRM
      if (registrationId) {
        const regRows = await sql`
          SELECT r."organizationId", rp.email, rp."fullName"
          FROM "Registration" r
          LEFT JOIN "RegistrationParticipant" rp ON rp."registrationId" = r.id AND rp."isPrimary" = true
          WHERE r.id = ${registrationId} LIMIT 1
        `
        if (regRows.length > 0) {
          const reg = regRows[0]
          syncPaymentResultToZoho(reg.organizationId, {
            registrationId,
            email: reg.email || "",
            fullName: reg.fullName || "",
            status: "FAILED",
            amount: parseFloat(amount),
            currency,
            paymentMethod: "CCAvenue",
            failureReason: statusMessage,
          })
        }
      }

      const failUrl = slug
        ? `${baseUrl}/submit/${slug}?type=registration&status=failed&error=${encodeURIComponent(statusMessage)}`
        : `${baseUrl}/payments/failed?error=${encodeURIComponent(statusMessage)}`
      return NextResponse.redirect(failUrl)
    }
  } catch (error) {
    console.error("CCAvenue callback error:", error)
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
    return NextResponse.redirect(`${baseUrl}/payments/failed?error=Payment processing failed`)
  }
}
