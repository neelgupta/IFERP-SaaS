import { neon } from "@neondatabase/serverless"
import crypto from "crypto"
import { getAdapter, getDefaultMapping } from "./adapter-factory"
import type { AdapterConfig } from "./adapters/base-adapter"

const sql = neon(process.env.DATABASE_URL!)

export type SourceType =
  | "MANUAL"
  | "CONFERENCE"
  | "REST_API"
  | "DATABASE"
  | "CSV"
  | "WEBHOOK"
  | "INTERNAL"
  | "SALESFORCE"
  | "HUBSPOT"
  | "MAILCHIMP"

export interface Contact {
  email: string
  name?: string
  first_name?: string
  last_name?: string
  firstName?: string
  lastName?: string
  phone?: string
  company?: string
  job_title?: string
  jobTitle?: string
  department?: string
  address_line1?: string
  address_line2?: string
  city?: string
  state?: string
  country?: string
  postal_code?: string
  custom_fields?: Record<string, any>
  customFields?: Record<string, any>
  tags?: string[]
  external_id?: string
  conference_city?: string
  conference_country?: string
  conference_name?: string
  country_code?: string
  mobile_no?: string
  paper_id?: string
  paper_title?: string
  user_city?: string
  user_country?: string
  user_id?: string
  user_type?: string
  years_of_experience?: string
}

export interface SyncResult {
  success: boolean
  recordsAdded: number
  recordsUpdated: number
  recordsSkipped: number
  recordsFailed: number
  errors: Array<{ record: any; error: string }>
  duration: number
}

export interface FieldMapping {
  email: string
  name?: string
  first_name?: string
  last_name?: string
  phone?: string
  company?: string
  job_title?: string
  department?: string
  city?: string
  state?: string
  country?: string
  postal_code?: string
  external_id?: string
  conference_city?: string
  conference_country?: string
  conference_name?: string
  country_code?: string
  mobile_no?: string
  paper_id?: string
  paper_title?: string
  user_city?: string
  user_country?: string
  user_id?: string
  user_type?: string
  years_of_experience?: string
  [key: string]: string | undefined
}

function generateContactHash(contact: Contact): string {
  const data = JSON.stringify({
    email: contact.email?.toLowerCase(),
    name: contact.name,
    first_name: contact.first_name || contact.firstName,
    last_name: contact.last_name || contact.lastName,
    phone: contact.phone || contact.mobile_no,
    company: contact.company,
    job_title: contact.job_title || contact.jobTitle,
    department: contact.department,
    city: contact.city || contact.user_city,
    country: contact.country || contact.user_country,
    conference_city: contact.conference_city,
    conference_country: contact.conference_country,
    conference_name: contact.conference_name,
    country_code: contact.country_code,
    paper_id: contact.paper_id,
    paper_title: contact.paper_title,
    user_id: contact.user_id,
    user_type: contact.user_type,
    years_of_experience: contact.years_of_experience,
  })
  return crypto.createHash("sha256").update(data).digest("hex")
}

// Map external record to contact format
export function mapRecordToContact(record: any, mapping: FieldMapping): Contact {
  const getValue = (path: string | undefined): any => {
    if (!path) return undefined
    return path.split(".").reduce((obj, key) => obj?.[key], record)
  }

  const contact: Contact = {
    email: getValue(mapping.email)?.toLowerCase()?.trim() || "",
    name: getValue(mapping.name),
    first_name: getValue(mapping.first_name),
    last_name: getValue(mapping.last_name),
    phone: getValue(mapping.phone),
    company: getValue(mapping.company),
    job_title: getValue(mapping.job_title),
    department: getValue(mapping.department),
    city: getValue(mapping.city),
    state: getValue(mapping.state),
    country: getValue(mapping.country),
    postal_code: getValue(mapping.postal_code),
    external_id: getValue(mapping.external_id),
    conference_city: getValue(mapping.conference_city),
    conference_country: getValue(mapping.conference_country),
    conference_name: getValue(mapping.conference_name),
    country_code: getValue(mapping.country_code),
    mobile_no: getValue(mapping.mobile_no),
    paper_id: getValue(mapping.paper_id),
    paper_title: getValue(mapping.paper_title),
    user_city: getValue(mapping.user_city),
    user_country: getValue(mapping.user_country),
    user_id: getValue(mapping.user_id),
    user_type: getValue(mapping.user_type),
    years_of_experience: getValue(mapping.years_of_experience),
    custom_fields: {},
    customFields: {},
  }

  // Map any additional custom fields
  for (const [key, path] of Object.entries(mapping)) {
    if (
      ![
        "email",
        "name",
        "first_name",
        "last_name",
        "phone",
        "company",
        "job_title",
        "department",
        "city",
        "state",
        "country",
        "postal_code",
        "external_id",
        "conference_city",
        "conference_country",
        "conference_name",
        "country_code",
        "mobile_no",
        "paper_id",
        "paper_title",
        "user_city",
        "user_country",
        "user_id",
        "user_type",
        "years_of_experience",
      ].includes(key) &&
      path
    ) {
      contact.custom_fields![key] = getValue(path)
      contact.customFields![key] = getValue(path)
    }
  }

  return contact
}

