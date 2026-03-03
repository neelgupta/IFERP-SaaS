-- Migration 031: Migrate data from existing email settings tables to unified table
-- This script migrates data from:
-- 1. organization_email_settings (snake_case) - messaging settings with plain text keys
-- 2. OrganizationEmailSettings (PascalCase) - messaging settings with encrypted keys
-- 3. newsletter_settings - newsletter settings with encrypted keys
-- 4. MessagingSettings - legacy messaging settings

-- First, migrate from organization_email_settings (snake_case table with plain text keys)
INSERT INTO organization_email_configs (
  "organizationId",
  purpose,
  provider,
  "isActive",
  "isVerified",
  "verifiedAt",
  "sendgridApiKeyEncrypted",
  "sendgridApiKeyLastFour",
  "sendgridWebhookSecret",
  "sendgridInboundDomain",
  "smtpHost",
  "smtpPort",
  "smtpUser",
  "smtpPassEncrypted",
  "smtpSecure",
  "fromEmail",
  "fromName",
  "replyToEmail",
  "dailySendLimit",
  "monthlySendLimit",
  "currentDailySent",
  "currentMonthlySent",
  "createdAt",
  "updatedAt"
)
SELECT 
  "organizationId",
  'messaging' as purpose,
  COALESCE("emailProvider", 'sendgrid') as provider,
  COALESCE("isActive", true),
  COALESCE("sendgridVerified", false),
  "sendgridVerifiedAt",
  -- Store the existing API key (it's already encrypted or plain - we'll handle both)
  "sendgridApiKey" as "sendgridApiKeyEncrypted",
  RIGHT("sendgridApiKey", 4) as "sendgridApiKeyLastFour",
  "sendgridWebhookSecret",
  "sendgridInboundDomain",
  "smtpHost",
  COALESCE("smtpPort", 587),
  "smtpUser",
  "smtpPass" as "smtpPassEncrypted",
  COALESCE("smtpSecure", false),
  "sendgridFromEmail",
  "sendgridFromName",
  "sendgridReplyTo",
  COALESCE("dailySendLimit", 10000),
  COALESCE("monthlySendLimit", 100000),
  COALESCE("currentDailySent", 0),
  COALESCE("currentMonthlySent", 0),
  COALESCE("createdAt", NOW()),
  COALESCE("updatedAt", NOW())
FROM organization_email_settings
WHERE "organizationId" IS NOT NULL
ON CONFLICT ("organizationId", purpose) DO UPDATE SET
  "sendgridApiKeyEncrypted" = COALESCE(EXCLUDED."sendgridApiKeyEncrypted", organization_email_configs."sendgridApiKeyEncrypted"),
  "sendgridApiKeyLastFour" = COALESCE(EXCLUDED."sendgridApiKeyLastFour", organization_email_configs."sendgridApiKeyLastFour"),
  "fromEmail" = COALESCE(EXCLUDED."fromEmail", organization_email_configs."fromEmail"),
  "fromName" = COALESCE(EXCLUDED."fromName", organization_email_configs."fromName"),
  "updatedAt" = NOW();

-- Migrate from OrganizationEmailSettings (PascalCase table with encrypted keys)
-- This has proper encrypted columns, so we prefer these values if they exist
INSERT INTO organization_email_configs (
  "organizationId",
  purpose,
  provider,
  "isActive",
  "isVerified",
  "verifiedAt",
  "sendgridApiKeyEncrypted",
  "sendgridApiKeyLastFour",
  "sendgridWebhookSecret",
  "sendgridInboundDomain",
  "smtpHost",
  "smtpPort",
  "smtpUser",
  "smtpPassEncrypted",
  "fromEmail",
  "fromName",
  "replyToEmail",
  "dailySendLimit",
  "monthlySendLimit",
  "hourlyRateLimit",
  "currentDailySent",
  "currentMonthlySent",
  "lastDailyReset",
  "lastMonthlyReset",
  "enableOpenTracking",
  "enableClickTracking",
  "enableUnsubscribeTracking",
  "enableContactDetection",
  "blockOnViolation",
  "notifyAdminOnViolation",
  "enableDataMasking",
  "enableAuditLogging",
  "retentionDays",
  "mailTesterApiKeyEncrypted",
  "mailTesterApiKeyLastFour",
  "createdAt",
  "updatedAt"
)
SELECT 
  "organizationId",
  'messaging' as purpose,
  COALESCE("emailProvider", 'sendgrid') as provider,
  true as "isActive",
  COALESCE("sendgridVerified", false),
  "sendgridVerifiedAt",
  "sendgridApiKeyEncrypted",
  "sendgridApiKeyLastFour",
  "sendgridWebhookSecret",
  "sendgridInboundDomain",
  "smtpHost",
  COALESCE("smtpPort", 587),
  "smtpUser",
  "smtpPassEncrypted",
  "fromEmail",
  "fromName",
  "replyToEmail",
  COALESCE("dailySendLimit", 10000),
  COALESCE("monthlySendLimit", 100000),
  COALESCE("hourlyRateLimit", 500),
  COALESCE("currentDailySent", 0),
  COALESCE("currentMonthlySent", 0),
  "lastDailyReset",
  "lastMonthlyReset",
  COALESCE("enableOpenTracking", true),
  COALESCE("enableClickTracking", true),
  COALESCE("enableUnsubscribeTracking", true),
  COALESCE("enableContactDetection", true),
  COALESCE("blockOnViolation", true),
  COALESCE("notifyAdminOnViolation", true),
  COALESCE("enableDataMasking", true),
  COALESCE("enableAuditLogging", true),
  COALESCE("retentionDays", 365),
  "mailTesterApiKeyEncrypted",
  "mailTesterApiKeyLastFour",
  COALESCE("createdAt", NOW()),
  COALESCE("updatedAt", NOW())
