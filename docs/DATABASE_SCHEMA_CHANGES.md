# Database Schema Changes - Developer Reference

This document contains all database schema changes required to synchronize the Prisma schema with the application code. For **local/self-hosted deployments**.

---

## Quick Start

\`\`\`bash
# 1. Run the sync status migration (all data source columns)
psql $DATABASE_URL -f scripts/migrations/data-sources-006-sync-status.sql

# 2. Regenerate Prisma client
npx prisma generate

# 3. Verify changes
psql $DATABASE_URL -f scripts/migrations/schema-sync-verify.sql
\`\`\`

---

## Overview

| Category | Changes |
|----------|---------|
| Modified Models | 3 (SyncJob, SyncedContact, ExternalDataSource) |
| New Models | 1 (SyncBatch) |
| New Columns | 18 |
| New Indexes | 6 |

---

## 1. ExternalDataSource Model

### New Columns

| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `auto_sync_enabled` | BOOLEAN | true | Enable automatic sync |
| `next_sync_at` | TIMESTAMPTZ | NULL | Next scheduled sync time |
| `rate_limit_remaining` | INTEGER | NULL | API rate limit remaining |
| `rate_limit_reset_at` | TIMESTAMPTZ | NULL | When rate limit resets |
| `sync_status` | VARCHAR(20) | NULL | SUCCESS, FAILED, PENDING, RUNNING |
| `records_synced` | INTEGER | NULL | Records synced in last sync |
| `sync_error_message` | TEXT | NULL | Last sync error message |

---

## 2. SyncJob Model

### New Columns

| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `job_type` | VARCHAR(50) | NULL | FULL_SYNC, INCREMENTAL_SYNC, MANUAL_SYNC, AUTO_SYNC |
| `failed_records` | INTEGER | 0 | Number of failed records |
| `total_records` | INTEGER | NULL | Total records to sync |
| `processed_records` | INTEGER | NULL | Records processed so far |
| `queue_message_id` | VARCHAR(255) | NULL | QStash/queue message ID |
| `current_page` | INTEGER | 0 | Current batch being processed |
| `total_pages` | INTEGER | NULL | Total batches to process |
| `cursor` | TEXT | NULL | Pagination cursor for API |
| `batch_size` | INTEGER | 500 | Records per batch |

### Status Values
- `PENDING` - Job created, not started
- `QUEUED` - Job queued for background processing
- `RUNNING` - Job currently executing
- `COMPLETED` - Job finished successfully
- `FAILED` - Job failed with error
- `CANCELLED` - Job was cancelled

---

## 3. SyncedContact Model

### New Columns

| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `sync_hash` | VARCHAR(64) | NULL | SHA-256 hash for change detection |

---

## 4. SyncBatch Model (NEW)

| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `id` | UUID | auto | Primary key |
| `job_id` | UUID | required | Foreign key to sync_jobs |
| `batch_number` | INTEGER | required | Batch sequence number |
| `status` | VARCHAR(20) | PENDING | PENDING, RUNNING, COMPLETED, FAILED |
| `records_in_batch` | INTEGER | 0 | Total records in batch |
| `records_processed` | INTEGER | 0 | Successfully processed |
| `records_failed` | INTEGER | 0 | Failed records |
| `cursor_start` | TEXT | NULL | Starting cursor |
| `cursor_end` | TEXT | NULL | Ending cursor |
| `error_message` | TEXT | NULL | Error details |
| `started_at` | TIMESTAMPTZ | NULL | When batch started |
| `completed_at` | TIMESTAMPTZ | NULL | When batch completed |
| `created_at` | TIMESTAMPTZ | NOW() | Creation timestamp |

---

## Migration Files

| File | Purpose |
|------|---------|
| `data-sources-006-sync-status.sql` | All sync-related columns (recommended) |
| `schema-sync-complete.sql` | Comprehensive migration (alternative) |
| `schema-sync-verify.sql` | Verification queries |

---

## Troubleshooting

### Error: Column already exists
The migration uses `IF NOT EXISTS` - safe to re-run.

### Error: Table sync_batches already exists
The migration uses `CREATE TABLE IF NOT EXISTS` - safe to re-run.

### Prisma client out of sync
Run `npx prisma generate` after schema changes.

### Cron job fails with "column does not exist"
Run the `data-sources-006-sync-status.sql` migration.