// Validate email format
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export async function syncContacts(
  organizationId: string,
  sourceId: string,
  sourceType: SourceType,
  contacts: Contact[],
): Promise<SyncResult> {
  const startTime = Date.now()

  const result: SyncResult = {
    success: false,
    recordsAdded: 0,
    recordsUpdated: 0,
    recordsSkipped: 0,
    recordsFailed: 0,
    errors: [],
    duration: 0,
  }

  if (contacts.length === 0) {
    result.success = true
    result.duration = Date.now() - startTime
    return result
  }

  // Process in batches of 100 for better performance
  const BATCH_SIZE = 100

  for (let i = 0; i < contacts.length; i += BATCH_SIZE) {
    const batch = contacts.slice(i, i + BATCH_SIZE)

    for (const contact of batch) {
      try {
        // Validate email
        if (!contact.email || !isValidEmail(contact.email)) {
          if (!contact.mobile_no) {
            result.recordsSkipped++
            continue
          }
        }

        const email = contact.email?.toLowerCase() || ""
        const firstName = contact.firstName || contact.first_name || contact.name?.split(" ")[0] || null
        const lastName = contact.lastName || contact.last_name || contact.name?.split(" ").slice(1).join(" ") || null
        const jobTitle = contact.jobTitle || contact.job_title || contact.user_type || null
        const company = contact.company || contact.department || null
        const phone = contact.phone || contact.mobile_no || null
        const city = contact.city || contact.user_city || null
        const country = contact.country || contact.user_country || null
        const department = contact.department || null
        const countryCode = contact.country_code || null
        const conferenceCity = contact.conference_city || null
        const conferenceName = contact.conference_name || null
        const paperId = contact.paper_id || null
        const paperTitle = contact.paper_title || null
        const userId = contact.user_id || contact.external_id || null
        const userType = contact.user_type || null
        const yearsOfExperience = contact.years_of_experience || null

        const customFieldsJson = JSON.stringify(contact.customFields || contact.custom_fields || {})

        const upsertResult = await sql`
          INSERT INTO synced_contacts (
            id,
            "organizationId",
            "dataSourceId",
            email,
            "firstName",
            "lastName",
            phone,
            company,
            "jobTitle",
            department,
            city,
            country,
            "countryCode",
            "conferenceCity",
            "conferenceName",
            "paperId",
            "paperTitle",
            "userId",
            "userType",
            "yearsOfExperience",
            "customFields",
            status,
            "lastSyncedAt",
            "createdAt",
            "updatedAt"
          ) VALUES (
            gen_random_uuid(),
            ${organizationId}::uuid,
            ${sourceId},
            ${email},
            ${firstName},
            ${lastName},
            ${phone},
            ${company},
            ${jobTitle},
            ${department},
            ${city},
            ${country},
            ${countryCode},
            ${conferenceCity},
            ${conferenceName},
            ${paperId},
            ${paperTitle},
            ${userId},
            ${userType},
            ${yearsOfExperience},
            ${customFieldsJson}::jsonb,
            'active',
            NOW(),
            NOW(),
            NOW()
          )
          ON CONFLICT ("organizationId", email) DO UPDATE SET
            "dataSourceId" = EXCLUDED."dataSourceId",
            "firstName" = COALESCE(EXCLUDED."firstName", synced_contacts."firstName"),
            "lastName" = COALESCE(EXCLUDED."lastName", synced_contacts."lastName"),
            phone = COALESCE(EXCLUDED.phone, synced_contacts.phone),
            company = COALESCE(EXCLUDED.company, synced_contacts.company),
            "jobTitle" = COALESCE(EXCLUDED."jobTitle", synced_contacts."jobTitle"),
            department = COALESCE(EXCLUDED.department, synced_contacts.department),
            city = COALESCE(EXCLUDED.city, synced_contacts.city),
            country = COALESCE(EXCLUDED.country, synced_contacts.country),
            "countryCode" = COALESCE(EXCLUDED."countryCode", synced_contacts."countryCode"),
            "conferenceCity" = COALESCE(EXCLUDED."conferenceCity", synced_contacts."conferenceCity"),
            "conferenceName" = COALESCE(EXCLUDED."conferenceName", synced_contacts."conferenceName"),
            "paperId" = COALESCE(EXCLUDED."paperId", synced_contacts."paperId"),
            "paperTitle" = COALESCE(EXCLUDED."paperTitle", synced_contacts."paperTitle"),
            "userId" = COALESCE(EXCLUDED."userId", synced_contacts."userId"),
            "userType" = COALESCE(EXCLUDED."userType", synced_contacts."userType"),
            "yearsOfExperience" = COALESCE(EXCLUDED."yearsOfExperience", synced_contacts."yearsOfExperience"),
            "customFields" = EXCLUDED."customFields",
            "lastSyncedAt" = NOW(),
            "updatedAt" = NOW()
          RETURNING (xmax = 0) AS inserted
        `

        // xmax = 0 means it was an INSERT, otherwise it was an UPDATE
        if (upsertResult[0]?.inserted) {
          result.recordsAdded++
        } else {
          result.recordsUpdated++
        }
      } catch (err: any) {
        result.recordsFailed++
        result.errors.push({ record: contact, error: err.message })
      }
    }
  }

  result.success = result.recordsFailed === 0 || result.recordsAdded + result.recordsUpdated > 0
  result.duration = Date.now() - startTime
  return result
}

