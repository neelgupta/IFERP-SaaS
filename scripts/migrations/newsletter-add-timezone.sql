-- Migration: Add timezone support to newsletter campaigns
-- Run this migration to enable timezone-aware campaign scheduling

-- Add scheduled_timezone column to newsletter_campaigns
ALTER TABLE newsletter_campaigns 
ADD COLUMN IF NOT EXISTS scheduled_timezone VARCHAR(50) DEFAULT 'UTC';

-- Add comment for documentation
COMMENT ON COLUMN newsletter_campaigns.scheduled_timezone IS 'IANA timezone identifier (e.g., America/New_York, Asia/Kolkata) for scheduled campaign send time';

-- Update existing scheduled campaigns to use UTC (they were already being processed in UTC)
UPDATE newsletter_campaigns 
SET scheduled_timezone = 'UTC' 
WHERE scheduled_timezone IS NULL AND status = 'SCHEDULED';

-- Create index for efficient queries on scheduled campaigns by timezone
CREATE INDEX IF NOT EXISTS idx_newsletter_campaigns_scheduled_timezone 
ON newsletter_campaigns(scheduled_timezone) 
WHERE status = 'SCHEDULED';
