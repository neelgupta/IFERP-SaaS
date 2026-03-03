/**
 * Batch Processor for Contact Sync
 *
 * Handles efficient batch inserts/updates with:
 * - Chunked processing to avoid memory issues
 * - Batch upserts for database efficiency
 * - Progress tracking
 * - Error aggregation
 */

import { createClient } from "@/lib/supabase/server"
import crypto from "crypto"
import type { Contact, SyncResult, SourceType } from "./contact-sync-service"

const BATCH_SIZE = 500 // Process 500 contacts at a time
const MAX_ERRORS_TO_TRACK = 100

interface BatchResult {
  added: number
  updated: number
  skipped: number
  failed: number
  errors: Array<{ email: string; error: string }>
}

/**
 * Generate hash for change detection
 */
function generateContactHash(contact: Contact): string {
  const data = JSON.stringify({
    email: contact.email?.toLowerCase(),
    name: contact.name,
    first_name: contact.first_name,
    last_name: contact.last_name,
    phone: contact.phone,
    company: contact.company,
    job_title: contact.job_title,
    department: contact.department,
    city: contact.city,
    country: contact.country,
    custom_fields: contact.custom_fields,
  })
  return crypto.createHash("sha256").update(data).digest("hex")
}

/**
 * Validate email format
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Process a batch of contacts with efficient database operations
 */
export async function processBatch(
  organizationId: string,
  sourceId: string,
  sourceType: SourceType,
  contacts: Contact[],
): Promise<BatchResult> {
  const result: BatchResult = {
    added: 0,
    updated: 0,
    skipped: 0,
    failed: 0,
    errors: [],
  }

  if (contacts.length === 0) {
    return result
  }

  const supabase = await createClient()

  // Filter valid emails and prepare data
  const validContacts: Array<Contact & { hash: string }> = []

  for (const contact of contacts) {
    if (!contact.email || !isValidEmail(contact.email)) {
      result.skipped++
      continue
    }
    validContacts.push({
      ...contact,
      email: contact.email.toLowerCase().trim(),
      hash: generateContactHash(contact),
    })
  }

  if (validContacts.length === 0) {
    return result
  }

  // Get existing contacts by email for comparison
  const emails = validContacts.map((c) => c.email)

  const { data: existingContacts, error: fetchError } = await supabase
    .from("synced_contacts")
    .select("id, email, sync_hash")
    .eq("organization_id", organizationId)
    .in("email", emails)

  if (fetchError) {
    console.error("[BatchProcessor] Failed to fetch existing contacts:", fetchError)
    result.failed = validContacts.length
    result.errors.push({ email: "batch", error: fetchError.message })
    return result
  }

  // Create lookup map
  const existingMap = new Map((existingContacts || []).map((c) => [c.email, { id: c.id, hash: c.sync_hash }]))

  // Separate into inserts and updates
  const toInsert: any[] = []
  const toUpdate: Array<{ id: string; data: any }> = []
  const now = new Date().toISOString()

  for (const contact of validContacts) {
    const existing = existingMap.get(contact.email)

    const contactData = {
      organization_id: organizationId,
      source_id: sourceId,
      source_type: sourceType,
      external_id: contact.external_id,
      email: contact.email,
      name: contact.name,
      first_name: contact.first_name,
      last_name: contact.last_name,
      phone: contact.phone,
      company: contact.company,
      job_title: contact.job_title,
      department: contact.department,
      city: contact.city,
      state: contact.state,
      country: contact.country,
      postal_code: contact.postal_code,
      custom_fields: contact.custom_fields || {},
      tags: contact.tags || [],
      sync_hash: contact.hash,
      synced_at: now,
      updated_at: now,
    }

    if (existing) {
      // Skip if unchanged
      if (existing.hash === contact.hash) {
        result.skipped++
        continue
      }
      toUpdate.push({ id: existing.id, data: contactData })
    } else {
      toInsert.push({
        ...contactData,
        status: "ACTIVE",
        subscribed_at: now,
      })
    }
  }

  // Batch insert new contacts
  if (toInsert.length > 0) {
    const { error: insertError } = await supabase.from("synced_contacts").insert(toInsert)

    if (insertError) {
      console.error("[BatchProcessor] Batch insert failed:", insertError)
      result.failed += toInsert.length
      if (result.errors.length < MAX_ERRORS_TO_TRACK) {
        result.errors.push({ email: "batch_insert", error: insertError.message })
      }
    } else {
      result.added = toInsert.length
    }
  }

  // Batch update existing contacts
  // Note: Supabase doesn't support batch updates, so we do them in parallel
  if (toUpdate.length > 0) {
    const updatePromises = toUpdate.map(({ id, data }) =>
      supabase
        .from("synced_contacts")
        .update(data)
        .eq("id", id)
        .then(({ error }) => ({ id, error })),
    )

    const updateResults = await Promise.all(updatePromises)

    for (const { id, error } of updateResults) {
      if (error) {
        result.failed++
        if (result.errors.length < MAX_ERRORS_TO_TRACK) {
          result.errors.push({ email: id, error: error.message })
        }
      } else {
        result.updated++
      }
    }
  }

  return result
}

