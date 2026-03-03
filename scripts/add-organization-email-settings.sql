-- Migration: Add OrganizationEmailSettings table for secure API key storage
-- Run this migration to add the new table

CREATE TABLE IF NOT EXISTS "OrganizationEmailSettings" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  
  -- Email provider
  "emailProvider" TEXT NOT NULL DEFAULT 'sendgrid',
  
  -- SendGrid settings (encrypted)
  "sendgridApiKeyEncrypted" TEXT,
  "sendgridApiKeyLastFour" TEXT,
  "sendgridVerified" BOOLEAN NOT NULL DEFAULT false,
  "sendgridVerifiedAt" TIMESTAMP(3),
  
  -- Sender identity
  "fromName" TEXT,
  "fromEmail" TEXT,
  "replyToEmail" TEXT,
  
  -- Tracking settings
  "enableOpenTracking" BOOLEAN NOT NULL DEFAULT true,
  "enableClickTracking" BOOLEAN NOT NULL DEFAULT true,
  "enableUnsubscribeTracking" BOOLEAN NOT NULL DEFAULT true,
  
  -- Rate limiting
  "dailySendLimit" INTEGER NOT NULL DEFAULT 1000,
  "hourlyRateLimit" INTEGER NOT NULL DEFAULT 100,
  "monthlySendLimit" INTEGER NOT NULL DEFAULT 30000,
  "currentDailySent" INTEGER NOT NULL DEFAULT 0,
  "currentMonthlySent" INTEGER NOT NULL DEFAULT 0,
  "lastDailyReset" TIMESTAMP(3),
  "lastMonthlyReset" TIMESTAMP(3),
  
  -- Security settings
  "enableContactDetection" BOOLEAN NOT NULL DEFAULT true,
  "blockOnViolation" BOOLEAN NOT NULL DEFAULT true,
  "notifyAdminOnViolation" BOOLEAN NOT NULL DEFAULT true,
  "enableDataMasking" BOOLEAN NOT NULL DEFAULT true,
  "enableAuditLogging" BOOLEAN NOT NULL DEFAULT true,
  "retentionDays" INTEGER NOT NULL DEFAULT 365,
  
  -- Timestamps
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "OrganizationEmailSettings_pkey" PRIMARY KEY ("id")
);

-- Add unique constraint on organizationId
CREATE UNIQUE INDEX "OrganizationEmailSettings_organizationId_key" ON "OrganizationEmailSettings"("organizationId");

-- Add index for faster lookups
CREATE INDEX "OrganizationEmailSettings_organizationId_idx" ON "OrganizationEmailSettings"("organizationId");

-- Add foreign key constraint
ALTER TABLE "OrganizationEmailSettings" ADD CONSTRAINT "OrganizationEmailSettings_organizationId_fkey" 
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
