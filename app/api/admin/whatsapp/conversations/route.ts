import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { getWhatsAppProvider } from "@/lib/whatsapp/provider-factory"

export async function GET(request: Request) {
  try {
    const session = await getSession()
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status") || "all"
    const search = searchParams.get("search") || ""

    const organizationId = session.organizationId

    let conversations
    if (status === "all") {
      conversations = await sql`
        SELECT 
          c.id,
          c."contactId",
          c."assignedToId",
          c.status,
          c."lastMessageAt",
          c."lastMessagePreview",
          c."unreadCount",
          c."sessionExpiresAt",
          c."createdAt",
          ct.name as "contactName",
          ct."maskedPhoneNumber",
          u."firstName" as "assignedFirstName",
          u."lastName" as "assignedLastName"
        FROM "WhatsAppConversation" c
        LEFT JOIN "WhatsAppContact" ct ON c."contactId" = ct.id
        LEFT JOIN "User" u ON c."assignedToId" = u.id
        WHERE c."organizationId" = ${organizationId}
          AND (
            ct.name ILIKE ${'%' + search + '%'}
            OR ct."maskedPhoneNumber" ILIKE ${'%' + search + '%'}
          )
        ORDER BY c."lastMessageAt" DESC NULLS LAST
        LIMIT 50
      `
    } else {
      conversations = await sql`
        SELECT 
          c.id,
          c."contactId",
          c."assignedToId",
          c.status,
          c."lastMessageAt",
          c."lastMessagePreview",
          c."unreadCount",
          c."sessionExpiresAt",
          c."createdAt",
          ct.name as "contactName",
          ct."maskedPhoneNumber",
          u."firstName" as "assignedFirstName",
          u."lastName" as "assignedLastName"
        FROM "WhatsAppConversation" c
        LEFT JOIN "WhatsAppContact" ct ON c."contactId" = ct.id
        LEFT JOIN "User" u ON c."assignedToId" = u.id
        WHERE c."organizationId" = ${organizationId}
          AND c.status = ${status}
          AND (
            ct.name ILIKE ${'%' + search + '%'}
            OR ct."maskedPhoneNumber" ILIKE ${'%' + search + '%'}
          )
        ORDER BY c."lastMessageAt" DESC NULLS LAST
        LIMIT 50
      `
    }

    // Structure the response to nest the contact object as the frontend expects
    const structured = conversations.map((c: any) => ({
      id: c.id,
      contact: {
        id: c.contactId,
        name: c.contactName || null,
        maskedPhoneNumber: c.maskedPhoneNumber || "",
        email: null,
        tags: [],
      },
      status: c.status || "open",
      lastMessageAt: c.lastMessageAt || c.createdAt,
      lastMessagePreview: c.lastMessagePreview || "",
      unreadCount: c.unreadCount || 0,
      sessionExpiresAt: c.sessionExpiresAt || null,
      assignedTo: c.assignedFirstName
        ? `${c.assignedFirstName} ${c.assignedLastName || ""}`.trim()
        : null,
    }))

    return NextResponse.json({ conversations: structured })
  } catch (error) {
    console.error("Error fetching conversations:", error)
    return NextResponse.json({ error: "Failed to fetch conversations" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession()
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = session.organizationId
    const userId = session.id
    const body = await request.json()
    const { contactId, templateId: templateName } = body

    if (!contactId || !templateName) {
      return NextResponse.json({ error: "Contact and template are required" }, { status: 400 })
    }

    // Get the contact from synced_contacts table
    const contacts = await sql`
      SELECT 
        id::text as id,
        COALESCE("firstName", '') || ' ' || COALESCE("lastName", '') as name,
        phone,
        "countryCode",
        email
      FROM synced_contacts 
      WHERE id = ${contactId}::uuid AND "organizationId" = ${organizationId}::uuid
    `
    if (contacts.length === 0) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 })
    }
    const contact = contacts[0]
    
    // Build the full phone number
    const realPhoneNumber = contact.countryCode 
      ? `+${contact.countryCode}${contact.phone}` 
      : contact.phone
    
    // Create masked phone for display
    const maskedPhoneNumber = realPhoneNumber.length > 6 
      ? realPhoneNumber.slice(0, 3) + "*".repeat(realPhoneNumber.length - 7) + realPhoneNumber.slice(-4)
      : "****" + realPhoneNumber.slice(-2)

    // Get WhatsApp config
    const configs = await sql`
      SELECT * FROM "WhatsAppConfig" 
      WHERE "organizationId" = ${organizationId} AND "isActive" = true
    `
    if (configs.length === 0) {
      return NextResponse.json({ error: "WhatsApp not configured" }, { status: 400 })
    }
    const config = configs[0]

    // Ensure a WhatsAppContact record exists (foreign key requirement)
    // First check if one already exists for this phone number
    const existingWhatsAppContacts = await sql`
      SELECT id FROM "WhatsAppContact"
      WHERE "realPhoneNumber" = ${realPhoneNumber} AND "organizationId" = ${organizationId}
    `

    let whatsAppContactId: string
    if (existingWhatsAppContacts.length > 0) {
      whatsAppContactId = existingWhatsAppContacts[0].id
    } else {
      // Create a WhatsAppContact from the synced_contacts data
      const contactDisplayName = (contact.name || "").trim() || null
      // Create a hash of the phone number for the required phoneNumberHash field
      const crypto = await import("crypto")
      const phoneHash = crypto.createHash("sha256").update(realPhoneNumber).digest("hex")
      const newWhatsAppContacts = await sql`
        INSERT INTO "WhatsAppContact" (
          "organizationId", name, "realPhoneNumber", "maskedPhoneNumber", "phoneNumberHash"
        ) VALUES (
          ${organizationId}, ${contactDisplayName}, ${realPhoneNumber}, ${maskedPhoneNumber}, ${phoneHash}
        )
        RETURNING id
      `
      whatsAppContactId = newWhatsAppContacts[0].id
    }

    // Check if conversation already exists for this WhatsApp contact
    const existingConversations = await sql`
      SELECT * FROM "WhatsAppConversation"
      WHERE "contactId" = ${whatsAppContactId} AND "organizationId" = ${organizationId}
    `

    let conversationId: string
    if (existingConversations.length > 0) {
      conversationId = existingConversations[0].id
      // Reopen if closed
      await sql`
        UPDATE "WhatsAppConversation"
        SET status = 'open', "updatedAt" = NOW()
        WHERE id = ${conversationId}
      `
    } else {
      // Create new conversation
      const newConversations = await sql`
        INSERT INTO "WhatsAppConversation" (
          "organizationId", "contactId", "assignedToId", status
        ) VALUES (
          ${organizationId}, ${whatsAppContactId}, ${userId}, 'open'
        )
        RETURNING *
      `
      conversationId = newConversations[0].id
    }

    // Send template message via provider using template name directly from Msg91
    // Auto-fill {{1}} with the contact's name
    const contactName = (contact.name || "").trim() || "User"
    const templateContent = `Hello ${contactName} Welcome to IFERP Conference Management System`

    try {
      const provider = getWhatsAppProvider(config)
      const result = await provider.sendTemplateMessage({
        to: realPhoneNumber,
        templateId: templateName,
        templateVariables: { "1": contactName },
      })

      if (!result.success) {
        console.error("[v0] Template send failed:", result.error)
        return NextResponse.json({ 
          error: result.error || "Failed to send template message" 
        }, { status: 500 })
      }

      // Create message record
      await sql`
        INSERT INTO "WhatsAppMessage" (
          "conversationId", direction, "messageType", content,
          "providerMessageId", status, "sentById", "sentAt"
        ) VALUES (
          ${conversationId}, 'outbound', 'template', ${templateContent},
          ${result.messageId || null}, 'sent', ${userId}, NOW()
        )
      `

      // Update conversation
      await sql`
        UPDATE "WhatsAppConversation"
        SET 
          "lastMessageAt" = NOW(),
          "lastMessagePreview" = ${templateContent.substring(0, 100)},
          "sessionExpiresAt" = NOW() + INTERVAL '24 hours',
          "updatedAt" = NOW()
        WHERE id = ${conversationId}
      `

      // Return the conversation with nested contact (same shape as GET)
      return NextResponse.json({ 
        success: true, 
        conversation: {
          id: conversationId,
          contact: {
            id: whatsAppContactId,
            name: contact.name?.trim() || null,
            maskedPhoneNumber: maskedPhoneNumber,
            email: contact.email || null,
            tags: [],
          },
          status: "open",
          lastMessageAt: new Date().toISOString(),
          lastMessagePreview: templateContent.substring(0, 100),
          unreadCount: 0,
          sessionExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          assignedTo: null,
        },
        message: "Conversation started successfully"
      })
    } catch (sendError: any) {
      console.error("[v0] Error sending template:", sendError?.message || sendError)
      return NextResponse.json({ 
        error: sendError?.message || "Failed to send template message. Please check WhatsApp configuration." 
      }, { status: 500 })
    }
  } catch (error: any) {
    console.error("[v0] Error creating conversation:", error?.message || error, error?.stack)
    return NextResponse.json({ error: error?.message || "Failed to create conversation" }, { status: 500 })
  }
}
