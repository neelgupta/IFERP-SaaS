-- Migration to add queue support columns for sync jobs

-- Add queue-related columns to sync_jobs
ALTER TABLE sync_jobs 
ADD COLUMN IF NOT EXISTS queue_message_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS current_page INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS total_pages INTEGER,
ADD COLUMN IF NOT EXISTS cursor TEXT,
ADD COLUMN IF NOT EXISTS batch_size INTEGER DEFAULT 500;

-- Add index for queue message lookup
CREATE INDEX IF NOT EXISTS idx_sync_jobs_queue_message 
ON sync_jobs(queue_message_id) 
WHERE queue_message_id IS NOT NULL;

-- Update status enum to include QUEUED
-- Note: If using CHECK constraint, update it
ALTER TABLE sync_jobs 
DROP CONSTRAINT IF EXISTS sync_jobs_status_check;

ALTER TABLE sync_jobs 
ADD CONSTRAINT sync_jobs_status_check 
CHECK (status IN ('PENDING', 'QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'));

-- Add rate_limit_remaining column for tracking API limits
ALTER TABLE external_data_sources
ADD COLUMN IF NOT EXISTS rate_limit_remaining INTEGER,
ADD COLUMN IF NOT EXISTS rate_limit_reset_at TIMESTAMP WITH TIME ZONE;

-- Create sync_batches table for detailed batch tracking
CREATE TABLE IF NOT EXISTS sync_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES sync_jobs(id) ON DELETE CASCADE,
  batch_number INTEGER NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  records_in_batch INTEGER DEFAULT 0,
  records_processed INTEGER DEFAULT 0,
  records_failed INTEGER DEFAULT 0,
  cursor_start TEXT,
  cursor_end TEXT,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for sync_batches
CREATE INDEX IF NOT EXISTS idx_sync_batches_job ON sync_batches(job_id);
CREATE INDEX IF NOT EXISTS idx_sync_batches_status ON sync_batches(status);

-- Add comments for documentation
COMMENT ON TABLE sync_batches IS 'Tracks individual batches within a sync job for detailed progress monitoring';
COMMENT ON COLUMN sync_jobs.queue_message_id IS 'QStash message ID for queue-based sync jobs';
COMMENT ON COLUMN sync_jobs.batch_size IS 'Number of records processed per batch';