FROM "OrganizationEmailSettings"
WHERE "organizationId" IS NOT NULL
ON CONFLICT ("organizationId", purpose) DO UPDATE SET
  -- Prefer encrypted values from OrganizationEmailSettings
  "sendgridApiKeyEncrypted" = COALESCE(EXCLUDED."sendgridApiKeyEncrypted", organization_email_configs."sendgridApiKeyEncrypted"),
  "sendgridApiKeyLastFour" = COALESCE(EXCLUDED."sendgridApiKeyLastFour", organization_email_configs."sendgridApiKeyLastFour"),
  "smtpPassEncrypted" = COALESCE(EXCLUDED."smtpPassEncrypted", organization_email_configs."smtpPassEncrypted"),
  "isVerified" = COALESCE(EXCLUDED."isVerified", organization_email_configs."isVerified"),
  "verifiedAt" = COALESCE(EXCLUDED."verifiedAt", organization_email_configs."verifiedAt"),
  "fromEmail" = COALESCE(EXCLUDED."fromEmail", organization_email_configs."fromEmail"),
  "fromName" = COALESCE(EXCLUDED."fromName", organization_email_configs."fromName"),
  "replyToEmail" = COALESCE(EXCLUDED."replyToEmail", organization_email_configs."replyToEmail"),
  "mailTesterApiKeyEncrypted" = COALESCE(EXCLUDED."mailTesterApiKeyEncrypted", organization_email_configs."mailTesterApiKeyEncrypted"),
  "mailTesterApiKeyLastFour" = COALESCE(EXCLUDED."mailTesterApiKeyLastFour", organization_email_configs."mailTesterApiKeyLastFour"),
  "updatedAt" = NOW();

-- Migrate newsletter settings as separate purpose
INSERT INTO organization_email_configs (
  "organizationId",
  purpose,
  provider,
  "isActive",
  "isVerified",
  "verifiedAt",
  "sendgridApiKeyEncrypted",
  "fromEmail",
  "fromName",
  "replyToEmail",
  "dailySendLimit",
  "monthlySendLimit",
  "currentDailySent",
  "currentMonthlySent",
  "lastDailyReset",
  "lastMonthlyReset",
  "enableOpenTracking",
  "enableClickTracking",
  "enableUnsubscribeTracking",
  "mailTesterApiKeyEncrypted",
  "createdAt",
  "updatedAt"
)
SELECT 
  organization_id::text,
  'newsletter' as purpose,
  'sendgrid' as provider,
  true as "isActive",
  COALESCE(sendgrid_verified, false),
  sendgrid_verified_at,
  sendgrid_api_key_encrypted,
  default_from_email,
  default_from_name,
  default_reply_to,
  COALESCE(daily_send_limit, 10000),
  COALESCE(monthly_send_limit, 100000),
  COALESCE(current_daily_sent, 0),
  COALESCE(current_monthly_sent, 0),
  daily_limit_reset_at,
  monthly_limit_reset_at,
  COALESCE(enable_open_tracking, true),
  COALESCE(enable_click_tracking, true),
  COALESCE(enable_unsubscribe_tracking, true),
  mail_tester_api_key_encrypted,
  COALESCE(created_at, NOW()),
  COALESCE(updated_at, NOW())
FROM newsletter_settings
WHERE organization_id IS NOT NULL
ON CONFLICT ("organizationId", purpose) DO UPDATE SET
  "sendgridApiKeyEncrypted" = COALESCE(EXCLUDED."sendgridApiKeyEncrypted", organization_email_configs."sendgridApiKeyEncrypted"),
  "fromEmail" = COALESCE(EXCLUDED."fromEmail", organization_email_configs."fromEmail"),
  "fromName" = COALESCE(EXCLUDED."fromName", organization_email_configs."fromName"),
  "isVerified" = COALESCE(EXCLUDED."isVerified", organization_email_configs."isVerified"),
  "updatedAt" = NOW();

-- Log migration completion
DO $$
DECLARE
  messaging_count INTEGER;
  newsletter_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO messaging_count FROM organization_email_configs WHERE purpose = 'messaging';
  SELECT COUNT(*) INTO newsletter_count FROM organization_email_configs WHERE purpose = 'newsletter';
  RAISE NOTICE 'Migration complete: % messaging configs, % newsletter configs', messaging_count, newsletter_count;
END $$;
