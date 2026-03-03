import type { NextRequest } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"

const sql = neon(process.env.DATABASE_URL!)

export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      })
    }

    const organizationId = session.organizationId || tenant?.id
    if (!organizationId) {
      return new Response(JSON.stringify({ error: "Organization not found" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    const body = await request.json()
    const { dataSourceId, rows, chunkNumber, totalChunks, isLastChunk, strictMode = false } = body

    if (!dataSourceId || !rows || !Array.isArray(rows)) {
      return new Response(JSON.stringify({ error: "Missing dataSourceId or rows array" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    let skipped = 0
    let errors = 0
    let updated = 0
    const contactsToInsert: Record<string, unknown>[] = []
    const emailsInChunk = new Set<string>()
    const validationErrors: { row: number; email: string | null; reason: string }[] = []

    // Helper to clean NULL strings
    const cleanValue = (val: unknown): string | null => {
      if (val === null || val === undefined || val === "NULL" || val === "null" || val === "") {
        return null
      }
      return String(val).trim()
    }

    // Process rows from the chunk
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
      const row = rows[rowIndex]
      const globalRowIndex = ((chunkNumber - 1) * 1000) + rowIndex + 2 // +2 for 1-indexed and header row
      
      try {
        // Handle both email_id and email column names
        const email = cleanValue(row.email_id || row.email)?.toLowerCase()
        if (!email) {
          validationErrors.push({ row: globalRowIndex, email: null, reason: "Missing email" })
          skipped++
          continue
        }

        // Skip duplicates within same chunk (keep first occurrence)
        if (emailsInChunk.has(email)) {
          validationErrors.push({ row: globalRowIndex, email, reason: "Duplicate email in same batch" })
          skipped++
          continue
        }
        emailsInChunk.add(email)

        const phone = cleanValue(row.mobile_no || row.phone)?.replace(/\D/g, "")
        const countryCode = cleanValue(row.country_code)

        contactsToInsert.push({
          email,
          firstName: cleanValue(row.first_name),
          lastName: cleanValue(row.last_name),
          phone: phone ? (countryCode ? `${countryCode}${phone}` : phone) : null,
          userId: cleanValue(row.user_id),
          countryCode: countryCode,
          department: cleanValue(row.department),
          country: cleanValue(row.user_country),
          city: cleanValue(row.user_city),
          conference: cleanValue(row.conference),
          conferenceCity: cleanValue(row.conference_city),
          yearsOfExperience: cleanValue(row.years_of_exp || row.years_of_experience),
          paperId: cleanValue(row.paper_id),
          paperTitle: cleanValue(row.paper_title),
          conferenceName: cleanValue(row.conference_name),
          userType: cleanValue(row.user_type),
          planName: cleanValue(row.plan_name),
        })
      } catch (e) {
        console.error("[v0] Row processing error:", e)
        errors++
      }
    }

    // Bulk insert using UNNEST with ON CONFLICT DO NOTHING
    let imported = 0

    if (contactsToInsert.length > 0) {
      const emails: (string | null)[] = []
      const firstNames: (string | null)[] = []
      const lastNames: (string | null)[] = []
      const phones: (string | null)[] = []
      const userIds: (string | null)[] = []
      const countryCodes: (string | null)[] = []
      const departments: (string | null)[] = []
      const countries: (string | null)[] = []
      const cities: (string | null)[] = []
      const conferences: (string | null)[] = []
      const conferenceCities: (string | null)[] = []
      const yearsOfExps: (string | null)[] = []
      const paperIds: (string | null)[] = []
      const paperTitles: (string | null)[] = []
      const conferenceNames: (string | null)[] = []
      const userTypes: (string | null)[] = []
      const planNames: (string | null)[] = []

      for (const c of contactsToInsert) {
        emails.push(c.email as string | null)
        firstNames.push(c.firstName as string | null)
        lastNames.push(c.lastName as string | null)
        phones.push(c.phone as string | null)
        userIds.push(c.userId as string | null)
        countryCodes.push(c.countryCode as string | null)
        departments.push(c.department as string | null)
        countries.push(c.country as string | null)
        cities.push(c.city as string | null)
        conferences.push(c.conference as string | null)
        conferenceCities.push(c.conferenceCity as string | null)
        yearsOfExps.push(c.yearsOfExperience as string | null)
        paperIds.push(c.paperId as string | null)
        paperTitles.push(c.paperTitle as string | null)
        conferenceNames.push(c.conferenceName as string | null)
        userTypes.push(c.userType as string | null)
        planNames.push(c.planName as string | null)
      }

      try {
        const result = await sql`
          WITH inserted AS (
            INSERT INTO synced_contacts (
              id, "organizationId", "dataSourceId", email, "firstName", "lastName", 
              phone, "userId", "countryCode", department, country, city,
              conference, "conferenceCity", "yearsOfExperience", "paperId",
              "paperTitle", "conferenceName", "userType", plan_name,
              status, "lastSyncedAt", "createdAt", "updatedAt"
            )
            SELECT 
              gen_random_uuid(),
              ${organizationId}::uuid,
              ${dataSourceId},
              email,
              "firstName",
              "lastName",
              phone,
              "userId",
              "countryCode",
              department,
              country,
              city,
              conference,
              "conferenceCity",
              "yearsOfExperience",
              "paperId",
              "paperTitle",
              "conferenceName",
              "userType",
              plan_name,
              'active',
              NOW(),
              NOW(),
              NOW()
            FROM UNNEST(
              ${emails}::text[],
              ${firstNames}::text[],
              ${lastNames}::text[],
              ${phones}::text[],
              ${userIds}::text[],
              ${countryCodes}::text[],
              ${departments}::text[],
              ${countries}::text[],
              ${cities}::text[],
              ${conferences}::text[],
              ${conferenceCities}::text[],
              ${yearsOfExps}::text[],
              ${paperIds}::text[],
              ${paperTitles}::text[],
              ${conferenceNames}::text[],
              ${userTypes}::text[],
              ${planNames}::text[]
            ) AS t(
              email, "firstName", "lastName", phone, "userId", "countryCode",
              department, country, city, conference, "conferenceCity",
              "yearsOfExperience", "paperId", "paperTitle", "conferenceName", "userType", plan_name
            )
            WHERE email IS NOT NULL AND email != ''
            ON CONFLICT (email, "organizationId") DO UPDATE SET
              "firstName" = COALESCE(EXCLUDED."firstName", synced_contacts."firstName"),
              "lastName" = COALESCE(EXCLUDED."lastName", synced_contacts."lastName"),
              phone = COALESCE(EXCLUDED.phone, synced_contacts.phone),
              "userId" = COALESCE(EXCLUDED."userId", synced_contacts."userId"),
              "countryCode" = COALESCE(EXCLUDED."countryCode", synced_contacts."countryCode"),
              department = COALESCE(EXCLUDED.department, synced_contacts.department),
              country = COALESCE(EXCLUDED.country, synced_contacts.country),
              city = COALESCE(EXCLUDED.city, synced_contacts.city),
              conference = COALESCE(EXCLUDED.conference, synced_contacts.conference),
              "conferenceCity" = COALESCE(EXCLUDED."conferenceCity", synced_contacts."conferenceCity"),
              "yearsOfExperience" = COALESCE(EXCLUDED."yearsOfExperience", synced_contacts."yearsOfExperience"),
              "paperId" = COALESCE(EXCLUDED."paperId", synced_contacts."paperId"),
              "paperTitle" = COALESCE(EXCLUDED."paperTitle", synced_contacts."paperTitle"),
              "conferenceName" = COALESCE(EXCLUDED."conferenceName", synced_contacts."conferenceName"),
              "userType" = COALESCE(EXCLUDED."userType", synced_contacts."userType"),
              plan_name = COALESCE(EXCLUDED.plan_name, synced_contacts.plan_name),
              "lastSyncedAt" = NOW(),
              "updatedAt" = NOW()
            RETURNING id, (xmax = 0) AS was_inserted
          )
          SELECT 
            COUNT(*) FILTER (WHERE was_inserted = true) as inserted_count,
            COUNT(*) FILTER (WHERE was_inserted = false) as updated_count
          FROM inserted
        `

        imported = Number.parseInt(result[0]?.inserted_count || "0", 10)
        updated = Number.parseInt(result[0]?.updated_count || "0", 10)
      } catch (e) {
        console.error("[v0] Batch insert error:", e)
        errors += contactsToInsert.length
      }
    }

    // Update data source record count only on last chunk
    if (isLastChunk) {
      await sql`
        UPDATE external_data_sources 
        SET "recordCount" = (
          SELECT COUNT(*) FROM synced_contacts 
          WHERE "dataSourceId" = ${dataSourceId}
        ),
        "lastSyncAt" = NOW()
        WHERE id = ${dataSourceId}
      `
      console.log(`[v0] Import complete. Updated record count for data source ${dataSourceId}`)
    }

    // In strict mode, fail if there are any validation errors
    if (strictMode && validationErrors.length > 0) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Validation errors in strict mode",
          validationErrors: validationErrors.slice(0, 100), // Limit to first 100 errors
          totalErrors: validationErrors.length,
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      )
    }

    return new Response(
      JSON.stringify({
        success: true,
        chunkNumber,
        imported,
        updated,
        skipped,
        errors,
        validationErrors: validationErrors.slice(0, 20), // Return first 20 validation errors for review
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    )
  } catch (error) {
    console.error("[v0] CSV import error:", error)
    return new Response(
      JSON.stringify({
        error: "Failed to import CSV",
        details: error instanceof Error ? error.message : String(error),
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    )
  }
}
