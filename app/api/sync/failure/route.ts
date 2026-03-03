/**
 * Sync Job Failure Handler
 *
 * Called by QStash when a sync batch fails after all retries.
 * Updates job status and sends notifications.
 */

import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    console.error("[SyncFailure] Job failed after retries:", {
      messageId: body.messageId,
      error: body.error,
      payload: body.body,
    })

    // Try to extract job info and update status
    if (body.body?.jobId) {
      const supabase = await createClient()

      await supabase
        .from("sync_jobs")
        .update({
          status: "FAILED",
          error_message: body.error || "Failed after maximum retries",
          completed_at: new Date().toISOString(),
        })
        .eq("id", body.body.jobId)

      if (body.body.sourceId) {
        await supabase
          .from("external_data_sources")
          .update({
            sync_status: "FAILED",
            updated_at: new Date().toISOString(),
          })
          .eq("id", body.body.sourceId)
      }
    }

    // TODO: Send notification to admin about failed sync

    return NextResponse.json({ received: true })
  } catch (error: any) {
    console.error("[SyncFailure] Error handling failure:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
