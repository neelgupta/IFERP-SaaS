-- WhatsApp Integration Tables for Multi-tenant SaaS
-- Supports Msg91 (India) and Twilio (International)

-- 1. Organization WhatsApp Configuration
-- Stores API keys and provider settings for each organization
CREATE TABLE IF NOT EXISTS "WhatsAppConfig" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
  
  -- Provider selection
  provider TEXT NOT NULL CHECK (provider IN ('msg91', 'twilio')),
  region TEXT NOT NULL DEFAULT 'india' CHECK (region IN ('india', 'international')),
  
  -- Encrypted credentials (encrypt before storing)
  "apiKeyEncrypted" TEXT,
  "apiKeyLastFour" TEXT,
  "authTokenEncrypted" TEXT,  -- For Twilio
  "accountSid" TEXT,  -- For Twilio
  
  -- Sender configuration
  "senderId" TEXT,  -- Msg91 sender ID
  "businessPhoneNumber" TEXT,  -- WhatsApp Business number
  "businessPhoneNumberId" TEXT,  -- For API calls
  
  -- Webhook configuration
  "webhookSecret" TEXT,
  "webhookUrl" TEXT,
  "webhookVerified" BOOLEAN DEFAULT false,
  "webhookVerifiedAt" TIMESTAMP,
  
  -- Status
  "isEnabled" BOOLEAN DEFAULT false,
  "isVerified" BOOLEAN DEFAULT false,
  "verifiedAt" TIMESTAMP,
  "lastTestedAt" TIMESTAMP,
  "testStatus" TEXT,
  
  -- Rate limits
  "dailyMessageLimit" INTEGER DEFAULT 1000,
  "currentDailySent" INTEGER DEFAULT 0,
  "lastDailyReset" TIMESTAMP,
  
  -- Metadata
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW(),
  "createdBy" TEXT REFERENCES "User"(id),
  
  UNIQUE("organizationId")
);

-- 2. WhatsApp Templates
-- Templates must be approved by provider (Msg91/Twilio) before use
CREATE TABLE IF NOT EXISTS "WhatsAppTemplate" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
  
  -- Template details
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('marketing', 'utility', 'authentication', 'service')),
  language TEXT NOT NULL DEFAULT 'en',
  
  -- Content
  "headerType" TEXT CHECK ("headerType" IN ('none', 'text', 'image', 'video', 'document')),
  "headerContent" TEXT,
  "bodyContent" TEXT NOT NULL,
  "footerContent" TEXT,
  
  -- Variables (placeholders like {{1}}, {{2}})
  variables JSONB DEFAULT '[]'::jsonb,
  
  -- Provider sync
  "providerTemplateId" TEXT,  -- ID from Msg91/Twilio after submission
  "providerStatus" TEXT DEFAULT 'draft' CHECK ("providerStatus" IN ('draft', 'pending', 'approved', 'rejected')),
  "providerRejectionReason" TEXT,
  "submittedAt" TIMESTAMP,
  "approvedAt" TIMESTAMP,
  
  -- Usage tracking
  "usageCount" INTEGER DEFAULT 0,
  "lastUsedAt" TIMESTAMP,
  
  -- Status
  "isActive" BOOLEAN DEFAULT true,
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW(),
  "createdBy" TEXT REFERENCES "User"(id)
);

-- 3. WhatsApp Contacts
-- Stores customer contact information with masked numbers
CREATE TABLE IF NOT EXISTS "WhatsAppContact" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
  
  -- Contact details
  name TEXT,
  email TEXT,
  
  -- Phone number (real number stored encrypted, masked version for display)
  "phoneNumberEncrypted" TEXT NOT NULL,  -- Real number, encrypted
  "phoneNumberHash" TEXT NOT NULL,  -- Hash for lookups
  "phoneNumberMasked" TEXT NOT NULL,  -- Display version: +91 ****1234
  "countryCode" TEXT,
  
  -- Link to existing system records
  "userId" TEXT REFERENCES "User"(id),
  "submissionAuthorId" TEXT,
  "syncedContactId" UUID,  -- From synced_contacts table
  
  -- WhatsApp specific
  "whatsappOptIn" BOOLEAN DEFAULT true,
  "optInAt" TIMESTAMP,
  "optOutAt" TIMESTAMP,
  "lastMessageAt" TIMESTAMP,
  
  -- Tags and segments
  tags JSONB DEFAULT '[]'::jsonb,
  
  -- Metadata
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW(),
  
  UNIQUE("organizationId", "phoneNumberHash")
);

