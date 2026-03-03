-- Migration: Add CustomDomain table for whitelabel domain management
-- Run this migration after deploying the updated Prisma schema

-- Create enum types first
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
    "domain" TEXT NOT NULL,
    "isApexDomain" BOOLEAN NOT NULL DEFAULT false,
    "subdomain" TEXT,
    "baseDomain" TEXT NOT NULL,
    "verificationToken" TEXT NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedAt" TIMESTAMP(3),
    "verificationMethod" TEXT NOT NULL DEFAULT 'dns_txt',
    "lastVerificationCheck" TIMESTAMP(3),
    "verificationError" TEXT,
    "sslStatus" "SslStatus" NOT NULL DEFAULT 'PENDING',
    "sslIssuedAt" TIMESTAMP(3),
    "sslExpiresAt" TIMESTAMP(3),
    "sslProvider" TEXT,
    "dnsRecordsJson" JSONB,
    "status" "DomainStatus" NOT NULL DEFAULT 'PENDING',
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "CustomDomain_pkey" PRIMARY KEY ("id")
);

-- Create unique constraints
ALTER TABLE "CustomDomain" ADD CONSTRAINT "CustomDomain_domain_key" UNIQUE ("domain");
ALTER TABLE "CustomDomain" ADD CONSTRAINT "CustomDomain_verificationToken_key" UNIQUE ("verificationToken");

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS "CustomDomain_organizationId_idx" ON "CustomDomain"("organizationId");
CREATE INDEX IF NOT EXISTS "CustomDomain_domain_idx" ON "CustomDomain"("domain");
CREATE INDEX IF NOT EXISTS "CustomDomain_status_idx" ON "CustomDomain"("status");
CREATE INDEX IF NOT EXISTS "CustomDomain_verified_idx" ON "CustomDomain"("verified");

-- Add foreign key constraint
ALTER TABLE "CustomDomain" ADD CONSTRAINT "CustomDomain_organizationId_fkey" 
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Add CustomDomain relation to Organization (if not exists via Prisma)
-- This is handled by Prisma, but documenting for clarity
COMMENT ON TABLE "CustomDomain" IS 'Stores custom domain configurations for multi-tenant whitelabeling';
COMMENT ON COLUMN "CustomDomain"."verificationToken" IS 'Unique token for DNS TXT record verification';
COMMENT ON COLUMN "CustomDomain"."dnsRecordsJson" IS 'JSON snapshot of required DNS records for reference';
