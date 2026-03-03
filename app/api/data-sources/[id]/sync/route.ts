import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { runFullSync, type SourceType, type FieldMapping } from "@/lib/sync/contact-sync-service"
import { checkRateLimit, getRateLimitKey, getClientIp, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit"

const sql = neon(process.env.DATABASE_URL!)

// Trigger a manual sync for a data source
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const clientIp = getClientIp(request.headers)
    const rateLimitKey = getRateLimitKey("dataSourceSync", clientIp)
    const rateLimitResult = checkRateLimit(rateLimitKey, RATE_LIMIT_CONFIGS.dataSourceSync)

    if (!rateLimitResult.success) {
      return NextResponse.json(
        { error: "Too many sync requests. Please try again later.", retryAfter: rateLimitResult.retryAfter },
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

    const { id } = await params

    const { session, organizationId } = await getSessionAndTenant(request)

    if (!session || !organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get the data source from Neon
    const sources = await sql`
      SELECT * FROM external_data_sources
      WHERE id = ${id} AND "organizationId" = ${organizationId}
      LIMIT 1
    `

    if (!sources || sources.length === 0) {
      return NextResponse.json({ error: "Data source not found" }, { status: 404 })
    }

    const source = sources[0]
    const connectionConfig = source.connectionConfig || {}
    const mappingConfig = source.mappingConfig || {}

    // mappingConfig format: { internalField: externalFieldPath }
    // e.g., {"email": "email", "firstName": "name"} means:
    //   - internal "email" field comes from external "email" path
    //   - internal "firstName" field comes from external "name" path
    const fieldMappings: FieldMapping = {
      // Required field - email mapping
      email: mappingConfig.email || "email",
      // Optional fields - only include if explicitly mapped
      name: mappingConfig.name || undefined,
      first_name: mappingConfig.firstName || mappingConfig.first_name || undefined,
      last_name: mappingConfig.lastName || mappingConfig.last_name || undefined,
      phone: mappingConfig.phone || undefined,
      company: mappingConfig.company || undefined,
      job_title: mappingConfig.jobTitle || mappingConfig.job_title || undefined,
    }

    // Clean undefined values
    Object.keys(fieldMappings).forEach((key) => {
      if (fieldMappings[key] === undefined) {
        delete fieldMappings[key]
      }
    })

    console.log("[v0] Sync starting for source:", id, "type:", source.type, "org:", organizationId)
    console.log("[v0] Connection config apiUrl:", connectionConfig.apiUrl)
    console.log("[v0] Raw mappingConfig from DB:", JSON.stringify(mappingConfig))
    console.log("[v0] Resolved field mappings:", JSON.stringify(fieldMappings))

    // Run the sync
    const result = await runFullSync(
      id,
      organizationId,
      (source.type || "REST_API") as SourceType,
      connectionConfig,
      fieldMappings,
    )

    console.log(
      "[v0] Sync completed:",
      JSON.stringify({
        success: result.success,
        added: result.recordsAdded,
        updated: result.recordsUpdated,
        skipped: result.recordsSkipped,
        failed: result.recordsFailed,
        errorCount: result.errors.length,
        firstError: result.errors[0]?.error,
      }),
    )

    const totalRecords = result.recordsAdded + result.recordsUpdated
    await sql`
      UPDATE external_data_sources
      SET 
        "lastSyncAt" = NOW(),
        "lastSyncStatus" = ${result.success ? "SUCCESS" : "FAILED"},
        "recordCount" = ${totalRecords},
        "authStatus" = ${result.success ? "connected" : "error"},
        "updatedAt" = NOW()
      WHERE id = ${id} AND "organizationId" = ${organizationId}
    `

    return NextResponse.json({
      success: result.success,
      status: result.success ? "COMPLETED" : "FAILED",
      result: {
        recordsAdded: result.recordsAdded,
        recordsUpdated: result.recordsUpdated,
        recordsSkipped: result.recordsSkipped,
        recordsFailed: result.recordsFailed,
        duration: result.duration,
        errors: result.errors.slice(0, 5),
      },
    })
  } catch (error: any) {
    console.error("[v0] Sync Error:", error)

    try {
      const { id } = await params
      const { organizationId } = await getSessionAndTenant(request)
      if (organizationId) {
        await sql`
          UPDATE external_data_sources
          SET 
            "lastSyncStatus" = 'FAILED',
            "authStatus" = 'error',
            "updatedAt" = NOW()
          WHERE id = ${id} AND "organizationId" = ${organizationId}
        `
      }
    } catch (updateErr) {
      console.error("[v0] Failed to update sync status:", updateErr)
    }

    return NextResponse.json({ error: error.message || "Sync failed" }, { status: 500 })
  }
}

// Get sync history for a data source (or analyze API with ?analyze=true)
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const url = new URL(request.url)
    const analyze = url.searchParams.get("analyze") === "true"

    const { session, organizationId } = await getSessionAndTenant(request)

    if (!session || !organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (analyze) {
      const sources = await sql`
        SELECT * FROM external_data_sources
        WHERE id = ${id} AND "organizationId" = ${organizationId}
        LIMIT 1
      `

      if (!sources || sources.length === 0) {
        return NextResponse.json({ error: "Data source not found" }, { status: 404 })
      }

      const source = sources[0]
      const connectionConfig = source.connectionConfig || {}
      const apiUrl = connectionConfig.apiUrl

      if (!apiUrl) {
        return NextResponse.json({ error: "No API URL configured" }, { status: 400 })
      }

      // Fetch the external API
      const headers: Record<string, string> = {
        Accept: "application/json",
        "Content-Type": "application/json",
      }

      if (connectionConfig.authType === "api_key" && connectionConfig.apiKey) {
        const headerName = connectionConfig.apiKeyHeader || "X-API-Key"
        headers[headerName] = connectionConfig.apiKey
      } else if (connectionConfig.authType === "bearer" && connectionConfig.bearerToken) {
        headers["Authorization"] = `Bearer ${connectionConfig.bearerToken}`
      }

      const response = await fetch(apiUrl, { method: "GET", headers })
      const data = await response.json()

      // Find where records are located
      const findRecordsPath = (obj: any, path = ""): { path: string; records: any[] } | null => {
        if (Array.isArray(obj) && obj.length > 0) {
          return { path: path || "root", records: obj }
        }
        if (obj && typeof obj === "object") {
          // Check common nested paths first
          const commonPaths = [
            "data",
            "data1",
            "results",
            "items",
            "records",
            "contacts",
            "users",
            "data1.abstract_datas",
            "data.items",
            "response.data",
          ]
          for (const p of commonPaths) {
            const value = p.split(".").reduce((o, k) => o?.[k], obj)
            if (Array.isArray(value) && value.length > 0) {
              return { path: p, records: value }
            }
          }
          // Search all keys
          for (const key of Object.keys(obj)) {
            const result = findRecordsPath(obj[key], path ? `${path}.${key}` : key)
            if (result) return result
          }
        }
        return null
      }

      const recordsInfo = findRecordsPath(data)
      const sampleRecord = recordsInfo?.records?.[0]

      // Analyze fields in sample record
      const analyzeFields = (record: any, prefix = ""): any[] => {
        if (!record || typeof record !== "object") return []
        const fields: any[] = []
        for (const [key, value] of Object.entries(record)) {
          const fieldPath = prefix ? `${prefix}.${key}` : key
          const valueType = Array.isArray(value) ? "array" : typeof value
          const sampleValue =
            typeof value === "string"
              ? value.substring(0, 100)
              : Array.isArray(value)
                ? `[${value.length} items]`
                : value
          const isEmail = typeof value === "string" && value.includes("@") && value.includes(".")
          const isPhone = typeof value === "string" && /^[\d\s\-+$$$$]{7,}$/.test(value.replace(/\s/g, ""))

          fields.push({
            field: fieldPath,
            type: valueType,
            sample: sampleValue,
            isEmail,
            isPhone,
            isName: /name|author|user/i.test(key),
          })

          // Recurse into nested objects (but not arrays)
          if (value && typeof value === "object" && !Array.isArray(value)) {
            fields.push(...analyzeFields(value, fieldPath))
          }
        }
        return fields
      }

      const fields = sampleRecord ? analyzeFields(sampleRecord) : []
      const emailFields = fields.filter((f) => f.isEmail)
      const nameFields = fields.filter((f) => f.isName)
      const phoneFields = fields.filter((f) => f.isPhone)

      return NextResponse.json({
        analysis: {
          apiUrl,
          responseStatus: response.status,
          topLevelKeys: Object.keys(data),
          recordsPath: recordsInfo?.path || "NOT_FOUND",
          totalRecords: recordsInfo?.records?.length || 0,
          sampleRecord,
          allFields: fields,
          emailFields,
          nameFields,
          phoneFields,
          recommendation:
            emailFields.length > 0
              ? `Map email field to: "${emailFields[0].field}"`
              : "No email field detected - check sampleRecord for field names",
        },
      })
    }

    // Normal sync history response
    const sources = await sql`
      SELECT "lastSyncAt", "lastSyncStatus", "recordCount"
      FROM external_data_sources
      WHERE id = ${id} AND "organizationId" = ${organizationId}
      LIMIT 1
    `

    if (!sources || sources.length === 0) {
      return NextResponse.json({ jobs: [] })
    }

    const source = sources[0]

    const jobs = source.lastSyncAt
      ? [
          {
            id: `sync-${id}`,
            status: source.lastSyncStatus === "SUCCESS" ? "COMPLETED" : "FAILED",
            job_type: "FULL_SYNC",
            total_records: source.recordCount || 0,
            processed_records: source.recordCount || 0,
            failed_records: 0,
            started_at: source.lastSyncAt,
            completed_at: source.lastSyncAt,
          },
        ]
      : []

    return NextResponse.json({ jobs })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