// Fetch contacts from REST API
export async function fetchFromRestApi(config: {
  apiUrl: string
  apiKey?: string
  headers?: Record<string, string>
  method?: "GET" | "POST"
  body?: any
  queryParams?: Record<string, string>
  dataPath?: string
}): Promise<any[]> {
  const url = new URL(config.apiUrl)

  if (config.queryParams) {
    Object.entries(config.queryParams).forEach(([key, value]) => {
      url.searchParams.set(key, value)
    })
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...config.headers,
  }

  if (config.apiKey) {
    headers["Authorization"] = `Bearer ${config.apiKey}`
  }

  const response = await fetch(url.toString(), {
    method: config.method || "GET",
    headers,
    body: config.method === "POST" && config.body ? JSON.stringify(config.body) : undefined,
  })

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status} ${response.statusText}`)
  }

  const data = await response.json()

  // Extract data from nested path if specified
  if (config.dataPath) {
    const pathParts = config.dataPath.split(".")
    let result = data
    for (const part of pathParts) {
      result = result?.[part]
    }
    return Array.isArray(result) ? result : []
  }

  return Array.isArray(data) ? data : data.data || data.results || data.items || data.contacts || []
}

// Parse CSV data
export async function parseCSV(config: {
  csvUrl?: string
  csvData?: string
  delimiter?: string
}): Promise<any[]> {
  let text: string

  if (config.csvUrl) {
    const response = await fetch(config.csvUrl)
    if (!response.ok) {
      throw new Error(`Failed to fetch CSV: ${response.status}`)
    }
    text = await response.text()
  } else if (config.csvData) {
    text = config.csvData
  } else {
    throw new Error("Either csvUrl or csvData must be provided")
  }

  const delimiter = config.delimiter || ","
  const lines = text.split("\n").filter((line) => line.trim())

  if (lines.length < 2) return []

  const headers = parseCSVLine(lines[0], delimiter)
  const records: any[] = []

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i], delimiter)
    const record: Record<string, string> = {}
    headers.forEach((header, idx) => {
      record[header] = values[idx] || ""
    })
    records.push(record)
  }

  return records
}

function parseCSVLine(line: string, delimiter: string): string[] {
  const values: string[] = []
  let current = ""
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]

    if (char === '"') {
      inQuotes = !inQuotes
    } else if (char === delimiter && !inQuotes) {
      values.push(current.trim())
      current = ""
    } else {
      current += char
    }
  }

  values.push(current.trim())
  return values
}

// Full sync for a data source
export async function runFullSync(
  sourceId: string,
  organizationId: string,
  sourceType: SourceType,
  connectionConfig: any,
  fieldMappings: FieldMapping,
): Promise<SyncResult> {
  let records: any[] = []

  const adapter = getAdapter(sourceType)

  if (adapter) {
    const adapterConfig: AdapterConfig = {
      ...connectionConfig,
      accessToken: connectionConfig.accessToken || connectionConfig.apiKey,
      instanceUrl: connectionConfig.instanceUrl || connectionConfig.apiUrl,
    }

    const mapping = fieldMappings?.email ? fieldMappings : getDefaultMapping(sourceType)
    const allContacts: Contact[] = []
    let cursor: string | undefined
    let hasMore = true

    while (hasMore) {
      const result = await adapter.fetchContacts(adapterConfig, mapping, cursor)

      if (!result.success) {
        return {
          success: false,
          recordsAdded: 0,
          recordsUpdated: 0,
          recordsSkipped: 0,
          recordsFailed: 0,
          errors: [{ record: null, error: result.error || "Adapter fetch failed" }],
          duration: 0,
        }
      }

      allContacts.push(...result.contacts)
      cursor = result.cursor
      hasMore = result.hasMore

      if (allContacts.length > 100000) {
        console.warn("[Sync] Reached 100k contact limit, stopping pagination")
        break
      }
    }

    return await syncContacts(organizationId, sourceId, sourceType, allContacts)
  }

  switch (sourceType) {
    case "REST_API":
      records = await fetchFromRestApi({
        apiUrl: connectionConfig.apiUrl,
        apiKey: connectionConfig.apiKey,
        headers: connectionConfig.headers,
        method: connectionConfig.method,
        queryParams: connectionConfig.queryParams,
        dataPath: connectionConfig.dataPath,
      })
      break

    case "CSV":
      records = await parseCSV({
        csvUrl: connectionConfig.csvUrl,
        delimiter: connectionConfig.delimiter,
      })
      break

    case "WEBHOOK":
      return {
        success: true,
        recordsAdded: 0,
        recordsUpdated: 0,
        recordsSkipped: 0,
        recordsFailed: 0,
        errors: [],
        duration: 0,
      }

    case "INTERNAL":
    case "CONFERENCE":
      return await syncInternalSource(sourceId, organizationId, connectionConfig)

    default:
      throw new Error(`Unsupported source type: ${sourceType}`)
  }

  const contacts = records.map((record) => mapRecordToContact(record, fieldMappings))

  return await syncContacts(organizationId, sourceId, sourceType, contacts)
}

async function syncInternalSource(sourceId: string, organizationId: string, config: any): Promise<SyncResult> {
  const startTime = Date.now()

  const result: SyncResult = {
    success: false,
    recordsAdded: 0,
    recordsUpdated: 0,
    recordsSkipped: 0,
    recordsFailed: 0,
    errors: [],
    duration: 0,
  }

  if (config.type === "conference") {
    const registrations = await sql`
      SELECT id, users (
        id,
        email,
        name,
        phone,
        institution,
        department,
        country
      ) FROM registrations
      WHERE "organizationId" = ${organizationId}
    `

    const contacts: Contact[] = (registrations || [])
      .filter((r: any) => r.users?.email)
      .map((r: any) => ({
        email: r.users.email,
        name: r.users.name,
        phone: r.users.phone,
        company: r.users.institution,
        department: r.users.department,
        country: r.users.country,
        external_id: r.id,
      }))

    const syncResult = await syncContacts(organizationId, sourceId, "CONFERENCE", contacts)
    return syncResult
  }

  result.success = true
  result.duration = Date.now() - startTime
  return result
}
