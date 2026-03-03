import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { sql } from "@/lib/db"
import { decrypt } from "@/lib/encryption"
import { createTransport } from "nodemailer"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { provider, smtpHost, smtpPort, smtpUser, smtpPass, purpose = "messaging" } = body

    if (!provider) {
      return NextResponse.json({ error: "Provider is required" }, { status: 400 })
    }

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (provider === "smtp") {
      try {
        // Use provided credentials or fetch from database
        let host = smtpHost
        let port = smtpPort
        let user = smtpUser
        let pass = smtpPass

        if (!host || !user) {
          const emailSettings = await sql`
            SELECT 
              "smtpHost",
              "smtpPort",
              "smtpUser",
              "smtpPassEncrypted"
            FROM organization_email_configs
            WHERE "organizationId" = ${tenant.id}
              AND purpose = ${purpose}
            LIMIT 1
          `

          if (!emailSettings || emailSettings.length === 0 || !emailSettings[0].smtpHost) {
            return NextResponse.json(
              {
                success: false,
                error: "No SMTP configuration found. Please configure SMTP settings first.",
              },
              { status: 400 },
            )
          }

          const settings = emailSettings[0]
          host = settings.smtpHost
          port = settings.smtpPort || 587
          user = settings.smtpUser || ""

          if (settings.smtpPassEncrypted) {
            try {
              pass = decrypt(settings.smtpPassEncrypted)
            } catch {
              return NextResponse.json(
                {
                  success: false,
                  error: "Failed to decrypt SMTP password. Please re-enter and save your SMTP credentials.",
                },
                { status: 400 },
              )
            }
          }
        }

        // Create transporter and verify connection
        const transporter = createTransport({
          host,
          port: Number(port) || 587,
          secure: Number(port) === 465,
          auth: user && pass ? { user, pass } : undefined,
          connectionTimeout: 10000,
          greetingTimeout: 5000,
        })

        await transporter.verify()

        await sql`
          UPDATE organization_email_configs
          SET "isVerified" = true, "verifiedAt" = NOW()
          WHERE "organizationId" = ${tenant.id}
            AND purpose = ${purpose}
            AND provider = 'smtp'
        `

        return NextResponse.json({
          success: true,
          message: `SMTP connection verified (${host}:${port})`,
          provider,
        })
      } catch (smtpError) {
        console.error("[v0] SMTP test error:", smtpError)

        const errorMessage = smtpError instanceof Error ? smtpError.message : "Unknown error"
        let userFriendlyError = "Failed to connect to SMTP server"

        if (errorMessage.includes("ECONNREFUSED")) {
          userFriendlyError = "Connection refused. Please check the SMTP host and port."
        } else if (errorMessage.includes("ETIMEDOUT")) {
          userFriendlyError = "Connection timed out. Please check the SMTP host and port."
        } else if (errorMessage.includes("ENOTFOUND")) {
          userFriendlyError = "SMTP host not found. Please verify the hostname."
        } else if (errorMessage.includes("auth") || errorMessage.includes("AUTH")) {
          userFriendlyError = "Authentication failed. Please check your SMTP username and password."
        } else if (errorMessage.includes("certificate")) {
          userFriendlyError = "SSL/TLS certificate error. Try a different port (587 for STARTTLS, 465 for SSL)."
        }

        await sql`
          UPDATE organization_email_configs
          SET "isVerified" = false, "verifiedAt" = NULL
          WHERE "organizationId" = ${tenant.id}
            AND purpose = ${purpose}
            AND provider = 'smtp'
        `

        return NextResponse.json(
          {
            success: false,
            error: userFriendlyError,
            details: errorMessage,
          },
          { status: 400 },
        )
      }
    }

    // SendGrid test connection
    if (provider === "sendgrid") {
      const emailSettings = await sql`
        SELECT "sendgridApiKeyEncrypted"
        FROM organization_email_configs
        WHERE "organizationId" = ${tenant.id}
          AND purpose = ${purpose}
        LIMIT 1
      `

      if (!emailSettings || emailSettings.length === 0 || !emailSettings[0].sendgridApiKeyEncrypted) {
        return NextResponse.json(
          {
            success: false,
            error: "No API key configured. Please save your API key first.",
          },
          { status: 400 },
        )
      }

      let apiKey: string
      try {
        apiKey = decrypt(emailSettings[0].sendgridApiKeyEncrypted)
        if (!apiKey || apiKey.length < 10) {
          throw new Error("Decrypted key is invalid")
        }
      } catch (decryptError) {
        console.error("[v0] Decryption error:", decryptError)
        return NextResponse.json(
          {
            success: false,
            error: "Failed to decrypt API key. Please re-enter and save your API key.",
          },
          { status: 400 },
        )
      }

      try {
        const response = await fetch("https://api.sendgrid.com/v3/user/profile", {
          headers: {
            Authorization: `Bearer ${apiKey}`,
          },
        })

        if (response.ok) {
          await sql`
            UPDATE organization_email_configs
            SET "isVerified" = true, "verifiedAt" = NOW()
            WHERE "organizationId" = ${tenant.id}
              AND purpose = ${purpose}
          `

          return NextResponse.json({
            success: true,
            message: "SendGrid connection verified",
            provider,
          })
        } else {
          let errorDetail = "Invalid SendGrid API key"
          try {
            const errorData = await response.json()
            if (errorData.errors && errorData.errors.length > 0) {
              errorDetail = errorData.errors.map((e: { message?: string }) => e.message).join(", ")
            } else if (response.status === 401) {
              errorDetail = "Invalid API key. Please check your SendGrid API key."
            } else if (response.status === 403) {
              errorDetail = "Access forbidden. Your API key may lack the required permissions."
            }
          } catch {
            if (response.status === 401) {
              errorDetail = "Invalid API key. Please verify your SendGrid API key."
            } else if (response.status === 403) {
              errorDetail = "Access forbidden. Check API key permissions in SendGrid dashboard."
            } else {
              errorDetail = `SendGrid returned error (HTTP ${response.status})`
            }
          }

          await sql`
            UPDATE organization_email_configs
            SET "isVerified" = false, "verifiedAt" = NULL
            WHERE "organizationId" = ${tenant.id}
              AND purpose = ${purpose}
          `

          return NextResponse.json(
            {
              success: false,
              error: errorDetail,
            },
            { status: 400 },
          )
        }
      } catch (fetchError) {
        console.error("[v0] SendGrid fetch error:", fetchError)
        return NextResponse.json(
          {
            success: false,
            error: "Failed to connect to SendGrid. Please check your network connection.",
          },
          { status: 500 },
        )
      }
    }

    return NextResponse.json(
      {
        success: false,
        error: "Unsupported provider. Use 'sendgrid' or 'smtp'.",
      },
      { status: 400 },
    )
  } catch (error) {
    console.error("[v0] Error testing connection:", error)
    return NextResponse.json({ error: "Failed to test connection" }, { status: 500 })
  }
}
