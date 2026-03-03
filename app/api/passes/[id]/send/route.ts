import { NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

// POST - Send pass via email or WhatsApp
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const { method } = body // "email" | "whatsapp"

    if (!method || !["email", "whatsapp"].includes(method)) {
      return NextResponse.json({ error: "Invalid delivery method" }, { status: 400 })
    }

    // Fetch pass with conference details
    const [pass] = await sql`
      SELECT 
        p.*,
        s.title as "submissionTitle",
        c.name as "conferenceName",
        c."startDate" as "conferenceStartDate",
        c."endDate" as "conferenceEndDate",
        c.venue as "conferenceVenue",
        c.city as "conferenceCity"
      FROM "ConferencePass" p
      LEFT JOIN "Submission" s ON p."submissionId" = s.id
      LEFT JOIN "Conference" c ON p."conferenceId" = c.id
      WHERE p.id = ${id}
    `

    if (!pass) {
      return NextResponse.json({ error: "Pass not found" }, { status: 404 })
    }

    if (method === "email") {
      // Send via email using SendGrid
      const emailContent = generatePassEmailContent(pass)
      
      try {
        const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${process.env.SENDGRID_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            personalizations: [{
              to: [{ email: pass.recipientEmail, name: pass.recipientName }],
            }],
            from: { 
              email: process.env.SENDGRID_FROM_EMAIL || "noreply@example.com",
              name: "Conference Registration"
            },
            subject: `Your Conference Pass - ${pass.conferenceName}`,
            content: [
              { type: "text/plain", value: emailContent.text },
              { type: "text/html", value: emailContent.html },
            ],
          }),
        })

        if (!response.ok) {
          console.error("SendGrid error:", await response.text())
          throw new Error("Failed to send email")
        }

        // Update pass sent status
        await sql`
          UPDATE "ConferencePass"
          SET "emailSentAt" = NOW(), "updatedAt" = NOW()
          WHERE id = ${id}
        `

        return NextResponse.json({ 
          success: true, 
          message: `Pass sent to ${pass.recipientEmail}` 
        })
      } catch (emailError) {
        console.error("Email send error:", emailError)
        return NextResponse.json({ error: "Failed to send email" }, { status: 500 })
      }
    }

    if (method === "whatsapp") {
      // Check if WhatsApp number exists
      if (!pass.recipientWhatsapp) {
        return NextResponse.json({ 
          error: "WhatsApp number not provided for this pass",
          requiresWhatsapp: true
        }, { status: 400 })
      }

      // Generate WhatsApp message with pass link
      const passUrl = `${process.env.NEXT_PUBLIC_APP_URL || "https://cms.iferp.in"}/passes/${pass.id}`
      const message = encodeURIComponent(
        `Hello ${pass.recipientName}!\n\n` +
        `Your conference pass for "${pass.conferenceName}" is ready.\n\n` +
        `Pass ID: ${pass.qrCode}\n` +
        `Date: ${formatDate(pass.conferenceStartDate)} - ${formatDate(pass.conferenceEndDate)}\n` +
        `Venue: ${pass.conferenceVenue || "TBA"}\n\n` +
        `View/Download your pass: ${passUrl}\n\n` +
        `Please present this QR code at the registration desk.`
      )

      const whatsappLink = `https://wa.me/${pass.recipientWhatsapp.replace(/[^0-9]/g, "")}?text=${message}`

      // Update pass sent status
      await sql`
        UPDATE "ConferencePass"
        SET "whatsappSentAt" = NOW(), "updatedAt" = NOW()
        WHERE id = ${id}
      `

      return NextResponse.json({ 
        success: true, 
        whatsappLink,
        message: "WhatsApp link generated" 
      })
    }

    return NextResponse.json({ error: "Unknown method" }, { status: 400 })
  } catch (error) {
    console.error("Error sending pass:", error)
    return NextResponse.json({ error: "Failed to send pass" }, { status: 500 })
  }
}

function formatDate(date: string | Date | null): string {
  if (!date) return "TBA"
  return new Date(date).toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function generatePassEmailContent(pass: any) {
  const passUrl = `${process.env.NEXT_PUBLIC_APP_URL || "https://cms.iferp.in"}/passes/${pass.id}`
  
  const text = `
Hello ${pass.recipientName},

Your conference pass for "${pass.conferenceName}" is ready!

Pass Details:
- Pass ID: ${pass.qrCode}
- Type: ${pass.passType}
- Conference: ${pass.conferenceName}
- Date: ${formatDate(pass.conferenceStartDate)} - ${formatDate(pass.conferenceEndDate)}
- Venue: ${pass.conferenceVenue || "TBA"}

View/Download your pass: ${passUrl}

Please present this QR code at the registration desk.

Best regards,
Conference Team
  `.trim()

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #1a1a1a; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f9f9f9; padding: 20px; border: 1px solid #ddd; }
    .pass-details { background: white; padding: 15px; border-radius: 8px; margin: 15px 0; }
    .pass-details h3 { margin-top: 0; color: #1a1a1a; }
    .detail-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
    .qr-section { text-align: center; margin: 20px 0; }
    .qr-code { font-family: monospace; font-size: 18px; background: #eee; padding: 10px 20px; border-radius: 4px; }
    .cta-button { display: inline-block; background: #1a1a1a; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin-top: 15px; }
    .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Conference Pass</h1>
      <p>${pass.conferenceName}</p>
    </div>
    <div class="content">
      <p>Hello <strong>${pass.recipientName}</strong>,</p>
      <p>Your conference pass is ready! Please find your details below.</p>
      
      <div class="pass-details">
        <h3>Pass Details</h3>
        <div class="detail-row">
          <span>Pass Type:</span>
          <strong>${pass.passType}</strong>
        </div>
        <div class="detail-row">
          <span>Conference:</span>
          <strong>${pass.conferenceName}</strong>
        </div>
        <div class="detail-row">
          <span>Date:</span>
          <strong>${formatDate(pass.conferenceStartDate)} - ${formatDate(pass.conferenceEndDate)}</strong>
        </div>
        <div class="detail-row">
          <span>Venue:</span>
          <strong>${pass.conferenceVenue || "TBA"}</strong>
        </div>
      </div>
      
      <div class="qr-section">
        <p>Your Pass ID:</p>
        <div class="qr-code">${pass.qrCode}</div>
        <br>
        <a href="${passUrl}" class="cta-button">View & Download Pass</a>
      </div>
      
      <p><strong>Important:</strong> Please present this QR code at the registration desk.</p>
    </div>
    <div class="footer">
      <p>This is an automated email. Please do not reply.</p>
    </div>
  </div>
</body>
</html>
  `.trim()

  return { text, html }
}
