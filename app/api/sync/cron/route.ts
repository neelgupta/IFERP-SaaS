import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { runFullSync } from "@/lib/sync/contact-sync-service"
import { refreshAllSegmentCounts } from "@/lib/sync/segment-query-engine"

export async function GET(request: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get("authorization")
    const cronSecret = process.env.CRON_SECRET

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const now = new Date()

    // Find all data sources that need syncing using Neon SQL
    const sources = await sql`
      SELECT * FROM external_data_sources
      WHERE "authStatus" IN ('active', 'ACTIVE')
      AND "isActive" = true
      ORDER BY "lastSyncAt" ASC NULLS FIRST
      LIMIT 10
    `

    if (!sources || sources.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No sources to sync",
        timestamp: now.toISOString(),
        sourcesProcessed: 0,
        results: [],
      })
    }

    const results: Array<{
      sourceId: string
      sourceName: string
      success: boolean
      added: number
      updated: number
      skipped?: string
      error?: string
    }> = []

    for (const source of sources) {
      const lastSync = source.lastSyncAt ? new Date(source.lastSyncAt) : null
      const syncConfig = source.syncConfig || { interval: "60" }
      const intervalMs = parseIntervalToMs(syncConfig.interval || "60")

      // Skip if not due yet
      if (lastSync && now.getTime() - lastSync.getTime() < intervalMs) {
        results.push({
          sourceId: source.id,
          sourceName: source.name,
          success: true,
          added: 0,
          updated: 0,
          skipped: "Not due yet",
        })
        continue
      }

      try {
        // Create sync job
        const jobs = await sql`
          INSERT INTO sync_jobs (
            "organizationId", "dataSourceId", status, "syncType", "startedAt"
          ) VALUES (
            ${source.organizationId}, ${source.id}, 'running', 'scheduled', NOW()
          )
          RETURNING *
        `
        const job = jobs[0]

        // Update source status
        await sql`
          UPDATE external_data_sources SET "authStatus" = 'syncing' WHERE id = ${source.id}
        `

        // Run sync
        const result = await runFullSync(
          source.id,
          source.organizationId,
          source.type,
          source.connectionConfig,
          source.mappingConfig || {},
        )

        // Log sync result
        await sql`
          INSERT INTO external_sync_logs (
            "organizationId", "dataSourceId", "syncJobId", level, message, details
          ) VALUES (
            ${source.organizationId}, ${source.id}, ${job?.id}, 
            ${result.success ? "info" : "error"},
            ${result.success ? "Sync completed" : "Sync failed"},
            ${JSON.stringify({ added: result.recordsAdded, updated: result.recordsUpdated, errors: result.errors })}
          )
        `

        // Update source
        await sql`
          UPDATE external_data_sources
          SET "authStatus" = ${result.success ? "active" : "error"},
              "lastSyncAt" = NOW(),
              "lastSyncStatus" = ${result.success ? "success" : "failed"},
              "recordCount" = "recordCount" + ${result.recordsAdded + result.recordsUpdated}
          WHERE id = ${source.id}
        `

        // Update job
        if (job) {
          await sql`
            UPDATE sync_jobs
            SET status = ${result.success ? "completed" : "failed"},
                "completedAt" = NOW(),
                "processedRecords" = ${result.recordsAdded + result.recordsUpdated},
                "failedRecords" = ${result.recordsFailed}
            WHERE id = ${job.id}
          `
        }

        results.push({
          sourceId: source.id,
          sourceName: source.name,
          success: result.success,
          added: result.recordsAdded,
          updated: result.recordsUpdated,
        })

        // Refresh segment counts
        try {
          await refreshAllSegmentCounts(source.organizationId)
        } catch (segmentError) {
          console.error("[Cron] Segment refresh error:", segmentError)
        }
      } catch (error: any) {
        await sql`
          UPDATE external_data_sources
          SET "authStatus" = 'error', "lastSyncError" = ${error.message}
          WHERE id = ${source.id}
        `

        results.push({
          sourceId: source.id,
          sourceName: source.name,
          success: false,
          added: 0,
          updated: 0,
          error: error.message,
        })
      }
    }

    return NextResponse.json({
      success: true,
      timestamp: now.toISOString(),
      sourcesProcessed: results.length,
      results,
    })
  } catch (error: any) {
    console.error("[Cron Sync] Error:", error)
    return NextResponse.json({ error: error.message || "Cron sync failed" }, { status: 500 })
  }
}

function parseIntervalToMs(interval: string): number {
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

  const minutes = Number.parseInt(interval)
  if (!isNaN(minutes) && minutes > 0) {
    return minutes * 60 * 1000
  }

  return 60 * 60 * 1000
}
