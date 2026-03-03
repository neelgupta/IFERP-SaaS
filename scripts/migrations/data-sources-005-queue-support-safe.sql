-- ============================================================================
-- Safe, Idempotent Migration for Queue-Based Bulk Sync Support
-- ============================================================================
-- This migration can be run multiple times without errors.
-- It adds all required columns and tables for the queue-based sync system.
-- ============================================================================

-- 1. Add queue-related columns to sync_jobs table
-- These columns track queue state and pagination for batch processing
ALTER TABLE sync_jobs ADD COLUMN IF NOT EXISTS queue_message_id VARCHAR(255);
ALTER TABLE sync_jobs ADD COLUMN IF NOT EXISTS current_page INTEGER DEFAULT 0;
ALTER TABLE sync_jobs ADD COLUMN IF NOT EXISTS total_pages INTEGER;
ALTER TABLE sync_jobs ADD COLUMN IF NOT EXISTS cursor TEXT;
ALTER TABLE sync_jobs ADD COLUMN IF NOT EXISTS batch_size INTEGER DEFAULT 500;

-- 2. Update status constraint to include QUEUED and CANCELLED statuses
-- Using DO block to handle constraint gracefully
DO $$ 
BEGIN
  -- Drop old constraint if exists
  ALTER TABLE sync_jobs DROP CONSTRAINT IF EXISTS sync_jobs_status_check;
  
  -- Add new constraint with additional statuses
  ALTER TABLE sync_jobs ADD CONSTRAINT sync_jobs_status_check 
    CHECK (status IN ('PENDING', 'QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'));
    
  RAISE NOTICE 'Updated sync_jobs status constraint successfully';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Could not update status constraint: %. This may be okay if constraint already exists with correct values.', SQLERRM;
END $$;

-- 3. Add rate limit tracking columns to external_data_sources
-- These help manage API rate limits for external services
ALTER TABLE external_data_sources ADD COLUMN IF NOT EXISTS rate_limit_remaining INTEGER;
ALTER TABLE external_data_sources ADD COLUMN IF NOT EXISTS rate_limit_reset_at TIMESTAMPTZ;

-- 4. Create sync_batches table for detailed batch tracking
-- This table tracks individual batches within a sync job for progress monitoring
CREATE TABLE IF NOT EXISTS sync_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES sync_jobs(id) ON DELETE CASCADE,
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
  
  -- Ensure unique batch numbers per job
  UNIQUE(job_id, batch_number)
);

-- 5. Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_sync_batches_job_id ON sync_batches(job_id);
CREATE INDEX IF NOT EXISTS idx_sync_batches_status ON sync_batches(status);
CREATE INDEX IF NOT EXISTS idx_sync_jobs_queue_message_id ON sync_jobs(queue_message_id);
CREATE INDEX IF NOT EXISTS idx_sync_jobs_status_org ON sync_jobs(status, organization_id);

-- 6. Add helpful comments for documentation
COMMENT ON COLUMN sync_jobs.queue_message_id IS 'QStash message ID for tracking background job';
COMMENT ON COLUMN sync_jobs.current_page IS 'Current batch/page being processed (0-indexed)';
COMMENT ON COLUMN sync_jobs.total_pages IS 'Total estimated pages/batches to process';
COMMENT ON COLUMN sync_jobs.cursor IS 'Pagination cursor from external API for resuming';
COMMENT ON COLUMN sync_jobs.batch_size IS 'Number of records per batch (default 500)';
COMMENT ON COLUMN external_data_sources.rate_limit_remaining IS 'Remaining API calls before rate limit';
COMMENT ON COLUMN external_data_sources.rate_limit_reset_at IS 'When rate limit resets';
COMMENT ON TABLE sync_batches IS 'Tracks individual batches within a sync job for progress monitoring';

-- 7. Create helper function to get sync job progress
CREATE OR REPLACE FUNCTION get_sync_job_progress(p_job_id UUID)
RETURNS TABLE (
  job_id UUID,
  status VARCHAR,
  total_batches BIGINT,
  completed_batches BIGINT,
  failed_batches BIGINT,
  total_records INTEGER,
  processed_records INTEGER,
  progress_percentage NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sj.id as job_id,
    sj.status,
    COUNT(sb.id) as total_batches,
    COUNT(sb.id) FILTER (WHERE sb.status = 'COMPLETED') as completed_batches,
    COUNT(sb.id) FILTER (WHERE sb.status = 'FAILED') as failed_batches,
    sj.total_records,
    sj.processed_records,
    CASE 
      WHEN sj.total_records > 0 
      THEN ROUND((sj.processed_records::NUMERIC / sj.total_records::NUMERIC) * 100, 2)
      ELSE 0
    END as progress_percentage
  FROM sync_jobs sj
  LEFT JOIN sync_batches sb ON sb.job_id = sj.id
  WHERE sj.id = p_job_id
  GROUP BY sj.id, sj.status, sj.total_records, sj.processed_records;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION get_sync_job_progress IS 'Returns progress information for a sync job including batch status';

-- ============================================================================
-- Verification queries (run manually to verify migration success)
-- ============================================================================
-- 
-- Check sync_jobs columns:
-- SELECT column_name, data_type, column_default
-- FROM information_schema.columns 
-- WHERE table_name = 'sync_jobs' 
--   AND column_name IN ('queue_message_id', 'current_page', 'total_pages', 'cursor', 'batch_size');
--
-- Check sync_batches table exists:
-- SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'sync_batches');
--
-- Check status constraint values:
-- SELECT conname, pg_get_constraintdef(oid) 
-- FROM pg_constraint 
-- WHERE conname = 'sync_jobs_status_check';
--
-- Test progress function:
-- SELECT * FROM get_sync_job_progress('your-job-id-here');
-- ============================================================================

-- Log completion
DO $$ 
BEGIN
  RAISE NOTICE '============================================================================';
  RAISE NOTICE 'Migration data-sources-005-queue-support-safe.sql completed successfully!';
  RAISE NOTICE '============================================================================';
END $$;
