-- Migration: Add SMTP and SendGrid inbound parse fields to OrganizationEmailSettings
-- Version: 004
-- Description: Adds SMTP configuration and SendGrid inbound parse webhook settings

-- Add SMTP configuration fields
ALTER TABLE "OrganizationEmailSettings" 
ADD COLUMN IF NOT EXISTS "smtpHost" VARCHAR(255),
ADD COLUMN IF NOT EXISTS "smtpPort" INTEGER DEFAULT 587,
ADD COLUMN IF NOT EXISTS "smtpUser" VARCHAR(255),
ADD COLUMN IF NOT EXISTS "smtpPassEncrypted" TEXT,
ADD COLUMN IF NOT EXISTS "smtpVerified" BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS "smtpVerifiedAt" TIMESTAMP;

-- Add SendGrid inbound parse fields
ALTER TABLE "OrganizationEmailSettings"
ADD COLUMN IF NOT EXISTS "sendgridInboundDomain" VARCHAR(255),
ADD COLUMN IF NOT EXISTS "sendgridWebhookSecret" TEXT;

-- Add indexes for faster lookups
CREATE INDEX IF NOT EXISTS "idx_email_settings_smtp_verified" 
ON "OrganizationEmailSettings" ("smtpVerified");

-- Comment on new columns
COMMENT ON COLUMN "OrganizationEmailSettings"."smtpHost" IS 'SMTP server hostname';
COMMENT ON COLUMN "OrganizationEmailSettings"."smtpPort" IS 'SMTP server port (default 587 for STARTTLS)';
COMMENT ON COLUMN "OrganizationEmailSettings"."smtpUser" IS 'SMTP authentication username';
COMMENT ON COLUMN "OrganizationEmailSettings"."smtpPassEncrypted" IS 'Encrypted SMTP password';
COMMENT ON COLUMN "OrganizationEmailSettings"."smtpVerified" IS 'Whether SMTP connection has been verified';
COMMENT ON COLUMN "OrganizationEmailSettings"."smtpVerifiedAt" IS 'Timestamp of last successful SMTP verification';
COMMENT ON COLUMN "OrganizationEmailSettings"."sendgridInboundDomain" IS 'Domain configured for SendGrid inbound parse (e.g., parse.example.com)';
COMMENT ON COLUMN "OrganizationEmailSettings"."sendgridWebhookSecret" IS 'Encrypted webhook secret for SendGrid inbound parse signature verification';
