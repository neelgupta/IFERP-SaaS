-- =====================================================
-- Migration: Add Missing Sync Status Columns
-- Version: 006
-- Date: 2025-01-05
-- Description: Adds sync_status, records_synced, sync_error_message 
--              to external_data_sources and job_type, failed_records to sync_jobs
-- =====================================================

-- Safe to run multiple times (idempotent)

-- ===========================================
-- 1. ExternalDataSource - Add missing columns
-- ===========================================

-- Sync status tracking
ALTER TABLE external_data_sources 
  ADD COLUMN IF NOT EXISTS sync_status VARCHAR(20);

COMMENT ON COLUMN external_data_sources.sync_status IS 
  'Last sync status: SUCCESS, FAILED, PENDING, RUNNING';

-- Records synced count
ALTER TABLE external_data_sources 
  ADD COLUMN IF NOT EXISTS records_synced INTEGER;

COMMENT ON COLUMN external_data_sources.records_synced IS 
  'Total records synced in the last sync operation';

-- Sync error message
ALTER TABLE external_data_sources 
  ADD COLUMN IF NOT EXISTS sync_error_message TEXT;

COMMENT ON COLUMN external_data_sources.sync_error_message IS 
  'Error message from the last failed sync';


-- ===========================================
-- 2. SyncJob - Add missing columns
-- ===========================================

-- Job type
ALTER TABLE sync_jobs 
  ADD COLUMN IF NOT EXISTS job_type VARCHAR(50);

COMMENT ON COLUMN sync_jobs.job_type IS 
  'Type of sync job: FULL_SYNC, INCREMENTAL_SYNC, MANUAL';

-- Failed records (separate from contacts_failed for cron compatibility)
ALTER TABLE sync_jobs 
  ADD COLUMN IF NOT EXISTS failed_records INTEGER;

COMMENT ON COLUMN sync_jobs.failed_records IS 
  'Number of records that failed to sync';


-- ===========================================
-- 3. Add indexes for performance
-- ===========================================

CREATE INDEX IF NOT EXISTS idx_external_data_sources_sync_status 
  ON external_data_sources(sync_status);

CREATE INDEX IF NOT EXISTS idx_sync_jobs_job_type 
  ON sync_jobs(job_type);


-- ===========================================
-- 4. Verification
-- ===========================================

-- Run these queries to verify the migration:

-- Check ExternalDataSource columns
-- SELECT column_name, data_type 
-- FROM information_schema.columns 
-- WHERE table_name = 'external_data_sources' 
--   AND column_name IN ('sync_status', 'records_synced', 'sync_error_message');

-- Check SyncJob columns
-- SELECT column_name, data_type 
-- FROM information_schema.columns 
-- WHERE table_name = 'sync_jobs' 
--   AND column_name IN ('job_type', 'failed_records');

-- Expected: 5 rows total (3 + 2)
