-- Migration: Create Data Sources, Sync Jobs, and Settings Tables
-- Run this script to add missing tables for Organization Admin features

-- =====================================================
-- 1. EXTERNAL DATA SOURCES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS "external_data_sources" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL, -- 'google_sheets', 'airtable', 'notion', 'api', 'csv', 'database'
    "description" TEXT,
    "connectionConfig" JSONB NOT NULL DEFAULT '{}', -- API keys, OAuth tokens (encrypted), endpoints
    "authType" TEXT NOT NULL DEFAULT 'api_key', -- 'api_key', 'oauth2', 'basic', 'bearer', 'none'
    "authStatus" TEXT DEFAULT 'pending', -- 'pending', 'connected', 'expired', 'failed'
    "lastAuthAt" TIMESTAMP,
    "oauthTokens" JSONB, -- Encrypted OAuth access/refresh tokens
    "oauthExpiresAt" TIMESTAMP,
    "mappingConfig" JSONB DEFAULT '{}', -- Field mappings
    "syncConfig" JSONB DEFAULT '{"enabled": false, "interval": "daily", "syncType": "incremental"}',
    "lastSyncAt" TIMESTAMP,
    "lastSyncStatus" TEXT, -- 'success', 'partial', 'failed'
    "lastSyncError" TEXT,
    "recordCount" INTEGER DEFAULT 0,
    "isActive" BOOLEAN DEFAULT TRUE,
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 2. DATA SOURCE SEGMENTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS "data_source_segments" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "dataSourceId" TEXT NOT NULL REFERENCES "external_data_sources"("id") ON DELETE CASCADE,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "filterConfig" JSONB NOT NULL DEFAULT '{}', -- Segment filter rules
    "recordCount" INTEGER DEFAULT 0,
    "lastCalculatedAt" TIMESTAMP,
    "isActive" BOOLEAN DEFAULT TRUE,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 3. SYNC JOBS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS "sync_jobs" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "dataSourceId" TEXT NOT NULL REFERENCES "external_data_sources"("id") ON DELETE CASCADE,
    "status" TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'running', 'completed', 'failed', 'cancelled'
    "syncType" TEXT NOT NULL DEFAULT 'manual', -- 'manual', 'scheduled', 'webhook'
    "progress" INTEGER DEFAULT 0, -- 0-100
    "totalRecords" INTEGER DEFAULT 0,
    "processedRecords" INTEGER DEFAULT 0,
    "newRecords" INTEGER DEFAULT 0,
    "updatedRecords" INTEGER DEFAULT 0,
    "failedRecords" INTEGER DEFAULT 0,
    "errorLog" JSONB DEFAULT '[]',
    "startedAt" TIMESTAMP,
    "completedAt" TIMESTAMP,
    "triggeredBy" TEXT, -- User ID or 'system'
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 4. EXTERNAL SYNC LOGS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS "external_sync_logs" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "dataSourceId" TEXT NOT NULL REFERENCES "external_data_sources"("id") ON DELETE CASCADE,
    "syncJobId" TEXT REFERENCES "sync_jobs"("id") ON DELETE SET NULL,
    "level" TEXT NOT NULL DEFAULT 'info', -- 'info', 'warning', 'error'
    "message" TEXT NOT NULL,
    "details" JSONB DEFAULT '{}',
    "recordId" TEXT, -- External record ID if applicable
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 5. ORGANIZATION EMAIL SETTINGS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS "OrganizationEmailSettings" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL UNIQUE REFERENCES "Organization"("id") ON DELETE CASCADE,
    -- SendGrid Settings
    "sendgridApiKey" TEXT, -- Encrypted
    "sendgridApiKeyLastFour" TEXT,
    "sendgridVerified" BOOLEAN DEFAULT FALSE,
    "sendgridVerifiedAt" TIMESTAMP,
    "sendgridFromEmail" TEXT,
    "sendgridFromName" TEXT,
    "sendgridReplyToEmail" TEXT,
    "sendgridInboundDomain" TEXT,
    "sendgridWebhookSecret" TEXT,
    -- SMTP Settings (alternative to SendGrid)
    "smtpHost" TEXT,
    "smtpPort" INTEGER,
    "smtpUser" TEXT,
    "smtpPass" TEXT, -- Encrypted
    "smtpSecure" BOOLEAN DEFAULT TRUE,
    "smtpFromEmail" TEXT,
    "smtpFromName" TEXT,
    -- Provider Selection
    "emailProvider" TEXT DEFAULT 'sendgrid', -- 'sendgrid', 'smtp', 'ses'
    -- Mail Tester Integration
    "mailTesterApiKey" TEXT,
    "mailTesterApiKeyLastFour" TEXT,
    -- General Settings
    "dailySendLimit" INTEGER DEFAULT 10000,
    "currentDailySent" INTEGER DEFAULT 0,
    "lastResetAt" TIMESTAMP DEFAULT NOW(),
    "isActive" BOOLEAN DEFAULT TRUE,
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 6. CRON JOB SCHEDULES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS "cron_schedules" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "jobType" TEXT NOT NULL, -- 'data_sync', 'newsletter_send', 'report_generation', 'cleanup'
    "schedule" TEXT NOT NULL, -- Cron expression: '0 0 * * *'
    "timezone" TEXT DEFAULT 'UTC',
    "isActive" BOOLEAN DEFAULT TRUE,
    "lastRunAt" TIMESTAMP,
    "lastRunStatus" TEXT, -- 'success', 'failed'
    "lastRunError" TEXT,
    "nextRunAt" TIMESTAMP,
    "config" JSONB DEFAULT '{}', -- Job-specific configuration
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 7. INDEXES FOR PERFORMANCE
-- =====================================================
CREATE INDEX IF NOT EXISTS "idx_data_sources_org" ON "external_data_sources"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_data_sources_type" ON "external_data_sources"("type");
CREATE INDEX IF NOT EXISTS "idx_data_sources_active" ON "external_data_sources"("isActive");

CREATE INDEX IF NOT EXISTS "idx_segments_org" ON "data_source_segments"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_segments_source" ON "data_source_segments"("dataSourceId");

CREATE INDEX IF NOT EXISTS "idx_sync_jobs_org" ON "sync_jobs"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_sync_jobs_source" ON "sync_jobs"("dataSourceId");
CREATE INDEX IF NOT EXISTS "idx_sync_jobs_status" ON "sync_jobs"("status");

CREATE INDEX IF NOT EXISTS "idx_sync_logs_org" ON "external_sync_logs"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_sync_logs_source" ON "external_sync_logs"("dataSourceId");
CREATE INDEX IF NOT EXISTS "idx_sync_logs_job" ON "external_sync_logs"("syncJobId");

CREATE INDEX IF NOT EXISTS "idx_cron_schedules_org" ON "cron_schedules"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_cron_schedules_active" ON "cron_schedules"("isActive");
CREATE INDEX IF NOT EXISTS "idx_cron_schedules_next_run" ON "cron_schedules"("nextRunAt");
