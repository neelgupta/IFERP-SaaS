-- Migration: Add scheduled_timezone column to newsletter_campaigns
-- This stores the IANA timezone string for scheduled campaigns

ALTER TABLE newsletter_campaigns 
ADD COLUMN IF NOT EXISTS scheduled_timezone VARCHAR(50) DEFAULT 'UTC';

-- Add comment for documentation
COMMENT ON COLUMN newsletter_campaigns.scheduled_timezone IS 'IANA timezone string (e.g., America/New_York, Asia/Kolkata) for scheduled campaigns';

-- Update existing scheduled campaigns to use UTC as default
UPDATE newsletter_campaigns 
SET scheduled_timezone = 'UTC' 
WHERE scheduled_timezone IS NULL AND status = 'SCHEDULED';
