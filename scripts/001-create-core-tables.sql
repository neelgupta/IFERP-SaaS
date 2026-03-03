-- ==================== ENUMS ====================
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('AUTHOR', 'REVIEWER', 'EDITORIAL', 'ADMIN', 'EVENT_MANAGER', 'SALES_TEAM');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE subscription_plan AS ENUM ('BASIC', 'PRO', 'ENTERPRISE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE billing_cycle AS ENUM ('MONTHLY', 'ANNUAL');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE org_status AS ENUM ('TRIAL', 'ACTIVE', 'SUSPENDED', 'CANCELLED', 'EXPIRED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE submission_status AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'REVISION_REQUIRED', 'RESUBMITTED', 'ACCEPTED', 'REJECTED', 'CAMERA_READY', 'PUBLISHED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE submission_type AS ENUM ('FULL_PAPER', 'SHORT_PAPER', 'POSTER', 'DEMO');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE review_status AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'DECLINED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE payment_status AS ENUM ('UNPAID', 'PENDING', 'PAID', 'REFUNDED', 'EXEMPTED', 'WAIVED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE certificate_type AS ENUM ('PARTICIPATION', 'PRESENTATION', 'BEST_PAPER', 'REVIEWER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE camera_ready_status AS ENUM ('PENDING', 'SUBMITTED', 'REJECTED', 'APPROVED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE message_status AS ENUM ('SENT', 'DELIVERED', 'READ', 'FAILED', 'ARCHIVED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE message_type AS ENUM ('TEXT', 'EMAIL', 'ATTACHMENT', 'SYSTEM');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE storage_provider AS ENUM ('LOCAL', 'VERCEL_BLOB', 'AWS_S3', 'CLOUDFLARE_R2', 'DIGITALOCEAN_SPACES', 'MINIO', 'CUSTOM_S3');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE ssl_status AS ENUM ('PENDING', 'PROVISIONING', 'ACTIVE', 'FAILED', 'EXPIRED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE domain_status AS ENUM ('PENDING', 'VERIFYING', 'ACTIVE', 'FAILED', 'SUSPENDED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE data_source_type AS ENUM ('SALESFORCE', 'HUBSPOT', 'MAILCHIMP', 'CUSTOM_API', 'CSV', 'WEBHOOK', 'REST_API', 'DATABASE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE newsletter_campaign_status AS ENUM ('DRAFT', 'SCHEDULED', 'SENT', 'FAILED', 'PAUSED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ==================== CORE TABLES ====================

-- Organization Table
CREATE TABLE IF NOT EXISTS "Organization" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    domain TEXT UNIQUE,
    logo TEXT,
    description TEXT,
    status org_status DEFAULT 'TRIAL',
    "subscriptionPlan" subscription_plan DEFAULT 'BASIC',
    "billingCycle" billing_cycle DEFAULT 'MONTHLY',
    "trialStartDate" TIMESTAMP,
    "trialEndDate" TIMESTAMP,
    "subscriptionStartDate" TIMESTAMP,
    "subscriptionEndDate" TIMESTAMP,
    "maxUsers" INTEGER DEFAULT 10,
    "maxConferences" INTEGER DEFAULT 5,
    settings JSONB,
    features JSONB,
    timezone TEXT DEFAULT 'UTC',
    locale TEXT DEFAULT 'en',
    "defaultCurrency" TEXT DEFAULT 'USD',
    "ssoEnabled" BOOLEAN DEFAULT false,
    "twoFactorRequired" BOOLEAN DEFAULT false,
    "ipWhitelist" TEXT,
    "sessionTimeout" INTEGER DEFAULT 30,
    "maxLoginAttempts" INTEGER DEFAULT 5,
    "requireEmailVerification" BOOLEAN DEFAULT true,
    subdomain TEXT UNIQUE,
    "primaryDomain" TEXT UNIQUE,
    "domainVerified" BOOLEAN DEFAULT false,
    "domainVerificationToken" TEXT,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_organization_slug ON "Organization"(slug);
CREATE INDEX IF NOT EXISTS idx_organization_status ON "Organization"(status);

-- User Table
CREATE TABLE IF NOT EXISTS "User" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    "passwordHash" TEXT,
    "firstName" TEXT,
    "lastName" TEXT,
    affiliation TEXT,
    role user_role DEFAULT 'AUTHOR',
    "isActive" BOOLEAN DEFAULT true,
    "emailVerified" TIMESTAMP,
    "lastLoginAt" TIMESTAMP,
    "invitationToken" TEXT UNIQUE,
    "invitationExpiresAt" TIMESTAMP,
    "invitationAcceptedAt" TIMESTAMP,
    "passwordSetAt" TIMESTAMP,
    "hasMessagingAccess" BOOLEAN DEFAULT false,
    "hasNewsletterAccess" BOOLEAN DEFAULT false,
    "invitedBy" TEXT,
    "invitedAt" TIMESTAMP,
    "lastPasswordChangeAt" TIMESTAMP,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW(),
    UNIQUE("organizationId", email)
);

CREATE INDEX IF NOT EXISTS idx_user_organization ON "User"("organizationId");
CREATE INDEX IF NOT EXISTS idx_user_role ON "User"(role);
CREATE INDEX IF NOT EXISTS idx_user_invitation_token ON "User"("invitationToken");

-- Session Table (for custom auth)
CREATE TABLE IF NOT EXISTS "Session" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    token TEXT UNIQUE NOT NULL,
    "expiresAt" TIMESTAMP NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_session_token ON "Session"(token);
CREATE INDEX IF NOT EXISTS idx_session_user ON "Session"("userId");
CREATE INDEX IF NOT EXISTS idx_session_expires ON "Session"("expiresAt");

-- OTP Code Table
CREATE TABLE IF NOT EXISTS "OTPCode" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    email TEXT NOT NULL,
    code TEXT NOT NULL,
    "organizationId" TEXT REFERENCES "Organization"(id) ON DELETE CASCADE,
    purpose TEXT DEFAULT 'LOGIN',
    "expiresAt" TIMESTAMP NOT NULL,
    "usedAt" TIMESTAMP,
    attempts INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_otp_email ON "OTPCode"(email);
CREATE INDEX IF NOT EXISTS idx_otp_expires ON "OTPCode"("expiresAt");

-- Conference Table
CREATE TABLE IF NOT EXISTS "Conference" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    acronym TEXT,
    "startDate" TIMESTAMP NOT NULL,
    "endDate" TIMESTAMP NOT NULL,
    "submissionDeadline" TIMESTAMP NOT NULL,
    "reviewDeadline" TIMESTAMP NOT NULL,
    "cameraReadyDeadline" TIMESTAMP,
    location TEXT,
    website TEXT,
    "acceptanceRate" DECIMAL(5,2),
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conference_organization ON "Conference"("organizationId");
CREATE INDEX IF NOT EXISTS idx_conference_start_date ON "Conference"("startDate");

-- Submission Table
CREATE TABLE IF NOT EXISTS "Submission" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    "conferenceId" TEXT NOT NULL REFERENCES "Conference"(id) ON DELETE CASCADE,
    "authorId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    abstract TEXT NOT NULL,
    keywords TEXT,
    status submission_status DEFAULT 'DRAFT',
    "submissionType" submission_type DEFAULT 'FULL_PAPER',
    "paperFile" TEXT,
    "plagiarismScore" DECIMAL(5,2),
    "plagiarismStatus" TEXT,
    "revisionRequested" BOOLEAN DEFAULT false,
    "revisionDeadline" TIMESTAMP,
    "revisionFile" TEXT,
    "cameraReadyStatus" camera_ready_status DEFAULT 'PENDING',
    "cameraReadyFile" TEXT,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submission_organization ON "Submission"("organizationId");
CREATE INDEX IF NOT EXISTS idx_submission_conference ON "Submission"("conferenceId");
CREATE INDEX IF NOT EXISTS idx_submission_status ON "Submission"(status);

-- Review Table
CREATE TABLE IF NOT EXISTS "Review" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    "submissionId" TEXT NOT NULL REFERENCES "Submission"(id) ON DELETE CASCADE,
    "conferenceId" TEXT NOT NULL REFERENCES "Conference"(id) ON DELETE CASCADE,
    "reviewerId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
    status review_status DEFAULT 'PENDING',
    recommendation TEXT,
    comments TEXT,
    "technicalQuality" INTEGER,
    clarity INTEGER,
    originality INTEGER,
    significance INTEGER,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW(),
    UNIQUE("submissionId", "reviewerId")
);

CREATE INDEX IF NOT EXISTS idx_review_organization ON "Review"("organizationId");
CREATE INDEX IF NOT EXISTS idx_review_status ON "Review"(status);

-- Session (Conference Session) Table
CREATE TABLE IF NOT EXISTS "Session_Conference" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "conferenceId" TEXT NOT NULL REFERENCES "Conference"(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    "startTime" TIMESTAMP NOT NULL,
    "endTime" TIMESTAMP NOT NULL,
    location TEXT,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_session_conference ON "Session_Conference"("conferenceId");
CREATE INDEX IF NOT EXISTS idx_session_start_time ON "Session_Conference"("startTime");

-- Payment Table
CREATE TABLE IF NOT EXISTS "Payment" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    "userId" TEXT,
    email TEXT NOT NULL,
    type TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    currency TEXT DEFAULT 'USD',
    status payment_status DEFAULT 'UNPAID',
    "paymentMethodId" TEXT,
    "transactionId" TEXT UNIQUE,
    metadata JSONB,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_organization ON "Payment"("organizationId");
CREATE INDEX IF NOT EXISTS idx_payment_status ON "Payment"(status);

-- Certificate Table
CREATE TABLE IF NOT EXISTS "Certificate" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    "conferenceId" TEXT NOT NULL REFERENCES "Conference"(id) ON DELETE CASCADE,
    "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
    type certificate_type NOT NULL,
    "certificateNumber" TEXT UNIQUE NOT NULL,
    "issuedDate" TIMESTAMP DEFAULT NOW(),
    "ipfsHash" TEXT,
    "verificationToken" TEXT UNIQUE NOT NULL,
    "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_certificate_organization ON "Certificate"("organizationId");
CREATE INDEX IF NOT EXISTS idx_certificate_number ON "Certificate"("certificateNumber");

-- Email Template Table
CREATE TABLE IF NOT EXISTS "EmailTemplate" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    subject TEXT NOT NULL,
    "htmlBody" TEXT NOT NULL,
    "textBody" TEXT,
    type TEXT NOT NULL,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW(),
    UNIQUE("organizationId", name)
);

CREATE INDEX IF NOT EXISTS idx_email_template_organization ON "EmailTemplate"("organizationId");

-- Organization Email Settings Table
CREATE TABLE IF NOT EXISTS "OrganizationEmailSettings" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT UNIQUE NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    "emailProvider" TEXT DEFAULT 'sendgrid',
    "sendgridApiKeyEncrypted" TEXT,
    "sendgridApiKeyLastFour" TEXT,
    "sendgridVerified" BOOLEAN DEFAULT false,
    "sendgridVerifiedAt" TIMESTAMP,
    "sendgridInboundDomain" TEXT,
    "sendgridWebhookSecret" TEXT,
    "smtpHost" TEXT,
    "smtpPort" INTEGER DEFAULT 587,
    "smtpUser" TEXT,
    "smtpPassEncrypted" TEXT,
    "smtpVerified" BOOLEAN DEFAULT false,
    "smtpVerifiedAt" TIMESTAMP,
    "mailTesterApiKeyEncrypted" TEXT,
    "mailTesterApiKeyLastFour" TEXT,
    "fromName" TEXT,
    "fromEmail" TEXT,
    "replyToEmail" TEXT,
    "enableOpenTracking" BOOLEAN DEFAULT true,
    "enableClickTracking" BOOLEAN DEFAULT true,
    "enableUnsubscribeTracking" BOOLEAN DEFAULT true,
    "dailySendLimit" INTEGER DEFAULT 1000,
    "hourlyRateLimit" INTEGER DEFAULT 100,
    "monthlySendLimit" INTEGER DEFAULT 30000,
    "currentDailySent" INTEGER DEFAULT 0,
    "currentMonthlySent" INTEGER DEFAULT 0,
    "lastDailyReset" TIMESTAMP,
    "lastMonthlyReset" TIMESTAMP,
    "enableContactDetection" BOOLEAN DEFAULT true,
    "blockOnViolation" BOOLEAN DEFAULT true,
    "notifyAdminOnViolation" BOOLEAN DEFAULT true,
    "enableDataMasking" BOOLEAN DEFAULT true,
    "enableAuditLogging" BOOLEAN DEFAULT true,
    "retentionDays" INTEGER DEFAULT 365,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_org_email_settings ON "OrganizationEmailSettings"("organizationId");

-- Payment Gateway Config Table
CREATE TABLE IF NOT EXISTS "PaymentGatewayConfig" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "supportedCurrencies" TEXT[] DEFAULT '{}',
    "isEnabled" BOOLEAN DEFAULT false,
    "isTestMode" BOOLEAN DEFAULT true,
    priority INTEGER DEFAULT 1,
    "merchantId" TEXT,
    "apiKey" TEXT,
    "apiSecret" TEXT,
    "webhookSecret" TEXT,
    settings JSONB,
    "lastTestedAt" TIMESTAMP,
    "lastTestStatus" TEXT,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW(),
    UNIQUE("organizationId", name)
);

CREATE INDEX IF NOT EXISTS idx_payment_gateway_organization ON "PaymentGatewayConfig"("organizationId");
CREATE INDEX IF NOT EXISTS idx_payment_gateway_enabled ON "PaymentGatewayConfig"("isEnabled");

-- Storage Config Table
CREATE TABLE IF NOT EXISTS "StorageConfig" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT UNIQUE NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    provider storage_provider DEFAULT 'LOCAL',
    "accessKey" TEXT,
    "secretKey" TEXT,
    bucket TEXT,
    region TEXT,
    endpoint TEXT,
    "accountId" TEXT,
    "cdnUrl" TEXT,
    "publicAccess" BOOLEAN DEFAULT false,
    "maxFileSize" INTEGER DEFAULT 10,
    "allowedFileTypes" TEXT[] DEFAULT '{"pdf", "doc", "docx", "jpg", "jpeg", "png", "gif"}',
    "isActive" BOOLEAN DEFAULT true,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_storage_config_organization ON "StorageConfig"("organizationId");
CREATE INDEX IF NOT EXISTS idx_storage_config_active ON "StorageConfig"("isActive");

-- ==================== DATA SOURCE TABLES ====================

-- External Data Source Table
CREATE TABLE IF NOT EXISTS "ExternalDataSource" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL,
    name TEXT NOT NULL,
    type data_source_type NOT NULL,
    "apiKey" TEXT,
    "apiUrl" TEXT,
    "fieldMappings" JSONB,
    "isActive" BOOLEAN DEFAULT true,
    "lastSyncAt" TIMESTAMP,
    "syncInterval" TEXT DEFAULT '24h',
    "autoSyncEnabled" BOOLEAN DEFAULT true,
    "nextSyncAt" TIMESTAMP,
    "rateLimitRemaining" INTEGER,
    "rateLimitResetAt" TIMESTAMP,
    "syncStatus" TEXT,
    "recordsSynced" INTEGER,
    "syncErrorMessage" TEXT,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_external_data_source_organization ON "ExternalDataSource"("organizationId");
CREATE INDEX IF NOT EXISTS idx_external_data_source_type ON "ExternalDataSource"(type);
CREATE INDEX IF NOT EXISTS idx_external_data_source_next_sync ON "ExternalDataSource"("nextSyncAt");

-- Data Source Segment Table
CREATE TABLE IF NOT EXISTS "DataSourceSegment" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "dataSourceId" TEXT NOT NULL REFERENCES "ExternalDataSource"(id) ON DELETE CASCADE,
    "organizationId" TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    "filterConditions" JSONB,
    "contactCount" INTEGER DEFAULT 0,
    "lastCountRefreshAt" TIMESTAMP,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW(),
    UNIQUE("dataSourceId", name)
);

CREATE INDEX IF NOT EXISTS idx_data_source_segment_organization ON "DataSourceSegment"("organizationId");

-- Synced Contact Table
CREATE TABLE IF NOT EXISTS "SyncedContact" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL,
    email TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    phone TEXT,
    company TEXT,
    "sourceId" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "sourceData" JSONB,
    "customFields" JSONB,
    "syncHash" VARCHAR(64),
    "isActive" BOOLEAN DEFAULT true,
    "syncedAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW(),
    UNIQUE("organizationId", "sourceId", email)
);

