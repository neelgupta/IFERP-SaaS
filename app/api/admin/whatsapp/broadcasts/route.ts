import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/session"
import { sql } from "@/lib/db"

// GET - Fetch all broadcasts for the organization
export async function GET() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const broadcasts = await sql`
      SELECT b.*, t.name as "resolvedTemplateName",
        (SELECT COUNT(*)::int FROM "WhatsAppBroadcastRecipient" r WHERE r."broadcastId" = b.id AND r.status = 'delivered') as "recipientDelivered",
        (SELECT COUNT(*)::int FROM "WhatsAppBroadcastRecipient" r WHERE r."broadcastId" = b.id AND r.status = 'read') as "recipientRead",
        (SELECT COUNT(*)::int FROM "WhatsAppBroadcastRecipient" r WHERE r."broadcastId" = b.id AND r.status = 'sent') as "recipientSent",
        (SELECT COUNT(*)::int FROM "WhatsAppBroadcastRecipient" r WHERE r."broadcastId" = b.id AND r.status = 'failed') as "recipientFailed"
      FROM "WhatsAppBroadcast" b
      LEFT JOIN "WhatsAppTemplate" t ON b."templateId" = t.id
      WHERE b."organizationId" = ${session.organizationId}
      ORDER BY b."createdAt" DESC
    `

    return NextResponse.json({
      broadcasts: broadcasts.map((b) => {
        const total = b.totalRecipients || 0
        const delivered = (b.recipientDelivered || 0) + (b.recipientRead || 0)
        const deliveryRate = total > 0 ? Math.round((delivered / total) * 100) : 0

        return {
          id: b.id,
          name: b.name,
          templateName: b.resolvedTemplateName || b.templateId,
          status: b.status,
          totalRecipients: b.totalRecipients,
          sentCount: b.sentCount || b.recipientSent || 0,
          deliveredCount: b.recipientDelivered || 0,
          readCount: b.recipientRead || 0,
          failedCount: b.failedCount || b.recipientFailed || 0,
          deliveryRate,
          scheduledAt: b.scheduledAt,
          startedAt: b.startedAt,
          completedAt: b.completedAt,
          createdAt: b.createdAt,
        }
      }),
    })
  } catch (error) {
    console.error("Error fetching broadcasts:", error)
    return NextResponse.json({ error: "Failed to fetch broadcasts" }, { status: 500 })
  }
}

// POST - Create a new broadcast
export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if user has broadcast access
    const users = await sql`
      SELECT "hasBroadcastAccess" FROM "User" WHERE id = ${session.id}
    `
    
    if (!users[0]?.hasBroadcastAccess && session.role !== "ADMIN") {
      return NextResponse.json({ error: "No broadcast access" }, { status: 403 })
    }

    const body = await request.json()
    const { name, templateName, contactGroupId, dataSourceId, customNumbers } = body

    if (!name || !templateName) {
      return NextResponse.json({ error: "Broadcast name and template name are required" }, { status: 400 })
    }

    const isCustomNumbers = dataSourceId === "custom"

    if (!contactGroupId && !dataSourceId) {
      return NextResponse.json({ error: "A contact group or data source is required" }, { status: 400 })
    }

    if (isCustomNumbers && (!Array.isArray(customNumbers) || customNumbers.length === 0)) {
      return NextResponse.json({ error: "Please provide at least one valid phone number" }, { status: 400 })
    }

    // Look up or create the WhatsAppTemplate record for the FK constraint
    let templateId: string
    const existingTemplates = await sql`
      SELECT id FROM "WhatsAppTemplate"
      WHERE name = ${templateName}
      AND "organizationId" = ${session.organizationId}
      LIMIT 1
    `

    if (existingTemplates.length > 0) {
      templateId = existingTemplates[0].id
    } else {
      // Create template record so the FK is satisfied
      const newTemplates = await sql`
        INSERT INTO "WhatsAppTemplate" (
          "organizationId", name, content, "providerTemplateId", "providerStatus"
        ) VALUES (
          ${session.organizationId},
          ${templateName},
          ${templateName},
          ${templateName},
          'approved'
        )
        RETURNING id
      `
      templateId = newTemplates[0].id
    }

    // Get contact count based on source type
    let totalRecipients = 0
    const isManualEntry = dataSourceId === "manual"

    if (isCustomNumbers) {
      totalRecipients = customNumbers.length
    } else if (dataSourceId && !isManualEntry) {
      // Count contacts from synced_contacts with valid phone numbers
      const countResult = await sql`
        SELECT COUNT(*)::int as count FROM synced_contacts
        WHERE "dataSourceId" = ${dataSourceId}
        AND "organizationId" = ${session.organizationId}
        AND phone IS NOT NULL AND TRIM(phone) != ''
      `
      totalRecipients = countResult[0]?.count || 0
    } else if (isManualEntry) {
      // Manual entry: first check synced_contacts with NULL/empty dataSourceId
      const syncedCount = await sql`
        SELECT COUNT(*)::int as count FROM synced_contacts
        WHERE ("dataSourceId" IS NULL OR TRIM("dataSourceId"::text) = '')
        AND "organizationId" = ${session.organizationId}
        AND phone IS NOT NULL AND TRIM(phone) != ''
      `
      totalRecipients = syncedCount[0]?.count || 0

      // If no synced_contacts, fall back to WhatsAppContact table
      if (totalRecipients === 0) {
        const waCount = await sql`
          SELECT COUNT(*)::int as count FROM "WhatsAppContact"
          WHERE "organizationId" = ${session.organizationId}
          AND "realPhoneNumber" IS NOT NULL AND TRIM("realPhoneNumber") != ''
        `
        totalRecipients = waCount[0]?.count || 0
      }
    } else if (contactGroupId) {
      // For newsletter groups, count from the group's contact count
      const groups = await sql`
        SELECT active_count, email_count FROM newsletter_groups 
        WHERE id = ${contactGroupId}
      `
      totalRecipients = Number(groups[0]?.active_count) || Number(groups[0]?.email_count) || 0
    }

    const sourceId = isCustomNumbers ? "custom" : isManualEntry ? "manual" : (contactGroupId || dataSourceId)
    const customNumbersJson = isCustomNumbers ? JSON.stringify(customNumbers) : null

    const broadcasts = await sql`
      INSERT INTO "WhatsAppBroadcast" (
        "organizationId",
        "templateId",
        "createdById",
        "name",
        "contactGroupId",
        "totalRecipients",
        "status",
        "customNumbers"
      ) VALUES (
        ${session.organizationId},
        ${templateId},
        ${session.id},
        ${name},
        ${sourceId},
        ${totalRecipients},
        'draft',
        ${customNumbersJson}::jsonb
      )
      RETURNING *
    `

    return NextResponse.json({
      broadcast: {
        ...broadcasts[0],
        templateName: templateName,
      },
    })
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error)
    console.error("Error creating broadcast:", errMsg, error)
    return NextResponse.json({ error: "Failed to create broadcast", details: errMsg }, { status: 500 })
  }
}
