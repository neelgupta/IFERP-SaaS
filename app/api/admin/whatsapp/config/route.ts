import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSession } from "@/lib/session"
import { getTenantId } from "@/lib/tenant-utils"
import crypto from "crypto"

// Encryption helpers
const ENCRYPTION_KEY = process.env.WHATSAPP_ENCRYPTION_KEY || process.env.ENCRYPTION_KEY || "default-key-change-in-prod"

function encrypt(text: string): string {
  const iv = crypto.randomBytes(16)
  const key = crypto.scryptSync(ENCRYPTION_KEY, "salt", 32)
  const cipher = crypto.createCipheriv("aes-256-cbc", key, iv)
  let encrypted = cipher.update(text, "utf8", "hex")
  encrypted += cipher.final("hex")
  return iv.toString("hex") + ":" + encrypted
}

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

export async function GET() {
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

    const result = await sql`
      SELECT * FROM "WhatsAppConfig"
      WHERE "organizationId" = ${tenantId}
    `

    if (result.length === 0) {
      return NextResponse.json({ config: null })
    }

    const config = result[0]

    // Return masked sensitive data
    return NextResponse.json({
      config: {
        id: config.id,
        provider: config.provider,
        region: config.region,
        apiKey: config.apiKey ? true : false,
        apiKeyLastFour: config.apiKey ? decrypt(config.apiKey).slice(-4) : "",
        authToken: config.authToken ? true : false,
        authTokenLastFour: config.authToken ? decrypt(config.authToken).slice(-4) : "",
        accountSid: config.accountSid || "",
        senderId: config.senderId || "",
        businessNumber: config.businessNumber || "",
        webhookSecret: config.webhookSecret || "",
        webhookUrl: config.webhookUrl || "",
        isActive: config.isActive,
        isVerified: config.isVerified,
        lastVerifiedAt: config.lastVerifiedAt,
      },
    })
  } catch (error) {
    console.error("[WhatsApp Config GET] Error:", error)
    return NextResponse.json({ error: "Failed to fetch config" }, { status: 500 })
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
    const {
      provider,
      region,
      apiKey,
      authToken,
      accountSid,
      senderId,
      businessNumber,
      webhookSecret,
      isActive,
    } = body

    // Check if config exists
    const existing = await sql`
      SELECT id FROM "WhatsAppConfig"
      WHERE "organizationId" = ${tenantId}
    `

    let keyUpdated = false

    if (existing.length > 0) {
      // Update existing config
      const updates: Record<string, any> = {
        provider,
        region: region || (provider === "msg91" ? "india" : "international"),
        senderId: senderId || null,
        businessNumber: businessNumber || null,
        webhookSecret: webhookSecret || null,
        isActive: isActive ?? false,
        updatedAt: new Date(),
      }

      if (provider === "msg91" && apiKey) {
        updates.apiKey = encrypt(apiKey)
        updates.isVerified = false
        keyUpdated = true
      }

      if (provider === "twilio") {
        updates.accountSid = accountSid || null
        if (authToken) {
          updates.authToken = encrypt(authToken)
          updates.isVerified = false
          keyUpdated = true
        }
      }

      await sql`
        UPDATE "WhatsAppConfig"
        SET
          provider = ${updates.provider},
          region = ${updates.region},
          "apiKey" = COALESCE(${updates.apiKey || null}, "apiKey"),
          "authToken" = COALESCE(${updates.authToken || null}, "authToken"),
          "accountSid" = ${updates.accountSid},
          "senderId" = ${updates.senderId},
          "businessNumber" = ${updates.businessNumber},
          "webhookSecret" = ${updates.webhookSecret},
          "isActive" = ${updates.isActive},
          "isVerified" = CASE WHEN ${keyUpdated} THEN false ELSE "isVerified" END,
          "updatedAt" = NOW()
        WHERE "organizationId" = ${tenantId}
      `
    } else {
      // Create new config
      const encryptedApiKey = apiKey ? encrypt(apiKey) : null
      const encryptedAuthToken = authToken ? encrypt(authToken) : null
      keyUpdated = !!(apiKey || authToken)

      await sql`
        INSERT INTO "WhatsAppConfig" (
          "organizationId",
          provider,
          region,
          "apiKey",
          "authToken",
          "accountSid",
          "senderId",
          "businessNumber",
          "webhookSecret",
          "isActive",
          "isVerified"
        ) VALUES (
          ${tenantId},
          ${provider},
          ${region || (provider === "msg91" ? "india" : "international")},
          ${encryptedApiKey},
          ${encryptedAuthToken},
          ${accountSid || null},
          ${senderId || null},
          ${businessNumber || null},
          ${webhookSecret || null},
          ${isActive ?? false},
          false
        )
      `
    }

    // Log audit event
    await sql`
      INSERT INTO "WhatsAppAuditLog" (
        id,
        "organizationId",
        "userId",
        action,
        "entityType",
        "entityId",
        details,
        "createdAt"
      ) VALUES (
        gen_random_uuid(),
        ${tenantId},
        ${session.id},
        'CONFIG_UPDATED',
        'config',
        ${tenantId},
        ${JSON.stringify({ provider, keyUpdated })}::jsonb,
        NOW()
      )
    `

    return NextResponse.json({
      success: true,
      keyUpdated,
      message: "WhatsApp configuration saved successfully",
    })
  } catch (error) {
    console.error("[WhatsApp Config POST] Error:", error)
    return NextResponse.json({ error: "Failed to save config" }, { status: 500 })
  }
}
