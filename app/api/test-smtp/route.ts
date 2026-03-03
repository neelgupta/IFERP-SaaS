import { NextResponse } from "next/server"
import { getEmailTransporter, testEmailConnection, sendEmail } from "@/lib/nodemailer-service"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const sendTest = searchParams.get("send") === "true"
  const testEmail = searchParams.get("email")

  const config = {
    SMTP_HOST: process.env.SMTP_HOST || "NOT SET",
    SMTP_PORT: process.env.SMTP_PORT || "NOT SET",
    SMTP_USER: process.env.SMTP_USER ? `${process.env.SMTP_USER.substring(0, 10)}***` : "NOT SET",
    SMTP_PASS: process.env.SMTP_PASS ? "set (hidden)" : "NOT SET",
    DEFAULT_FROM_EMAIL: process.env.DEFAULT_FROM_EMAIL || "NOT SET",
  }

  const transporter = getEmailTransporter()

  if (!transporter) {
    return NextResponse.json({
      status: "error",
      message: "SMTP not configured - transporter is null",
      config,
    })
  }

  // Test connection
  try {
    const verified = await testEmailConnection()

    // Optionally send a test email
    if (sendTest && testEmail) {
      const result = await sendEmail({
        to: testEmail,
        subject: "SMTP Test Email",
        html: `<h1>SMTP Test</h1><p>If you received this, SMTP is working correctly!</p><p>Sent at: ${new Date().toISOString()}</p>`,
      })

      return NextResponse.json({
        status: result.success ? "success" : "error",
        message: result.success ? `Test email sent to ${testEmail}` : `Failed to send: ${result.error}`,
        connectionVerified: verified,
        config,
      })
    }

    return NextResponse.json({
      status: verified ? "success" : "warning",
      message: verified
        ? "SMTP connection verified successfully"
        : "SMTP transporter exists but verification uncertain",
      config,
      hint: "Add ?send=true&email=your@email.com to send a test email",
    })
  } catch (error: any) {
    return NextResponse.json({
      status: "error",
      message: `SMTP error: ${error.message}`,
      errorCode: error.code,
      errorCommand: error.command,
      config,
    })
  }
}
