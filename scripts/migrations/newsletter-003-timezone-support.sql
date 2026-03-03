-- Newsletter System Migration 003: Timezone Support for Scheduled Campaigns
-- This migration adds timezone support for proper scheduled campaign delivery

-- Add scheduled_timezone column to store the user's selected timezone
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'newsletter_campaigns' AND column_name = 'scheduled_timezone'
    ) THEN
        ALTER TABLE newsletter_campaigns ADD COLUMN scheduled_timezone VARCHAR(50) DEFAULT 'UTC';
    END IF;
END $$;

-- Add error_message column for better error tracking
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'newsletter_campaigns' AND column_name = 'error_message'
    ) THEN
        ALTER TABLE newsletter_campaigns ADD COLUMN error_message TEXT;
    END IF;
END $$;

-- Add failed_count column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'newsletter_campaigns' AND column_name = 'failed_count'
    ) THEN
        ALTER TABLE newsletter_campaigns ADD COLUMN failed_count INTEGER DEFAULT 0;
    END IF;
END $$;

-- Create index for faster scheduled campaign queries
CREATE INDEX IF NOT EXISTS idx_campaigns_scheduled_tz 
ON newsletter_campaigns(scheduled_at, scheduled_timezone) 
WHERE status = 'SCHEDULED';

-- Add comment for documentation
COMMENT ON COLUMN newsletter_campaigns.scheduled_timezone IS 'IANA timezone identifier (e.g., America/New_York, Asia/Kolkata) for scheduled send time';