/**
 * Process contacts in streaming fashion with pagination
 */
export async function processContactsStreaming(
  organizationId: string,
  sourceId: string,
  sourceType: SourceType,
  fetchPage: (cursor?: string) => Promise<{
    contacts: Contact[]
    cursor?: string
    hasMore: boolean
  }>,
  onProgress?: (progress: {
    processed: number
    added: number
    updated: number
    skipped: number
    failed: number
  }) => void,
): Promise<SyncResult> {
  const startTime = Date.now()

  const totals: SyncResult = {
    success: true,
    recordsAdded: 0,
    recordsUpdated: 0,
    recordsSkipped: 0,
    recordsFailed: 0,
    errors: [],
    duration: 0,
  }

  let cursor: string | undefined
  let hasMore = true
  let pageCount = 0
  const MAX_PAGES = 200 // Safety limit: 200 pages * 500 = 100,000 contacts

  while (hasMore && pageCount < MAX_PAGES) {
    pageCount++

    // Fetch a page of contacts
    const page = await fetchPage(cursor)

    if (page.contacts.length === 0) {
      break
    }

    // Process in chunks of BATCH_SIZE
    for (let i = 0; i < page.contacts.length; i += BATCH_SIZE) {
      const chunk = page.contacts.slice(i, i + BATCH_SIZE)
      const batchResult = await processBatch(organizationId, sourceId, sourceType, chunk)

      totals.recordsAdded += batchResult.added
      totals.recordsUpdated += batchResult.updated
      totals.recordsSkipped += batchResult.skipped
      totals.recordsFailed += batchResult.failed

      if (batchResult.errors.length > 0 && totals.errors.length < MAX_ERRORS_TO_TRACK) {
        totals.errors.push(
          ...batchResult.errors.map((e) => ({
            record: { email: e.email },
            error: e.error,
          })),
        )
      }

      // Report progress
      if (onProgress) {
        onProgress({
          processed: totals.recordsAdded + totals.recordsUpdated + totals.recordsSkipped + totals.recordsFailed,
          added: totals.recordsAdded,
          updated: totals.recordsUpdated,
          skipped: totals.recordsSkipped,
          failed: totals.recordsFailed,
        })
      }
    }

    cursor = page.cursor
    hasMore = page.hasMore
  }

  totals.success = totals.recordsFailed === 0
  totals.duration = Date.now() - startTime

  return totals
}

/**
 * Process a single batch for queue worker
 */
export async function processQueueBatch(
  jobId: string,
  organizationId: string,
  sourceId: string,
  sourceType: SourceType,
  contacts: Contact[],
): Promise<BatchResult & { jobId: string }> {
  const result = await processBatch(organizationId, sourceId, sourceType, contacts)
  return { ...result, jobId }
}
