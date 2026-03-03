-- Create Notification table for in-app notifications
CREATE TABLE IF NOT EXISTS "Notification" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
  
  -- Notification content
  type TEXT NOT NULL, -- 'COAUTHOR_ADDED', 'SUBMISSION_STATUS', 'REVIEW_ASSIGNED', etc.
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  
  -- Related entities
  "submissionId" TEXT REFERENCES "Submission"(id) ON DELETE SET NULL,
  "conferenceId" TEXT REFERENCES "Conference"(id) ON DELETE SET NULL,
  
  -- Metadata for additional context
  metadata JSONB DEFAULT '{}',
  
  -- Action link
  "actionUrl" TEXT,
  "actionLabel" TEXT,
  
  -- Status
  "isRead" BOOLEAN DEFAULT FALSE,
  "readAt" TIMESTAMP,
  
  -- Timestamps
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

-- Indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_notification_user ON "Notification"("userId");
CREATE INDEX IF NOT EXISTS idx_notification_org ON "Notification"("organizationId");
CREATE INDEX IF NOT EXISTS idx_notification_unread ON "Notification"("userId", "isRead") WHERE "isRead" = FALSE;
CREATE INDEX IF NOT EXISTS idx_notification_created ON "Notification"("createdAt" DESC);

-- Enable RLS
ALTER TABLE "Notification" ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY notification_user_access ON "Notification"
  FOR ALL USING ("userId" = current_setting('app.user_id', true));

CREATE POLICY notification_org_isolation ON "Notification"
  FOR ALL USING ("organizationId" = current_setting('app.organization_id', true));

-- Comment
COMMENT ON TABLE "Notification" IS 'In-app notifications for users';
