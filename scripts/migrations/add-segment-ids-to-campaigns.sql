-- Add segment_ids column to newsletter_campaigns for persisting selected plan segments
ALTER TABLE newsletter_campaigns
ADD COLUMN IF NOT EXISTS segment_ids text[] DEFAULT '{}';
