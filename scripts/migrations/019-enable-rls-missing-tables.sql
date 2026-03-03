-- Enable RLS on tables that are missing policies
-- Tables: synced_contacts, external_data_sources, MessagingContactViolation

-- =====================================================
-- STEP 1: Enable RLS on missing tables
-- =====================================================

-- Enable RLS (IF NOT EXISTS pattern with DO block)
DO $$ 
BEGIN
  -- synced_contacts
  IF NOT EXISTS (
    SELECT 1 FROM pg_tables WHERE tablename = 'synced_contacts' AND rowsecurity = true
  ) THEN
    ALTER TABLE "synced_contacts" ENABLE ROW LEVEL SECURITY;
  END IF;

  -- external_data_sources
  IF NOT EXISTS (
    SELECT 1 FROM pg_tables WHERE tablename = 'external_data_sources' AND rowsecurity = true
  ) THEN
    ALTER TABLE "external_data_sources" ENABLE ROW LEVEL SECURITY;
  END IF;

  -- MessagingContactViolation (if exists)
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'MessagingContactViolation') THEN
    ALTER TABLE "MessagingContactViolation" ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

-- =====================================================
-- STEP 2: Create RLS Policies for synced_contacts
-- =====================================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "synced_contacts_org_isolation" ON "synced_contacts";
DROP POLICY IF EXISTS "synced_contacts_select" ON "synced_contacts";
DROP POLICY IF EXISTS "synced_contacts_insert" ON "synced_contacts";
DROP POLICY IF EXISTS "synced_contacts_update" ON "synced_contacts";
DROP POLICY IF EXISTS "synced_contacts_delete" ON "synced_contacts";

-- Create comprehensive policies for synced_contacts
CREATE POLICY "synced_contacts_select" ON "synced_contacts"
  FOR SELECT USING (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

CREATE POLICY "synced_contacts_insert" ON "synced_contacts"
  FOR INSERT WITH CHECK (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN', 'ADMIN', 'ORG_ADMIN')
  );

CREATE POLICY "synced_contacts_update" ON "synced_contacts"
  FOR UPDATE USING (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN', 'ADMIN', 'ORG_ADMIN')
  );

CREATE POLICY "synced_contacts_delete" ON "synced_contacts"
  FOR DELETE USING (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN', 'ADMIN', 'ORG_ADMIN')
  );

-- =====================================================
-- STEP 3: Create RLS Policies for external_data_sources
-- =====================================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "external_data_sources_org_isolation" ON "external_data_sources";
DROP POLICY IF EXISTS "external_data_sources_select" ON "external_data_sources";
DROP POLICY IF EXISTS "external_data_sources_insert" ON "external_data_sources";
DROP POLICY IF EXISTS "external_data_sources_update" ON "external_data_sources";
DROP POLICY IF EXISTS "external_data_sources_delete" ON "external_data_sources";

-- Create comprehensive policies for external_data_sources
CREATE POLICY "external_data_sources_select" ON "external_data_sources"
  FOR SELECT USING (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

CREATE POLICY "external_data_sources_insert" ON "external_data_sources"
  FOR INSERT WITH CHECK (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN', 'ADMIN', 'ORG_ADMIN')
  );

CREATE POLICY "external_data_sources_update" ON "external_data_sources"
  FOR UPDATE USING (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN', 'ADMIN', 'ORG_ADMIN')
  );

CREATE POLICY "external_data_sources_delete" ON "external_data_sources"
  FOR DELETE USING (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN', 'ADMIN', 'ORG_ADMIN')
  );

-- =====================================================
-- STEP 4: Create RLS Policies for MessagingContactViolation (if exists)
-- =====================================================

DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'MessagingContactViolation') THEN
    -- Drop existing policies
    DROP POLICY IF EXISTS "MessagingContactViolation_org_isolation" ON "MessagingContactViolation";
    
    -- Create policy
    EXECUTE 'CREATE POLICY "MessagingContactViolation_org_isolation" ON "MessagingContactViolation"
      FOR ALL USING (
        "organizationId" = current_setting(''app.organization_id'', true)::text
        OR current_setting(''app.user_role'', true) IN (''SUPERADMIN'', ''SUPER_ADMIN'')
      )';
  END IF;
END $$;

-- =====================================================
-- STEP 5: Create indexes for better RLS performance
-- =====================================================

-- Add indexes on organizationId for faster policy evaluation
CREATE INDEX IF NOT EXISTS "idx_synced_contacts_org_id" ON "synced_contacts" ("organizationId");
CREATE INDEX IF NOT EXISTS "idx_external_data_sources_org_id" ON "external_data_sources" ("organizationId");

-- =====================================================
-- STEP 6: Grant necessary permissions
-- =====================================================

-- These grants ensure the application can access the tables
GRANT SELECT, INSERT, UPDATE, DELETE ON "synced_contacts" TO PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON "external_data_sources" TO PUBLIC;