-- 4. WhatsApp Conversations
-- Tracks conversation threads between sales team and customers
CREATE TABLE IF NOT EXISTS "WhatsAppConversation" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
  
  -- Contact reference
  "contactId" TEXT NOT NULL REFERENCES "WhatsAppContact"(id) ON DELETE CASCADE,
  
  -- Assignment
  "assignedToUserId" TEXT REFERENCES "User"(id),
  "assignedToName" TEXT,
  "assignedAt" TIMESTAMP,
  
  -- Conversation state
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'closed', 'archived')),
  
  -- 24-hour session window (WhatsApp Business API requirement)
  "sessionWindowStart" TIMESTAMP,
  "sessionWindowEnd" TIMESTAMP,
  "isSessionActive" BOOLEAN DEFAULT false,
  
  -- Unread tracking
  "unreadCount" INTEGER DEFAULT 0,
  "lastMessageAt" TIMESTAMP,
  "lastMessagePreview" TEXT,
  "lastMessageBy" TEXT CHECK ("lastMessageBy" IN ('customer', 'agent')),
  
  -- Starred/pinned
  "starredBy" TEXT[] DEFAULT '{}',
  
  -- Metadata
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

-- 5. WhatsApp Messages
-- Individual messages within conversations
CREATE TABLE IF NOT EXISTS "WhatsAppMessage" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
  "conversationId" TEXT NOT NULL REFERENCES "WhatsAppConversation"(id) ON DELETE CASCADE,
  
  -- Message direction
  direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  
  -- Sender info
  "senderType" TEXT NOT NULL CHECK ("senderType" IN ('customer', 'agent', 'system')),
  "senderUserId" TEXT REFERENCES "User"(id),  -- If sent by agent
  "senderName" TEXT,
  
  -- Content
  "messageType" TEXT NOT NULL CHECK ("messageType" IN ('text', 'template', 'image', 'video', 'document', 'audio', 'location', 'contact')),
  content TEXT,
  "templateId" TEXT REFERENCES "WhatsAppTemplate"(id),
  "templateVariables" JSONB,  -- Values for template placeholders
  
  -- Media
  "mediaUrl" TEXT,
  "mediaType" TEXT,
  "mediaSize" INTEGER,
  "mediaCaption" TEXT,
  
  -- Provider tracking
  "providerMessageId" TEXT,  -- ID from Msg91/Twilio
  
  -- Delivery status
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'delivered', 'read', 'failed')),
  "sentAt" TIMESTAMP,
  "deliveredAt" TIMESTAMP,
  "readAt" TIMESTAMP,
  "failedAt" TIMESTAMP,
  "failureReason" TEXT,
  
  -- Metadata
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

