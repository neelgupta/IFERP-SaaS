import { NextResponse } from "next/server"
import { sql } from "@/lib/db"

// Handle delivery status updates from MSG91 (sent/delivered/read/failed)
async function handleDeliveryStatus(payload: Record<string, unknown>, eventName: string) {
  const requestId = (payload.requestId || payload.request_id || payload.id || "") as string
  const customerNumber = (payload.customerNumber || payload.customer_number || payload.mobile || "") as string
  const reason = (payload.reason || payload.error || "") as string

  console.log("[v0] Delivery status:", { eventName, requestId, customerNumber, reason })

  if (!requestId && !customerNumber) {
    console.log("[v0] Delivery status: no requestId or customerNumber, skipping")
    return NextResponse.json({ status: "ok" })
  }

  // Map MSG91 event names to our status values
  const statusMap: Record<string, string> = {
    sent: "sent",
    delivered: "delivered",
    read: "read",
    failed: "failed",
  }
  const newStatus = statusMap[eventName] || eventName

  // Try matching by providerMessageId first, then by phone number
  let updated = false

  if (requestId) {
    // Update broadcast recipient status
    const result = await sql`
      UPDATE "WhatsAppBroadcastRecipient"
      SET 
        status = ${newStatus},
        "deliveredAt" = CASE WHEN ${newStatus} IN ('delivered', 'read') THEN NOW() ELSE "deliveredAt" END,
        "readAt" = CASE WHEN ${newStatus} = 'read' THEN NOW() ELSE "readAt" END,
        "errorMessage" = CASE WHEN ${newStatus} = 'failed' THEN ${reason || null} ELSE "errorMessage" END
      WHERE "providerMessageId" = ${requestId}
      RETURNING id, "broadcastId"
    `
    if (result.length > 0) {
      updated = true
      console.log("[v0] Broadcast recipient status updated by requestId:", result[0].id)
      await updateBroadcastDeliveryCounts(result[0].broadcastId)
    }

    // Also update conversation message status (WhatsAppMessage)
    const msgResult = await sql`
      UPDATE "WhatsAppMessage"
      SET status = ${newStatus}, "updatedAt" = NOW()
      WHERE "providerMessageId" = ${requestId}
        AND direction = 'outbound'
      RETURNING id
    `
    if (msgResult.length > 0) {
      updated = true
      console.log("[v0] Conversation message status updated:", msgResult[0].id, "->", newStatus)
    }
  }

  // Fallback: match by phone number (most recent recipient with that phone)
  if (!updated && customerNumber) {
    const cleanPhone = customerNumber.replace(/[^0-9]/g, "")
    const phoneWithPlus = "+" + cleanPhone

    const result = await sql`
      UPDATE "WhatsAppBroadcastRecipient"
      SET 
        status = ${newStatus},
        "deliveredAt" = CASE WHEN ${newStatus} IN ('delivered', 'read') THEN NOW() ELSE "deliveredAt" END,
        "readAt" = CASE WHEN ${newStatus} = 'read' THEN NOW() ELSE "readAt" END,
        "errorMessage" = CASE WHEN ${newStatus} = 'failed' THEN ${reason || null} ELSE "errorMessage" END
      WHERE id = (
        SELECT id FROM "WhatsAppBroadcastRecipient"
        WHERE (phone = ${cleanPhone} OR phone = ${phoneWithPlus})
          AND status != ${newStatus}
        ORDER BY "sentAt" DESC
        LIMIT 1
      )
      RETURNING id, "broadcastId"
    `
    if (result.length > 0) {
      updated = true
      console.log("[v0] Broadcast recipient status updated by phone:", result[0].id)
      await updateBroadcastDeliveryCounts(result[0].broadcastId)
    }

    // Also try updating conversation message by phone (match most recent outbound to this number)
    const convResult = await sql`
      UPDATE "WhatsAppMessage"
      SET status = ${newStatus}, "updatedAt" = NOW()
      WHERE id = (
        SELECT wm.id FROM "WhatsAppMessage" wm
        JOIN "WhatsAppConversation" wc ON wc.id = wm."conversationId"
        WHERE (wc."phoneNumber" = ${cleanPhone} OR wc."phoneNumber" = ${phoneWithPlus})
          AND wm.direction = 'outbound'
          AND wm.status != ${newStatus}
        ORDER BY wm."createdAt" DESC
        LIMIT 1
      )
      RETURNING id
    `
    if (convResult.length > 0) {
      updated = true
      console.log("[v0] Conversation message status updated by phone:", convResult[0].id, "->", newStatus)
    }
  }

  if (!updated) {
    console.log("[v0] Delivery status: no matching recipient found")
  }

  return NextResponse.json({ status: "ok" })
}

