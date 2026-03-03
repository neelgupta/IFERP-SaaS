-- Migration: Update Custom Domains for CNAME-based architecture
-- Version: 002
-- Description: Add cnameTarget tracking and deprecate IP-based fields

-- Add cnameTarget column to track what CNAME target was used
ALTER TABLE "CustomDomain" 
ADD COLUMN IF NOT EXISTS "cnameTarget" TEXT;

-- Add column to track if this is using legacy A record
ALTER TABLE "CustomDomain" 
ADD COLUMN IF NOT EXISTS "isLegacyARecord" BOOLEAN DEFAULT false;

-- Update existing records to use current CNAME target
-- (Run this after setting PLATFORM_CNAME_TARGET env var)
-- UPDATE "CustomDomain" SET "cnameTarget" = 'proxy.icmahcph.com' WHERE "cnameTarget" IS NULL;

-- Add index for cnameTarget lookups
CREATE INDEX IF NOT EXISTS "CustomDomain_cnameTarget_idx" ON "CustomDomain"("cnameTarget");

-- Comment: The verification flow remains the same, but now all CNAME
-- records point to the platform's stable CNAME target instead of
-- direct IP addresses or the platform domain itself.