CREATE INDEX IF NOT EXISTS idx_synced_contact_organization ON "SyncedContact"("organizationId");
CREATE INDEX IF NOT EXISTS idx_synced_contact_source_type ON "SyncedContact"("sourceType");
CREATE INDEX IF NOT EXISTS idx_synced_contact_email ON "SyncedContact"(email);
CREATE INDEX IF NOT EXISTS idx_synced_contact_sync_hash ON "SyncedContact"("syncHash");

-- Segment Membership Table
CREATE TABLE IF NOT EXISTS "SegmentMembership" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL,
    "segmentId" TEXT NOT NULL REFERENCES "DataSourceSegment"(id) ON DELETE CASCADE,
    "contactId" TEXT NOT NULL,
    "membershipStatus" TEXT DEFAULT 'ACTIVE',
    "addedAt" TIMESTAMP DEFAULT NOW(),
    UNIQUE("segmentId", "contactId")
);

CREATE INDEX IF NOT EXISTS idx_segment_membership_organization ON "SegmentMembership"("organizationId");
CREATE INDEX IF NOT EXISTS idx_segment_membership_segment ON "SegmentMembership"("segmentId");

-- Sync Job Table
CREATE TABLE IF NOT EXISTS "SyncJob" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL REFERENCES "ExternalDataSource"(id) ON DELETE CASCADE,
    "jobType" TEXT,
    status TEXT DEFAULT 'PENDING',
    "contactsImported" INTEGER DEFAULT 0,
    "contactsUpdated" INTEGER DEFAULT 0,
    "contactsFailed" INTEGER DEFAULT 0,
    "failedRecords" INTEGER,
    "totalRecords" INTEGER,
    "processedRecords" INTEGER,
    "queueMessageId" VARCHAR(255),
    "currentPage" INTEGER DEFAULT 0,
    "totalPages" INTEGER,
    cursor TEXT,
    "batchSize" INTEGER DEFAULT 500,
    "startedAt" TIMESTAMP,
    "completedAt" TIMESTAMP,
    duration INTEGER,
    "errorMessage" TEXT,
    "logData" JSONB,
    "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sync_job_organization ON "SyncJob"("organizationId");
