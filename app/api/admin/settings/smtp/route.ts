import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { sql, DEMO_MODE } from "@/lib/db"
import { cookies } from "next/headers"
import { encrypt } from "@/lib/encryption"

const getMockSettings = () => ({
  smtpHost: "",
  smtpPort: 587,
  smtpUser: "",
  smtpSecure: false,
  fromEmail: "",
  fromName: "",
  hasPassword: false,
  isVerified: false,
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

    // Fetch SMTP config for 'transactional' purpose
    const result = await sql`
      SELECT * FROM organization_email_configs
      WHERE "organizationId" = ${tenant.id}
        AND purpose = 'transactional'
      LIMIT 1
    `

    const config = result[0]

    if (!config) {
      return NextResponse.json({ settings: getMockSettings() })
    }

    return NextResponse.json({
      settings: {
        smtpHost: config.smtpHost || "",
        smtpPort: config.smtpPort || 587,
        smtpUser: config.smtpUser || "",
        smtpSecure: config.smtpSecure || false,
        fromEmail: config.fromEmail || "",
        fromName: config.fromName || "",
        hasPassword: !!config.smtpPassEncrypted,
        isVerified: config.isVerified || false,
      },
    })
  } catch (error) {
    console.error("[v0] Error fetching SMTP settings:", error)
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

      return NextResponse.json({ success: true, message: "Settings saved (demo mode)", passwordUpdated: true })
    }

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { smtpHost, smtpPort, smtpUser, smtpPass, smtpSecure, fromEmail, fromName } = body

    let passwordUpdated = false
    let encryptedPassword = null

    // Only encrypt new password (not masked placeholder)
    if (smtpPass && !smtpPass.includes("•")) {
      encryptedPassword = encrypt(smtpPass)
      passwordUpdated = true
    }

    // Check if record exists
    const existing = await sql`
      SELECT id FROM organization_email_configs 
      WHERE "organizationId" = ${tenant.id} AND purpose = 'transactional'
      LIMIT 1
    `

    if (existing.length > 0) {
      await sql`
        UPDATE organization_email_configs
        SET 
          provider = 'smtp',
          "smtpHost" = ${smtpHost || null},
          "smtpPort" = ${smtpPort || 587},
          "smtpUser" = ${smtpUser || null},
          "smtpPassEncrypted" = COALESCE(${encryptedPassword}, "smtpPassEncrypted"),
          "smtpSecure" = ${smtpSecure || false},
          "fromEmail" = ${fromEmail || null},
          "fromName" = ${fromName || null},
          "isVerified" = CASE WHEN ${encryptedPassword}::text IS NOT NULL THEN false ELSE "isVerified" END,
          "updatedAt" = NOW()
        WHERE "organizationId" = ${tenant.id} AND purpose = 'transactional'
      `
    } else {
      await sql`
        INSERT INTO organization_email_configs (
          "organizationId", purpose, provider,
          "smtpHost", "smtpPort", "smtpUser", "smtpPassEncrypted", "smtpSecure",
          "fromEmail", "fromName"
        ) VALUES (
          ${tenant.id}, 'transactional', 'smtp',
          ${smtpHost || null}, ${smtpPort || 587}, ${smtpUser || null}, ${encryptedPassword},
          ${smtpSecure || false}, ${fromEmail || null}, ${fromName || null}
        )
      `
    }

    return NextResponse.json({
      success: true,
      message: "SMTP settings saved successfully",
      passwordUpdated,
    })
  } catch (error) {
    console.error("[v0] Error saving SMTP settings:", error)
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 })
  }
}
