-- ============================================================================
-- VERIFICATION QUERIES - Run after migration to confirm success
-- ============================================================================

-- 1. Verify sync_jobs columns
SELECT 
  'sync_jobs' as table_name,
  column_name,
  data_type,
  column_default
FROM information_schema.columns 
WHERE table_name = 'sync_jobs' 
  AND column_name IN (
    'total_records', 'processed_records', 'queue_message_id', 
    'current_page', 'total_pages', 'cursor', 'batch_size'
  )
ORDER BY column_name;

-- 2. Verify synced_contacts columns
SELECT 
  'synced_contacts' as table_name,
  column_name,
  data_type,
  column_default
FROM information_schema.columns 
WHERE table_name = 'synced_contacts' 
  AND column_name = 'sync_hash';

-- 3. Verify external_data_sources columns
SELECT 
  'external_data_sources' as table_name,
  column_name,
  data_type,
  column_default
FROM information_schema.columns 
WHERE table_name = 'external_data_sources' 
  AND column_name IN (
    'auto_sync_enabled', 'next_sync_at', 
    'rate_limit_remaining', 'rate_limit_reset_at'
  )
ORDER BY column_name;

-- 4. Verify sync_batches table exists
SELECT 
  'sync_batches' as table_name,
  COUNT(*) as column_count
FROM information_schema.columns 
WHERE table_name = 'sync_batches';

-- 5. Verify indexes
SELECT 
  indexname,
  tablename
FROM pg_indexes 
WHERE indexname IN (
  'idx_sync_jobs_queue_message_id',
  'idx_synced_contacts_sync_hash',
  'idx_external_data_sources_next_sync',
  'idx_sync_batches_job_id',
  'idx_sync_batches_status'
)
ORDER BY tablename, indexname;

-- 6. Verify helper function exists
SELECT 
  routine_name,
  routine_type
FROM information_schema.routines 
WHERE routine_name = 'get_sync_job_progress';

-- 7. Summary
SELECT '====== VERIFICATION SUMMARY ======' as message;
SELECT 
  (SELECT COUNT(*) FROM information_schema.columns 
   WHERE table_name = 'sync_jobs' 
   AND column_name IN ('total_records', 'processed_records', 'queue_message_id', 
                       'current_page', 'total_pages', 'cursor', 'batch_size')) as sync_jobs_new_columns,
  (SELECT COUNT(*) FROM information_schema.columns 
   WHERE table_name = 'synced_contacts' AND column_name = 'sync_hash') as synced_contacts_new_columns,
  (SELECT COUNT(*) FROM information_schema.columns 
   WHERE table_name = 'external_data_sources' 
   AND column_name IN ('auto_sync_enabled', 'next_sync_at', 
                       'rate_limit_remaining', 'rate_limit_reset_at')) as external_data_sources_new_columns,
  (SELECT COUNT(*) FROM information_schema.tables 
   WHERE table_name = 'sync_batches') as sync_batches_table_exists,
  (SELECT COUNT(*) FROM information_schema.routines 
   WHERE routine_name = 'get_sync_job_progress') as helper_function_exists;