CREATE INDEX IF NOT EXISTS idx_sync_job_source ON "SyncJob"("sourceId");
CREATE INDEX IF NOT EXISTS idx_sync_job_status ON "SyncJob"(status);
CREATE INDEX IF NOT EXISTS idx_sync_job_created ON "SyncJob"("createdAt");
CREATE INDEX IF NOT EXISTS idx_sync_job_queue_message ON "SyncJob"("queueMessageId");

-- Sync Batch Table
CREATE TABLE IF NOT EXISTS sync_batches (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    job_id TEXT NOT NULL REFERENCES "SyncJob"(id) ON DELETE CASCADE,
    batch_number INTEGER NOT NULL,
    status TEXT DEFAULT 'PENDING',
    records_in_batch INTEGER DEFAULT 0,
    records_processed INTEGER DEFAULT 0,
    records_failed INTEGER DEFAULT 0,
    cursor_start TEXT,
    cursor_end TEXT,
    error_message TEXT,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sync_batch_job ON sync_batches(job_id);
CREATE INDEX IF NOT EXISTS idx_sync_batch_status ON sync_batches(status);

-- ==================== NEWSLETTER TABLES ====================

-- Newsletter Group Table
CREATE TABLE IF NOT EXISTS "NewsletterGroup" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL,
    name TEXT NOT NULL,
    source TEXT NOT NULL,
    "emailCount" INTEGER DEFAULT 0,
    "syncedAt" TIMESTAMP,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW(),
    UNIQUE("organizationId", name)
);

