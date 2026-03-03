import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import { z } from "zod"
import crypto from "crypto"

const sql = neon(process.env.DATABASE_URL!)

// Request schemas
const initiateSchema = z.object({
  action: z.literal("initiate"),
  newEmail: z.string().email("Invalid email format"),
})

const verifyOldSchema = z.object({
  action: z.literal("verify-old"),
  otp: z.string().length(6, "OTP must be 6 digits"),
  newEmail: z.string().email("Invalid email format"),
})

const verifyNewSchema = z.object({
  action: z.literal("verify-new"),
  otp: z.string().length(6, "OTP must be 6 digits"),
  newEmail: z.string().email("Invalid email format"),
})

// Generate 6-digit OTP
function generateOTP(): string {
  return crypto.randomInt(100000, 999999).toString()
}

// Send OTP email (using existing email infrastructure)
async function sendOTPEmail(email: string, otp: string, type: "old" | "new"): Promise<boolean> {
  try {
    // Use existing email sending logic from the app
    const subject = type === "old" 
      ? "Verify Your Current Email - Email Change Request"
      : "Verify Your New Email Address"
    
    const body = type === "old"
      ? `You requested to change your email address. Enter this OTP to verify your current email: ${otp}. This code expires in 10 minutes.`
      : `Enter this OTP to confirm your new email address: ${otp}. This code expires in 10 minutes.`

    // Try to use the existing email sending endpoint
    const baseUrl = process.env.VERCEL_URL 
      ? `https://${process.env.VERCEL_URL}` 
      : process.env.NEXTAUTH_URL || "http://localhost:3000"
    
    const response = await fetch(`${baseUrl}/api/send-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: email,
        subject,
        text: body,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">${subject}</h2>
            <p>${type === "old" 
              ? "You requested to change your email address. Use the code below to verify your current email:" 
              : "Use the code below to confirm your new email address:"
            }</p>
            <div style="background: #f5f5f5; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px;">
              <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #333;">${otp}</span>
            </div>
            <p style="color: #666; font-size: 14px;">This code expires in 10 minutes.</p>
            <p style="color: #999; font-size: 12px;">If you didn't request this, please ignore this email.</p>
          </div>
        `,
      }),
    })

    return response.ok
  } catch (error) {
    console.error("Failed to send OTP email:", error)
    return false
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession()
    if (!session?.id || !session?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { action } = body

    // Step 1: Initiate email change - send OTP to old email
    if (action === "initiate") {
      const parsed = initiateSchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 })
      }

      const { newEmail } = parsed.data

      // Check if new email is same as current
      if (newEmail.toLowerCase() === session.email.toLowerCase()) {
        return NextResponse.json({ error: "New email must be different from current email" }, { status: 400 })
      }

      // Check if new email is already in use
      const existingUser = await sql`
        SELECT id FROM "User" WHERE LOWER(email) = LOWER(${newEmail}) AND id != ${session.id}
      `
      if (existingUser.length > 0) {
        return NextResponse.json({ error: "This email is already associated with another account" }, { status: 400 })
      }

      // Generate OTP for old email verification
      const otp = generateOTP()
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

      // Store OTP in database
      await sql`
        INSERT INTO "OTPCode" (email, code, type, "expiresAt", "createdAt")
        VALUES (${session.email}, ${otp}, 'email_change_old', ${expiresAt.toISOString()}, NOW())
      `

      // Send OTP to old email
      const sent = await sendOTPEmail(session.email, otp, "old")
      if (!sent) {
        return NextResponse.json({ error: "Failed to send verification code" }, { status: 500 })
      }

      return NextResponse.json({ 
        success: true, 
        message: "Verification code sent to your current email",
        step: "verify-old"
      })
    }

    // Step 2: Verify OTP sent to old email, then send OTP to new email
    if (action === "verify-old") {
      const parsed = verifyOldSchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 })
      }

      const { otp, newEmail } = parsed.data

      // Verify OTP for old email
      const otpRecord = await sql`
        SELECT id FROM "OTPCode"
        WHERE email = ${session.email}
          AND code = ${otp}
          AND type = 'email_change_old'
          AND "expiresAt" > NOW()
          AND "usedAt" IS NULL
        ORDER BY "createdAt" DESC
        LIMIT 1
      `

      if (otpRecord.length === 0) {
        return NextResponse.json({ error: "Invalid or expired verification code" }, { status: 400 })
      }

      // Mark OTP as used
      await sql`
        UPDATE "OTPCode" SET "usedAt" = NOW() WHERE id = ${otpRecord[0].id}
      `

      // Generate and send OTP to new email
      const newOtp = generateOTP()
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

      await sql`
        INSERT INTO "OTPCode" (email, code, type, "expiresAt", "createdAt")
        VALUES (${newEmail}, ${newOtp}, 'email_change_new', ${expiresAt.toISOString()}, NOW())
      `

      const sent = await sendOTPEmail(newEmail, newOtp, "new")
      if (!sent) {
        return NextResponse.json({ error: "Failed to send verification code to new email" }, { status: 500 })
      }

      return NextResponse.json({ 
        success: true, 
        message: "Verification code sent to your new email",
        step: "verify-new"
      })
    }

    // Step 3: Verify OTP sent to new email and complete the change
    if (action === "verify-new") {
      const parsed = verifyNewSchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 })
      }

      const { otp, newEmail } = parsed.data

      // Verify OTP for new email
      const otpRecord = await sql`
        SELECT id FROM "OTPCode"
        WHERE email = ${newEmail}
          AND code = ${otp}
          AND type = 'email_change_new'
          AND "expiresAt" > NOW()
          AND "usedAt" IS NULL
        ORDER BY "createdAt" DESC
        LIMIT 1
      `

      if (otpRecord.length === 0) {
        return NextResponse.json({ error: "Invalid or expired verification code" }, { status: 400 })
      }

      // Mark OTP as used
      await sql`
        UPDATE "OTPCode" SET "usedAt" = NOW() WHERE id = ${otpRecord[0].id}
      `

      // Update user email
      const oldEmail = session.email
      await sql`
        UPDATE "User" SET email = ${newEmail}, "updatedAt" = NOW() WHERE id = ${session.id}
      `

      // Log the email change
      await sql`
        INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values, new_values, created_at)
        VALUES (
          ${session.id}, 
          'email_changed', 
          'User', 
          ${session.id}, 
          ${JSON.stringify({ email: oldEmail })}, 
          ${JSON.stringify({ email: newEmail })}, 
          NOW()
        )
      `

      return NextResponse.json({ 
        success: true, 
        message: "Email changed successfully",
        newEmail
      })
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch (error) {
    console.error("Error changing email:", error)
    return NextResponse.json(
      { error: "Failed to process email change request" },
      { status: 500 }
    )
  }
}
