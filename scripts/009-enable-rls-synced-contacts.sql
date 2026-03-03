-- =====================================================
-- RLS POLICIES FOR SYNCED CONTACTS AND DATA SOURCES
-- Run this script to enable RLS on sync-related tables
-- =====================================================

-- Enable RLS on synced_contacts
ALTER TABLE synced_contacts ENABLE ROW LEVEL SECURITY;

-- Enable RLS on external_data_sources  
ALTER TABLE external_data_sources ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (for idempotency)
DROP POLICY IF EXISTS "org_isolation_synced_contacts" ON synced_contacts;
DROP POLICY IF EXISTS "org_isolation_external_data_sources" ON external_data_sources;

-- synced_contacts: Organization isolation
CREATE POLICY "org_isolation_synced_contacts" ON synced_contacts
  FOR ALL USING ("organizationId" = current_setting('app.current_org_id', true));

-- external_data_sources: Organization isolation
CREATE POLICY "org_isolation_external_data_sources" ON external_data_sources
  FOR ALL USING ("organizationId" = current_setting('app.current_org_id', true));

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_synced_contacts_org_id ON synced_contacts("organizationId");
CREATE INDEX IF NOT EXISTS idx_synced_contacts_email ON synced_contacts(email);
CREATE INDEX IF NOT EXISTS idx_synced_contacts_datasource ON synced_contacts("dataSourceId");
CREATE INDEX IF NOT EXISTS idx_external_data_sources_org_id ON external_data_sources("organizationId");

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON synced_contacts TO PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON external_data_sources TO PUBLIC;