CREATE INDEX IF NOT EXISTS idx_newsletter_group_organization ON "NewsletterGroup"("organizationId");

-- Newsletter Campaign Table
CREATE TABLE IF NOT EXISTS "NewsletterCampaign" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL,
    name TEXT NOT NULL,
    subject TEXT NOT NULL,
    preheader TEXT,
    "htmlContent" TEXT NOT NULL,
    "textContent" TEXT,
    status newsletter_campaign_status DEFAULT 'DRAFT',
    "sentAt" TIMESTAMP,
    "scheduledFor" TIMESTAMP,
    "recipientCount" INTEGER DEFAULT 0,
    "openCount" INTEGER DEFAULT 0,
    "clickCount" INTEGER DEFAULT 0,
    "bounceCount" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_newsletter_campaign_organization ON "NewsletterCampaign"("organizationId");
CREATE INDEX IF NOT EXISTS idx_newsletter_campaign_status ON "NewsletterCampaign"(status);

-- Newsletter Recipient Table
CREATE TABLE IF NOT EXISTS "NewsletterRecipient" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "campaignId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    email TEXT NOT NULL,
    status TEXT DEFAULT 'PENDING',
    "sentAt" TIMESTAMP,
    "openedAt" TIMESTAMP,
    "clickedAt" TIMESTAMP,
    "bouncedAt" TIMESTAMP,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    UNIQUE("campaignId", email)
);

