import { type NextRequest, NextResponse } from "next/server"
import { sql, DEMO_MODE } from "@/lib/db"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { nanoid } from "nanoid"

// GET - List threads with filtering
export async function GET(request: NextRequest) {
  if (DEMO_MODE) {
    return NextResponse.json({
      threads: [
        {
          id: "demo-thread-1",
          paperId: "P2024-001",
          paperTitle: "Machine Learning in Healthcare Diagnostics",
          authorName: "Dr. Sarah Johnson",
          subject: "Submission Inquiry",
          status: "OPEN",
          lastMessageAt: new Date().toISOString(),
          messageCount: 2,
        },
        {
          id: "demo-thread-2",
          paperId: "P2024-015",
          paperTitle: "Quantum Computing Applications",
          authorName: "Prof. Michael Chen",
          subject: "Review Status",
          status: "OPEN",
          lastMessageAt: new Date(Date.now() - 86400000).toISOString(),
          messageCount: 3,
        },
      ],
      total: 2,
    })
  }

  try {
    const { searchParams } = new URL(request.url)
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = tenant.id
    const status = searchParams.get("status")
    const isStarred = searchParams.get("starred") === "true"
    const assignedTo = searchParams.get("assignedTo")
    const search = searchParams.get("search")
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const offset = Number.parseInt(searchParams.get("offset") || "0")

    let threads
    let totalResult

    // Build dynamic query based on filters
    if (search) {
      threads = await sql`
        SELECT * FROM "MessagingThread"
        WHERE "organizationId" = ${organizationId}
          ${status ? sql`AND status = ${status}` : sql``}
          ${isStarred ? sql`AND "isStarred" = true` : sql``}
          ${assignedTo ? sql`AND "assignedToUserId" = ${assignedTo}` : sql``}
          AND (
            "authorName" ILIKE ${"%" + search + "%"}
            OR "paperTitle" ILIKE ${"%" + search + "%"}
            OR "paperId" ILIKE ${"%" + search + "%"}
            OR subject ILIKE ${"%" + search + "%"}
          )
        ORDER BY "lastMessageAt" DESC
        LIMIT ${limit} OFFSET ${offset}
      `
      totalResult = await sql`
        SELECT COUNT(*) as count FROM "MessagingThread"
        WHERE "organizationId" = ${organizationId}
          ${status ? sql`AND status = ${status}` : sql``}
          ${isStarred ? sql`AND "isStarred" = true` : sql``}
          ${assignedTo ? sql`AND "assignedToUserId" = ${assignedTo}` : sql``}
          AND (
            "authorName" ILIKE ${"%" + search + "%"}
            OR "paperTitle" ILIKE ${"%" + search + "%"}
            OR "paperId" ILIKE ${"%" + search + "%"}
            OR subject ILIKE ${"%" + search + "%"}
          )
      `
    } else {
      threads = await sql`
        SELECT * FROM "MessagingThread"
        WHERE "organizationId" = ${organizationId}
          ${status ? sql`AND status = ${status}` : sql``}
          ${isStarred ? sql`AND "isStarred" = true` : sql``}
          ${assignedTo ? sql`AND "assignedToUserId" = ${assignedTo}` : sql``}
        ORDER BY "lastMessageAt" DESC
        LIMIT ${limit} OFFSET ${offset}
      `
      totalResult = await sql`
        SELECT COUNT(*) as count FROM "MessagingThread"
        WHERE "organizationId" = ${organizationId}
          ${status ? sql`AND status = ${status}` : sql``}
          ${isStarred ? sql`AND "isStarred" = true` : sql``}
          ${assignedTo ? sql`AND "assignedToUserId" = ${assignedTo}` : sql``}
      `
    }

    const total = Number(totalResult[0]?.count || 0)

    return NextResponse.json({ threads, total })
  } catch (error) {
    console.error("[API] Error fetching threads:", error)
    return NextResponse.json({ error: "Failed to fetch threads" }, { status: 500 })
  }
}

