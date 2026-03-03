import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { getWhatsAppProvider } from "@/lib/whatsapp/provider-factory"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const organizationId = session.organizationId

    // Verify conversation belongs to org
    const convResult = await sql`
      SELECT c.*, ct."maskedPhoneNumber", ct.name as "contactName"
      FROM "WhatsAppConversation" c
      LEFT JOIN "WhatsAppContact" ct ON c."contactId" = ct.id
      WHERE c.id = ${id} AND c."organizationId" = ${organizationId}
    `

    if (convResult.length === 0) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 })
    }

    const messages = await sql`
      SELECT 
        m.*,
        u."firstName" as "senderFirstName",
        u."lastName" as "senderLastName"
      FROM "WhatsAppMessage" m
      LEFT JOIN "User" u ON m."sentById" = u.id
      WHERE m."conversationId" = ${id}
      ORDER BY m."createdAt" ASC
    `

    // Mark as read
    await sql`
      UPDATE "WhatsAppConversation"
      SET "unreadCount" = 0
      WHERE id = ${id}
    `

    return NextResponse.json({ 
      conversation: convResult[0],
      messages 
    })
  } catch (error) {
    console.error("Error fetching messages:", error)
    return NextResponse.json({ error: "Failed to fetch messages" }, { status: 500 })
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const organizationId = session.organizationId
    const body = await request.json()
    const { content, templateId, messageType = "text" } = body

    // Verify conversation and get contact info
    const convResult = await sql`
      SELECT c.*, ct."realPhoneNumber", ct."maskedPhoneNumber", ct.name as "contactName"
      FROM "WhatsAppConversation" c
      LEFT JOIN "WhatsAppContact" ct ON c."contactId" = ct.id
      WHERE c.id = ${id} AND c."organizationId" = ${organizationId}
    `

    if (convResult.length === 0) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 })
    }

    const conversation = convResult[0]

    // Get WhatsApp config
    const configResult = await sql`
      SELECT * FROM "WhatsAppConfig"
      WHERE "organizationId" = ${organizationId} AND "isActive" = true
    `

    if (configResult.length === 0) {
      return NextResponse.json({ error: "WhatsApp not configured" }, { status: 400 })
    }

    const config = configResult[0]

    // Resolve templateId: the frontend sends the template NAME, but the DB FK expects the UUID id
    let resolvedTemplateId: string | null = null
    if (templateId) {
      const templateLookup = await sql`
        SELECT id FROM "WhatsAppTemplate"
        WHERE name = ${templateId} AND "organizationId" = ${organizationId}
        LIMIT 1
      `
      if (templateLookup.length > 0) {
        resolvedTemplateId = templateLookup[0].id
      } else {
        // Also try matching by id directly in case the frontend sends the actual UUID
        const templateByIdLookup = await sql`
          SELECT id FROM "WhatsAppTemplate"
          WHERE id = ${templateId} AND "organizationId" = ${organizationId}
          LIMIT 1
        `
        if (templateByIdLookup.length > 0) {
          resolvedTemplateId = templateByIdLookup[0].id
        }
        // If not found at all, leave as null to avoid FK violation
      }
    }

    // Create message record
    const messageResult = await sql`
      INSERT INTO "WhatsAppMessage" (
        "conversationId", "templateId", direction, "messageType", 
        content, status, "sentById", "createdAt", "updatedAt"
      )
      VALUES (
        ${id}, ${resolvedTemplateId}, 'outbound', ${messageType},
        ${content}, 'pending', ${session.id}, NOW(), NOW()
      )
      RETURNING *
    `

    const message = messageResult[0]

    // Send via provider
    try {
      const provider = getWhatsAppProvider(config)
      
      console.log("[v0] Sending message to:", conversation.realPhoneNumber, "type:", messageType, "template:", templateId)
      
      const result = templateId
        ? await provider.sendTemplateMessage({
            to: conversation.realPhoneNumber,
            templateId: templateId,
            templateVariables: { "1": conversation.contactName || "User" },
          })
        : await provider.sendSessionMessage({
            to: conversation.realPhoneNumber,
            content: content || "",
          })

      console.log("[v0] Provider result:", JSON.stringify(result))

      if (!result.success) {
        // Provider returned an error but didn't throw
        await sql`
          UPDATE "WhatsAppMessage"
          SET 
            status = 'failed',
            "errorMessage" = ${result.error || 'Provider returned failure'},
            "updatedAt" = NOW()
          WHERE id = ${message.id}
        `
        return NextResponse.json({ 
          success: false, 
          error: result.error || "Message sending failed at provider",
          message: { ...message, status: 'failed' }
        }, { status: 500 })
      }

      // Update message with provider response
      await sql`
        UPDATE "WhatsAppMessage"
        SET 
          "providerMessageId" = ${result.messageId || null},
          status = 'sent',
          "sentAt" = NOW(),
          "updatedAt" = NOW()
        WHERE id = ${message.id}
      `

      // Update conversation
      await sql`
        UPDATE "WhatsAppConversation"
        SET 
          "lastMessageAt" = NOW(),
          "lastMessagePreview" = ${content?.substring(0, 100) || 'Template message'},
          "updatedAt" = NOW()
        WHERE id = ${id}
      `

      return NextResponse.json({ 
        success: true, 
        message: { ...message, status: 'sent', providerMessageId: result.messageId }
      })
    } catch (sendError) {
      console.error("[v0] Send error:", sendError)
      // Update message as failed
      const errorMsg = sendError instanceof Error ? sendError.message : String(sendError)
      await sql`
        UPDATE "WhatsAppMessage"
        SET 
          status = 'failed',
          "errorMessage" = ${errorMsg},
          "updatedAt" = NOW()
        WHERE id = ${message.id}
      `

      return NextResponse.json({ 
        success: false, 
        error: errorMsg,
        message: { ...message, status: 'failed' }
      }, { status: 500 })
    }
  } catch (error) {
    console.error("Error sending message:", error)
    const errorDetail = error instanceof Error ? error.message : String(error)
    return NextResponse.json({ error: `Failed to send message: ${errorDetail}` }, { status: 500 })
  }
}
