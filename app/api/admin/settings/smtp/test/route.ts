import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { sql, DEMO_MODE } from "@/lib/db"
import { cookies } from "next/headers"
import { decrypt } from "@/lib/encryption"
import nodemailer from "nodemailer"

export async function POST(request: NextRequest) {
  try {
    if (DEMO_MODE) {
      const cookieStore = await cookies()
      const demoRole = cookieStore.get("demo_role")?.value

      if (!demoRole || !["admin", "superadmin"].includes(demoRole)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }

      return NextResponse.json({ success: true, message: "Connection verified (demo mode)" })
    }

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Fetch SMTP config
    const result = await sql`
      SELECT * FROM organization_email_configs
      WHERE "organizationId" = ${tenant.id}
        AND purpose = 'transactional'
      LIMIT 1
    `

    const config = result[0]

    if (!config || !config.smtpHost || !config.smtpUser || !config.smtpPassEncrypted) {
      return NextResponse.json(
        {
          success: false,
          error: "SMTP not configured. Please save your settings first.",
        },
        { status: 400 },
      )
    }

    // Decrypt password
    const smtpPass = decrypt(config.smtpPassEncrypted)

    // Create transporter and test connection
    const transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort || 587,
      secure: config.smtpSecure || false,
      auth: {
        user: config.smtpUser,
        pass: smtpPass,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      tls: {
        rejectUnauthorized: false,
      },
    })

    await transporter.verify()

    // Update verification status
    await sql`
      UPDATE organization_email_configs
      SET "isVerified" = true, "verifiedAt" = NOW()
      WHERE "organizationId" = ${tenant.id} AND purpose = 'transactional'
    `

    return NextResponse.json({
      success: true,
      message: "SMTP connection verified successfully",
    })
  } catch (error) {
    console.error("[v0] SMTP test failed:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Connection failed",
      },
      { status: 500 },
    )
  }
}
