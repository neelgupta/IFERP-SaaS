import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { runFullSync, type SourceType, type FieldMapping } from "@/lib/sync/contact-sync-service"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get("authorization")
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const now = new Date()
    const results: any[] = []

    // Get all active data sources
    const sources = await sql`
      SELECT 
        id, 
        "organizationId", 
        name, 
        type, 
        "connectionConfig", 
        "mappingConfig",
        "syncConfig",
        "lastSyncAt",
        "isActive"
      FROM external_data_sources
      WHERE "isActive" = true OR "isActive" IS NULL
    `

    for (const source of sources) {
      const syncConfig = source.syncConfig || {}

      // Skip if sync is disabled
      if (syncConfig.enabled === false) {
        continue
      }

      const interval = syncConfig.interval || "60" // Default 60 minutes
      const lastSync = source.lastSyncAt ? new Date(source.lastSyncAt) : null
      const intervalMs = parseIntervalToMs(interval)

      // Skip if not due yet
      if (lastSync && now.getTime() - lastSync.getTime() < intervalMs) {
        continue
      }

      try {
        // Build field mappings from mappingConfig
        const mappingConfig = source.mappingConfig || {}
        const fieldMappings: FieldMapping = {
          email: mappingConfig.email || "email_id",
          name: mappingConfig.name || "name",
          first_name: mappingConfig.firstName || mappingConfig.first_name,
          last_name: mappingConfig.lastName || mappingConfig.last_name,
          phone: mappingConfig.phone || mappingConfig.mobile_no || "mobile_no",
          department: mappingConfig.department || "department",
          conference_city: mappingConfig.conference_city || "conference_city",
          conference_country: mappingConfig.conference_country || "conference_country",
          conference_name: mappingConfig.conference_name || "conference_name",
          country_code: mappingConfig.country_code || "country_code",
          mobile_no: mappingConfig.mobile_no || "mobile_no",
          paper_id: mappingConfig.paper_id || "paper_id",
          paper_title: mappingConfig.paper_title || "paper_title",
          user_city: mappingConfig.user_city || "user_city",
          city: mappingConfig.city || mappingConfig.user_city || "user_city",
          user_country: mappingConfig.user_country || "user_country",
          country: mappingConfig.country || mappingConfig.user_country || "user_country",
          user_id: mappingConfig.user_id || "user_id",
          external_id: mappingConfig.external_id || mappingConfig.user_id || "user_id",
          user_type: mappingConfig.user_type || "user_type",
          job_title: mappingConfig.job_title || mappingConfig.user_type || "user_type",
          years_of_experience: mappingConfig.years_of_experience || "years_of_experience",
        }

        // Run the sync
        const result = await runFullSync(
          source.id,
          source.organizationId,
          (source.type || "REST_API") as SourceType,
          source.connectionConfig || {},
          fieldMappings,
        )

        // Update data source with sync results
        const nextSyncAt = calculateNextSync(interval)
        await sql`
          UPDATE external_data_sources
          SET 
            "lastSyncAt" = NOW(),
            "lastSyncStatus" = ${result.success ? "SUCCESS" : "FAILED"},
            "recordCount" = ${result.recordsAdded + result.recordsUpdated},
            "updatedAt" = NOW()
          WHERE id = ${source.id}
        `

        results.push({
          sourceId: source.id,
          sourceName: source.name,
          success: result.success,
          recordsAdded: result.recordsAdded,
          recordsUpdated: result.recordsUpdated,
          recordsSkipped: result.recordsSkipped,
          recordsFailed: result.recordsFailed,
          nextSyncAt: nextSyncAt.toISOString(),
        })
      } catch (error: any) {
        // Update source status as failed
        await sql`
          UPDATE external_data_sources
          SET 
            "lastSyncStatus" = 'FAILED',
            "lastSyncError" = ${error.message},
            "updatedAt" = NOW()
          WHERE id = ${source.id}
        `

        results.push({
          sourceId: source.id,
          sourceName: source.name,
          success: false,
          error: error.message,
        })
      }
    }

    return NextResponse.json({
      success: true,
      timestamp: now.toISOString(),
      sourcesChecked: sources.length,
      sourcesSynced: results.length,
      results,
    })
  } catch (error: any) {
    console.error("[Cron Sync] Error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

function parseIntervalToMs(interval: string): number {
  // Handle minute values ("15", "60", "360", "1440")
  const minutes = Number.parseInt(interval)
  if (!isNaN(minutes) && minutes > 0) {
    return minutes * 60 * 1000
  }

  // Handle legacy format ("1h", "6h", "24h", "daily", "weekly")
  const legacyMatch = interval.match(/^(\d+)(m|h|d)$/)
  if (legacyMatch) {
    const value = Number.parseInt(legacyMatch[1])
    const unit = legacyMatch[2]
    switch (unit) {
      case "m":
        return value * 60 * 1000
      case "h":
        return value * 60 * 60 * 1000
      case "d":
        return value * 24 * 60 * 60 * 1000
    }
  }

  // Handle named intervals
  switch (interval.toLowerCase()) {
    case "hourly":
      return 60 * 60 * 1000
    case "daily":
      return 24 * 60 * 60 * 1000
    case "weekly":
      return 7 * 24 * 60 * 60 * 1000
    case "manual":
      return Number.MAX_SAFE_INTEGER // Never auto-sync
    default:
      return 60 * 60 * 1000 // Default 1 hour
  }
}

function calculateNextSync(interval: string): Date {
  const now = new Date()
  const intervalMs = parseIntervalToMs(interval)
  return new Date(now.getTime() + intervalMs)
}
