-- Migration: Add mail-tester API key fields to OrganizationEmailSettings
-- Run this after updating the Prisma schema

ALTER TABLE "OrganizationEmailSettings" 
ADD COLUMN IF NOT EXISTS "mailTesterApiKeyEncrypted" TEXT,
ADD COLUMN IF NOT EXISTS "mailTesterApiKeyLastFour" VARCHAR(4);

-- Verify the columns were added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'OrganizationEmailSettings' 
AND column_name IN ('mailTesterApiKeyEncrypted', 'mailTesterApiKeyLastFour');
