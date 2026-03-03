import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { sql, DEMO_MODE } from "@/lib/db"
import { cookies } from "next/headers"
import { encrypt, maskApiKey } from "@/lib/encryption"

const getMockSettings = () => ({
  emailProvider: "sendgrid",
  fromEmail: "noreply@iferp.org",
  fromName: "IFERP Conference Team",
  replyToEmail: "support@iferp.org",
  sendgridApiKey: "",
  sendgridApiKeyLastFour: "",
  sendgridVerified: false,
  smtpHost: "",
  smtpPort: 587,
  smtpUser: "",
  smtpVerified: false,
  sendgridInboundDomain: "",
  sendgridWebhookSecret: "",
  enableContactDetection: true,
  blockOnViolation: true,
  notifyAdminOnViolation: true,
  retentionDays: 365,
  enableAuditLogging: true,
  enableDataMasking: true,
})

export async function GET(request: NextRequest) {
  try {
    if (DEMO_MODE) {
      const cookieStore = await cookies()
      const demoRole = cookieStore.get("demo_role")?.value

      if (!demoRole || !["admin", "superadmin"].includes(demoRole)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }

      return NextResponse.json({ settings: getMockSettings() })
    }

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const result = await sql`
      SELECT * FROM organization_email_configs
      WHERE "organizationId" = ${tenant.id}
        AND purpose = 'messaging'
      LIMIT 1
    `

    const emailSettings = result[0]

    if (!emailSettings) {
      return NextResponse.json({ settings: getMockSettings() })
    }

    return NextResponse.json({
      settings: {
        emailProvider: emailSettings.provider || "sendgrid",
        fromEmail: emailSettings.fromEmail || "",
        fromName: emailSettings.fromName || "",
        replyToEmail: emailSettings.replyToEmail || "",
        sendgridApiKey: emailSettings.sendgridApiKeyEncrypted ? maskApiKey("SG.hidden") : "",
        sendgridApiKeyLastFour: emailSettings.sendgridApiKeyLastFour || "",
        sendgridVerified: emailSettings.isVerified || false,
        smtpHost: emailSettings.smtpHost || "",
        smtpPort: emailSettings.smtpPort || 587,
        smtpUser: emailSettings.smtpUser || "",
        smtpVerified: emailSettings.provider === "smtp" && emailSettings.isVerified,
        sendgridInboundDomain: emailSettings.sendgridInboundDomain || "",
        sendgridWebhookSecret: emailSettings.sendgridWebhookSecret ? "••••••••" : "",
        enableContactDetection: emailSettings.enableContactDetection ?? true,
        blockOnViolation: emailSettings.blockOnViolation ?? true,
        notifyAdminOnViolation: emailSettings.notifyAdminOnViolation ?? true,
        retentionDays: emailSettings.retentionDays || 365,
        enableAuditLogging: emailSettings.enableAuditLogging ?? true,
        enableDataMasking: emailSettings.enableDataMasking ?? true,
      },
    })
  } catch (error) {
    console.error("[v0] Error fetching messaging settings:", error)
    return NextResponse.json({ settings: getMockSettings() })
  }
}

export async function POST(request: NextRequest) {
  try {
    if (DEMO_MODE) {
      const cookieStore = await cookies()
      const demoRole = cookieStore.get("demo_role")?.value

      if (!demoRole || !["admin", "superadmin"].includes(demoRole)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }

      const body = await request.json()
      const hasNewKey = body.sendgridApiKey && !body.sendgridApiKey.includes("•")

      return NextResponse.json({
        success: true,
        message: "Settings saved (demo mode)",
        keyUpdated: hasNewKey,
      })
    }

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const {
      emailProvider,
      fromEmail,
      fromName,
      replyToEmail,
      sendgridApiKey,
      smtpHost,
      smtpPort,
      smtpUser,
      smtpPass,
      sendgridInboundDomain,
      sendgridWebhookSecret,
    } = body

    let keyUpdated = false
    let encryptedApiKey = null
    let apiKeyLastFour = null

    if (sendgridApiKey && !sendgridApiKey.includes("•")) {
      encryptedApiKey = encrypt(sendgridApiKey)
      apiKeyLastFour = sendgridApiKey.slice(-4)
      keyUpdated = true
    }

    let encryptedSmtpPass = null
    if (smtpPass && !smtpPass.includes("•")) {
      encryptedSmtpPass = encrypt(smtpPass)
    }

    let encryptedWebhookSecret = null
    if (sendgridWebhookSecret && !sendgridWebhookSecret.includes("•")) {
      encryptedWebhookSecret = encrypt(sendgridWebhookSecret)
    }

    const existing = await sql`
      SELECT id FROM organization_email_configs 
      WHERE "organizationId" = ${tenant.id} AND purpose = 'messaging'
      LIMIT 1
    `

    if (existing.length > 0) {
      await sql`
        UPDATE organization_email_configs
        SET 
          provider = ${emailProvider || "sendgrid"},
          "fromEmail" = ${fromEmail},
          "fromName" = ${fromName},
          "replyToEmail" = ${replyToEmail},
          "sendgridApiKeyEncrypted" = COALESCE(${encryptedApiKey}, "sendgridApiKeyEncrypted"),
          "sendgridApiKeyLastFour" = COALESCE(${apiKeyLastFour}, "sendgridApiKeyLastFour"),
          "isVerified" = CASE WHEN ${encryptedApiKey}::text IS NOT NULL THEN false ELSE "isVerified" END,
          "smtpHost" = ${smtpHost || null},
          "smtpPort" = ${smtpPort || 587},
          "smtpUser" = ${smtpUser || null},
          "smtpPassEncrypted" = COALESCE(${encryptedSmtpPass}, "smtpPassEncrypted"),
          "sendgridInboundDomain" = ${sendgridInboundDomain || null},
          "sendgridWebhookSecret" = COALESCE(${encryptedWebhookSecret}, "sendgridWebhookSecret"),
          "updatedAt" = NOW()
        WHERE "organizationId" = ${tenant.id} AND purpose = 'messaging'
      `
    } else {
      await sql`
        INSERT INTO organization_email_configs (
          "organizationId", purpose, provider, "fromEmail", "fromName",
          "replyToEmail", "sendgridApiKeyEncrypted", "sendgridApiKeyLastFour",
          "smtpHost", "smtpPort", "smtpUser", "smtpPassEncrypted",
          "sendgridInboundDomain", "sendgridWebhookSecret"
        ) VALUES (
          ${tenant.id}, 'messaging', ${emailProvider || "sendgrid"}, ${fromEmail}, ${fromName},
          ${replyToEmail}, ${encryptedApiKey}, ${apiKeyLastFour},
          ${smtpHost || null}, ${smtpPort || 587}, ${smtpUser || null}, ${encryptedSmtpPass},
          ${sendgridInboundDomain || null}, ${encryptedWebhookSecret}
        )
      `
    }

    return NextResponse.json({
      success: true,
      message: "Settings saved successfully",
      keyUpdated,
    })
  } catch (error) {
    console.error("[v0] Error saving messaging settings:", error)
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 })
  }
}
