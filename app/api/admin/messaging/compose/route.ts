import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { sendEmail } from "@/lib/email"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { checkRateLimit, getRateLimitKey, getClientIp, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit"

const sql = neon(process.env.DATABASE_URL!)

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers)
    const rateLimitKey = getRateLimitKey("messagingCompose", clientIp)
    const rateLimitResult = checkRateLimit(rateLimitKey, RATE_LIMIT_CONFIGS.messagingCompose)

    if (!rateLimitResult.success) {
      return NextResponse.json(
        { error: "Too many compose requests. Please try again later.", retryAfter: rateLimitResult.retryAfter },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateLimitResult.retryAfter),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(rateLimitResult.resetTime),
          },
        },
      )
    }

    let sessionData
    try {
      sessionData = await getSessionAndTenant(request)
    } catch (error) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = sessionData.organizationId
    const userId = sessionData.session?.userId

    if (!organizationId || !userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { to, subject, body: messageBody, replyTo, attachments } = body

    if (!to || !subject || !messageBody) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Check for policy violations
    const violations = checkForViolations(messageBody)
    if (violations.length > 0) {
      // Log violation
      await sql`
        INSERT INTO "MessagingAuditLog" (
          id, "organizationId", "userId", "actionType", "actionCategory",
          details, metadata, severity, "createdAt"
        )
        VALUES (
          gen_random_uuid(), ${organizationId}, ${userId}, 'POLICY_VIOLATION', 'VIOLATION',
          ${`Attempted to send message with violations: ${violations.join(", ")}`},
          ${JSON.stringify({ violations, to, subject })}::jsonb,
          'HIGH', NOW()
        )
      `

      return NextResponse.json({ error: "Message contains policy violations", violations }, { status: 400 })
    }

    // Create thread
    const threadResult = await sql`
      INSERT INTO "MessagingThread" (
        id, "organizationId", "customerId", "customerEmail", subject, status,
        priority, channel, "createdAt", "updatedAt"
      )
      VALUES (
        gen_random_uuid(), ${organizationId}, ${userId}, ${to}, ${subject},
        'OPEN', 'NORMAL', 'EMAIL', NOW(), NOW()
      )
      RETURNING id
    `

    const threadId = threadResult[0].id

    // Create message
    const messageResult = await sql`
      INSERT INTO "MessagingMessage" (
        id, "threadId", "senderId", "senderType", "senderEmail", "recipientEmail",
        subject, body, channel, direction, status, "createdAt"
      )
      VALUES (
        gen_random_uuid(), ${threadId}, ${userId}, 'STAFF', ${replyTo || "noreply@iferp.in"}, ${to},
        ${subject}, ${messageBody}, 'EMAIL', 'OUTBOUND', 'SENT', NOW()
      )
      RETURNING id
    `

    // Send actual email
    try {
      await sendEmail({
        to,
        subject,
        html: messageBody,
        from: replyTo || process.env.SENDGRID_FROM_EMAIL || "noreply@iferp.in",
      })

      // Update message status to delivered
      await sql`
        UPDATE "MessagingMessage" 
        SET status = 'DELIVERED', "deliveredAt" = NOW()
        WHERE id = ${messageResult[0].id}
      `
    } catch (emailError) {
      console.error("Failed to send email:", emailError)
      await sql`
        UPDATE "MessagingMessage" 
        SET status = 'FAILED'
        WHERE id = ${messageResult[0].id}
      `
    }

    // Log successful send
    await sql`
      INSERT INTO "MessagingAuditLog" (
        id, "organizationId", "userId", "actionType", "actionCategory",
        "entityType", "entityId", details, severity, "createdAt"
      )
      VALUES (
        gen_random_uuid(), ${organizationId}, ${userId}, 'MESSAGE_SENT', 'MESSAGE',
        'MESSAGE', ${messageResult[0].id}, ${`Sent email to ${to}`},
        'INFO', NOW()
      )
    `

    return NextResponse.json({
      success: true,
      threadId,
      messageId: messageResult[0].id,
    })
  } catch (error) {
    console.error("Compose error:", error)
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 })
  }
}

function checkForViolations(text: string): string[] {
  const violations: string[] = []

  // Email patterns
  const emailPattern = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
  if (emailPattern.test(text)) {
    violations.push("Contains email address")
  }

  // Phone patterns - matches formats like (123) 456-7890, 123-456-7890, +1 123 456 7890
  const phonePattern = /(\+\d{1,3}[-.\s]?)?[(]?\d{3}[)]?[-.\s]?\d{3}[-.\s]?\d{4}/g
  if (phonePattern.test(text)) {
    violations.push("Contains phone number")
  }

  // WhatsApp/social media
  const socialPatterns = [
    /whatsapp/i,
    /telegram/i,
    /facebook\.com/i,
    /instagram\.com/i,
    /twitter\.com/i,
    /linkedin\.com/i,
  ]

  for (const pattern of socialPatterns) {
    if (pattern.test(text)) {
      violations.push("Contains social media reference")
      break
    }
  }

  return violations
}
