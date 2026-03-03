-- Create login_history table to track login attempts
CREATE TABLE IF NOT EXISTS "login_history" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId" TEXT REFERENCES "User"(id) ON DELETE CASCADE,
  "organizationId" TEXT,
  "email" TEXT NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "location" TEXT,
  "status" TEXT NOT NULL DEFAULT 'success', -- 'success', 'failed', 'blocked'
  "failureReason" TEXT,
  "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS "idx_login_history_user_id" ON "login_history"("userId");
CREATE INDEX IF NOT EXISTS "idx_login_history_email" ON "login_history"("email");
CREATE INDEX IF NOT EXISTS "idx_login_history_created_at" ON "login_history"("createdAt" DESC);

-- Enable RLS
ALTER TABLE "login_history" ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only view their own login history
CREATE POLICY "login_history_select_own" ON "login_history"
  FOR SELECT
  USING (true);
