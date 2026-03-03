-- Migration to add missing columns for automatic sync functionality

-- Add is_active column to external_data_sources if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'external_data_sources' AND column_name = 'is_active'
  ) THEN
    ALTER TABLE external_data_sources ADD COLUMN is_active BOOLEAN DEFAULT true;
  END IF;
END $$;

-- Add auto_sync column to external_data_sources if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'external_data_sources' AND column_name = 'auto_sync'
  ) THEN
    ALTER TABLE external_data_sources ADD COLUMN auto_sync BOOLEAN DEFAULT true;
  END IF;
END $$;

-- Add sync_status column if not exists (for tracking last sync result)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'external_data_sources' AND column_name = 'sync_status'
  ) THEN
    ALTER TABLE external_data_sources ADD COLUMN sync_status VARCHAR(20) DEFAULT 'PENDING';
  END IF;
END $$;

-- Update existing records to have auto_sync enabled by default
UPDATE external_data_sources 
SET auto_sync = true, is_active = true 
WHERE auto_sync IS NULL OR is_active IS NULL;

-- Create sync_jobs table if not exists (for tracking sync job history)
CREATE TABLE IF NOT EXISTS sync_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  source_id UUID NOT NULL REFERENCES external_data_sources(id) ON DELETE CASCADE,
  job_type VARCHAR(50) NOT NULL DEFAULT 'FULL_SYNC',
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED')),
  total_records INTEGER DEFAULT 0,
  processed_records INTEGER DEFAULT 0,
  failed_records INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for sync_jobs
CREATE INDEX IF NOT EXISTS idx_sync_jobs_source ON sync_jobs(source_id);
CREATE INDEX IF NOT EXISTS idx_sync_jobs_org ON sync_jobs(organization_id);
CREATE INDEX IF NOT EXISTS idx_sync_jobs_status ON sync_jobs(status);
CREATE INDEX IF NOT EXISTS idx_sync_jobs_created ON sync_jobs(created_at DESC);

-- Create index for auto_sync filtering
CREATE INDEX IF NOT EXISTS idx_external_data_sources_auto_sync ON external_data_sources(auto_sync) WHERE auto_sync = true;
CREATE INDEX IF NOT EXISTS idx_external_data_sources_active ON external_data_sources(is_active) WHERE is_active = true;
