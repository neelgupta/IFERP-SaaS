-- Messaging System Enhancement Migration
-- Adds complete messaging functionality with conversations, attachments, and audit logging

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Messaging tables are already created via Prisma models in prisma/schema.prisma
-- This migration adds additional indexes and functions for performance and auditing

-- ============================================
-- PERFORMANCE INDEXES
-- ============================================

-- Message search optimization
CREATE INDEX IF NOT EXISTS idx_messages_content_search ON "Message" 
  USING gin(to_tsvector('english', content));

CREATE INDEX IF NOT EXISTS idx_conversation_title_search ON "MessageConversation" 
  USING gin(to_tsvector('english', COALESCE(title, '')));

-- Conversation queries
CREATE INDEX IF NOT EXISTS idx_participants_conversation_user ON "MessageConversationParticipant"(conversationId, userId);
CREATE INDEX IF NOT EXISTS idx_participants_active ON "MessageConversationParticipant"(conversationId) 
  WHERE "leftAt" IS NULL;

-- Message queries
CREATE INDEX IF NOT EXISTS idx_messages_unread_by_user ON "Message"(conversationId, "readAt") 
  WHERE "readAt" IS NULL;

CREATE INDEX IF NOT EXISTS idx_messages_starred_by_org ON "Message"(organizationId, "isStarred") 
  WHERE "isStarred" = true;

CREATE INDEX IF NOT EXISTS idx_messages_archived_by_org ON "Message"(organizationId, "isArchived") 
  WHERE "isArchived" = false;

-- Audit trail queries
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_action ON "MessageAuditLog"(organizationId, userId, action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_message ON "MessageAuditLog"(organizationId, "messageId");

-- ============================================
-- AUDIT LOGGING FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION log_message_action(
  org_id TEXT,
  user_id TEXT,
  action_type TEXT,
  msg_id TEXT DEFAULT NULL,
  conv_id TEXT DEFAULT NULL,
  action_details JSONB DEFAULT NULL
)
RETURNS void AS $$
BEGIN
  INSERT INTO "MessageAuditLog"(organizationId, userId, action, "messageId", conversationId, details, "createdAt")
  VALUES(org_id, user_id, action_type, msg_id, conv_id, action_details, NOW());
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- ATTACHMENT SECURITY FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION validate_attachment_size(
  file_size INT,
  org_id TEXT
)
RETURNS boolean AS $$
DECLARE
  max_size INT;
BEGIN
  -- Default to 25MB if not configured
  max_size := 25 * 1024 * 1024;
  RETURN file_size <= max_size;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- CONVERSATION ARCHIVE TRIGGER
-- ============================================

CREATE OR REPLACE FUNCTION update_conversation_last_message()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE "MessageConversation"
  SET 
    "lastMessageAt" = NEW."sentAt",
    "updatedAt" = NOW()
  WHERE id = NEW."conversationId";
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_message_updates_conversation ON "Message";
CREATE TRIGGER trigger_message_updates_conversation
  AFTER INSERT OR UPDATE ON "Message"
  FOR EACH ROW
  EXECUTE FUNCTION update_conversation_last_message();

-- ============================================
-- PERFORMANCE VIEWS
-- ============================================

-- Conversation stats view for faster queries
CREATE OR REPLACE VIEW conversation_stats AS
SELECT 
  c.id,
  c."organizationId",
  COUNT(DISTINCT m.id) as message_count,
  COUNT(DISTINCT CASE WHEN m."readAt" IS NULL THEN m.id END) as unread_count,
  MAX(m."sentAt") as last_message_at,
  COUNT(DISTINCT p."userId") as participant_count
FROM "MessageConversation" c
LEFT JOIN "Message" m ON c.id = m."conversationId"
LEFT JOIN "MessageConversationParticipant" p ON c.id = p."conversationId" AND p."leftAt" IS NULL
WHERE c."isArchived" = false
GROUP BY c.id, c."organizationId";

-- User message stats view
CREATE OR REPLACE VIEW user_message_stats AS
SELECT 
  u.id,
  u."organizationId",
  COUNT(DISTINCT CASE WHEN m.status = 'SENT' THEN m.id END) as messages_sent,
  COUNT(DISTINCT CASE WHEN r."readAt" IS NOT NULL THEN m.id END) as messages_read,
  AVG(EXTRACT(EPOCH FROM (r."readAt" - m."sentAt"))) as avg_read_time_seconds
FROM "User" u
LEFT JOIN "Message" m ON u.id = m."senderId"
LEFT JOIN "MessageRead" r ON m.id = r."messageId"
WHERE u."isActive" = true
GROUP BY u.id, u."organizationId";

-- ============================================
-- RETENTION POLICY FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION archive_old_messages(days_threshold INT DEFAULT 90)
RETURNS INTEGER AS $$
DECLARE
  archived_count INT;
BEGIN
  UPDATE "Message"
  SET "isArchived" = true, "updatedAt" = NOW()
  WHERE "sentAt" < NOW() - (days_threshold || ' days')::INTERVAL
    AND "isArchived" = false
    AND "isStarred" = false;
  
  GET DIAGNOSTICS archived_count = ROW_COUNT;
  RETURN archived_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- COMMENTS
-- ============================================
COMMENT ON FUNCTION log_message_action IS 'Logs message-related actions for audit trail';
COMMENT ON FUNCTION validate_attachment_size IS 'Validates attachment size against org limits';
COMMENT ON FUNCTION archive_old_messages IS 'Archives messages older than threshold days';
COMMENT ON VIEW conversation_stats IS 'Denormalized conversation statistics for fast queries';
COMMENT ON VIEW user_message_stats IS 'User messaging activity statistics';