-- 6. WhatsApp Broadcasts
-- Bulk message campaigns
CREATE TABLE IF NOT EXISTS "WhatsAppBroadcast" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
  
  -- Campaign details
  name TEXT NOT NULL,
  description TEXT,
  
  -- Template
  "templateId" TEXT NOT NULL REFERENCES "WhatsAppTemplate"(id),
  "templateVariables" JSONB,  -- Default values or field mappings
  
  -- Audience
  "audienceType" TEXT NOT NULL CHECK ("audienceType" IN ('all', 'group', 'segment', 'manual')),
  "audienceGroupIds" TEXT[],  -- newsletter_groups IDs
  "audienceFilter" JSONB,  -- Custom filter criteria
  
  -- Schedule
  "scheduledAt" TIMESTAMP,
  "scheduledTimezone" TEXT DEFAULT 'Asia/Kolkata',
  
  -- Execution
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'paused', 'completed', 'cancelled', 'failed')),
  "startedAt" TIMESTAMP,
  "completedAt" TIMESTAMP,
  "pausedAt" TIMESTAMP,
  "cancelledAt" TIMESTAMP,
  
  -- Stats
  "totalRecipients" INTEGER DEFAULT 0,
  "totalSent" INTEGER DEFAULT 0,
  "totalDelivered" INTEGER DEFAULT 0,
  "totalRead" INTEGER DEFAULT 0,
  "totalFailed" INTEGER DEFAULT 0,
  
  -- Creator
  "createdBy" TEXT NOT NULL REFERENCES "User"(id),
  "createdByName" TEXT,
  
  -- Metadata
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

-- 7. Broadcast Recipients
-- Individual recipients for each broadcast
CREATE TABLE IF NOT EXISTS "WhatsAppBroadcastRecipient" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "broadcastId" TEXT NOT NULL REFERENCES "WhatsAppBroadcast"(id) ON DELETE CASCADE,
  "contactId" TEXT NOT NULL REFERENCES "WhatsAppContact"(id) ON DELETE CASCADE,
  
  -- Personalized variables
  variables JSONB,
  
  -- Status tracking
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'delivered', 'read', 'failed', 'skipped')),
  "messageId" TEXT REFERENCES "WhatsAppMessage"(id),
  
  -- Timestamps
  "sentAt" TIMESTAMP,
  "deliveredAt" TIMESTAMP,
  "readAt" TIMESTAMP,
  "failedAt" TIMESTAMP,
  "failureReason" TEXT,
  
  -- Metadata
  "createdAt" TIMESTAMP DEFAULT NOW(),
  
  UNIQUE("broadcastId", "contactId")
);

-- 8. WhatsApp Audit Log
-- Security and compliance logging
CREATE TABLE IF NOT EXISTS "WhatsAppAuditLog" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
  
  -- Actor
  "userId" TEXT REFERENCES "User"(id),
  "userName" TEXT,
  "userRole" TEXT,
  
  -- Action
  action TEXT NOT NULL,  -- 'send_message', 'view_contact', 'unmask_number', 'create_broadcast', etc.
  "resourceType" TEXT,  -- 'message', 'contact', 'broadcast', 'template'
  "resourceId" TEXT,
  
  -- Details
  details JSONB,
  
  -- Security context
  "ipAddress" TEXT,
  "userAgent" TEXT,
  
  -- For number unmask events
  "unmaskedNumber" BOOLEAN DEFAULT false,
  "unmaskedReason" TEXT,
  
  -- Timestamp
  "createdAt" TIMESTAMP DEFAULT NOW()
);

-- Add WhatsApp access columns to SalesTeamMember if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'SalesTeamMember' AND column_name = 'hasWhatsAppAccess') THEN
    ALTER TABLE "SalesTeamMember" ADD COLUMN "hasWhatsAppAccess" BOOLEAN DEFAULT false;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'SalesTeamMember' AND column_name = 'hasBroadcastAccess') THEN
    ALTER TABLE "SalesTeamMember" ADD COLUMN "hasBroadcastAccess" BOOLEAN DEFAULT false;
  END IF;
