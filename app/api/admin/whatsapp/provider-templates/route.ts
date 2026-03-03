import { NextResponse } from "next/server"
import { getSession } from "@/lib/session"
import { neon } from "@neondatabase/serverless"
import crypto from "crypto"

// Decryption helper (matches encryption in config/route.ts)
const ENCRYPTION_KEY = process.env.WHATSAPP_ENCRYPTION_KEY || process.env.ENCRYPTION_KEY || "default-key-change-in-prod"

function decrypt(text: string): string {
  try {
    const [ivHex, encryptedHex] = text.split(":")
    if (!ivHex || !encryptedHex) return text // Not encrypted, return as-is
    const iv = Buffer.from(ivHex, "hex")
    const key = crypto.scryptSync(ENCRYPTION_KEY, "salt", 32)
    const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv)
    let decrypted = decipher.update(encryptedHex, "hex", "utf8")
    decrypted += decipher.final("utf8")
    return decrypted
  } catch {
    return text // If decryption fails, return raw value
  }
}

export async function GET() {
  try {
    const session = await getSession()
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = session.organizationId
    const sql = neon(process.env.DATABASE_URL!)

    // Get WhatsApp config
    const configs = await sql`
      SELECT provider, "apiKey", "senderId"
      FROM "WhatsAppConfig"
      WHERE "organizationId" = ${organizationId} AND "isActive" = true
      LIMIT 1
    `

    if (configs.length === 0) {
      return NextResponse.json({ error: "WhatsApp not configured" }, { status: 400 })
    }

    const config = configs[0]
    const senderId = (config.senderId || "").replace(/^\+/, "")
    const apiKey = decrypt(config.apiKey) // Decrypt the stored API key

    // Call Msg91 API directly to fetch templates
    // Correct endpoint: https://control.msg91.com/api/v5/whatsapp/get-template-client/{number}
    const url = `https://control.msg91.com/api/v5/whatsapp/get-template-client/${senderId}`
    console.log("[v0] Fetching templates from Msg91:", url)

    const response = await fetch(url, {
      method: "GET",
      headers: {
        accept: "application/json",
        authkey: apiKey,
      },
    })

    const rawText = await response.text()
    console.log("[v0] Msg91 raw response status:", response.status)
    console.log("[v0] Msg91 raw response:", rawText.substring(0, 1000))

    let data: any
    try {
      data = JSON.parse(rawText)
    } catch {
      return NextResponse.json({
        error: "Invalid response from Msg91",
        rawResponse: rawText.substring(0, 500),
        status: response.status,
      }, { status: 502 })
    }

    // Handle various Msg91 response formats
    const templateList = Array.isArray(data) ? data
      : Array.isArray(data.data) ? data.data
      : Array.isArray(data.templates) ? data.templates
      : Array.isArray(data.result) ? data.result
      : []

    const statusMap: Record<string, string> = {
      APPROVED: "approved",
      PENDING: "pending",
      REJECTED: "rejected",
      ENABLED: "approved",
      DISABLED: "rejected",
      approved: "approved",
      pending: "pending",
      rejected: "rejected",
    }

    // Log first raw template for debugging
    let firstTemplateRaw: any = null
    if (templateList.length > 0) {
      firstTemplateRaw = templateList[0]
    }

    const templates = templateList.map((t: any) => {
      // Msg91 nests language-specific data inside t.languages[]
      // Each language entry has: status, is_disabled, code (components)
      const langData = Array.isArray(t.languages) && t.languages.length > 0 ? t.languages[0] : null

      // Extract body text from the language's code array (Msg91 format)
      // OR from components/body (other formats)
      let bodyContent = t.body || t.content || ""
      if (langData?.code && Array.isArray(langData.code)) {
        const bodyComponent = langData.code.find(
          (c: any) => c.type === "BODY" || c.type === "body"
        )
        if (bodyComponent) {
          bodyContent = bodyComponent.text || bodyContent
        }
      } else if (t.components && Array.isArray(t.components)) {
        const bodyComponent = t.components.find(
          (c: any) => c.type === "BODY" || c.type === "body"
        )
        if (bodyComponent) {
          bodyContent = bodyComponent.text || bodyContent
        }
      }

      // Status is nested in languages[0].status for Msg91
      const rawStatus = langData?.status || t.status || t.template_status || ""
      const normalizedStatus = rawStatus.toString().toUpperCase().trim()

      // is_disabled is nested in languages[0] for Msg91
      const isDisabledFlag = langData?.is_disabled === 1 || langData?.is_disabled === true
      
      // Map to our status values
      let mappedStatus = "approved"
      if (isDisabledFlag || ["REJECTED", "DISABLED", "DELETED"].includes(normalizedStatus)) {
        mappedStatus = "rejected"
      } else if (["PENDING", "IN_REVIEW", "SUBMITTED", "PAUSED"].includes(normalizedStatus)) {
        mappedStatus = "pending"
      }
      // "APPROVED" stays as the default "approved"

      return {
        name: t.name || t.template_name || "",
        category: (t.category || "marketing").toLowerCase(),
        language: langData?.language || t.language || t.lang || "en",
        status: mappedStatus,
        content: bodyContent,
        rawStatus: rawStatus,
      }
    })

    // Return debug info along with templates
    return NextResponse.json({
      templates,
      debug: {
        totalFromApi: templateList.length,
        responseKeys: typeof data === "object" && !Array.isArray(data) ? Object.keys(data) : "array",
        httpStatus: response.status,
        firstTemplateRaw: firstTemplateRaw ? JSON.stringify(firstTemplateRaw).substring(0, 1000) : "NONE",
        firstTemplateKeys: firstTemplateRaw ? Object.keys(firstTemplateRaw) : [],
      },
    })
  } catch (error: any) {
    console.error("[v0] Provider templates error:", error?.message || error)
    return NextResponse.json(
      { error: error?.message || "Failed to fetch templates" },
      { status: 500 }
    )
  }
}
