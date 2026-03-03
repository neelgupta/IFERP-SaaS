import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { sendEmail } from "@/lib/email"

const sql = neon(process.env.DATABASE_URL!)

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token, method } = body

    if (!token) {
      return NextResponse.json({ error: "Token is required" }, { status: 400 })
    }

    if (!method || !["email", "whatsapp"].includes(method)) {
      return NextResponse.json({ error: "Invalid verification method" }, { status: 400 })
    }

    // Find the submission author by invitation token
    const authors = await sql`
      SELECT 
        sa.id,
        sa.email,
        sa."firstName",
        sa."lastName",
        s.title as "paperTitle",
        s."organizationId",
        c.name as "conferenceName"
      FROM "SubmissionAuthor" sa
      JOIN "Submission" s ON s.id = sa."submissionId"
      JOIN "Conference" c ON c.id = s."conferenceId"
      WHERE sa."invitationToken" = ${token}
        AND sa."invitationStatus" != 'ACCEPTED'
    `

    if (authors.length === 0) {
      return NextResponse.json({ error: "Invalid or expired invitation" }, { status: 404 })
    }

    const author = authors[0]

    // Check for existing unexpired OTP (prevent spam)
    const existingOTPs = await sql`
      SELECT id, "createdAt" FROM "CoAuthorOTP"
      WHERE "submissionAuthorId" = ${author.id}
        AND "expiresAt" > NOW()
        AND "usedAt" IS NULL
      ORDER BY "createdAt" DESC
      LIMIT 1
    `

    // Rate limit: only allow new OTP every 60 seconds
    if (existingOTPs.length > 0) {
      const lastOTPTime = new Date(existingOTPs[0].createdAt)
      const now = new Date()
      const secondsSinceLastOTP = (now.getTime() - lastOTPTime.getTime()) / 1000
      
      if (secondsSinceLastOTP < 60) {
        return NextResponse.json({ 
          error: "Please wait before requesting another OTP",
          retryAfter: Math.ceil(60 - secondsSinceLastOTP)
        }, { status: 429 })
      }
    }

    // Generate new OTP
    const otp = generateOTP()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

    // Store OTP
    await sql`
      INSERT INTO "CoAuthorOTP" (
        id, "submissionAuthorId", email, code, type, "expiresAt", "createdAt"
      )
      VALUES (
        gen_random_uuid(),
        ${author.id},
        ${author.email},
        ${otp},
        ${method.toUpperCase()},
        ${expiresAt.toISOString()},
        NOW()
      )
    `

    // Send OTP via chosen method
    if (method === "email") {
      const emailHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #1a365d 0%, #2d3748 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Verification Code</h1>
          </div>
          
          <div style="background: #f7fafc; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 8px 8px;">
            <p>Dear ${author.firstName},</p>
            
            <p>Your verification code for accessing the paper "<strong>${author.paperTitle}</strong>" is:</p>
            
            <div style="background: white; border: 2px solid #1a365d; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
              <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1a365d;">${otp}</span>
            </div>
            
            <p style="color: #666;">This code will expire in <strong>10 minutes</strong>.</p>
            
            <p style="color: #666; font-size: 14px;">If you did not request this code, please ignore this email.</p>
            
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;">
            
            <p style="color: #999; font-size: 12px; text-align: center;">
              IFERP Conference Management System
            </p>
          </div>
        </body>
        </html>
      `

      await sendEmail({
        to: author.email,
        subject: `${otp} - Your Verification Code`,
        html: emailHtml,
      })

    } else if (method === "whatsapp") {
      // WhatsApp OTP would be integrated here
      // For now, we'll fall back to email
      console.log(`WhatsApp OTP for ${author.email}: ${otp}`)
      
      // TODO: Implement WhatsApp integration
      return NextResponse.json({ 
        error: "WhatsApp verification is not yet available. Please use email.",
        fallback: "email"
      }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      message: `Verification code sent to ${author.email}`,
      expiresIn: 600, // 10 minutes in seconds
    })

  } catch (error) {
    console.error("Send OTP error:", error)
    return NextResponse.json({ error: "Failed to send verification code" }, { status: 500 })
  }
}
