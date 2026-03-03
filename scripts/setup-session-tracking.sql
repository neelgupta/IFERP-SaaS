-- Create login_history table if it doesn't exist
CREATE TABLE IF NOT EXISTS "login_history" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId" TEXT REFERENCES "User"(id) ON DELETE CASCADE,
  "organizationId" TEXT,
  "email" TEXT NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "country" TEXT,
  "city" TEXT,
  "region" TEXT,
  "status" TEXT NOT NULL DEFAULT 'SUCCESS',
  "failureReason" TEXT,
  "createdAt" TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS "idx_login_history_user_id" ON "login_history"("userId");
CREATE INDEX IF NOT EXISTS "idx_login_history_email" ON "login_history"("email");
CREATE INDEX IF NOT EXISTS "idx_login_history_created_at" ON "login_history"("createdAt" DESC);

-- Add geo columns to UserSession if they don't exist
ALTER TABLE "UserSession" ADD COLUMN IF NOT EXISTS "country" TEXT;
ALTER TABLE "UserSession" ADD COLUMN IF NOT EXISTS "city" TEXT;
ALTER TABLE "UserSession" ADD COLUMN IF NOT EXISTS "region" TEXT;
