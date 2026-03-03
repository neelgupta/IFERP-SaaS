-- Table to track per-recipient email events (opens, clicks) for self-hosted tracking
CREATE TABLE IF NOT EXISTS newsletter_email_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL,
  email TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('open', 'click', 'delivered', 'bounce')),
  url TEXT,
  user_agent TEXT,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast lookups by campaign
CREATE INDEX IF NOT EXISTS idx_email_events_campaign ON newsletter_email_events(campaign_id);

-- Index for deduplication (unique opens/clicks per recipient per campaign)
CREATE INDEX IF NOT EXISTS idx_email_events_dedup ON newsletter_email_events(campaign_id, email, event_type);

-- Index for time-based queries
CREATE INDEX IF NOT EXISTS idx_email_events_created ON newsletter_email_events(created_at);