CREATE INDEX IF NOT EXISTS idx_newsletter_recipient_campaign ON "NewsletterRecipient"("campaignId");
CREATE INDEX IF NOT EXISTS idx_newsletter_recipient_status ON "NewsletterRecipient"(status);

-- Newsletter Template Table
CREATE TABLE IF NOT EXISTS newsletter_templates (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    organization_id TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT DEFAULT 'GENERAL',
    html_content TEXT NOT NULL,
    thumbnail_url TEXT,
    is_active BOOLEAN DEFAULT true,
    is_default BOOLEAN DEFAULT false,
    usage_count INTEGER DEFAULT 0,
    created_by_id TEXT,
    created_by_name TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_newsletter_template_organization ON newsletter_templates(organization_id);
CREATE INDEX IF NOT EXISTS idx_newsletter_template_active ON newsletter_templates(is_active);
CREATE INDEX IF NOT EXISTS idx_newsletter_template_category ON newsletter_templates(category);

-- ==================== MESSAGING TABLES ====================

-- Message Conversation Table
CREATE TABLE IF NOT EXISTS "MessageConversation" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    title TEXT,
    description TEXT,
    "createdBy" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
    "lastMessageAt" TIMESTAMP,
    "isArchived" BOOLEAN DEFAULT false,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_message_conversation_organization ON "MessageConversation"("organizationId");
CREATE INDEX IF NOT EXISTS idx_message_conversation_created_by ON "MessageConversation"("createdBy");
CREATE INDEX IF NOT EXISTS idx_message_conversation_last_message ON "MessageConversation"("lastMessageAt");
CREATE INDEX IF NOT EXISTS idx_message_conversation_archived ON "MessageConversation"("isArchived");

-- Message Table
CREATE TABLE IF NOT EXISTS "Message" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    "conversationId" TEXT NOT NULL REFERENCES "MessageConversation"(id) ON DELETE CASCADE,
    "senderId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    "messageType" message_type DEFAULT 'TEXT',
    status message_status DEFAULT 'SENT',
    "isStarred" BOOLEAN DEFAULT false,
    "isArchived" BOOLEAN DEFAULT false,
    "sentAt" TIMESTAMP DEFAULT NOW(),
    "deliveredAt" TIMESTAMP,
    "readAt" TIMESTAMP,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_message_organization ON "Message"("organizationId");
CREATE INDEX IF NOT EXISTS idx_message_conversation ON "Message"("conversationId");
CREATE INDEX IF NOT EXISTS idx_message_sender ON "Message"("senderId");
CREATE INDEX IF NOT EXISTS idx_message_status ON "Message"(status);
CREATE INDEX IF NOT EXISTS idx_message_sent_at ON "Message"("sentAt");
CREATE INDEX IF NOT EXISTS idx_message_starred ON "Message"("isStarred");
CREATE INDEX IF NOT EXISTS idx_message_archived ON "Message"("isArchived");

-- Message Conversation Participant Table
CREATE TABLE IF NOT EXISTS "MessageConversationParticipant" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    "conversationId" TEXT NOT NULL REFERENCES "MessageConversation"(id) ON DELETE CASCADE,
    "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
    "joinedAt" TIMESTAMP DEFAULT NOW(),
    "leftAt" TIMESTAMP,
    UNIQUE("conversationId", "userId")
);

