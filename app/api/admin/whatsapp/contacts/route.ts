import { NextResponse, type NextRequest } from "next/server"
import { getSession } from "@/lib/session"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

// Helper function to mask phone number for display
function maskPhoneForDisplay(phone: string | null): string {
  if (!phone) return ""
  // Remove non-digits except leading +
  const cleaned = phone.replace(/[^\d+]/g, "")
  if (cleaned.length < 6) return "****" + cleaned.slice(-2)
  // Show first 3 and last 4, mask the rest
  const prefix = cleaned.slice(0, 3)
  const suffix = cleaned.slice(-4)
  const masked = "*".repeat(Math.max(0, cleaned.length - 7))
  return `${prefix}${masked}${suffix}`
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = session.organizationId
    const { searchParams } = new URL(request.url)
    
    // Get query parameters
    const search = searchParams.get("search") || ""
    const dataSourceId = searchParams.get("dataSourceId") || "all"
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50", 10)))
    const offset = (page - 1) * limit

    // Build the WHERE clause conditions
    // Only show contacts that have both a phone number AND a country code,
    // since Msg91 requires the full number with country code (e.g. 919876543210)
    const conditions: string[] = [
      `"organizationId" = '${organizationId}'::uuid`,
      `phone IS NOT NULL`,
      `TRIM(phone) != ''`,
      `"countryCode" IS NOT NULL`,
      `TRIM("countryCode") != ''`
    ]
    
    // Add data source filter if specified
    if (dataSourceId && dataSourceId !== "all") {
      if (dataSourceId === "manual") {
        // Filter for contacts without a data source (manually added)
        // Check for both NULL and empty string
        conditions.push(`("dataSourceId" IS NULL OR TRIM("dataSourceId"::text) = '')`)
      } else {
        conditions.push(`"dataSourceId" = '${dataSourceId}'`)
      }
    }
    
    // Add search filter if specified
    if (search.trim()) {
      const searchLower = search.trim().toLowerCase().replace(/'/g, "''") // Escape single quotes
      conditions.push(`(
        LOWER(COALESCE("firstName", '')) LIKE '%${searchLower}%' OR
        LOWER(COALESCE("lastName", '')) LIKE '%${searchLower}%' OR
        LOWER(COALESCE(email, '')) LIKE '%${searchLower}%' OR
        COALESCE(phone, '') LIKE '%${search.trim().replace(/'/g, "''")}%'
      )`)
    }

    const whereClause = conditions.join(" AND ")

    // Get total count for pagination
    const countResult = await sql`
      SELECT COUNT(*)::int as count
      FROM synced_contacts
      WHERE ${sql.unsafe(whereClause)}
    `
    const total = countResult[0]?.count || 0

    // Get paginated contacts
    const rawContacts = await sql`
      SELECT 
        id::text as id,
        COALESCE("firstName", '') || ' ' || COALESCE("lastName", '') as name,
        phone,
        "countryCode",
        email,
        tags,
        "dataSourceId",
        "createdAt"
      FROM synced_contacts
      WHERE ${sql.unsafe(whereClause)}
      ORDER BY "firstName" ASC NULLS LAST, "lastName" ASC NULLS LAST, "createdAt" DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `

    // Transform contacts to mask phone numbers
    const contacts = rawContacts.map((contact: { 
      id: string
      name: string
      phone: string | null
      countryCode: string | null
      email: string | null
      tags: string[] | null
      dataSourceId: string | null
      createdAt: Date 
    }) => ({
      id: contact.id,
      name: contact.name?.trim() || null,
      maskedPhoneNumber: maskPhoneForDisplay(
        `+${contact.countryCode}${contact.phone}`
      ),
      email: contact.email,
      tags: contact.tags || [],
      dataSourceId: contact.dataSourceId,
      createdAt: contact.createdAt
    }))

    // Get available data sources for the dropdown
    const dataSources = await sql`
      SELECT 
        eds.id,
        eds.name,
        COUNT(sc.id)::int as contact_count
      FROM external_data_sources eds
      LEFT JOIN synced_contacts sc ON sc."dataSourceId" = eds.id 
        AND sc.phone IS NOT NULL 
        AND TRIM(sc.phone) != ''
        AND sc."countryCode" IS NOT NULL
        AND TRIM(sc."countryCode") != ''
      WHERE eds."organizationId" = ${organizationId}
        AND eds."isActive" = true
      GROUP BY eds.id, eds.name
      ORDER BY eds.name ASC
    `

    // Count contacts without a data source (manually added)
    // Check for both NULL and empty string since dataSourceId might be either
    const manualCountResult = await sql`
      SELECT COUNT(*)::int as count
      FROM synced_contacts
      WHERE "organizationId" = ${organizationId}
        AND ("dataSourceId" IS NULL OR TRIM("dataSourceId"::text) = '')
        AND phone IS NOT NULL
        AND TRIM(phone) != ''
        AND "countryCode" IS NOT NULL
        AND TRIM("countryCode") != ''
    `
    const manualCount = manualCountResult[0]?.count || 0

    // Build data sources list with Manual Entry if there are any
    const dataSourcesList: { id: string; name: string; contactCount: number }[] = []
    
    // Add Manual Entry first if there are manual contacts
    if (manualCount > 0) {
      dataSourcesList.push({
        id: "manual",
        name: "Manual Entry",
        contactCount: manualCount
      })
    }
    
    // Add external data sources
    dataSources.forEach((ds: { id: string; name: string; contact_count: number }) => {
      dataSourcesList.push({
        id: ds.id,
        name: ds.name,
        contactCount: ds.contact_count
      })
    })

    return NextResponse.json({ 
      contacts,
      total,
      page,
      limit,
      hasMore: offset + contacts.length < total,
      dataSources: dataSourcesList
    })
  } catch (error) {
    console.error("Error fetching WhatsApp contacts:", error)
    return NextResponse.json({ error: "Failed to fetch contacts" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = session.organizationId
    const body = await request.json()
    const { name, phoneNumber, email, tags } = body

    if (!phoneNumber) {
      return NextResponse.json({ error: "Phone number is required" }, { status: 400 })
    }

    // Import the number masking service
    const { maskPhoneNumber, hashPhoneNumber } = await import("@/lib/whatsapp/number-masking")

    const maskedPhoneNumber = maskPhoneNumber(phoneNumber)
    const phoneNumberHash = hashPhoneNumber(phoneNumber, organizationId)

    // Check if contact already exists
    const existing = await sql`
      SELECT id FROM "WhatsAppContact"
      WHERE "organizationId" = ${organizationId}
        AND "phoneNumberHash" = ${phoneNumberHash}
    `

    if (existing.length > 0) {
      return NextResponse.json({ error: "Contact with this phone number already exists" }, { status: 400 })
    }

    // Create the contact
    const newContact = await sql`
      INSERT INTO "WhatsAppContact" (
        "organizationId",
        name,
        "realPhoneNumber",
        "maskedPhoneNumber",
        "phoneNumberHash",
        email,
        tags,
        "isOptedIn",
        "optedInAt"
      ) VALUES (
        ${organizationId},
        ${name || null},
        ${phoneNumber},
        ${maskedPhoneNumber},
        ${phoneNumberHash},
        ${email || null},
        ${JSON.stringify(tags || [])},
        true,
        NOW()
      )
      RETURNING id, name, "maskedPhoneNumber", tags, "isOptedIn", "createdAt"
    `

    return NextResponse.json({ contact: newContact[0] })
  } catch (error) {
    console.error("Error creating WhatsApp contact:", error)
    return NextResponse.json({ error: "Failed to create contact" }, { status: 500 })
  }
}
