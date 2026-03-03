import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSession } from "@/lib/session"
import { getTenantId } from "@/lib/tenant-utils"
import crypto from "crypto"

const ENCRYPTION_KEY = process.env.WHATSAPP_ENCRYPTION_KEY || process.env.ENCRYPTION_KEY || "default-key-change-in-prod"

function decrypt(text: string): string {
  try {
    const [ivHex, encryptedHex] = text.split(":")
    const iv = Buffer.from(ivHex, "hex")
    const key = crypto.scryptSync(ENCRYPTION_KEY, "salt", 32)
    const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv)
    let decrypted = decipher.update(encryptedHex, "hex", "utf8")
    decrypted += decipher.final("utf8")
    return decrypted
  } catch {
    return ""
  }
}

async function testMsg91Connection(apiKey: string, senderId: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Msg91 WhatsApp number fetch endpoint to verify credentials
    const response = await fetch("https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-numbers/", {
      method: "GET",
      headers: {
        authkey: apiKey,
        "Content-Type": "application/json",
      },
    })

    const data = await response.json()

    if (response.ok && (data.type === "success" || data.data)) {
      // Verify the senderId exists in the response
      const numbers = data.data || []
      const hasValidNumber = numbers.some(
        (n: any) => n.id === senderId || n.integrated_number === senderId || n.phone_number === senderId
      )

      if (!hasValidNumber && senderId && numbers.length > 0) {
        return {
          success: false,
          error: `Sender ID "${senderId}" not found. Available numbers: ${numbers.map((n: any) => n.phone_number || n.integrated_number).join(", ")}`,
        }
      }

      return { success: true }
    }

    return {
      success: false,
      error: data.message || "Failed to verify Msg91 credentials",
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Network error connecting to Msg91",
    }
  }
}

async function testTwilioConnection(
  accountSid: string,
  authToken: string,
  businessNumber: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Test Twilio credentials by fetching account info
    const credentials = Buffer.from(`${accountSid}:${authToken}`).toString("base64")

    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}.json`, {
      method: "GET",
      headers: {
        Authorization: `Basic ${credentials}`,
      },
    })

    const data = await response.json()

    if (response.ok && data.status === "active") {
      // Optionally verify the WhatsApp number
      if (businessNumber) {
        const formattedNumber = businessNumber.startsWith("+") ? businessNumber : `+${businessNumber}`
        const numberResponse = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/IncomingPhoneNumbers.json?PhoneNumber=${encodeURIComponent(formattedNumber)}`,
          {
            headers: {
              Authorization: `Basic ${credentials}`,
            },
          }
        )

        if (!numberResponse.ok) {
          return {
            success: true, // Credentials work, but number might not be registered
          }
        }
      }

      return { success: true }
    }

    return {
      success: false,
      error: data.message || "Invalid Twilio credentials",
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Network error connecting to Twilio",
    }
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenantId = await getTenantId()
    if (!tenantId) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 })
    }

    // Check admin permission
    if (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const { provider } = body

    // Get stored config
    const result = await sql`
      SELECT * FROM "WhatsAppConfig"
      WHERE "organizationId" = ${tenantId}
    `

    if (result.length === 0) {
      return NextResponse.json({ success: false, error: "No WhatsApp configuration found" }, { status: 400 })
    }

    const config = result[0]

    let testResult: { success: boolean; error?: string }

    if (provider === "msg91") {
      const apiKey = config.apiKey ? decrypt(config.apiKey) : ""
      if (!apiKey) {
        return NextResponse.json({ success: false, error: "API key not configured" }, { status: 400 })
      }
      testResult = await testMsg91Connection(apiKey, config.senderId || "")
    } else if (provider === "twilio") {
      const authToken = config.authToken ? decrypt(config.authToken) : ""
      if (!config.accountSid || !authToken) {
        return NextResponse.json({ success: false, error: "Twilio credentials not configured" }, { status: 400 })
      }
      testResult = await testTwilioConnection(config.accountSid, authToken, config.businessNumber || "")
    } else {
      return NextResponse.json({ success: false, error: "Invalid provider" }, { status: 400 })
    }

    if (testResult.success) {
      // Update verified status
      await sql`
        UPDATE "WhatsAppConfig"
        SET "isVerified" = true, "lastVerifiedAt" = NOW()
        WHERE "organizationId" = ${tenantId}
      `

      // Log audit event
      await sql`
        INSERT INTO "WhatsAppAuditLog" (
          "organizationId",
          "userId",
          action,
          "entityType",
          "entityId",
          details
        ) VALUES (
          ${tenantId},
          ${session.id},
          'CONNECTION_VERIFIED',
          'config',
          ${tenantId},
          ${JSON.stringify({ provider })}::jsonb
        )
      `

      return NextResponse.json({
        success: true,
        message: `${provider === "msg91" ? "Msg91" : "Twilio"} connection verified successfully`,
      })
    }

    return NextResponse.json({
      success: false,
      error: testResult.error || "Connection test failed",
    })
  } catch (error) {
    console.error("[WhatsApp Test Connection] Error:", error)
    return NextResponse.json({ error: "Failed to test connection" }, { status: 500 })
  }
}
