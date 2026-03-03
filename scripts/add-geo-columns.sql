-- Add geo location columns to UserSession table
ALTER TABLE "UserSession" 
ADD COLUMN IF NOT EXISTS country VARCHAR(10),
ADD COLUMN IF NOT EXISTS city VARCHAR(100),
ADD COLUMN IF NOT EXISTS region VARCHAR(50);

-- Add geo columns to login_history table as well
ALTER TABLE login_history
ADD COLUMN IF NOT EXISTS country VARCHAR(10),
ADD COLUMN IF NOT EXISTS city VARCHAR(100);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_usersession_userid_expires ON "UserSession" ("userId", "expiresAt");
CREATE INDEX IF NOT EXISTS idx_login_history_userid ON login_history (user_id, created_at DESC);
