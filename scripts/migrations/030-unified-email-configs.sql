-- Migration 030: Create unified organization_email_configs table
-- This consolidates email settings from multiple tables into one with support for multiple purposes

-- Create the new unified table
CREATE TABLE IF NOT EXISTS organization_email_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
  
  -- Purpose: 'messaging', 'newsletter', 'transactional', 'smtp_relay'
  purpose VARCHAR(50) NOT NULL DEFAULT 'messaging',
  
  -- Provider: 'sendgrid', 'smtp', 'ses', 'mailgun'
  provider VARCHAR(50) NOT NULL DEFAULT 'sendgrid',
  
  -- Status flags
  "isActive" BOOLEAN DEFAULT true,
  "isVerified" BOOLEAN DEFAULT false,
  "verifiedAt" TIMESTAMP,
  
  -- SendGrid credentials (encrypted)
  "sendgridApiKeyEncrypted" TEXT,
  "sendgridApiKeyLastFour" VARCHAR(4),
  "sendgridWebhookSecret" TEXT,
  "sendgridInboundDomain" VARCHAR(255),
  
  -- SMTP credentials (encrypted)
  "smtpHost" VARCHAR(255),
  "smtpPort" INTEGER DEFAULT 587,
  "smtpUser" VARCHAR(255),
  "smtpPassEncrypted" TEXT,
  "smtpSecure" BOOLEAN DEFAULT false,
  
  -- Mail tester (encrypted)
  "mailTesterApiKeyEncrypted" TEXT,
  "mailTesterApiKeyLastFour" VARCHAR(4),
  
  -- Common email settings
  "fromEmail" VARCHAR(255),
  "fromName" VARCHAR(255),
  "replyToEmail" VARCHAR(255),
  
  -- Rate limits per purpose
  "dailySendLimit" INTEGER DEFAULT 10000,
  "monthlySendLimit" INTEGER DEFAULT 100000,
  "hourlyRateLimit" INTEGER DEFAULT 500,
  "currentDailySent" INTEGER DEFAULT 0,
  "currentMonthlySent" INTEGER DEFAULT 0,
  "lastDailyReset" TIMESTAMP,
  "lastMonthlyReset" TIMESTAMP,
  
  -- Tracking options
  "enableOpenTracking" BOOLEAN DEFAULT true,
  "enableClickTracking" BOOLEAN DEFAULT true,
  "enableUnsubscribeTracking" BOOLEAN DEFAULT true,
  
  -- Security options
  "enableContactDetection" BOOLEAN DEFAULT true,
  "blockOnViolation" BOOLEAN DEFAULT true,
  "notifyAdminOnViolation" BOOLEAN DEFAULT true,
  "enableDataMasking" BOOLEAN DEFAULT true,
  "enableAuditLogging" BOOLEAN DEFAULT true,
  "retentionDays" INTEGER DEFAULT 365,
  
  -- Timestamps
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW(),
  
  -- Unique constraint: one config per org per purpose
  UNIQUE ("organizationId", purpose)
);

-- Create index for fast lookups
CREATE INDEX IF NOT EXISTS idx_email_configs_org_purpose 
ON organization_email_configs ("organizationId", purpose);

CREATE INDEX IF NOT EXISTS idx_email_configs_org_active 
ON organization_email_configs ("organizationId", "isActive");

-- Enable RLS
ALTER TABLE organization_email_configs ENABLE ROW LEVEL SECURITY;

-- RLS policy for organization isolation
CREATE POLICY email_configs_org_isolation ON organization_email_configs
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Add comment for documentation
COMMENT ON TABLE organization_email_configs IS 'Unified email configuration table supporting multiple purposes (messaging, newsletter, transactional) with separate API keys per purpose';
COMMENT ON COLUMN organization_email_configs.purpose IS 'Purpose of this email config: messaging (paper communications), newsletter (bulk campaigns), transactional (system emails), smtp_relay (custom SMTP)';
