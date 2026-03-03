-- Add custom domain fields to Organization table
-- Run this migration to enable the Custom Domain feature

-- Add subdomain field (unique, nullable)
ALTER TABLE "Organization" 
ADD COLUMN IF NOT EXISTS "subdomain" TEXT UNIQUE;

-- Add primaryDomain field (unique, nullable)
ALTER TABLE "Organization" 
ADD COLUMN IF NOT EXISTS "primaryDomain" TEXT UNIQUE;

-- Add domainVerified field (boolean, default false)
ALTER TABLE "Organization" 
ADD COLUMN IF NOT EXISTS "domainVerified" BOOLEAN DEFAULT false;

-- Add domainVerificationToken field (nullable)
ALTER TABLE "Organization" 
ADD COLUMN IF NOT EXISTS "domainVerificationToken" TEXT;

-- Create index on primaryDomain for faster lookups
CREATE INDEX IF NOT EXISTS "Organization_primaryDomain_idx" ON "Organization"("primaryDomain");

-- Create index on subdomain for faster lookups
CREATE INDEX IF NOT EXISTS "Organization_subdomain_idx" ON "Organization"("subdomain");
