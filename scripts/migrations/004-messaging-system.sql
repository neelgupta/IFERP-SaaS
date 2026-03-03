-- =============================================
-- Migration: 004 - Messaging System
-- Description: Creates tables for the IFERP messaging module
-- =============================================

-- Enums
DO $$ BEGIN
  CREATE TYPE message_thread_status AS ENUM ('OPEN', 'CLOSED', 'PENDING', 'ARCHIVED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE message_sender_type AS ENUM ('STAFF', 'CUSTOMER');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- MessagingThread table
CREATE TABLE IF NOT EXISTS "MessagingThread" (
  "id" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "organizationId" TEXT NOT NULL,
  "paperId" TEXT NOT NULL,
  "paperTitle" TEXT NOT NULL,
  "authorName" TEXT NOT NULL,
  "authorEmail" TEXT NOT NULL,
  "assignedToUserId" TEXT,
  "assignedToName" TEXT,
  "subject" TEXT NOT NULL,
  "status" message_thread_status NOT NULL DEFAULT 'OPEN',
  "isStarred" BOOLEAN NOT NULL DEFAULT false,
  "starredBy" TEXT[] DEFAULT '{}',
  "lastMessageAt" TIMESTAMP(3),
  "lastMessageBy" TEXT,
  "unreadCount" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdBy" TEXT NOT NULL
);

-- MessagingMessage table
CREATE TABLE IF NOT EXISTS "MessagingMessage" (
  "id" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "threadId" TEXT NOT NULL,
  "senderId" TEXT NOT NULL,
  "senderName" TEXT NOT NULL,
  "senderType" message_sender_type NOT NULL,
  "subject" TEXT,
  "content" TEXT NOT NULL,
  "contentHtml" TEXT,
  "contentRedacted" TEXT,
  "isRead" BOOLEAN NOT NULL DEFAULT false,
  "readAt" TIMESTAMP(3),
  "externalMessageId" TEXT,
  "deliveryStatus" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MessagingMessage_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "MessagingThread"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- MessagingAttachment table
CREATE TABLE IF NOT EXISTS "MessagingAttachment" (
  "id" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "messageId" TEXT NOT NULL,
  "fileName" TEXT NOT NULL,
  "fileType" TEXT NOT NULL,
  "fileSize" INTEGER NOT NULL,
  "fileUrl" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MessagingAttachment_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "MessagingMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- MessagingAuditLog table
CREATE TABLE IF NOT EXISTS "MessagingAuditLog" (
  "id" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "organizationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "userName" TEXT NOT NULL,
  "userRole" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "severity" TEXT NOT NULL DEFAULT 'INFO',
  "resourceType" TEXT,
  "resourceId" TEXT,
  "details" JSONB,
  "violationType" TEXT,
  "violationContent" TEXT,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- MessagingSettings table
CREATE TABLE IF NOT EXISTS "MessagingSettings" (
  "id" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "organizationId" TEXT NOT NULL UNIQUE,
  "sendgridApiKey" TEXT,
  "sendgridInboundDomain" TEXT,
  "fromEmail" TEXT,
  "fromName" TEXT,
  "replyToEmail" TEXT,
  "enableMessaging" BOOLEAN NOT NULL DEFAULT true,
  "enableContactMasking" BOOLEAN NOT NULL DEFAULT true,
  "enableAuditLogging" BOOLEAN NOT NULL DEFAULT true,
  "enableAttachments" BOOLEAN NOT NULL DEFAULT true,
  "maxAttachmentSizeMB" INTEGER NOT NULL DEFAULT 10,
  "maxAttachmentsPerMessage" INTEGER NOT NULL DEFAULT 5,
  "retentionDays" INTEGER NOT NULL DEFAULT 365,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- SalesTeamMember table
CREATE TABLE IF NOT EXISTS "SalesTeamMember" (
  "id" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "organizationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "canCompose" BOOLEAN NOT NULL DEFAULT true,
  "canViewAllThreads" BOOLEAN NOT NULL DEFAULT false,
  "totalMessagesSent" INTEGER NOT NULL DEFAULT 0,
  "totalViolations" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdBy" TEXT NOT NULL,
  CONSTRAINT "SalesTeamMember_organizationId_userId_key" UNIQUE ("organizationId", "userId")
);

-- Indexes for MessagingThread
CREATE INDEX IF NOT EXISTS "MessagingThread_organizationId_idx" ON "MessagingThread"("organizationId");
CREATE INDEX IF NOT EXISTS "MessagingThread_paperId_idx" ON "MessagingThread"("paperId");
CREATE INDEX IF NOT EXISTS "MessagingThread_assignedToUserId_idx" ON "MessagingThread"("assignedToUserId");
CREATE INDEX IF NOT EXISTS "MessagingThread_status_idx" ON "MessagingThread"("status");
CREATE INDEX IF NOT EXISTS "MessagingThread_lastMessageAt_idx" ON "MessagingThread"("lastMessageAt");

-- Indexes for MessagingMessage
CREATE INDEX IF NOT EXISTS "MessagingMessage_threadId_idx" ON "MessagingMessage"("threadId");
CREATE INDEX IF NOT EXISTS "MessagingMessage_senderId_idx" ON "MessagingMessage"("senderId");
CREATE INDEX IF NOT EXISTS "MessagingMessage_createdAt_idx" ON "MessagingMessage"("createdAt");

-- Indexes for MessagingAttachment
CREATE INDEX IF NOT EXISTS "MessagingAttachment_messageId_idx" ON "MessagingAttachment"("messageId");

-- Indexes for MessagingAuditLog
CREATE INDEX IF NOT EXISTS "MessagingAuditLog_organizationId_idx" ON "MessagingAuditLog"("organizationId");
CREATE INDEX IF NOT EXISTS "MessagingAuditLog_userId_idx" ON "MessagingAuditLog"("userId");
CREATE INDEX IF NOT EXISTS "MessagingAuditLog_action_idx" ON "MessagingAuditLog"("action");
CREATE INDEX IF NOT EXISTS "MessagingAuditLog_severity_idx" ON "MessagingAuditLog"("severity");
CREATE INDEX IF NOT EXISTS "MessagingAuditLog_createdAt_idx" ON "MessagingAuditLog"("createdAt");

-- Indexes for MessagingSettings
CREATE INDEX IF NOT EXISTS "MessagingSettings_organizationId_idx" ON "MessagingSettings"("organizationId");

-- Indexes for SalesTeamMember
CREATE INDEX IF NOT EXISTS "SalesTeamMember_organizationId_idx" ON "SalesTeamMember"("organizationId");
CREATE INDEX IF NOT EXISTS "SalesTeamMember_userId_idx" ON "SalesTeamMember"("userId");

-- Add trigger for updatedAt
CREATE OR REPLACE FUNCTION update_messaging_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW."updatedAt" = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS messaging_thread_updated_at ON "MessagingThread";
CREATE TRIGGER messaging_thread_updated_at
  BEFORE UPDATE ON "MessagingThread"
  FOR EACH ROW EXECUTE FUNCTION update_messaging_updated_at();

DROP TRIGGER IF EXISTS messaging_settings_updated_at ON "MessagingSettings";
CREATE TRIGGER messaging_settings_updated_at
  BEFORE UPDATE ON "MessagingSettings"
  FOR EACH ROW EXECUTE FUNCTION update_messaging_updated_at();

DROP TRIGGER IF EXISTS sales_team_member_updated_at ON "SalesTeamMember";
CREATE TRIGGER sales_team_member_updated_at
  BEFORE UPDATE ON "SalesTeamMember"
  FOR EACH ROW EXECUTE FUNCTION update_messaging_updated_at();

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Migration 004: Messaging System completed successfully';
END $$;
