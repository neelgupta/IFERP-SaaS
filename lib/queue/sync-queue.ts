/**
 * Queue Infrastructure for Bulk Data Sync
 *
 * Uses Upstash QStash for background job processing with:
 * - Automatic retries with exponential backoff
 * - Batch processing for large datasets
 * - Progress tracking via database
 * - Rate limiting for external APIs
 */

import { Client } from "@upstash/qstash"

// Initialize QStash client (requires QSTASH_TOKEN env var)
const getQStashClient = (): Client | null => {
  if (!process.env.QSTASH_TOKEN) {
    console.warn("[Queue] QSTASH_TOKEN not set - queue features disabled")
    return null
  }
  return new Client({ token: process.env.QSTASH_TOKEN })
}

export interface SyncJobPayload {
  jobId: string
  sourceId: string
  organizationId: string
  sourceType: string
  connectionConfig: any
  fieldMappings: any
  batchSize: number
  currentPage: number
  cursor?: string
  totalProcessed?: number
}

export interface QueueConfig {
  // Base URL for webhook callbacks
  baseUrl: string
  // Number of retries for failed jobs
  retries?: number
  // Delay between retries (in seconds)
  retryDelay?: number
  // Batch size for processing
  batchSize?: number
}

const DEFAULT_CONFIG: Partial<QueueConfig> = {
  retries: 3,
  retryDelay: 60, // 1 minute
  batchSize: 500,
}

/**
 * Enqueue a sync job for background processing
 */
export async function enqueueSyncJob(
  payload: Omit<SyncJobPayload, "currentPage" | "batchSize">,
  config: QueueConfig,
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const qstash = getQStashClient()

  if (!qstash) {
    // Fallback to synchronous processing if QStash is not available
    return {
      success: false,
      error: "Queue not configured - will process synchronously",
    }
  }

  const fullPayload: SyncJobPayload = {
    ...payload,
    currentPage: 1,
    batchSize: config.batchSize || DEFAULT_CONFIG.batchSize!,
  }

  try {
    const response = await qstash.publishJSON({
      url: `${config.baseUrl}/api/sync/worker`,
      body: fullPayload,
      retries: config.retries || DEFAULT_CONFIG.retries!,
      // Exponential backoff: 1m, 2m, 4m
      callback: `${config.baseUrl}/api/sync/callback`,
      failureCallback: `${config.baseUrl}/api/sync/failure`,
    })

    return {
      success: true,
      messageId: response.messageId,
    }
  } catch (error: any) {
    console.error("[Queue] Failed to enqueue sync job:", error)
    return {
      success: false,
      error: error.message,
    }
  }
}

/**
 * Enqueue the next batch/page of a sync job
 */
export async function enqueueNextBatch(
  payload: SyncJobPayload,
  config: QueueConfig,
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const qstash = getQStashClient()

  if (!qstash) {
    return { success: false, error: "Queue not configured" }
  }

  try {
    const response = await qstash.publishJSON({
      url: `${config.baseUrl}/api/sync/worker`,
      body: {
        ...payload,
        currentPage: payload.currentPage + 1,
      },
      retries: config.retries || DEFAULT_CONFIG.retries!,
      // Add a small delay to avoid rate limiting
      delay: 2,
    })

    return {
      success: true,
      messageId: response.messageId,
    }
  } catch (error: any) {
    console.error("[Queue] Failed to enqueue next batch:", error)
    return {
      success: false,
      error: error.message,
    }
  }
}

/**
 * Check if queue is available
 */
export function isQueueAvailable(): boolean {
  return !!process.env.QSTASH_TOKEN
}

/**
 * Get queue status (for monitoring)
 */
export async function getQueueStatus(): Promise<{
  available: boolean
  pendingJobs?: number
}> {
  const qstash = getQStashClient()

  if (!qstash) {
    return { available: false }
  }

  return { available: true }
}
