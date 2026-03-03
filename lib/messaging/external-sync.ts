import { createClient } from "@/lib/supabase/server"

export type SourceType = "REST_API" | "DATABASE" | "CSV" | "WEBHOOK"

export interface ConnectionConfig {
  // REST API
  apiUrl?: string
  apiKey?: string
  headers?: Record<string, string>
  method?: "GET" | "POST"
  queryParams?: Record<string, string>

  // Database
  dbType?: "postgresql" | "mysql" | "mssql"
  connectionString?: string
  query?: string

  // CSV
  csvUrl?: string
  delimiter?: string
}

export interface FieldMapping {
  externalId: string
  paperId: string
  paperTitle: string
  authorName: string
  authorEmail: string
  authorPhone?: string
  authorAffiliation?: string
  submissionDate?: string
  status?: string
}

export interface SyncResult {
  success: boolean
  recordsAdded: number
  recordsUpdated: number
  recordsSkipped: number
  recordsFailed: number
  errors: Array<{ record: any; error: string }>
}

export async function fetchFromRestApi(config: ConnectionConfig): Promise<any[]> {
  const url = new URL(config.apiUrl!)
  if (config.queryParams) {
    Object.entries(config.queryParams).forEach(([key, value]) => {
      url.searchParams.set(key, value)
    })
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...config.headers,
  }

  if (config.apiKey) {
    headers["Authorization"] = `Bearer ${config.apiKey}`
  }

  const response = await fetch(url.toString(), {
    method: config.method || "GET",
    headers,
  })

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status} ${response.statusText}`)
  }

  const data = await response.json()
  return Array.isArray(data) ? data : data.data || data.results || data.items || []
}

export async function parseCSV(config: ConnectionConfig): Promise<any[]> {
  const response = await fetch(config.csvUrl!)
  if (!response.ok) {
    throw new Error(`Failed to fetch CSV: ${response.status}`)
  }

  const text = await response.text()
  const delimiter = config.delimiter || ","
  const lines = text.split("\n").filter((line) => line.trim())

  if (lines.length < 2) return []

  const headers = lines[0].split(delimiter).map((h) => h.trim().replace(/^"|"$/g, ""))
  const records = []

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(delimiter).map((v) => v.trim().replace(/^"|"$/g, ""))
    const record: Record<string, string> = {}
    headers.forEach((header, idx) => {
      record[header] = values[idx] || ""
    })
    records.push(record)
  }

  return records
}

export function mapFields(record: any, mapping: FieldMapping): Record<string, any> {
  const getValue = (path: string): any => {
    if (!path) return null
    return path.split(".").reduce((obj, key) => obj?.[key], record)
  }

  return {
    external_id: String(getValue(mapping.externalId) || ""),
    paper_id: getValue(mapping.paperId) || null,
    paper_title: getValue(mapping.paperTitle) || null,
    author_name: getValue(mapping.authorName) || null,
    author_email: getValue(mapping.authorEmail) || null,
    author_phone: mapping.authorPhone ? getValue(mapping.authorPhone) : null,
    author_affiliation: mapping.authorAffiliation ? getValue(mapping.authorAffiliation) : null,
    submission_date: mapping.submissionDate ? getValue(mapping.submissionDate) : null,
    status: mapping.status ? getValue(mapping.status) : null,
    metadata: record,
  }
}

export async function syncDataSource(
  sourceId: string,
  organizationId: string,
  sourceType: SourceType,
  connectionConfig: ConnectionConfig,
  fieldMappings: FieldMapping,
): Promise<SyncResult> {
  const supabase = await createClient()
  const result: SyncResult = {
    success: false,
    recordsAdded: 0,
    recordsUpdated: 0,
    recordsSkipped: 0,
    recordsFailed: 0,
    errors: [],
  }

  try {
    // Fetch data based on source type
    let records: any[] = []

    switch (sourceType) {
      case "REST_API":
        records = await fetchFromRestApi(connectionConfig)
        break
      case "CSV":
        records = await parseCSV(connectionConfig)
        break
      default:
        throw new Error(`Unsupported source type: ${sourceType}`)
    }

    // Process each record
    for (const record of records) {
      try {
        const mapped = mapFields(record, fieldMappings)

        if (!mapped.external_id) {
          result.recordsSkipped++
          continue
        }

        // Check if record exists
        const { data: existing } = await supabase
          .from("synced_authors")
          .select("id")
          .eq("organization_id", organizationId)
          .eq("external_id", mapped.external_id)
          .single()

        if (existing) {
          // Update existing
          const { error } = await supabase
            .from("synced_authors")
            .update({
              ...mapped,
              source_id: sourceId,
              synced_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq("id", existing.id)

          if (error) throw error
          result.recordsUpdated++
        } else {
          // Insert new
          const { error } = await supabase.from("synced_authors").insert({
            ...mapped,
            organization_id: organizationId,
            source_id: sourceId,
            synced_at: new Date().toISOString(),
          })

          if (error) throw error
          result.recordsAdded++
        }
      } catch (err: any) {
        result.recordsFailed++
        result.errors.push({ record, error: err.message })
      }
    }

    result.success = result.recordsFailed === 0
    return result
  } catch (error: any) {
    result.errors.push({ record: null, error: error.message })
    return result
  }
}

export function calculateNextSync(interval: string): Date {
  const now = new Date()
  const intervals: Record<string, number> = {
    "5m": 5 * 60 * 1000,
    "15m": 15 * 60 * 1000,
    "30m": 30 * 60 * 1000,
    "1h": 60 * 60 * 1000,
    "6h": 6 * 60 * 60 * 1000,
    "12h": 12 * 60 * 60 * 1000,
    "24h": 24 * 60 * 60 * 1000,
  }
  return new Date(now.getTime() + (intervals[interval] || intervals["1h"]))
}
