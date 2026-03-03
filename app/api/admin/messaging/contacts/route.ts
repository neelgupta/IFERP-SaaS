import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { checkRateLimit, getRateLimitKey, getClientIp, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit"

const sql = neon(process.env.DATABASE_URL!)

const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true"

export async function GET(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers)
    const rateLimitKey = getRateLimitKey("contactSearch", clientIp)
    const rateLimitResult = checkRateLimit(rateLimitKey, RATE_LIMIT_CONFIGS.contactSearch)

    if (!rateLimitResult.success) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later.", retryAfter: rateLimitResult.retryAfter },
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

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search") || ""
    const source = searchParams.get("source") || "all"
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "10")

    let sessionData
    try {
      sessionData = await getSessionAndTenant(request)
    } catch (error) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = sessionData.organizationId

    if (!organizationId) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 })
    }

    const offset = (page - 1) * limit

    // This allows searching "johnson thomas" to find contacts where firstName=Johnson AND lastName=Thomas
    const searchWords = search
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 0)

    // Build search condition - each word must match either firstName, lastName, email, company, or customFields
    let searchCondition = sql``
    if (searchWords.length > 0) {
      // For multi-word search, all words must match somewhere in the record
      // We create a condition where firstName+lastName concatenated contains all words
      searchCondition = sql`AND (
        ${
          searchWords.length === 1
            ? sql`(
              LOWER(email) LIKE LOWER(${"%" + searchWords[0] + "%"}) OR
              LOWER("firstName") LIKE LOWER(${"%" + searchWords[0] + "%"}) OR
              LOWER("lastName") LIKE LOWER(${"%" + searchWords[0] + "%"}) OR
              LOWER(company) LIKE LOWER(${"%" + searchWords[0] + "%"}) OR
              LOWER("customFields"::text) LIKE LOWER(${"%" + searchWords[0] + "%"})
            )`
            : sql`(
              LOWER(CONCAT("firstName", ' ', "lastName")) LIKE LOWER(${"%" + search + "%"}) OR
              LOWER(CONCAT("lastName", ' ', "firstName")) LIKE LOWER(${"%" + search + "%"}) OR
              LOWER(email) LIKE LOWER(${"%" + search + "%"}) OR
              LOWER(company) LIKE LOWER(${"%" + search + "%"}) OR
              LOWER("customFields"::text) LIKE LOWER(${"%" + search + "%"})
            )`
        }
      )`
    }

    // Get contacts with pagination
    const contacts = await sql`
      SELECT 
        id,
        email,
        "firstName",
        "lastName",
        phone,
        "countryCode",
        company,
        "jobTitle",
        tags,
        segments,
        "customFields",
        status,
        "dataSourceId",
        "lastSyncedAt",
        "createdAt"
      FROM synced_contacts
      WHERE "organizationId" = ${organizationId}
      ${searchCondition}
      ${source !== "all" ? sql`AND "dataSourceId" = ${source}` : sql``}
      ORDER BY "createdAt" DESC
      LIMIT ${limit} OFFSET ${offset}
    `

    // Get total count
    const countResult = await sql`
      SELECT COUNT(*) as total
      FROM synced_contacts
      WHERE "organizationId" = ${organizationId}
      ${searchCondition}
      ${source !== "all" ? sql`AND "dataSourceId" = ${source}` : sql``}
    `

    const total = Number(countResult[0]?.total || 0)

    // Get stats by data source
    const statsResult = await sql`
      SELECT 
        "dataSourceId",
        COUNT(*) as count
      FROM synced_contacts
      WHERE "organizationId" = ${organizationId}
      GROUP BY "dataSourceId"
    `

    // Get data source names
    const dataSourceIds = statsResult.map((s: any) => s.dataSourceId).filter(Boolean)
    let dataSourceNames: Record<string, string> = {}

    if (dataSourceIds.length > 0) {
      const sources = await sql`
        SELECT id, name FROM external_data_sources 
        WHERE id = ANY(${dataSourceIds})
      `
      dataSourceNames = Object.fromEntries(sources.map((s: any) => [s.id, s.name]))
    }

    const stats = {
      total,
      salesforce: 0,
      hubspot: 0,
      customApi: total,
      bySource: statsResult.map((s: any) => ({
        sourceId: s.dataSourceId || "manual",
        sourceName: s.dataSourceId ? (dataSourceNames[s.dataSourceId] || "Manual Entry") : "Manual Entry",
        count: Number(s.count),
      })),
      sources: statsResult.length,
    }

    const formattedContacts = contacts.map((c: any) => {
      const customFields = c.customFields || {}

      return {
        id: c.id,
        // IFERP-specific fields (extracted from customFields)
        firstname: customFields.first_name || c.firstName || "",
        lastname: customFields.last_name || c.lastName || "",
        userid: customFields.user_id?.toString() || "",
        emailid: customFields.email_id || c.email || "",
        department: customFields.department || c.company || "",
        usercountry: customFields.user_country || "",
        usercity: customFields.user_city || "",
        usertype: customFields.user_type || c.jobTitle || "",
        conferencecountry: customFields.conference_country || "",
        conferencecity: customFields.conference_city || "",
        yearsofexperience: customFields.years_of_experience || "",
        paperid: customFields.paper_id || "",
        papertitle: customFields.paper_title || "",
        conferencename: customFields.conference_name || "",
        // Legacy fields for backwards compatibility
        name: [c.firstName, c.lastName].filter(Boolean).join(" ") || c.email,
        email: c.email,
        phone: c.phone,
        countryCode: c.countryCode,
        company: c.company,
        jobTitle: c.jobTitle,
        source: c.dataSourceId ? (dataSourceNames[c.dataSourceId] || "External API") : "Manual Entry",
        tags: c.tags || [],
        segments: c.segments || [],
        customFields: customFields,
        lastSynced: c.lastSyncedAt,
        status: c.status || "active",
      }
    })

    return NextResponse.json({
      contacts: formattedContacts,
      stats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("Contacts API error:", error)
    return NextResponse.json({ error: "Failed to fetch contacts" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    let sessionData
    try {
      sessionData = await getSessionAndTenant(request)
    } catch (error) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!sessionData?.organizationId) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 })
    }

    // Trigger sync logic here
    return NextResponse.json({
      success: true,
      message: "Sync initiated",
    })
  } catch (error) {
    console.error("Sync error:", error)
    return NextResponse.json({ error: "Failed to sync contacts" }, { status: 500 })
  }
}