// POST - Create a new thread and send message
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      paperId,
      paperTitle,
      authorName,
      authorEmail,
      subject,
      message,
      assignedToUserId,
      assignedToName,
      senderName,
      senderEmail,
      attachments,
    } = body

    if (DEMO_MODE) {
      console.log("[v0] Demo mode: Simulating message send to", authorEmail || authorName)
      await new Promise((r) => setTimeout(r, 500))
      return NextResponse.json({
        success: true,
        thread: {
          id: `demo-thread-${Date.now()}`,
          paperId: paperId || "P2024-001",
          paperTitle: paperTitle || "Demo Paper",
          authorName: authorName || "Demo Author",
          authorEmail: authorEmail || "demo@example.com",
          subject: subject || "No Subject",
          status: "OPEN",
          lastMessageAt: new Date().toISOString(),
          messageCount: 1,
        },
        message: "Message sent successfully (demo mode)",
        emailSent: true,
        existed: false,
      })
    }

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = tenant.id
    const userId = session.user?.id || session.id || "system"

    let userName = "Sales Team" // Default fallback
    if (session.user?.firstName && session.user?.lastName) {
      userName = `${session.user.firstName} ${session.user.lastName}`
    } else if (session.firstName && session.lastName) {
      userName = `${session.firstName} ${session.lastName}`
    } else if (senderName) {
      userName = senderName
    }

    if (!authorName || !authorEmail || !subject) {
      return NextResponse.json({ error: "Missing required fields (authorName, authorEmail, subject)" }, { status: 400 })
    }

    const effectivePaperId = paperId || `CONTACT-${authorEmail.replace(/[^a-zA-Z0-9]/g, "_")}`
    const effectivePaperTitle = paperTitle || "Direct Message"

    const emailConfigResult = await sql`
      SELECT "sendgridInboundDomain", "fromEmail", "fromName"
      FROM organization_email_configs
      WHERE "organizationId" = ${organizationId} AND purpose = 'messaging'
      LIMIT 1
    `
    const emailConfig = emailConfigResult[0]

    const threadId = `thread_${nanoid(12)}`

    console.log("[v0] Creating NEW thread (ticketing system):", {
      threadId,
      organizationId,
      paperId: effectivePaperId,
      authorEmail,
      subject,
      userId,
    })

    const newThreadResult = await sql`
      INSERT INTO "MessagingThread" (
        id,
        "organizationId", 
        "paperId", 
        "paperTitle", 
        "authorName", 
        "authorEmail",
        subject, 
        "assignedToUserId", 
        "assignedToName", 
        status, 
        "isStarred",
        "unreadCount",
        "lastMessageAt",
        "createdAt",
        "updatedAt",
        "createdBy"
      ) VALUES (
        ${threadId},
        ${organizationId}, 
        ${effectivePaperId}, 
        ${effectivePaperTitle}, 
        ${authorName}, 
        ${authorEmail},
        ${subject}, 
        ${assignedToUserId || null}, 
        ${assignedToName || null}, 
        'OPEN', 
        false,
        0,
        NOW(), 
        NOW(),
        NOW(),
        ${userId}
      )
      RETURNING *
    `
    const thread = newThreadResult[0]
    console.log("[v0] Thread created:", thread?.id)

    const messageId = `msg_${nanoid(12)}`

    console.log("[v0] Creating message with:", { messageId, threadId: thread.id, userId, userName })

    const messageResult = await sql`
      INSERT INTO "MessagingMessage" (
        id,
        "threadId", 
        "senderId",
        "senderName", 
        "senderType",
        subject, 
        content, 
        "contentHtml", 
        "deliveryStatus",
        "isRead",
        "createdAt"
      ) VALUES (
        ${messageId},
        ${thread.id}, 
        ${userId},
        ${userName}, 
        'STAFF'::message_sender_type,
        ${subject}, 
        ${message.replace(/<[^>]*>/g, "")}, 
        ${message}, 
        'SENDING',
        false,
        NOW()
      )
      RETURNING *
    `
    const messageRecord = messageResult[0]
    console.log("[v0] Message created:", messageRecord?.id)

    // Save attachments to MessagingAttachment table
    if (attachments && attachments.length > 0) {
      for (const att of attachments) {
        const attachmentId = `att_${nanoid(12)}`
        const fileUrl = att.content ? `data:${att.contentType || "application/octet-stream"};base64,${att.content}` : null
        await sql`
          INSERT INTO "MessagingAttachment" (
            id, "messageId", "fileName", "fileType", "fileSize", "fileUrl", "createdAt"
          ) VALUES (
            ${attachmentId},
            ${messageRecord.id},
            ${att.filename || "attachment"},
            ${att.contentType || "application/octet-stream"},
            ${att.size || 0},
            ${fileUrl},
            NOW()
          )
        `
      }
      console.log("[v0] Saved", attachments.length, "attachment(s) for message:", messageRecord.id)
    }

    let emailSent = false
    try {
      const { sendTransactionalEmail } = await import("@/lib/email-service")

      const fromEmail = emailConfig?.fromEmail || senderEmail || process.env.DEFAULT_FROM_EMAIL || "noreply@example.com"
      const fromName = emailConfig?.fromName || senderName || "Sales Team"

      const inboundDomain =
        emailConfig?.sendgridInboundDomain ||
        process.env.SENDGRID_INBOUND_DOMAIN ||
        process.env.INBOUND_EMAIL_DOMAIN ||
        "parse.iferp.org"
      const replyToEmail = `thread-${thread.id}@${inboundDomain}`

      let attachmentList = ""
      if (attachments && attachments.length > 0) {
        attachmentList = `
          <p style="color: #666; font-size: 12px; margin-top: 15px;">
            <strong>Attachments (${attachments.length}):</strong><br/>
            ${attachments.map((a: any) => `• ${a.filename}`).join("<br/>")}
          </p>
        `
      }

      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <p>Dear ${authorName},</p>
          <div style="margin: 20px 0;">
            ${message}
          </div>
          ${attachmentList}
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="color: #666; font-size: 12px;">
            Regarding: ${paperTitle} (${effectivePaperId})<br/>
            Reply to this email to continue the conversation.
          </p>
        </div>
      `

      const emailAttachments = attachments?.map((att: any) => ({
        filename: att.filename,
        content: att.content,
        contentType: att.contentType || "application/octet-stream",
        encoding: "base64",
      }))

      await sendTransactionalEmail({
        to: authorEmail,
        subject: subject,
        html: emailHtml,
        from: `${fromName} <${fromEmail}>`,
        replyTo: replyToEmail,
        attachments: emailAttachments,
      })

      emailSent = true

      await sql`
        UPDATE "MessagingMessage" 
        SET "deliveryStatus" = 'SENT'
        WHERE id = ${messageRecord.id}
      `
    } catch (emailError) {
      console.error("[API] Failed to send email:", emailError)
      await sql`
        UPDATE "MessagingMessage" 
        SET "deliveryStatus" = 'FAILED'
        WHERE id = ${messageRecord.id}
      `
    }

    await sql`
      UPDATE "MessagingThread" 
      SET "lastMessageAt" = NOW(), "lastMessageBy" = ${userId}, "updatedAt" = NOW()
      WHERE id = ${thread.id}
    `

    return NextResponse.json({
      success: true,
      thread,
      messageId: messageRecord.id,
      emailSent,
      existed: false,
    })
  } catch (error) {
    console.error("[API] Error creating thread:", error)
    return NextResponse.json({ error: "Failed to create thread" }, { status: 500 })
  }
}
