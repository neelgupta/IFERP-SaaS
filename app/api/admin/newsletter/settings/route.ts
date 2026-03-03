import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { sql, DEMO_MODE } from "@/lib/db"
import { cookies } from "next/headers"
import { encrypt, decrypt } from "@/lib/encryption"

const mockSettings = {
  smtpHost: "",
  smtpPort: 587,
  smtpUser: "",
  smtpPass: "",
  smtpPassLastFour: "",
  smtpSecure: false,
  smtpVerified: false,
  mailTesterApiKey: "",
  mailTesterApiKeyLastFour: "",
  defaultFromEmail: "noreply@iferp.org",
  defaultFromName: "IFERP Conference Team",
  defaultReplyTo: "noreply@iferp.org",
  enableOpenTracking: true,
  enableClickTracking: true,
  enableUnsubscribeTracking: true,
  dailySendLimit: 10000,
  monthlySendLimit: 100000,
  currentDailySent: 0,
  currentMonthlySent: 0,
}

export async function GET(request: NextRequest) {
  try {
    if (DEMO_MODE) {
      const cookieStore = await cookies()
      const demoRole = cookieStore.get("demo_role")?.value

      if (!demoRole || !["admin", "superadmin"].includes(demoRole)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }

      return NextResponse.json({ settings: mockSettings })
    }

    const { session, tenant } = await getSessionAndTenant(request)

    // Allow both ADMIN and SALES_TEAM to read sender settings (no SMTP secrets exposed)
    const allowedRoles: Parameters<typeof hasRole>[1] = ["ADMIN", "SALES_TEAM"]
    if (!session || !tenant || !hasRole(session, allowedRoles)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const result = await sql`
      SELECT * FROM organization_email_configs
      WHERE "organizationId" = ${tenant.id}
        AND purpose = 'newsletter'
      LIMIT 1
    `

    const config = result[0]

    if (!config) {
      return NextResponse.json({ settings: mockSettings })
    }

    return NextResponse.json({
      settings: {
        smtpHost: config.smtpHost || "",
        smtpPort: config.smtpPort || 587,
        smtpUser: config.smtpUser || "",
        smtpPass: "",
        smtpPassLastFour: config.smtpPassEncrypted ? decrypt(config.smtpPassEncrypted).slice(-4) || "****" : "",
        smtpSecure: config.smtpSecure ?? false,
        smtpVerified: config.isVerified || false,
        mailTesterApiKey: config.mailTesterApiKeyEncrypted ? "••••••••" : "",
        mailTesterApiKeyLastFour: config.mailTesterApiKeyLastFour || "",
        defaultFromEmail: config.fromEmail || mockSettings.defaultFromEmail,
        defaultFromName: config.fromName || mockSettings.defaultFromName,
        defaultReplyTo: config.replyToEmail || mockSettings.defaultReplyTo,
        enableOpenTracking: config.enableOpenTracking ?? true,
        enableClickTracking: config.enableClickTracking ?? true,
        enableUnsubscribeTracking: config.enableUnsubscribeTracking ?? true,
        dailySendLimit: config.dailySendLimit || mockSettings.dailySendLimit,
        monthlySendLimit: config.monthlySendLimit || mockSettings.monthlySendLimit,
        currentDailySent: config.currentDailySent || 0,
        currentMonthlySent: config.currentMonthlySent || 0,
      },
    })
  } catch (error) {
    console.error("Newsletter settings GET error:", error)
    return NextResponse.json({ settings: mockSettings })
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

      return NextResponse.json({ success: true, message: "Settings saved (demo mode)" })
    }

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const {
      smtpHost,
      smtpPort,
      smtpUser,
      smtpPass,
      smtpSecure,
      mailTesterApiKey,
      defaultFromEmail,
      defaultFromName,
      defaultReplyTo,
      dailySendLimit,
      enableOpenTracking,
      enableClickTracking,
      enableUnsubscribeTracking,
    } = body

    let smtpPassUpdated = false
    let encryptedSmtpPass = null
    if (smtpPass && !smtpPass.includes("•")) {
      encryptedSmtpPass = encrypt(smtpPass)
      smtpPassUpdated = true
    }

    let mailTesterKeyUpdated = false
    let encryptedMailTesterKey = null
    let mailTesterLastFour = null
    if (mailTesterApiKey && !mailTesterApiKey.includes("•")) {
      encryptedMailTesterKey = encrypt(mailTesterApiKey)
      mailTesterLastFour = mailTesterApiKey.slice(-4)
      mailTesterKeyUpdated = true
    }

    const existing = await sql`
      SELECT id FROM organization_email_configs 
      WHERE "organizationId" = ${tenant.id} AND purpose = 'newsletter'
      LIMIT 1
    `

    if (existing.length > 0) {
      await sql`
        UPDATE organization_email_configs
        SET 
          "smtpHost" = ${smtpHost || null},
          "smtpPort" = ${smtpPort || 587},
          "smtpUser" = ${smtpUser || null},
          "smtpPassEncrypted" = COALESCE(${encryptedSmtpPass}, "smtpPassEncrypted"),
          "smtpSecure" = ${smtpSecure ?? false},
          "fromEmail" = ${defaultFromEmail},
          "fromName" = ${defaultFromName},
          "replyToEmail" = ${defaultReplyTo},
          "isVerified" = CASE WHEN ${encryptedSmtpPass}::text IS NOT NULL THEN false ELSE "isVerified" END,
          "mailTesterApiKeyEncrypted" = COALESCE(${encryptedMailTesterKey}, "mailTesterApiKeyEncrypted"),
          "mailTesterApiKeyLastFour" = COALESCE(${mailTesterLastFour}, "mailTesterApiKeyLastFour"),
          "dailySendLimit" = ${dailySendLimit || 10000},
          "enableOpenTracking" = ${enableOpenTracking ?? true},
          "enableClickTracking" = ${enableClickTracking ?? true},
          "enableUnsubscribeTracking" = ${enableUnsubscribeTracking ?? true},
          provider = 'smtp',
          "updatedAt" = NOW()
        WHERE "organizationId" = ${tenant.id} AND purpose = 'newsletter'
      `
    } else {
      await sql`
        INSERT INTO organization_email_configs (
          "organizationId", purpose, provider,
          "smtpHost", "smtpPort", "smtpUser", "smtpPassEncrypted", "smtpSecure",
          "fromEmail", "fromName", "replyToEmail",
          "mailTesterApiKeyEncrypted", "mailTesterApiKeyLastFour",
          "dailySendLimit", "enableOpenTracking", "enableClickTracking", "enableUnsubscribeTracking"
        ) VALUES (
          ${tenant.id}, 'newsletter', 'smtp',
          ${smtpHost || null}, ${smtpPort || 587}, ${smtpUser || null}, ${encryptedSmtpPass}, ${smtpSecure ?? false},
          ${defaultFromEmail}, ${defaultFromName}, ${defaultReplyTo},
          ${encryptedMailTesterKey}, ${mailTesterLastFour},
          ${dailySendLimit || 10000}, ${enableOpenTracking ?? true}, ${enableClickTracking ?? true}, ${enableUnsubscribeTracking ?? true}
        )
      `
    }

    return NextResponse.json({
      success: true,
      message: "Settings saved successfully",
      smtpPassUpdated,
      mailTesterKeyUpdated,
    })
  } catch (error) {
    console.error("Newsletter settings POST error:", error)
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 })
  }
}