// Recalculate broadcast-level delivery counts from recipient records
async function updateBroadcastDeliveryCounts(broadcastId: string) {
  await sql`
    UPDATE "WhatsAppBroadcast"
    SET
      "deliveredCount" = (
        SELECT COUNT(*) FROM "WhatsAppBroadcastRecipient"
        WHERE "broadcastId" = ${broadcastId} AND status IN ('delivered', 'read')
      ),
      "readCount" = (
        SELECT COUNT(*) FROM "WhatsAppBroadcastRecipient"
        WHERE "broadcastId" = ${broadcastId} AND status = 'read'
      ),
      "failedCount" = (
        SELECT COUNT(*) FROM "WhatsAppBroadcastRecipient"
        WHERE "broadcastId" = ${broadcastId} AND status = 'failed'
      )
    WHERE id = ${broadcastId}
  `
}

// GET - Webhook verification (MSG91 may ping to verify)
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const challenge = searchParams.get("hub.challenge") || searchParams.get("challenge")

  if (challenge) {
    return new Response(challenge, { status: 200 })
  }

  return NextResponse.json({ status: "ok" })
}

// POST - Receive incoming messages and delivery status updates from MSG91
export async function POST(request: Request) {
  try {
    const body = await request.json()
    console.log("[v0] WhatsApp webhook received:", JSON.stringify(body).substring(0, 1000))
    console.log("[v0] Webhook key fields:", {
      webhookType: body.webhookType || body.webhook_type || body.msgType || body.msg_type || "",
      integratedNumber: body.integratedNumber || body.integrated_number || body.businessNumber || "",
      customerNumber: body.customerNumber || body.mobile || body.from || "",
      eventName: body.eventName || body.event_name || body.event || "",
      direction: body.direction || "",
      type: body.type || "",
    })

    // MSG91 payload comes as a flat object or nested
    const payload = body.data || body.payload || body

    // Detect delivery status callbacks (outbound reports)
    // MSG91 sends: eventName or status = "sent" | "delivered" | "read" | "failed"
    // with direction = "outbound" or type = "status"
    const eventName = (payload.eventName || payload.event_name || payload.event || "").toLowerCase()
    const statusField = (payload.status || payload.deliveryStatus || payload.delivery_status || "").toLowerCase()
    const direction = (payload.direction || "").toLowerCase()
    const resolvedEvent = eventName || statusField
    const isDeliveryStatus = (
      ["sent", "delivered", "read", "failed"].includes(resolvedEvent) &&
      (direction === "outbound" || direction === "" || payload.type === "status")
    )

    if (isDeliveryStatus) {
      return await handleDeliveryStatus(payload, resolvedEvent)
    }

    // --- Check for outbound message echoes ---
    // MSG91 sends webhooks for ALL events including delivery of YOUR outbound messages.
    // These echoes look like inbound messages but should be ignored.

    // Check 1: webhookType - MSG91 may indicate the webhook type explicitly
    const webhookType = (payload.webhookType || payload.webhook_type || payload.msgType || payload.msg_type || "").toLowerCase()
    if (["outgoing", "sent", "delivered", "read", "failed", "status"].includes(webhookType)) {
      console.log("[v0] Outbound echo detected by webhookType:", webhookType)
      return await handleDeliveryStatus(payload, webhookType)
    }

    // Check 2: integratedNumber - if the sender is our business number, it's an echo
    const integratedNumber = (payload.integratedNumber || payload.integrated_number || payload.businessNumber || payload.business_number || "") as string
    const senderPhoneRaw = (payload.customerNumber || payload.mobile || payload.from || payload.sender || "") as string
    if (integratedNumber && senderPhoneRaw) {
      const cleanIntegrated = String(integratedNumber).replace(/[^0-9]/g, "")
      const cleanSender = String(senderPhoneRaw).replace(/[^0-9]/g, "")
      // If integratedNumber equals senderPhone, it means the message was sent BY us (echo)
      if (cleanIntegrated === cleanSender) {
        console.log("[v0] Outbound echo detected: integratedNumber matches sender:", cleanIntegrated)
        return NextResponse.json({ status: "ok", message: "Outbound echo ignored" })
      }
    }

    // Check 3: Compare sender against our stored business number
    if (senderPhoneRaw) {
      const cleanSender = String(senderPhoneRaw).replace(/[^0-9]/g, "")
      const businessConfig = await sql`
        SELECT "businessNumber" FROM "WhatsAppConfig"
        WHERE "isActive" = true
        LIMIT 1
      `
      if (businessConfig.length > 0 && businessConfig[0].businessNumber) {
        const cleanBusiness = String(businessConfig[0].businessNumber).replace(/[^0-9]/g, "")
        if (cleanBusiness && cleanSender === cleanBusiness) {
          console.log("[v0] Outbound echo detected: sender matches our businessNumber:", cleanSender)
          return NextResponse.json({ status: "ok", message: "Outbound echo ignored" })
        }
      }
    }

    // Check 4: requestId matches existing outbound message
    // If it has a delivery status field, update the message status instead of ignoring
    const echoRequestId = (payload.requestId || payload.request_id || payload.id || "") as string
    if (echoRequestId) {
      const existingOutbound = await sql`
        SELECT id FROM "WhatsAppMessage"
        WHERE "providerMessageId" = ${echoRequestId} AND direction = 'outbound'
        LIMIT 1
      `
      if (existingOutbound.length > 0) {
        const deliveryStatus = (payload.status || payload.deliveryStatus || payload.delivery_status || payload.eventName || payload.event_name || "").toLowerCase()
        if (["delivered", "read", "failed"].includes(deliveryStatus)) {
          console.log("[v0] Delivery status update for outbound message:", echoRequestId, "->", deliveryStatus)
          return await handleDeliveryStatus(payload, deliveryStatus)
        }
        console.log("[v0] Outbound echo detected, ignoring:", echoRequestId)
        return NextResponse.json({ status: "ok", message: "Outbound echo ignored" })
      }
    }

    // Also detect outbound echoes by checking if payload contains template/API payload structure
    const payloadStr = JSON.stringify(payload)
    if (payloadStr.includes('"messaging_product"') && payloadStr.includes('"template"')) {
      console.log("[v0] Template payload echo detected, ignoring")
      return NextResponse.json({ status: "ok", message: "Template echo ignored" })
    }

    // --- Inbound message handling below ---

    // Extract sender phone - MSG91 uses "customerNumber" for inbound messages
    const senderPhone = payload.customerNumber || payload.mobile || payload.from || payload.sender || ""
    const senderName = payload.customerName || ""

    // Unwrap text content - MSG91 may send text as object {"text":"test"}, JSON string '{"text":"test"}', or plain string
    const rawText = payload.text || payload.message || payload.body || payload.content || ""
    let messageContent: string
    if (typeof rawText === "object" && rawText !== null) {
      // Object like { text: "hello" }
      messageContent = String((rawText as Record<string, unknown>).text || (rawText as Record<string, unknown>).body || JSON.stringify(rawText))
    } else {
      const rawStr = String(rawText).trim()
      // Try to parse JSON strings like '{"text":"hello"}'
      if (rawStr.startsWith("{") || rawStr.startsWith('"')) {
        try {
          let parsed = JSON.parse(rawStr)
          // Handle double-stringified: '"{\"text\":\"hello\"}"'
          if (typeof parsed === "string" && parsed.startsWith("{")) {
            try { parsed = JSON.parse(parsed) } catch (_e) { void _e }
          }
          if (typeof parsed === "object" && parsed !== null) {
            messageContent = String(parsed.text || parsed.body || parsed.content || rawStr)
          } else {
            messageContent = typeof parsed === "string" ? parsed : rawStr
          }
        } catch {
          messageContent = rawStr
        }
      } else {
        messageContent = rawStr
      }
    }
    const messageType = payload.contentType || payload.content_type || payload.type || "text"
    const providerMessageId = payload.requestId || payload.id || payload.message_id || null
    const mediaUrl = payload.url || payload.media_url || payload.mediaUrl || null
    const mediaCaption = payload.caption || null
    const sessionExpiry = payload.conversationExpTimestamp || null

    console.log("[v0] WhatsApp webhook parsed:", { senderPhone, senderName, messageContent, messageType, providerMessageId })

    if (!senderPhone) {
      console.error("[v0] WhatsApp webhook: no sender phone found in payload")
      return NextResponse.json({ status: "ok" })
    }

    // Clean phone number (remove all non-digits for matching)
    const cleanPhone = senderPhone.replace(/[^0-9]/g, "")

    // Find the WhatsApp contact by real phone number
    // DB stores as "+917862091636", MSG91 sends "917862091636"
    const withPlus = cleanPhone.startsWith("+") ? cleanPhone : "+" + cleanPhone
    const contacts = await sql`
      SELECT wc.id, wc."organizationId", wc.name, wc."maskedPhoneNumber"
      FROM "WhatsAppContact" wc
      WHERE wc."realPhoneNumber" = ${withPlus}
         OR wc."realPhoneNumber" = ${cleanPhone}
         OR REPLACE(wc."realPhoneNumber", '+', '') = ${cleanPhone}
      LIMIT 1
    `

    if (contacts.length === 0) {
      console.log("[v0] WhatsApp webhook: no contact found for phone:", cleanPhone)
      return NextResponse.json({ status: "ok", message: "Contact not found" })
    }

    const contact = contacts[0]
    const orgId = contact.organizationId

    // Find active conversation for this contact
    const conversations = await sql`
      SELECT id, status, "sessionExpiresAt"
      FROM "WhatsAppConversation"
      WHERE "contactId" = ${contact.id}
        AND "organizationId" = ${orgId}
        AND status != 'closed'
      ORDER BY "lastMessageAt" DESC
      LIMIT 1
    `

    let conversationId: string

    if (conversations.length === 0) {
      // Create a new conversation for this incoming message
      // Calculate session expiry for new conversation
      const newSessionExpiry = sessionExpiry
        ? new Date(Number(sessionExpiry) * 1000).toISOString()
        : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()

      const newConv = await sql`
        INSERT INTO "WhatsAppConversation" (
          "contactId", "organizationId", status, "lastMessageAt",
          "lastMessagePreview", "unreadCount", "sessionExpiresAt",
          "createdAt", "updatedAt"
        ) VALUES (
          ${contact.id}, ${orgId}, 'open', NOW(),
          ${(messageContent || mediaCaption || 'New message').substring(0, 100)}, 1,
          ${newSessionExpiry},
          NOW(), NOW()
        )
        RETURNING id
      `
      conversationId = newConv[0].id
    } else {
      conversationId = conversations[0].id
    }

    // Determine actual content - use caption for media messages, text for text messages
    const actualContent = messageContent || mediaCaption || ""
    const actualMessageType = (messageType === "image" || messageType === "video" || messageType === "document" || messageType === "audio") ? messageType : "text"

    // Check if this is an echo of a recently sent outbound message (MSG91 sends delivery callbacks
    // that look like inbound messages with the same content we just sent)
    if (actualContent) {
      const trimmedContent = actualContent.trim()
      const recentOutbound = await sql`
        SELECT id FROM "WhatsAppMessage"
        WHERE "conversationId" = ${conversationId}
          AND direction = 'outbound'
          AND LOWER(TRIM(content)) = LOWER(TRIM(${trimmedContent}))
          AND "createdAt" > NOW() - INTERVAL '2 minutes'
        LIMIT 1
      `
      if (recentOutbound.length > 0) {
        console.log("[v0] Outbound echo detected by content match, ignoring:", trimmedContent.substring(0, 50))
        return NextResponse.json({ status: "ok", message: "Outbound echo ignored" })
      }
    }

    // Deduplicate by providerMessageId - MSG91 may send the same callback multiple times
    if (providerMessageId) {
      const existingMessage = await sql`
        SELECT id FROM "WhatsAppMessage"
        WHERE "providerMessageId" = ${providerMessageId}
        LIMIT 1
      `
      if (existingMessage.length > 0) {
        console.log("[v0] Duplicate message detected by providerMessageId, ignoring:", providerMessageId)
        return NextResponse.json({ status: "ok", message: "Duplicate ignored" })
      }
    }

    // Insert the inbound message
    await sql`
      INSERT INTO "WhatsAppMessage" (
        "conversationId", direction, "messageType", content, status,
        "providerMessageId", "mediaUrl", "mediaType", "createdAt", "updatedAt"
      ) VALUES (
        ${conversationId}, 'inbound',
        ${actualMessageType}, ${actualContent}, 'delivered',
        ${providerMessageId}, ${mediaUrl}, ${mediaUrl ? messageType : null},
        NOW(), NOW()
      )
    `

    // Calculate session expiry - use MSG91's conversationExpTimestamp if available, else 24h from now
    const sessionExpiresAt = sessionExpiry
      ? new Date(Number(sessionExpiry) * 1000).toISOString()
      : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()

    // Update conversation: bump lastMessageAt, preview, unreadCount, and extend session
    await sql`
      UPDATE "WhatsAppConversation"
      SET
        "lastMessageAt" = NOW(),
        "lastMessagePreview" = ${actualContent.substring(0, 100) || 'New message'},
        "unreadCount" = "unreadCount" + 1,
        "sessionExpiresAt" = ${sessionExpiresAt},
        status = 'open',
        "updatedAt" = NOW()
      WHERE id = ${conversationId}
    `

    console.log("[v0] WhatsApp webhook: inbound message saved for conversation:", conversationId)
    return NextResponse.json({ status: "ok", message: "Message received" })
  } catch (error) {
    console.error("[v0] WhatsApp webhook error:", error)
    // Always return 200 to prevent MSG91 from retrying
    return NextResponse.json({ status: "ok", error: "Processing failed" })
  }
}