CREATE INDEX IF NOT EXISTS idx_message_participant_organization ON "MessageConversationParticipant"("organizationId");
CREATE INDEX IF NOT EXISTS idx_message_participant_conversation ON "MessageConversationParticipant"("conversationId");
CREATE INDEX IF NOT EXISTS idx_message_participant_user ON "MessageConversationParticipant"("userId");

-- Message Attachment Table
CREATE TABLE IF NOT EXISTS "MessageAttachment" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    "messageId" TEXT NOT NULL REFERENCES "Message"(id) ON DELETE CASCADE,
    "fileName" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "fileType" TEXT NOT NULL,
    "uploadedBy" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_message_attachment_organization ON "MessageAttachment"("organizationId");
CREATE INDEX IF NOT EXISTS idx_message_attachment_message ON "MessageAttachment"("messageId");

-- Message Read Table
CREATE TABLE IF NOT EXISTS "MessageRead" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    "messageId" TEXT NOT NULL REFERENCES "Message"(id) ON DELETE CASCADE,
    "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
    "readAt" TIMESTAMP DEFAULT NOW(),
    UNIQUE("messageId", "userId")
);

CREATE INDEX IF NOT EXISTS idx_message_read_organization ON "MessageRead"("organizationId");
CREATE INDEX IF NOT EXISTS idx_message_read_message ON "MessageRead"("messageId");
CREATE INDEX IF NOT EXISTS idx_message_read_user ON "MessageRead"("userId");

