import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { syncDataSource, calculateNextSync } from "@/lib/messaging/external-sync"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: userData } = await supabase.from("users").select("organization_id, role").eq("id", user.id).single()

    if (!userData || !["SUPER_ADMIN", "ORG_ADMIN"].includes(userData.role)) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Get the source
    const { data: source, error: sourceError } = await supabase
      .from("external_data_sources")
      .select("*")
      .eq("id", id)
      .eq("organization_id", userData.organization_id)
      .single()

    if (sourceError || !source) {
      return NextResponse.json({ error: "Source not found" }, { status: 404 })
    }

    // Update status to syncing
    await supabase.from("external_data_sources").update({ status: "SYNCING" }).eq("id", id)

    const startTime = Date.now()

    // Perform sync
    const result = await syncDataSource(
      id,
      userData.organization_id,
      source.source_type,
      source.connection_config,
      source.field_mappings,
    )

    const duration = Date.now() - startTime

    // Log the sync
    await supabase.from("external_sync_logs").insert({
      source_id: id,
      organization_id: userData.organization_id,
      status: result.success ? "SUCCESS" : result.recordsAdded > 0 ? "PARTIAL" : "FAILED",
      records_added: result.recordsAdded,
      records_updated: result.recordsUpdated,
      records_skipped: result.recordsSkipped,
      records_failed: result.recordsFailed,
      error_details: result.errors.length > 0 ? result.errors : null,
      started_at: new Date(startTime).toISOString(),
      completed_at: new Date().toISOString(),
      duration_ms: duration,
    })

    // Update source status
    const nextSync = calculateNextSync(source.sync_interval)
    await supabase
      .from("external_data_sources")
      .update({
        status: result.success ? "ACTIVE" : "ERROR",
        last_sync_at: new Date().toISOString(),
        next_sync_at: nextSync.toISOString(),
        records_synced: (source.records_synced || 0) + result.recordsAdded + result.recordsUpdated,
        error_message: result.success ? null : result.errors[0]?.error,
      })
      .eq("id", id)

    return NextResponse.json({ result })
  } catch (error: any) {
    console.error("Sync error:", error)
    return NextResponse.json({ error: error.message || "Sync failed" }, { status: 500 })
  }
}
