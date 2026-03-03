-- ============================================================================
-- COMPLETE DATABASE SCHEMA SYNCHRONIZATION MIGRATION
-- ============================================================================
-- Purpose: Bring database in sync with Prisma schema and application code
-- Safe to run: YES (uses IF NOT EXISTS / IF EXISTS checks)
-- Run order: Can be run at any time, idempotent
-- ============================================================================

-- ============================================================================
-- 1. SYNC_JOBS TABLE - Add queue support and progress tracking columns
-- ============================================================================

-- Progress tracking columns
ALTER TABLE sync_jobs ADD COLUMN IF NOT EXISTS total_records INTEGER;
ALTER TABLE sync_jobs ADD COLUMN IF NOT EXISTS processed_records INTEGER;

-- Queue support columns
ALTER TABLE sync_jobs ADD COLUMN IF NOT EXISTS queue_message_id VARCHAR(255);
ALTER TABLE sync_jobs ADD COLUMN IF NOT EXISTS current_page INTEGER DEFAULT 0;
ALTER TABLE sync_jobs ADD COLUMN IF NOT EXISTS total_pages INTEGER;
ALTER TABLE sync_jobs ADD COLUMN IF NOT EXISTS cursor TEXT;
ALTER TABLE sync_jobs ADD COLUMN IF NOT EXISTS batch_size INTEGER DEFAULT 500;

-- Update status constraint to include QUEUED and CANCELLED
DO $$ 
BEGIN
  ALTER TABLE sync_jobs DROP CONSTRAINT IF EXISTS sync_jobs_status_check;
  ALTER TABLE sync_jobs ADD CONSTRAINT sync_jobs_status_check 
    CHECK (status IN ('PENDING', 'QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'));
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Status constraint update skipped: %', SQLERRM;
END $$;

-- Add index for queue message lookups
CREATE INDEX IF NOT EXISTS idx_sync_jobs_queue_message_id ON sync_jobs(queue_message_id);

-- Add comments for documentation
COMMENT ON COLUMN sync_jobs.queue_message_id IS 'QStash/queue message ID for tracking background job';
COMMENT ON COLUMN sync_jobs.current_page IS 'Current batch/page being processed';
COMMENT ON COLUMN sync_jobs.total_pages IS 'Total number of batches to process';
COMMENT ON COLUMN sync_jobs.cursor IS 'API pagination cursor for resuming sync';
COMMENT ON COLUMN sync_jobs.batch_size IS 'Number of records per batch (default 500)';


-- ============================================================================
-- 2. SYNCED_CONTACTS TABLE - Add sync hash for change detection
-- ============================================================================

ALTER TABLE synced_contacts ADD COLUMN IF NOT EXISTS sync_hash VARCHAR(64);

-- Add index for sync hash lookups (used in change detection)
CREATE INDEX IF NOT EXISTS idx_synced_contacts_sync_hash ON synced_contacts(sync_hash);

COMMENT ON COLUMN synced_contacts.sync_hash IS 'SHA-256 hash of contact data for change detection during sync';


-- ============================================================================
-- 3. EXTERNAL_DATA_SOURCES TABLE - Add auto-sync and rate limiting columns
-- ============================================================================

-- Auto-sync configuration
ALTER TABLE external_data_sources ADD COLUMN IF NOT EXISTS auto_sync_enabled BOOLEAN DEFAULT true;
ALTER TABLE external_data_sources ADD COLUMN IF NOT EXISTS next_sync_at TIMESTAMPTZ;

-- Rate limiting columns
ALTER TABLE external_data_sources ADD COLUMN IF NOT EXISTS rate_limit_remaining INTEGER;
ALTER TABLE external_data_sources ADD COLUMN IF NOT EXISTS rate_limit_reset_at TIMESTAMPTZ;

-- Add index for auto-sync scheduling queries
CREATE INDEX IF NOT EXISTS idx_external_data_sources_next_sync 
  ON external_data_sources(next_sync_at) 
  WHERE auto_sync_enabled = true;

COMMENT ON COLUMN external_data_sources.auto_sync_enabled IS 'Whether automatic sync is enabled for this source';
COMMENT ON COLUMN external_data_sources.next_sync_at IS 'Next scheduled automatic sync time';
COMMENT ON COLUMN external_data_sources.rate_limit_remaining IS 'Remaining API rate limit quota';
COMMENT ON COLUMN external_data_sources.rate_limit_reset_at IS 'When the rate limit quota resets';


-- ============================================================================
-- 4. SYNC_BATCHES TABLE - NEW table for detailed batch tracking
-- ============================================================================

CREATE TABLE IF NOT EXISTS sync_batches (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  job_id TEXT NOT NULL,
  
  batch_number INTEGER NOT NULL,
  status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED')),
  
  records_in_batch INTEGER DEFAULT 0,
  records_processed INTEGER DEFAULT 0,
  records_failed INTEGER DEFAULT 0,
  
  cursor_start TEXT,
  cursor_end TEXT,
  
  error_message TEXT,
  
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT fk_sync_batches_job FOREIGN KEY (job_id) 
    REFERENCES sync_jobs(id) ON DELETE CASCADE
);

-- Add indexes for common queries
CREATE INDEX IF NOT EXISTS idx_sync_batches_job_id ON sync_batches(job_id);
CREATE INDEX IF NOT EXISTS idx_sync_batches_status ON sync_batches(status);

COMMENT ON TABLE sync_batches IS 'Tracks individual batches within a sync job for progress monitoring';
COMMENT ON COLUMN sync_batches.batch_number IS 'Sequential batch number within the job';
COMMENT ON COLUMN sync_batches.cursor_start IS 'API cursor position at start of batch';
COMMENT ON COLUMN sync_batches.cursor_end IS 'API cursor position at end of batch';


-- ============================================================================
-- 5. HELPER FUNCTION - Get sync job progress with batch details
-- ============================================================================

CREATE OR REPLACE FUNCTION get_sync_job_progress(p_job_id TEXT)
RETURNS TABLE (
  job_id TEXT,
  status VARCHAR,
  total_records INTEGER,
  processed_records INTEGER,
  progress_percent NUMERIC,
  total_batches BIGINT,
  completed_batches BIGINT,
  failed_batches BIGINT,
  current_batch INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sj.id as job_id,
    sj.status,
    sj.total_records,
    sj.processed_records,
    CASE 
      WHEN sj.total_records > 0 THEN 
        ROUND((sj.processed_records::NUMERIC / sj.total_records::NUMERIC) * 100, 2)
      ELSE 0 
    END as progress_percent,
    COUNT(sb.id) as total_batches,
    COUNT(sb.id) FILTER (WHERE sb.status = 'COMPLETED') as completed_batches,
    COUNT(sb.id) FILTER (WHERE sb.status = 'FAILED') as failed_batches,
    sj.current_page as current_batch
  FROM sync_jobs sj
  LEFT JOIN sync_batches sb ON sb.job_id = sj.id
  WHERE sj.id = p_job_id
  GROUP BY sj.id, sj.status, sj.total_records, sj.processed_records, sj.current_page;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION get_sync_job_progress IS 'Returns sync job progress with batch statistics';


-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
-- Run verification: psql $DATABASE_URL -f scripts/migrations/schema-sync-verify.sql
-- ============================================================================