-- Message Audit Log Table
CREATE TABLE IF NOT EXISTS "MessageAuditLog" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    "userId" TEXT NOT NULL,
    action TEXT NOT NULL,
    "messageId" TEXT,
    "conversationId" TEXT,
    details JSONB,
    "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_message_audit_organization ON "MessageAuditLog"("organizationId");
CREATE INDEX IF NOT EXISTS idx_message_audit_user ON "MessageAuditLog"("userId");
CREATE INDEX IF NOT EXISTS idx_message_audit_action ON "MessageAuditLog"(action);
CREATE INDEX IF NOT EXISTS idx_message_audit_created ON "MessageAuditLog"("createdAt");

-- ==================== MONITORING TABLES ====================

-- Monitoring Integration Table
CREATE TABLE IF NOT EXISTS "MonitoringIntegration" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT UNIQUE NOT NULL,
    "betterStackApiKey" TEXT,
    "betterStackEnabled" BOOLEAN DEFAULT false,
    "betterStackSyncedAt" TIMESTAMP,
    "sentryDsn" TEXT,
    "sentryEnabled" BOOLEAN DEFAULT false,
    "sentrySyncedAt" TIMESTAMP,
    "checklyApiKey" TEXT,
    "checklyAccountId" TEXT,
    "checklyEnabled" BOOLEAN DEFAULT false,
    "checklySyncedAt" TIMESTAMP,
    status TEXT DEFAULT 'UNCONFIGURED',
    "lastError" TEXT,
    "errorCount" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_monitoring_integration_organization ON "MonitoringIntegration"("organizationId");

-- Uptime Incident Table
CREATE TABLE IF NOT EXISTS "UptimeIncident" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL,
    "monitorName" TEXT NOT NULL,
    "monitorType" TEXT NOT NULL,
    status TEXT NOT NULL,
    "startedAt" TIMESTAMP NOT NULL,
    "resolvedAt" TIMESTAMP,
    duration INTEGER,
    "errorMessage" TEXT,
    "statusCode" INTEGER,
    "responseTime" FLOAT,
    "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_uptime_incident_organization ON "UptimeIncident"("organizationId");
CREATE INDEX IF NOT EXISTS idx_uptime_incident_status ON "UptimeIncident"(status);
CREATE INDEX IF NOT EXISTS idx_uptime_incident_started ON "UptimeIncident"("startedAt");

-- Error Log Table
CREATE TABLE IF NOT EXISTS "ErrorLog" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL,
    "sentryEventId" TEXT UNIQUE NOT NULL,
    "errorMessage" TEXT NOT NULL,
    "errorType" TEXT NOT NULL,
    "stackTrace" TEXT,
    "affectedUrl" TEXT,
    "userCount" INTEGER DEFAULT 1,
    "occurrenceCount" INTEGER DEFAULT 1,
    severity TEXT NOT NULL,
    status TEXT DEFAULT 'UNRESOLVED',
    "firstSeen" TIMESTAMP DEFAULT NOW(),
    "lastSeen" TIMESTAMP DEFAULT NOW(),
    "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_error_log_organization ON "ErrorLog"("organizationId");
CREATE INDEX IF NOT EXISTS idx_error_log_status ON "ErrorLog"(status);
CREATE INDEX IF NOT EXISTS idx_error_log_severity ON "ErrorLog"(severity);
CREATE INDEX IF NOT EXISTS idx_error_log_first_seen ON "ErrorLog"("firstSeen");

