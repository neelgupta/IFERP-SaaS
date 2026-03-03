-- Migration: Add file storage configuration table
-- Run this migration to support configurable file storage (S3, R2, Blob, etc.)

BEGIN;

-- Create storage_config table for organization file storage settings
CREATE TABLE IF NOT EXISTS "storage_config" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "organization_id" UUID NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
  "provider" VARCHAR(50) NOT NULL DEFAULT 'local',
  "access_key" TEXT,
  "secret_key" TEXT,
  "bucket" VARCHAR(255),
  "region" VARCHAR(50),
  "endpoint" TEXT,
  "account_id" VARCHAR(255),
  "cdn_url" TEXT,
  "max_file_size" INTEGER DEFAULT 10,
  "allowed_file_types" TEXT[] DEFAULT ARRAY['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'gif'],
  "public_access" BOOLEAN DEFAULT false,
  "is_active" BOOLEAN DEFAULT true,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT "unique_org_storage_config" UNIQUE ("organization_id")
);

-- Create index for faster lookups by organization
CREATE INDEX IF NOT EXISTS "idx_storage_config_org" ON "storage_config"("organization_id");

-- Create index for active configs
CREATE INDEX IF NOT EXISTS "idx_storage_config_active" ON "storage_config"("is_active") WHERE "is_active" = true;

-- Add RLS policies
ALTER TABLE "storage_config" ENABLE ROW LEVEL SECURITY;

-- Policy: Organization admins can view their storage config
CREATE POLICY "storage_config_select_policy" ON "storage_config"
  FOR SELECT
  USING (
    "organization_id" IN (
      SELECT "organizationId" FROM "User" WHERE "id" = auth.uid()
    )
  );

-- Policy: Organization admins can insert their storage config
CREATE POLICY "storage_config_insert_policy" ON "storage_config"
  FOR INSERT
  WITH CHECK (
    "organization_id" IN (
      SELECT "organizationId" FROM "User" WHERE "id" = auth.uid() AND "role" IN ('ADMIN', 'SUPER_ADMIN')
    )
  );

-- Policy: Organization admins can update their storage config
CREATE POLICY "storage_config_update_policy" ON "storage_config"
  FOR UPDATE
  USING (
    "organization_id" IN (
      SELECT "organizationId" FROM "User" WHERE "id" = auth.uid() AND "role" IN ('ADMIN', 'SUPER_ADMIN')
    )
  );

-- Policy: Organization admins can delete their storage config
CREATE POLICY "storage_config_delete_policy" ON "storage_config"
  FOR DELETE
  USING (
    "organization_id" IN (
      SELECT "organizationId" FROM "User" WHERE "id" = auth.uid() AND "role" IN ('ADMIN', 'SUPER_ADMIN')
    )
  );

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_storage_config_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update updated_at
DROP TRIGGER IF EXISTS "storage_config_updated_at_trigger" ON "storage_config";
CREATE TRIGGER "storage_config_updated_at_trigger"
  BEFORE UPDATE ON "storage_config"
  FOR EACH ROW
  EXECUTE FUNCTION update_storage_config_updated_at();

COMMIT;

SELECT 'Storage Config migration completed successfully' AS status;
