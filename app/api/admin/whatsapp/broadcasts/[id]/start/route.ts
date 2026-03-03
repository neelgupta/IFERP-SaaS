import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/session"
import { sql } from "@/lib/db"
import { getWhatsAppProvider } from "@/lib/whatsapp/provider-factory"

// POST - Start or resume a broadcast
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

    // Check if user has broadcast access
    const users = await sql`
      SELECT "hasBroadcastAccess" FROM "User" WHERE id = ${session.id}
    `
    
    if (!users[0]?.hasBroadcastAccess && session.role !== "ADMIN") {
      return NextResponse.json({ error: "No broadcast access" }, { status: 403 })
    }

    // Get the broadcast
    const broadcasts = await sql`
      SELECT * FROM "WhatsAppBroadcast"
      WHERE id = ${id} AND "organizationId" = ${session.organizationId}
    `

    if (broadcasts.length === 0) {
      return NextResponse.json({ error: "Broadcast not found" }, { status: 404 })
    }

    const broadcast = broadcasts[0]

    if (broadcast.status !== "draft" && broadcast.status !== "paused") {
      return NextResponse.json({ error: "Broadcast can only be started from draft or paused state" }, { status: 400 })
    }

    // Get WhatsApp config
    const configs = await sql`
      SELECT * FROM "WhatsAppConfig" 
      WHERE "organizationId" = ${session.organizationId} AND "isActive" = true
    `
    if (configs.length === 0) {
      return NextResponse.json({ error: "WhatsApp not configured" }, { status: 400 })
    }

    const config = configs[0]
    const provider = getWhatsAppProvider(config)

    // Resolve actual template name from WhatsAppTemplate table
    // templateId is a FK UUID, not the actual MSG91 template name
    const templates = await sql`
      SELECT name FROM "WhatsAppTemplate" WHERE id = ${broadcast.templateId} LIMIT 1
    `
    const templateName = templates.length > 0 ? templates[0].name : broadcast.templateId

    // Update status to sending
    await sql`
      UPDATE "WhatsAppBroadcast"
      SET 
        status = 'sending',
        "startedAt" = COALESCE("startedAt", NOW()),
        "updatedAt" = NOW()
      WHERE id = ${id}
    `

    // Get contacts based on contactGroupId (which is a dataSourceId)
    const sourceId = broadcast.contactGroupId
    let contacts: any[] = []

    // Handle custom numbers (stored in JSONB column)
    if (sourceId === "custom" && broadcast.customNumbers) {
      const customList = typeof broadcast.customNumbers === "string"
        ? JSON.parse(broadcast.customNumbers)
        : broadcast.customNumbers

      contacts = customList.map((c: { name: string; phone: string }) => ({
        id: c.phone,
        name: c.name || "User",
        phone: c.phone,
        countryCode: null,
      }))
    } else if (sourceId) {
      // Try data source first
      contacts = await sql`
        SELECT 
          id::text as id,
          COALESCE("firstName", '') || ' ' || COALESCE("lastName", '') as name,
          phone,
          "countryCode"
        FROM synced_contacts
        WHERE "dataSourceId" = ${sourceId}
          AND "organizationId" = ${session.organizationId}
          AND phone IS NOT NULL AND TRIM(phone) != ''
        LIMIT 1000
      `

      // If no contacts from data source, try manual contacts (no dataSourceId)
      if (contacts.length === 0 && sourceId === "manual") {
        contacts = await sql`
          SELECT 
            id::text as id,
            COALESCE("firstName", '') || ' ' || COALESCE("lastName", '') as name,
            phone,
            "countryCode"
          FROM synced_contacts
          WHERE ("dataSourceId" IS NULL OR TRIM("dataSourceId"::text) = '')
            AND "organizationId" = ${session.organizationId}
            AND phone IS NOT NULL AND TRIM(phone) != ''
          LIMIT 1000
        `
      }

      // If still no contacts, fall back to WhatsAppContact table
      if (contacts.length === 0 && sourceId === "manual") {
        contacts = await sql`
          SELECT 
            id::text as id,
            name,
            "realPhoneNumber" as phone,
            NULL as "countryCode"
          FROM "WhatsAppContact"
          WHERE "organizationId" = ${session.organizationId}
            AND "realPhoneNumber" IS NOT NULL AND TRIM("realPhoneNumber") != ''
          LIMIT 1000
        `
      }
    }

    if (contacts.length === 0) {
      await sql`
        UPDATE "WhatsAppBroadcast"
        SET status = 'completed', "completedAt" = NOW(), "updatedAt" = NOW()
        WHERE id = ${id}
      `
      return NextResponse.json({ error: "No contacts found for this broadcast" }, { status: 400 })
    }

    // Send messages to each contact
    let sentCount = broadcast.sentCount || 0
    let failedCount = broadcast.failedCount || 0

    for (const contact of contacts) {
      try {
        const rawPhone = contact.countryCode 
          ? `${contact.countryCode}${contact.phone}` 
          : contact.phone
        // Ensure phone starts with + for MSG91
        const phoneNumber = rawPhone.startsWith("+") ? rawPhone : `+${rawPhone.replace(/[^0-9]/g, "")}`
        const contactName = (contact.name || "").trim() || "User"

        const result = await provider.sendTemplateMessage({
          to: phoneNumber,
          templateId: templateName,
          templateVariables: { "1": contactName },
        })

        if (result.success) {
          sentCount++
          // Record successful recipient
          await sql`
            INSERT INTO "WhatsAppBroadcastRecipient" (
              "broadcastId", "contactId", "providerMessageId", status, phone, name, "sentAt"
            ) VALUES (
              ${id}, ${contact.id}, ${result.messageId || null}, 'sent',
              ${phoneNumber}, ${contactName}, NOW()
            )
          `
        } else {
          failedCount++
          const errMsg = typeof result.error === "string" ? result.error : JSON.stringify(result.error)
          // Record failed recipient
          await sql`
            INSERT INTO "WhatsAppBroadcastRecipient" (
              "broadcastId", "contactId", status, phone, name, "errorMessage", "sentAt"
            ) VALUES (
              ${id}, ${contact.id}, 'failed',
              ${phoneNumber}, ${contactName}, ${errMsg}, NOW()
            )
          `
          console.error(`[v0] Broadcast ${id}: Failed to send to ${contact.id}:`, result.error)
        }

        // Update progress every 10 messages
        if ((sentCount + failedCount) % 10 === 0) {
          await sql`
            UPDATE "WhatsAppBroadcast"
            SET "sentCount" = ${sentCount}, "failedCount" = ${failedCount}, "updatedAt" = NOW()
            WHERE id = ${id}
          `
        }

        // Small delay to avoid rate limiting (100ms between messages)
        await new Promise(resolve => setTimeout(resolve, 100))
      } catch (err) {
        failedCount++
        const errMsg = err instanceof Error ? err.message : String(err)
        // Record errored recipient
        await sql`
          INSERT INTO "WhatsAppBroadcastRecipient" (
            "broadcastId", "contactId", status, phone, name, "errorMessage", "sentAt"
          ) VALUES (
            ${id}, ${contact.id || 'unknown'}, 'failed',
            ${contact.phone || 'unknown'}, ${(contact.name || '').trim() || 'User'}, ${errMsg}, NOW()
          )
        `.catch(() => {}) // Don't let logging failure stop the broadcast
        console.error(`[v0] Broadcast ${id}: Error sending to ${contact.id}:`, err)
      }
    }

    // Final update
    await sql`
      UPDATE "WhatsAppBroadcast"
      SET 
        status = 'completed',
        "sentCount" = ${sentCount},
        "failedCount" = ${failedCount},
        "completedAt" = NOW(),
        "updatedAt" = NOW()
      WHERE id = ${id}
    `

    return NextResponse.json({ 
      success: true, 
      broadcast: {
        id,
        status: "completed",
        sentCount,
        failedCount,
        totalRecipients: contacts.length,
      }
    })
  } catch (error) {
    console.error("Error starting broadcast:", error)
    // Mark as failed on error
    const { id } = await params
    await sql`
      UPDATE "WhatsAppBroadcast"
      SET status = 'paused', "updatedAt" = NOW()
      WHERE id = ${id}
    `.catch(() => {})
    return NextResponse.json({ error: "Failed to start broadcast" }, { status: 500 })
  }
}
