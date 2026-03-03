/**
 * Sync Job Callback Handler
 *
 * Called by QStash when a sync batch completes successfully.
 * Used for monitoring and logging purposes.
 */

import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    console.log("[SyncCallback] Job completed:", {
      messageId: body.messageId,
      status: body.status,
      response: body.body,
    })

    return NextResponse.json({ received: true })
  } catch (error: any) {
    console.error("[SyncCallback] Error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
