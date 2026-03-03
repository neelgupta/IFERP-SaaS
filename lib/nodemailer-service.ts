import nodemailer from "nodemailer"

// Create a singleton transporter instance
let transporter: nodemailer.Transporter | null = null

export function getEmailTransporter() {
  if (transporter) {
    return transporter
  }

  // Check if all required SMTP config is available
  const smtpHost = process.env.SMTP_HOST
  const smtpPort = process.env.SMTP_PORT
  const smtpUser = process.env.SMTP_USER
  const smtpPass = process.env.SMTP_PASS

  console.log("[nodemailer] SMTP config check:", {
    hasHost: !!smtpHost,
    hasPort: !!smtpPort,
    hasUser: !!smtpUser,
    hasPass: !!smtpPass,
    host: smtpHost || "(not set)",
    port: smtpPort || "(not set)",
  })

  if (!smtpHost || !smtpPort || !smtpUser || !smtpPass) {
    console.warn("[nodemailer] SMTP not fully configured - missing:", {
      SMTP_HOST: !smtpHost,
      SMTP_PORT: !smtpPort,
      SMTP_USER: !smtpUser,
      SMTP_PASS: !smtpPass,
    })
    return null
  }

  const port = Number.parseInt(smtpPort)
  const isSSL = port === 465

  transporter = nodemailer.createTransport({
    host: smtpHost,
    port: port,
    secure: isSSL, // true for 465, false for other ports (will use STARTTLS)
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
    // Handle various SMTP server configurations
    tls: {
      // Allow self-signed certificates (common in enterprise SMTP)
      rejectUnauthorized: false,
      // Minimum TLS version
      minVersion: "TLSv1.2",
    },
    // Connection timeout
    connectionTimeout: 10000, // 10 seconds
    // Greeting timeout
    greetingTimeout: 10000,
    // Socket timeout
    socketTimeout: 15000,
    // Enable debug logging in development
    debug: process.env.NODE_ENV !== "production",
    logger: process.env.NODE_ENV !== "production",
  })

  console.log("[nodemailer] Transporter initialized with SMTP:", {
    host: smtpHost,
    port: port,
    secure: isSSL,
    user: smtpUser.substring(0, 5) + "***",
  })

  return transporter
}

export interface EmailOptions {
  to: string | string[]
  subject: string
  html: string
  from?: string
  cc?: string | string[]
  bcc?: string | string[]
  replyTo?: string
  attachments?: any[]
}

export async function sendEmail(
  options: EmailOptions,
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const transporter = getEmailTransporter()

  if (!transporter) {
    console.error("[nodemailer] Cannot send email - SMTP not configured")
    return {
      success: false,
      error: "SMTP not configured. Please set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS environment variables.",
    }
  }

  const {
    to,
    subject,
    html,
    from = process.env.DEFAULT_FROM_EMAIL || process.env.SMTP_USER || "noreply@example.com",
    cc,
    bcc,
    replyTo,
    attachments,
  } = options

  try {
    console.log("[nodemailer] Attempting to send email:", {
      to: typeof to === "string" ? to : to.join(", "),
      subject,
      from,
    })

    const result = await transporter.sendMail({
      from,
      to,
      subject,
      html,
      cc,
      bcc,
      replyTo,
      attachments,
    })

    console.log("[nodemailer] Email sent successfully:", {
      messageId: result.messageId,
      to: typeof to === "string" ? to : to.join(", "),
      subject,
    })

    return {
      success: true,
      messageId: result.messageId,
    }
  } catch (error) {
    console.error("[nodemailer] Failed to send email:", {
      error: error instanceof Error ? error.message : String(error),
      code: (error as any).code,
      command: (error as any).command,
      to,
      subject,
    })

    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown email error",
    }
  }
}

export async function testEmailConnection(): Promise<boolean> {
  try {
    const transporter = getEmailTransporter()

    if (!transporter) {
      console.log("[nodemailer] Cannot test - SMTP not configured")
      return false
    }

    if (!transporter.verify) {
      console.log("[nodemailer] Transporter does not support verify")
      return true
    }

    await transporter.verify()
    console.log("[nodemailer] SMTP connection verified successfully")
    return true
  } catch (error) {
    console.error("[nodemailer] SMTP connection verification failed:", error)
    return false
  }
}
