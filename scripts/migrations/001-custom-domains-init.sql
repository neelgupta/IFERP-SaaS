-- ============================================================================
-- Migration: 001 - Initialize Custom Domains Table
-- Description: Creates the CustomDomain table for whitelabel domain management
-- Version: 1.0.0
-- Date: 2025-01-01
-- ============================================================================

-- Create enum types
DO $$ BEGIN
    CREATE TYPE "SslStatus" AS ENUM ('PENDING', 'PROVISIONING', 'ACTIVE', 'FAILED', 'EXPIRED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "DomainStatus" AS ENUM ('PENDING', 'VERIFYING', 'ACTIVE', 'FAILED', 'SUSPENDED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create CustomDomain table
CREATE TABLE IF NOT EXISTS "CustomDomain" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    
    -- Domain details
    "domain" TEXT NOT NULL,
    "isApexDomain" BOOLEAN NOT NULL DEFAULT false,
    "subdomain" TEXT,
    "baseDomain" TEXT NOT NULL,
    
    -- Verification
    "verificationToken" TEXT NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedAt" TIMESTAMP(3),
    "verificationMethod" TEXT NOT NULL DEFAULT 'dns_txt',
    "lastVerificationCheck" TIMESTAMP(3),
    "verificationError" TEXT,
    
    -- SSL/TLS
    "sslStatus" "SslStatus" NOT NULL DEFAULT 'PENDING',
    "sslIssuedAt" TIMESTAMP(3),
    "sslExpiresAt" TIMESTAMP(3),
    "sslProvider" TEXT,
    
    -- DNS Configuration
    "dnsRecordsJson" JSONB,
    "cnameTarget" TEXT,
    "isLegacyARecord" BOOLEAN NOT NULL DEFAULT false,
    "dnsRecordType" TEXT NOT NULL DEFAULT 'CNAME',
    
    -- Status
    "status" "DomainStatus" NOT NULL DEFAULT 'PENDING',
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    
    -- Metadata
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,

    CONSTRAINT "CustomDomain_pkey" PRIMARY KEY ("id")
);

-- Unique constraints
ALTER TABLE "CustomDomain" ADD CONSTRAINT "CustomDomain_domain_key" UNIQUE ("domain");
ALTER TABLE "CustomDomain" ADD CONSTRAINT "CustomDomain_verificationToken_key" UNIQUE ("verificationToken");

-- Foreign key
ALTER TABLE "CustomDomain" ADD CONSTRAINT "CustomDomain_organizationId_fkey" 
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Indexes
CREATE INDEX IF NOT EXISTS "CustomDomain_organizationId_idx" ON "CustomDomain"("organizationId");
CREATE INDEX IF NOT EXISTS "CustomDomain_domain_idx" ON "CustomDomain"("domain");
CREATE INDEX IF NOT EXISTS "CustomDomain_status_idx" ON "CustomDomain"("status");
CREATE INDEX IF NOT EXISTS "CustomDomain_verified_idx" ON "CustomDomain"("verified");
CREATE INDEX IF NOT EXISTS "CustomDomain_cnameTarget_idx" ON "CustomDomain"("cnameTarget");

-- Comments
COMMENT ON TABLE "CustomDomain" IS 'Stores custom domain configurations for multi-tenant whitelabeling';
COMMENT ON COLUMN "CustomDomain"."domain" IS 'The custom domain (e.g., conferences.university.edu)';
COMMENT ON COLUMN "CustomDomain"."verificationToken" IS 'Unique token for DNS TXT record verification';
COMMENT ON COLUMN "CustomDomain"."cnameTarget" IS 'The CNAME target used (e.g., proxy.icmahcph.com)';
COMMENT ON COLUMN "CustomDomain"."isLegacyARecord" IS 'True if using deprecated A record instead of CNAME';
COMMENT ON COLUMN "CustomDomain"."dnsRecordsJson" IS 'JSON snapshot of required DNS records for reference';

-- Create trigger for updatedAt
CREATE OR REPLACE FUNCTION update_custom_domain_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW."updatedAt" = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS custom_domain_updated_at ON "CustomDomain";
CREATE TRIGGER custom_domain_updated_at
    BEFORE UPDATE ON "CustomDomain"
    FOR EACH ROW
    EXECUTE FUNCTION update_custom_domain_updated_at();