END $$;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_whatsapp_config_org ON "WhatsAppConfig"("organizationId");
CREATE INDEX IF NOT EXISTS idx_whatsapp_template_org ON "WhatsAppTemplate"("organizationId");
CREATE INDEX IF NOT EXISTS idx_whatsapp_template_status ON "WhatsAppTemplate"("providerStatus");
CREATE INDEX IF NOT EXISTS idx_whatsapp_contact_org ON "WhatsAppContact"("organizationId");
CREATE INDEX IF NOT EXISTS idx_whatsapp_contact_phone_hash ON "WhatsAppContact"("phoneNumberHash");
CREATE INDEX IF NOT EXISTS idx_whatsapp_conversation_org ON "WhatsAppConversation"("organizationId");
CREATE INDEX IF NOT EXISTS idx_whatsapp_conversation_assigned ON "WhatsAppConversation"("assignedToUserId");
CREATE INDEX IF NOT EXISTS idx_whatsapp_conversation_status ON "WhatsAppConversation"(status);
CREATE INDEX IF NOT EXISTS idx_whatsapp_message_conversation ON "WhatsAppMessage"("conversationId");
CREATE INDEX IF NOT EXISTS idx_whatsapp_message_status ON "WhatsAppMessage"(status);
CREATE INDEX IF NOT EXISTS idx_whatsapp_broadcast_org ON "WhatsAppBroadcast"("organizationId");
CREATE INDEX IF NOT EXISTS idx_whatsapp_broadcast_status ON "WhatsAppBroadcast"(status);
CREATE INDEX IF NOT EXISTS idx_whatsapp_broadcast_recipient_broadcast ON "WhatsAppBroadcastRecipient"("broadcastId");
CREATE INDEX IF NOT EXISTS idx_whatsapp_audit_org ON "WhatsAppAuditLog"("organizationId");
CREATE INDEX IF NOT EXISTS idx_whatsapp_audit_user ON "WhatsAppAuditLog"("userId");

-- Enable RLS
ALTER TABLE "WhatsAppConfig" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WhatsAppTemplate" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WhatsAppContact" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WhatsAppConversation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WhatsAppMessage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WhatsAppBroadcast" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WhatsAppBroadcastRecipient" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WhatsAppAuditLog" ENABLE ROW LEVEL SECURITY;

-- RLS Policies for organization isolation
CREATE POLICY whatsapp_config_org_isolation ON "WhatsAppConfig" FOR ALL 
  USING ("organizationId" = current_setting('app.current_organization_id', true));

CREATE POLICY whatsapp_template_org_isolation ON "WhatsAppTemplate" FOR ALL 
  USING ("organizationId" = current_setting('app.current_organization_id', true));

CREATE POLICY whatsapp_contact_org_isolation ON "WhatsAppContact" FOR ALL 
  USING ("organizationId" = current_setting('app.current_organization_id', true));

CREATE POLICY whatsapp_conversation_org_isolation ON "WhatsAppConversation" FOR ALL 
  USING ("organizationId" = current_setting('app.current_organization_id', true));

CREATE POLICY whatsapp_message_org_isolation ON "WhatsAppMessage" FOR ALL 
  USING ("organizationId" = current_setting('app.current_organization_id', true));

CREATE POLICY whatsapp_broadcast_org_isolation ON "WhatsAppBroadcast" FOR ALL 
  USING ("organizationId" = current_setting('app.current_organization_id', true));

CREATE POLICY whatsapp_broadcast_recipient_org_isolation ON "WhatsAppBroadcastRecipient" FOR ALL 
  USING ("broadcastId" IN (SELECT id FROM "WhatsAppBroadcast" WHERE "organizationId" = current_setting('app.current_organization_id', true)));

CREATE POLICY whatsapp_audit_org_isolation ON "WhatsAppAuditLog" FOR ALL 
  USING ("organizationId" = current_setting('app.current_organization_id', true));

-- Grant permissions
GRANT ALL ON "WhatsAppConfig" TO authenticated;
GRANT ALL ON "WhatsAppTemplate" TO authenticated;
GRANT ALL ON "WhatsAppContact" TO authenticated;
GRANT ALL ON "WhatsAppConversation" TO authenticated;
GRANT ALL ON "WhatsAppMessage" TO authenticated;
GRANT ALL ON "WhatsAppBroadcast" TO authenticated;
GRANT ALL ON "WhatsAppBroadcastRecipient" TO authenticated;
GRANT ALL ON "WhatsAppAuditLog" TO authenticated;
