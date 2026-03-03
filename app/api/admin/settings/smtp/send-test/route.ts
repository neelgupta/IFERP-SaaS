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

      return NextResponse.json({ success: true, sentTo: "demo@example.com" })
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
          error: "SMTP not configured",
        },
        { status: 400 },
      )
    }

    // Decrypt password
    const smtpPass = decrypt(config.smtpPassEncrypted)

    // Create transporter
    const transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort || 587,
      secure: config.smtpSecure || false,
      auth: {
        user: config.smtpUser,
        pass: smtpPass,
      },
      tls: {
        rejectUnauthorized: false,
      },
    })

    // Get organization name
    const orgs = await sql`
      SELECT "brandName", name FROM "Organization" WHERE id = ${tenant.id} LIMIT 1
    `
    const orgName = orgs[0]?.brandName || orgs[0]?.name || "CMS"

    // Send test email to the admin
    await transporter.sendMail({
      from: config.fromName
        ? `${config.fromName} <${config.fromEmail || config.smtpUser}>`
        : config.fromEmail || config.smtpUser,
      to: session.email,
      subject: `SMTP Test - ${orgName}`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; }
              .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px; }
              .success-icon { font-size: 48px; margin-bottom: 10px; }
              .footer { font-size: 12px; color: #6b7280; margin-top: 20px; text-align: center; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <div class="success-icon">✓</div>
                <h1 style="margin: 0;">SMTP Test Successful!</h1>
              </div>
              <div class="content">
                <p>Hello,</p>
                <p>This is a test email from <strong>${orgName}</strong> to confirm that your SMTP settings are working correctly.</p>
                <p><strong>Configuration Details:</strong></p>
                <ul>
                  <li>SMTP Host: ${config.smtpHost}</li>
                  <li>Port: ${config.smtpPort}</li>
                  <li>From: ${config.fromEmail || config.smtpUser}</li>
                  <li>Secure: ${config.smtpSecure ? "Yes (SSL/TLS)" : "No (STARTTLS)"}</li>
                </ul>
                <p>Your SMTP configuration is ready to send authentication emails, OTP codes, and team invitations.</p>
                <div class="footer">
                  <p>Sent at ${new Date().toISOString()}</p>
                </div>
              </div>
            </div>
          </body>
        </html>
      `,
    })

    return NextResponse.json({
      success: true,
      sentTo: session.email,
    })
  } catch (error) {
    console.error("[v0] Failed to send test email:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to send test email",
      },
      { status: 500 },
    )
  }
}
