import { NextResponse } from "next/server"
import { getRequestContext } from "@/lib/api-helpers"
import { sql } from "@/lib/db"
import { decrypt } from "@/lib/encryption"
import nodemailer from "nodemailer"

export async function POST(request: Request) {
  try {
    const { session } = await getRequestContext(request)
    const organizationId = session.organizationId

    if (!organizationId) {
      return NextResponse.json(
        { success: false, error: "Organization not found" },
        { status: 400 }
      )
    }

    // Read SMTP config from DB for this organization
    const configs = await sql`
      SELECT "smtpHost", "smtpPort", "smtpUser", "smtpPassEncrypted", "smtpSecure"
      FROM organization_email_configs
      WHERE "organizationId" = ${organizationId}
        AND purpose = 'newsletter'
      LIMIT 1
    `

    if (configs.length === 0) {
      return NextResponse.json(
        { success: false, error: "No SMTP configuration found. Please save your settings first." },
        { status: 400 }
      )
    }

    const config = configs[0]

    if (!config.smtpHost || !config.smtpUser) {
      return NextResponse.json(
        { success: false, error: "SMTP host and username are required." },
        { status: 400 }
      )
    }

    const smtpPass = config.smtpPassEncrypted ? decrypt(config.smtpPassEncrypted) : ""

    if (!smtpPass) {
      return NextResponse.json(
        { success: false, error: "SMTP password is missing or could not be decrypted." },
        { status: 400 }
      )
    }

    // Create a transporter and test the connection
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
    })

    // Verify connection
    await transporter.verify()

    return NextResponse.json({
      success: true,
      message: `SMTP connection to ${config.smtpHost}:${config.smtpPort || 587} verified successfully.`,
    })
  } catch (error: any) {
    console.error("[newsletter/test-smtp] Error:", error.message)

    let errorMessage = "Could not connect to SMTP server."
    if (error.code === "ECONNREFUSED") {
      errorMessage = "Connection refused. Check your SMTP host and port."
    } else if (error.code === "EAUTH" || error.code === "EENVELOPE") {
      errorMessage = "Authentication failed. Check your username and password."
    } else if (error.code === "ETIMEDOUT" || error.code === "ESOCKET") {
      errorMessage = "Connection timed out. Check your SMTP host, port, and SSL/TLS settings."
    } else if (error.code === "ENOTFOUND") {
      errorMessage = `SMTP host not found. Verify the hostname is correct.`
    } else if (error.message) {
      errorMessage = error.message
    }

    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 400 }
    )
  }
}
