import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import { sendEmail } from "@/lib/messaging/sendgrid"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: threadId } = await params
    console.log("[v0] Thread detail API - threadId:", threadId)

    const session = await getSession()
    if (!session) {
      console.log("[v0] Thread detail API - No session found")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = session.organizationId
    
    // Get user role to check if SALES_TEAM
    const userResult = await sql`
      SELECT role FROM "User" WHERE id = ${session.id}
    `
    const userRole = userResult[0]?.role
    const isSalesTeam = userRole === "SALES_TEAM"

    let threads
    if (isSalesTeam) {
      // SALES_TEAM can only view threads they created or are assigned to
      threads = await sql`
        SELECT 
          t.id,
          t."paperId",
          t."paperTitle",
          t."authorName",
          t."authorEmail",
          t.subject,
          t."isStarred",
          t.status,
          t."createdAt"
        FROM "MessagingThread" t
        WHERE t.id = ${threadId}
          AND t."organizationId" = ${organizationId}
          AND (t."createdBy" = ${session.id} OR t."assignedToUserId" = ${session.id})
        LIMIT 1
      `
    } else {
      // ADMIN can view all threads in their organization
      threads = await sql`
        SELECT 
          t.id,
          t."paperId",
          t."paperTitle",
          t."authorName",
          t."authorEmail",
          t.subject,
          t."isStarred",
          t.status,
          t."createdAt"
        FROM "MessagingThread" t
        WHERE t.id = ${threadId}
          AND t."organizationId" = ${organizationId}
        LIMIT 1
      `
    }

    if (threads.length === 0) {
      return NextResponse.json({ error: "Thread not found or access denied" }, { status: 404 })
    }

    const thread = threads[0]

    const messages = await sql`
      SELECT 
        m.id,
        m."senderId",
        m."senderName",
        m."senderType",
        m.content,
        m."contentRedacted",
        m."contentHtml",
        m."deliveryStatus",
        m."isRead",
        m."createdAt" as timestamp
      FROM "MessagingMessage" m
      WHERE m."threadId" = ${threadId}
      ORDER BY m."createdAt" ASC
    `

    console.log("[v0] Thread detail API - messages found:", messages.length)

    const attachmentsMap: Record<string, any[]> = {}

    if (messages.length > 0) {
      // Query all attachments for messages in this thread
      const attachments = await sql`
        SELECT 
          a.id,
          a."messageId",
          a."fileName" as name,
          a."fileType",
          a."fileSize",
          a."fileUrl" as url
        FROM "MessagingAttachment" a
        INNER JOIN "MessagingMessage" m ON m.id = a."messageId"
        WHERE m."threadId" = ${threadId}
      `

      // Group attachments by messageId
      for (const att of attachments) {
        const msgId = att.messageId
        if (!attachmentsMap[msgId]) {
          attachmentsMap[msgId] = []
        }
        attachmentsMap[msgId].push({
          name: att.name,
          size: att.fileSize ? `${Math.round(att.fileSize / 1024)} KB` : "Unknown",
          url: att.url,
          type: att.fileType,
        })
      }
      console.log("[v0] Thread detail API - attachments found:", attachments.length)
    }

    const formattedThread = {
      id: thread.id,
      paperId: thread.paperId || "N/A",
      paperTitle: thread.paperTitle || "Direct Message",
      authorName: thread.authorName,
      authorEmail: thread.authorEmail,
      subject: thread.subject,
      isStarred: thread.isStarred || false,
      status: thread.status,
      messages: messages.map((m: any) => {
        // For SALES_TEAM users, mask contact info in customer messages
        const shouldMask = isSalesTeam && m.senderType === 'CUSTOMER' && m.contentRedacted
        return {
          id: m.id,
          senderId: m.senderId,
          senderName: m.senderName,
          senderType: m.senderType,
          content: shouldMask ? m.contentRedacted : (m.content || ""),
          contentHtml: shouldMask ? null : m.contentHtml,
          deliveryStatus: m.deliveryStatus,
          isRead: m.isRead,
          timestamp: m.timestamp,
          attachments: attachmentsMap[m.id] || [],
        }
      }),
    }

    return NextResponse.json({ thread: formattedThread })
  } catch (error) {
    console.error("[v0] Error fetching thread:", error)
    return NextResponse.json({ error: "Failed to fetch thread" }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: threadId } = await params
    const body = await request.json()
    const { content, attachments = [] } = body

    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = session.organizationId

    const threads = await sql`
      SELECT id, "authorEmail", "authorName", subject, "paperId" FROM "MessagingThread"
      WHERE id = ${threadId} AND "organizationId" = ${organizationId}
      LIMIT 1
    `

    if (threads.length === 0) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 })
    }

    const thread = threads[0]
    const messageId = `msg_${Date.now().toString(36)}${Math.random().toString(36).substr(2, 9)}`

    const senderName =
      session.firstName && session.lastName ? `${session.firstName} ${session.lastName}` : "Conference Team"

    const plainTextContent = content
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .trim()

    const emailConfigs = await sql`
      SELECT "sendgridInboundDomain", "fromEmail", "fromName"
      FROM organization_email_configs
      WHERE "organizationId" = ${organizationId} AND purpose = 'messaging'
      LIMIT 1
    `
    const emailConfig = emailConfigs[0]

    console.log("[v0] Reply email - using inbound domain:", emailConfig?.sendgridInboundDomain || "default")

    await sql`
      INSERT INTO "MessagingMessage" (
        id, "threadId", "senderId", "senderName", "senderType", 
        content, "deliveryStatus", "isRead", "createdAt"
      ) VALUES (
        ${messageId},
        ${threadId},
        ${session.id},
        ${senderName},
        'STAFF',
        ${content},
        'PENDING',
        true,
        NOW()
      )
    `

    await sql`
      UPDATE "MessagingThread"
      SET "lastMessageAt" = NOW(), "updatedAt" = NOW()
      WHERE id = ${threadId}
    `

    // Save attachments to database
    if (attachments && attachments.length > 0) {
      for (const att of attachments) {
        const attachmentId = `att_${Date.now().toString(36)}${Math.random().toString(36).substr(2, 9)}`
        // Store as data URL for consistency with inbound attachments
        const fileUrl = att.content ? `data:${att.type || "application/octet-stream"};base64,${att.content}` : null
        // Parse size string to get bytes
        const fileSizeKB = Number.parseInt(att.size?.replace(/[^0-9]/g, "") || "0")
        const fileSize = fileSizeKB * 1024

        await sql`
          INSERT INTO "MessagingAttachment" (
            id, "messageId", "fileName", "fileType", "fileSize", "fileUrl", "createdAt"
          ) VALUES (
            ${attachmentId}, ${messageId}, ${att.name}, ${att.type || "application/octet-stream"},
            ${fileSize}, ${fileUrl}, NOW()
          )
        `
      }
      console.log("[v0] Saved", attachments.length, "attachments to database")
    }

    // Format attachments for SendGrid (expects { content: base64, filename, type })
    const emailAttachments = attachments
      .filter((att: any) => att.content) // Only include attachments with content
      .map((att: any) => ({
        content: att.content, // Already base64 encoded from frontend
        filename: att.name,
        type: att.type || "application/octet-stream",
      }))

    console.log("[v0] Sending email with", emailAttachments.length, "attachments")

    let deliveryStatus = "SENT"
    try {
      const emailResult = await sendEmail({
        to: thread.authorEmail,
        toName: thread.authorName,
        from: emailConfig?.fromEmail || process.env.SENDGRID_FROM_EMAIL,
        fromName: emailConfig?.fromName || "IFERP Conference Team",
        subject: `Re: ${thread.subject}`,
        text: `Dear ${thread.authorName},\n\n${plainTextContent}\n\nRegarding: ${thread.subject} (${thread.paperId})\nReply to this email to continue the conversation.`,
        html: `<p>Dear ${thread.authorName},</p>${content}<hr><p style="color:#666;font-size:12px;">Regarding: ${thread.subject} (${thread.paperId})<br>Reply to this email to continue the conversation.</p>`,
        threadId: threadId,
        paperId: thread.paperId || "N/A",
        inboundDomain: emailConfig?.sendgridInboundDomain || "parse.cms.iferp.in",
        attachments: emailAttachments.length > 0 ? emailAttachments : undefined,
      })

      if (!emailResult.success) {
        console.error("[v0] Failed to send email:", emailResult.error)
        deliveryStatus = "FAILED"
      }
    } catch (emailError) {
      console.error("[v0] Email send error:", emailError)
      deliveryStatus = "FAILED"
    }

    await sql`
      UPDATE "MessagingMessage"
      SET "deliveryStatus" = ${deliveryStatus}
      WHERE id = ${messageId}
    `

    const newMessage = {
      id: messageId,
      senderId: session.id,
      senderName,
      senderType: "STAFF",
      content,
      deliveryStatus,
      timestamp: new Date().toISOString(),
      attachments,
    }

    return NextResponse.json({ success: true, message: newMessage })
  } catch (error) {
    console.error("[v0] Error sending reply:", error)
    return NextResponse.json({ error: "Failed to send reply" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: threadId } = await params
    const body = await request.json()
    const { isStarred } = body

    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = session.organizationId

    await sql`
      UPDATE "MessagingThread"
      SET "isStarred" = ${isStarred}
      WHERE id = ${threadId} AND "organizationId" = ${organizationId}
    `

    return NextResponse.json({ success: true, isStarred })
  } catch (error) {
    console.error("[v0] Error updating thread:", error)
    return NextResponse.json({ error: "Failed to update thread" }, { status: 500 })
  }
}
