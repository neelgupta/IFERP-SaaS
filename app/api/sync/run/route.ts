import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { runFullSync } from "@/lib/sync/contact-sync-service"

// Manually trigger a sync for a data source
export async function POST(request: NextRequest) {
  try {
    const { sourceId } = await request.json()

    if (!sourceId) {
      return NextResponse.json({ error: "Source ID is required" }, { status: 400 })
    }

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      // Return mock result for demo
      return NextResponse.json({
        success: true,
        sourceId,
        result: {
          recordsAdded: Math.floor(Math.random() * 50) + 10,
          recordsUpdated: Math.floor(Math.random() * 20),
          recordsSkipped: Math.floor(Math.random() * 5),
          recordsFailed: 0,
          duration: Math.floor(Math.random() * 3000) + 500,
        },
      })
    }

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: userData } = await supabase.from("users").select("organization_id, role").eq("id", user.id).single()

    if (!userData || !["SUPER_ADMIN", "ORG_ADMIN", "ADMIN"].includes(userData.role)) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Get the data source
    const { data: source, error: sourceError } = await supabase
      .from("external_data_sources")
      .select("*")
      .eq("id", sourceId)
      .eq("organization_id", userData.organization_id)
      .single()

    if (sourceError || !source) {
      return NextResponse.json({ error: "Data source not found" }, { status: 404 })
    }

    // Update status to syncing
    await supabase.from("external_data_sources").update({ status: "SYNCING" }).eq("id", sourceId)

    // Create sync job record
    const { data: job } = await supabase
      .from("sync_jobs")
      .insert({
        organization_id: userData.organization_id,
        source_id: sourceId,
        job_type: "FULL_SYNC",
        status: "RUNNING",
        started_at: new Date().toISOString(),
      })
      .select()
      .single()

    try {
      // Run the sync
      const result = await runFullSync(
        sourceId,
        userData.organization_id,
        source.source_type,
        source.connection_config,
        source.field_mappings || {},
      )

      // Log the sync
      await supabase.from("external_sync_logs").insert({
        source_id: sourceId,
        organization_id: userData.organization_id,
        status: result.success ? "SUCCESS" : result.recordsAdded > 0 ? "PARTIAL" : "FAILED",
        records_added: result.recordsAdded,
        records_updated: result.recordsUpdated,
        records_skipped: result.recordsSkipped,
        records_failed: result.recordsFailed,
        error_details: result.errors.length > 0 ? result.errors : null,
        started_at: new Date(Date.now() - result.duration).toISOString(),
        completed_at: new Date().toISOString(),
        duration_ms: result.duration,
      })

      // Update source status
      const totalSynced = (source.records_synced || 0) + result.recordsAdded + result.recordsUpdated
      await supabase
        .from("external_data_sources")
        .update({
          status: result.success ? "ACTIVE" : "ERROR",
          last_sync_at: new Date().toISOString(),
          records_synced: totalSynced,
          error_message: result.success ? null : result.errors[0]?.error,
        })
        .eq("id", sourceId)

      // Update job status
      if (job) {
        await supabase
          .from("sync_jobs")
          .update({
            status: result.success ? "COMPLETED" : "FAILED",
            completed_at: new Date().toISOString(),
            processed_records: result.recordsAdded + result.recordsUpdated + result.recordsSkipped,
            failed_records: result.recordsFailed,
            error_message: result.errors[0]?.error,
          })
          .eq("id", job.id)
      }

      return NextResponse.json({
        success: result.success,
        sourceId,
        result: {
          recordsAdded: result.recordsAdded,
          recordsUpdated: result.recordsUpdated,
          recordsSkipped: result.recordsSkipped,
          recordsFailed: result.recordsFailed,
          duration: result.duration,
          errors: result.errors.slice(0, 10), // Return first 10 errors
        },
      })
    } catch (syncError: any) {
      // Update status on error
      await supabase
        .from("external_data_sources")
        .update({
          status: "ERROR",
          error_message: syncError.message,
        })
        .eq("id", sourceId)

      if (job) {
        await supabase
          .from("sync_jobs")
          .update({
            status: "FAILED",
            completed_at: new Date().toISOString(),
            error_message: syncError.message,
          })
          .eq("id", job.id)
      }

      throw syncError
    }
  } catch (error: any) {
    console.error("[Sync] Error:", error)
    return NextResponse.json({ error: error.message || "Sync failed" }, { status: 500 })
  }
}
