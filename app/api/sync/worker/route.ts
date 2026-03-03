/**
 * Background Sync Worker
 *
 * Processes sync jobs from the queue in batches.
 * Called by Upstash QStash for each batch of data.
 */

import { type NextRequest, NextResponse } from "next/server"
import { verifySignatureAppRouter } from "@upstash/qstash/nextjs"
import { createClient } from "@/lib/supabase/server"
import { getAdapter, getDefaultMapping } from "@/lib/sync/adapter-factory"
import { processBatch } from "@/lib/sync/batch-processor"
import { enqueueNextBatch, type SyncJobPayload, type QueueConfig } from "@/lib/queue/sync-queue"
import type { SourceType } from "@/lib/sync/contact-sync-service"

// Verify QStash signature in production
const handler = async (request: NextRequest) => {
  try {
    const payload: SyncJobPayload = await request.json()

    console.log(`[SyncWorker] Processing batch ${payload.currentPage} for job ${payload.jobId}`)

    const supabase = await createClient()

    // Update job status to RUNNING if first page
    if (payload.currentPage === 1) {
      await supabase
        .from("sync_jobs")
        .update({
          status: "RUNNING",
          started_at: new Date().toISOString(),
        })
        .eq("id", payload.jobId)
    }

    // Get the adapter for this source type
    const adapter = getAdapter(payload.sourceType as SourceType)

    if (!adapter) {
      throw new Error(`No adapter found for source type: ${payload.sourceType}`)
    }

    // Fetch a batch of contacts from the external source
    const mapping = payload.fieldMappings?.email
      ? payload.fieldMappings
      : getDefaultMapping(payload.sourceType as SourceType)

    const fetchResult = await adapter.fetchContacts(payload.connectionConfig, mapping, payload.cursor)

    if (!fetchResult.success) {
      throw new Error(fetchResult.error || "Failed to fetch contacts from source")
    }

    // Process the batch
    const batchResult = await processBatch(
      payload.organizationId,
      payload.sourceId,
      payload.sourceType as SourceType,
      fetchResult.contacts,
    )

    // Update job progress
    const totalProcessed =
      (payload.totalProcessed || 0) + batchResult.added + batchResult.updated + batchResult.skipped + batchResult.failed

    await supabase
      .from("sync_jobs")
      .update({
        processed_records: totalProcessed,
        failed_records: supabase.rpc ? undefined : batchResult.failed, // Increment failed count
      })
      .eq("id", payload.jobId)

    // Check if there are more pages to process
    if (fetchResult.hasMore && fetchResult.cursor) {
      // Enqueue the next batch
      const baseUrl =
        process.env.NEXT_PUBLIC_APP_URL || process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : "http://localhost:3000"

      const config: QueueConfig = {
        baseUrl,
        batchSize: payload.batchSize,
      }

      await enqueueNextBatch(
        {
          ...payload,
          cursor: fetchResult.cursor,
          totalProcessed,
        },
        config,
      )

      console.log(`[SyncWorker] Enqueued next batch (page ${payload.currentPage + 1})`)
    } else {
      // No more pages - mark job as complete
      await supabase
        .from("sync_jobs")
        .update({
          status: "COMPLETED",
          completed_at: new Date().toISOString(),
          total_records: totalProcessed,
        })
        .eq("id", payload.jobId)

      // Update data source sync status
      await supabase
        .from("external_data_sources")
        .update({
          last_sync_at: new Date().toISOString(),
          sync_status: "SUCCESS",
          records_synced: totalProcessed,
          updated_at: new Date().toISOString(),
        })
        .eq("id", payload.sourceId)

      console.log(`[SyncWorker] Job ${payload.jobId} completed. Total: ${totalProcessed} records`)
    }

    return NextResponse.json({
      success: true,
      batch: payload.currentPage,
      processed: batchResult.added + batchResult.updated,
      hasMore: fetchResult.hasMore,
    })
  } catch (error: any) {
    console.error("[SyncWorker] Error:", error)

    // Try to update job status to FAILED
    try {
      const payload: SyncJobPayload = await request.clone().json()
      const supabase = await createClient()

      await supabase
        .from("sync_jobs")
        .update({
          status: "FAILED",
          error_message: error.message,
          completed_at: new Date().toISOString(),
        })
        .eq("id", payload.jobId)

      await supabase
        .from("external_data_sources")
        .update({
          sync_status: "FAILED",
          updated_at: new Date().toISOString(),
        })
        .eq("id", payload.sourceId)
    } catch (e) {
      console.error("[SyncWorker] Failed to update job status:", e)
    }

    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

// Wrap with QStash signature verification if token is available
export const POST = process.env.QSTASH_CURRENT_SIGNING_KEY ? verifySignatureAppRouter(handler) : handler