-- Performance Metric Table
CREATE TABLE IF NOT EXISTS "PerformanceMetric" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL,
    endpoint TEXT NOT NULL,
    method TEXT NOT NULL,
    "avgResponseTime" FLOAT NOT NULL,
    "p50ResponseTime" FLOAT NOT NULL,
    "p95ResponseTime" FLOAT NOT NULL,
    "p99ResponseTime" FLOAT NOT NULL,
    "errorRate" FLOAT NOT NULL,
    throughput INTEGER NOT NULL,
    timestamp TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_performance_metric_organization ON "PerformanceMetric"("organizationId");
CREATE INDEX IF NOT EXISTS idx_performance_metric_endpoint ON "PerformanceMetric"(endpoint);
CREATE INDEX IF NOT EXISTS idx_performance_metric_timestamp ON "PerformanceMetric"(timestamp);

-- ==================== CUSTOM DOMAIN TABLES ====================

-- Custom Domain Table
CREATE TABLE IF NOT EXISTS "CustomDomain" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    domain TEXT UNIQUE NOT NULL,
    "isApexDomain" BOOLEAN DEFAULT false,
    subdomain TEXT,
    "baseDomain" TEXT NOT NULL,
    "verificationToken" TEXT UNIQUE NOT NULL,
    verified BOOLEAN DEFAULT false,
    "verifiedAt" TIMESTAMP,
    "verificationMethod" TEXT DEFAULT 'dns_txt',
    "lastVerificationCheck" TIMESTAMP,
    "verificationError" TEXT,
    "sslStatus" ssl_status DEFAULT 'PENDING',
    "sslIssuedAt" TIMESTAMP,
    "sslExpiresAt" TIMESTAMP,
    "sslProvider" TEXT,
    "dnsRecordsJson" JSONB,
    "cnameTarget" TEXT,
    "isLegacyARecord" BOOLEAN DEFAULT false,
    "dnsRecordType" TEXT DEFAULT 'CNAME',
    status domain_status DEFAULT 'PENDING',
    "isPrimary" BOOLEAN DEFAULT false,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW(),
    "createdBy" TEXT
);

CREATE INDEX IF NOT EXISTS idx_custom_domain_organization ON "CustomDomain"("organizationId");
CREATE INDEX IF NOT EXISTS idx_custom_domain_domain ON "CustomDomain"(domain);
CREATE INDEX IF NOT EXISTS idx_custom_domain_status ON "CustomDomain"(status);
CREATE INDEX IF NOT EXISTS idx_custom_domain_verified ON "CustomDomain"(verified);
CREATE INDEX IF NOT EXISTS idx_custom_domain_cname_target ON "CustomDomain"("cnameTarget");

-- Domain Verification Log Table
CREATE TABLE IF NOT EXISTS "DomainVerificationLog" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "customDomainId" TEXT NOT NULL REFERENCES "CustomDomain"(id) ON DELETE CASCADE,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    "checkType" TEXT NOT NULL,
    "recordType" TEXT NOT NULL,
    "expectedValue" TEXT,
    "actualValue" TEXT,
    success BOOLEAN DEFAULT false,
    "errorMessage" TEXT,
    "errorCode" TEXT,
    "dnsResponseTime" INTEGER,
    "dnsServer" TEXT,
    "rawResponse" JSONB,
    "checkedAt" TIMESTAMP DEFAULT NOW(),
    "checkedBy" TEXT,
    "ipAddress" TEXT
);

CREATE INDEX IF NOT EXISTS idx_domain_verification_log_domain ON "DomainVerificationLog"("customDomainId");
CREATE INDEX IF NOT EXISTS idx_domain_verification_log_organization ON "DomainVerificationLog"("organizationId");
CREATE INDEX IF NOT EXISTS idx_domain_verification_log_checked ON "DomainVerificationLog"("checkedAt");
CREATE INDEX IF NOT EXISTS idx_domain_verification_log_success ON "DomainVerificationLog"(success);

-- ==================== UPDATED AT TRIGGER ====================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW."updatedAt" = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to all tables with updatedAt column
DO $$
DECLARE
    t text;
BEGIN
    FOR t IN 
        SELECT table_name 
        FROM information_schema.columns 
        WHERE column_name = 'updatedAt' 
        AND table_schema = 'public'
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS update_%I_updated_at ON %I', t, t);
        EXECUTE format('CREATE TRIGGER update_%I_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()', t, t);
    END LOOP;
END;
$$;

SELECT 'Core database tables created successfully!' as status;
