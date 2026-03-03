-- ============================================================================
-- Migration: 002 - Domain Verification Logs Table
-- Description: Creates audit log table for domain verification attempts
-- Version: 1.0.0
-- Date: 2025-01-01
-- ============================================================================

-- Create DomainVerificationLog table for audit trail
CREATE TABLE IF NOT EXISTS "DomainVerificationLog" (
    "id" TEXT NOT NULL,
    "customDomainId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    
    -- Verification details
    "checkType" TEXT NOT NULL, -- 'manual', 'scheduled', 'initial'
    "recordType" TEXT NOT NULL, -- 'TXT', 'CNAME', 'A'
    "expectedValue" TEXT,
    "actualValue" TEXT,
    
    -- Result
    "success" BOOLEAN NOT NULL DEFAULT false,
    "errorMessage" TEXT,
    "errorCode" TEXT, -- 'NXDOMAIN', 'TIMEOUT', 'MISMATCH', etc.
    
    -- DNS response details
    "dnsResponseTime" INTEGER, -- milliseconds
    "dnsServer" TEXT,
    "rawResponse" JSONB,
    
    -- Metadata
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "checkedBy" TEXT, -- 'system' or user ID
    "ipAddress" TEXT,

    CONSTRAINT "DomainVerificationLog_pkey" PRIMARY KEY ("id")
);

-- Foreign keys
ALTER TABLE "DomainVerificationLog" ADD CONSTRAINT "DomainVerificationLog_customDomainId_fkey" 
    FOREIGN KEY ("customDomainId") REFERENCES "CustomDomain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DomainVerificationLog" ADD CONSTRAINT "DomainVerificationLog_organizationId_fkey" 
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Indexes
CREATE INDEX IF NOT EXISTS "DomainVerificationLog_customDomainId_idx" ON "DomainVerificationLog"("customDomainId");
CREATE INDEX IF NOT EXISTS "DomainVerificationLog_organizationId_idx" ON "DomainVerificationLog"("organizationId");
CREATE INDEX IF NOT EXISTS "DomainVerificationLog_checkedAt_idx" ON "DomainVerificationLog"("checkedAt");
CREATE INDEX IF NOT EXISTS "DomainVerificationLog_success_idx" ON "DomainVerificationLog"("success");

-- Comments
COMMENT ON TABLE "DomainVerificationLog" IS 'Audit log for domain verification attempts';
COMMENT ON COLUMN "DomainVerificationLog"."checkType" IS 'Type of check: manual, scheduled, or initial';
COMMENT ON COLUMN "DomainVerificationLog"."errorCode" IS 'DNS error code: NXDOMAIN, TIMEOUT, MISMATCH, etc.';
