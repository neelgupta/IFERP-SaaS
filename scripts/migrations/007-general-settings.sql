-- Migration: Add general settings fields to Organization
-- Run this migration to support timezone, locale, and currency settings

BEGIN;

ALTER TABLE "Organization"
ADD COLUMN IF NOT EXISTS "timezone" VARCHAR(50) DEFAULT 'UTC',
ADD COLUMN IF NOT EXISTS "locale" VARCHAR(10) DEFAULT 'en',
ADD COLUMN IF NOT EXISTS "defaultCurrency" VARCHAR(3) DEFAULT 'USD',
ADD COLUMN IF NOT EXISTS "ssoEnabled" BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS "twoFactorRequired" BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS "ipWhitelist" TEXT,
ADD COLUMN IF NOT EXISTS "sessionTimeout" INTEGER DEFAULT 30,
ADD COLUMN IF NOT EXISTS "maxLoginAttempts" INTEGER DEFAULT 5,
ADD COLUMN IF NOT EXISTS "requireEmailVerification" BOOLEAN DEFAULT true;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS "idx_organization_timezone" ON "Organization"("timezone");

COMMIT;

SELECT 'General Settings migration completed successfully' AS status;
