-- Newsletter System Database Schema
-- Migration 001: Initial Setup

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- NEWSLETTER CAMPAIGNS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_campaigns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    
    -- Campaign Information
    title VARCHAR(255) NOT NULL,
    subject VARCHAR(500) NOT NULL,
    preview_text VARCHAR(255),
    
    -- Content
    html_content TEXT NOT NULL,
    text_content TEXT, -- Plain text fallback
    
    -- Sender Configuration
    from_email VARCHAR(255) NOT NULL,
    from_name VARCHAR(255) NOT NULL,
    reply_to_email VARCHAR(255),
    
    -- Status: DRAFT, SCHEDULED, SENDING, SENT, PAUSED, CANCELLED
    status VARCHAR(20) DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SCHEDULED', 'SENDING', 'SENT', 'PAUSED', 'CANCELLED')),
    
    -- Scheduling
    scheduled_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    
    -- Recipients
    total_recipients INTEGER DEFAULT 0,
    total_sent INTEGER DEFAULT 0,
    total_failed INTEGER DEFAULT 0,
    
    -- Spam Score (from Mail-tester)
    spam_score DECIMAL(3, 1),
    spam_details JSONB,
    
    -- SendGrid
    sendgrid_batch_id VARCHAR(255),
    
    -- Metadata
    created_by_id UUID,
    created_by_name VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- NEWSLETTER GROUPS (Contact Lists)
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    
    -- Group Information
    name VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Source: MANUAL, SALESFORCE, HUBSPOT, CUSTOM_API, CONFERENCE_ATTENDEES
    source VARCHAR(50) NOT NULL DEFAULT 'MANUAL',
    source_id VARCHAR(255), -- External ID from source system
    
    -- Counts
    email_count INTEGER DEFAULT 0,
    active_count INTEGER DEFAULT 0,
    bounced_count INTEGER DEFAULT 0,
    unsubscribed_count INTEGER DEFAULT 0,
    
    -- Sync Status
    last_synced_at TIMESTAMPTZ,
    sync_status VARCHAR(20) DEFAULT 'SYNCED' CHECK (sync_status IN ('SYNCED', 'SYNCING', 'ERROR', 'PENDING')),
    sync_error TEXT,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT unique_group_org_name UNIQUE (organization_id, name)
);

-- ============================================
-- CAMPAIGN TO GROUP MAPPING
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_campaign_groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID NOT NULL REFERENCES newsletter_campaigns(id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES newsletter_groups(id) ON DELETE CASCADE,
    
    -- Count at time of sending
    recipient_count INTEGER DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT unique_campaign_group UNIQUE (campaign_id, group_id)
);

-- ============================================
-- NEWSLETTER TEMPLATES
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    
    -- Template Information
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50) DEFAULT 'GENERAL',
    
    -- Content
    html_content TEXT NOT NULL,
    thumbnail_url TEXT,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    is_default BOOLEAN DEFAULT FALSE,
    
    -- Usage Count
    usage_count INTEGER DEFAULT 0,
    
    -- Metadata
    created_by_id UUID,
    created_by_name VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- NEWSLETTER EVENTS (Webhook Tracking)
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    campaign_id UUID REFERENCES newsletter_campaigns(id) ON DELETE CASCADE,
    
    -- Event Type: SENT, DELIVERED, OPENED, CLICKED, BOUNCED, DROPPED, SPAM, UNSUBSCRIBED
    event_type VARCHAR(20) NOT NULL CHECK (event_type IN (
        'SENT', 'DELIVERED', 'OPENED', 'CLICKED', 
        'BOUNCED', 'DROPPED', 'SPAM', 'UNSUBSCRIBED', 'DEFERRED'
    )),
    
    -- Recipient (hashed for privacy)
    email_hash VARCHAR(64) NOT NULL, -- SHA256 hash
    
    -- Event Details
    url_clicked TEXT, -- For click events
    bounce_type VARCHAR(20), -- HARD, SOFT
    bounce_reason TEXT,
    user_agent TEXT,
    
    -- Geographic Data (from IP)
    ip_address VARCHAR(45),
    country VARCHAR(100),
    city VARCHAR(100),
    region VARCHAR(100),
    
    -- Device/Client
    device_type VARCHAR(20), -- DESKTOP, MOBILE, TABLET
    email_client VARCHAR(100), -- Gmail, Outlook, Apple Mail, etc.
    
    -- SendGrid Event ID
    sg_event_id VARCHAR(255),
    sg_message_id VARCHAR(255),
    
    -- Timestamp
    event_timestamp TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- NEWSLETTER SETTINGS (Organization Level)
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL UNIQUE,
    
    -- SendGrid Configuration
    sendgrid_api_key_encrypted TEXT,
    sendgrid_verified BOOLEAN DEFAULT FALSE,
    sendgrid_verified_at TIMESTAMPTZ,
    
    -- Mail-tester Configuration
    mail_tester_api_key_encrypted TEXT,
    
    -- Default Sender
    default_from_email VARCHAR(255),
    default_from_name VARCHAR(255),
    default_reply_to VARCHAR(255),
    
    -- Tracking Options
    enable_open_tracking BOOLEAN DEFAULT TRUE,
    enable_click_tracking BOOLEAN DEFAULT TRUE,
    enable_unsubscribe_tracking BOOLEAN DEFAULT TRUE,
    
    -- Limits
    daily_send_limit INTEGER DEFAULT 10000,
    monthly_send_limit INTEGER DEFAULT 100000,
    current_daily_sent INTEGER DEFAULT 0,
    current_monthly_sent INTEGER DEFAULT 0,
    daily_limit_reset_at TIMESTAMPTZ,
    monthly_limit_reset_at TIMESTAMPTZ,
    
    -- Unsubscribe
    unsubscribe_page_url TEXT,
    custom_unsubscribe_enabled BOOLEAN DEFAULT FALSE,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- CAMPAIGN STATISTICS (Aggregated)
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_campaign_stats (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID NOT NULL UNIQUE REFERENCES newsletter_campaigns(id) ON DELETE CASCADE,
    
    -- Delivery Stats
    total_sent INTEGER DEFAULT 0,
    total_delivered INTEGER DEFAULT 0,
    total_bounced INTEGER DEFAULT 0,
    total_dropped INTEGER DEFAULT 0,
    total_deferred INTEGER DEFAULT 0,
    
    -- Engagement Stats
    total_opened INTEGER DEFAULT 0,
    unique_opens INTEGER DEFAULT 0,
    total_clicked INTEGER DEFAULT 0,
    unique_clicks INTEGER DEFAULT 0,
    
    -- Negative Stats
    total_unsubscribed INTEGER DEFAULT 0,
    total_spam_reports INTEGER DEFAULT 0,
    
    -- Rates (calculated)
    delivery_rate DECIMAL(5, 2) DEFAULT 0,
    open_rate DECIMAL(5, 2) DEFAULT 0,
    click_rate DECIMAL(5, 2) DEFAULT 0,
    bounce_rate DECIMAL(5, 2) DEFAULT 0,
    unsubscribe_rate DECIMAL(5, 2) DEFAULT 0,
    spam_rate DECIMAL(5, 2) DEFAULT 0,
    
    -- Last calculated
    last_calculated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- LINK TRACKING
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_link_stats (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID NOT NULL REFERENCES newsletter_campaigns(id) ON DELETE CASCADE,
    
    -- Link Information
    url TEXT NOT NULL,
    url_hash VARCHAR(64) NOT NULL, -- For quick lookup
    
    -- Stats
    total_clicks INTEGER DEFAULT 0,
    unique_clicks INTEGER DEFAULT 0,
    
    -- Timestamps
    first_clicked_at TIMESTAMPTZ,
    last_clicked_at TIMESTAMPTZ,
    
    CONSTRAINT unique_campaign_link UNIQUE (campaign_id, url_hash)
);

-- ============================================
-- GEOGRAPHIC STATS
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_geo_stats (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID NOT NULL REFERENCES newsletter_campaigns(id) ON DELETE CASCADE,
    
    -- Location
    country VARCHAR(100) NOT NULL,
    country_code VARCHAR(3),
    
    -- Stats
    open_count INTEGER DEFAULT 0,
    click_count INTEGER DEFAULT 0,
    
    CONSTRAINT unique_campaign_country UNIQUE (campaign_id, country)
);

-- ============================================
-- INDEXES
-- ============================================

-- Campaigns indexes
CREATE INDEX IF NOT EXISTS idx_campaigns_org ON newsletter_campaigns(organization_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON newsletter_campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_scheduled ON newsletter_campaigns(scheduled_at) WHERE status = 'SCHEDULED';
CREATE INDEX IF NOT EXISTS idx_campaigns_sent ON newsletter_campaigns(sent_at DESC);

-- Groups indexes
CREATE INDEX IF NOT EXISTS idx_groups_org ON newsletter_groups(organization_id);
CREATE INDEX IF NOT EXISTS idx_groups_source ON newsletter_groups(source);
CREATE INDEX IF NOT EXISTS idx_groups_active ON newsletter_groups(is_active) WHERE is_active = TRUE;

-- Events indexes
CREATE INDEX IF NOT EXISTS idx_events_org ON newsletter_events(organization_id);
CREATE INDEX IF NOT EXISTS idx_events_campaign ON newsletter_events(campaign_id);
CREATE INDEX IF NOT EXISTS idx_events_type ON newsletter_events(event_type);
CREATE INDEX IF NOT EXISTS idx_events_timestamp ON newsletter_events(event_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_events_email ON newsletter_events(email_hash);
CREATE INDEX IF NOT EXISTS idx_events_sg_event ON newsletter_events(sg_event_id) WHERE sg_event_id IS NOT NULL;

-- Templates indexes
CREATE INDEX IF NOT EXISTS idx_templates_org ON newsletter_templates(organization_id);
CREATE INDEX IF NOT EXISTS idx_templates_active ON newsletter_templates(is_active) WHERE is_active = TRUE;

-- Link stats indexes
CREATE INDEX IF NOT EXISTS idx_link_stats_campaign ON newsletter_link_stats(campaign_id);

-- Geo stats indexes
CREATE INDEX IF NOT EXISTS idx_geo_stats_campaign ON newsletter_geo_stats(campaign_id);

-- ============================================
-- TRIGGERS
-- ============================================

-- Update campaign's updated_at on change
CREATE OR REPLACE FUNCTION update_campaign_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_campaign_updated
    BEFORE UPDATE ON newsletter_campaigns
    FOR EACH ROW
    EXECUTE FUNCTION update_campaign_timestamp();

-- Update settings timestamp
CREATE TRIGGER trigger_settings_updated
    BEFORE UPDATE ON newsletter_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_campaign_timestamp();

-- ============================================
-- COMMENTS
-- ============================================
COMMENT ON TABLE newsletter_campaigns IS 'Email marketing campaigns';
COMMENT ON TABLE newsletter_groups IS 'Contact groups/lists for campaigns';
COMMENT ON TABLE newsletter_campaign_groups IS 'Many-to-many mapping between campaigns and groups';
COMMENT ON TABLE newsletter_templates IS 'Reusable HTML email templates';
COMMENT ON TABLE newsletter_events IS 'SendGrid webhook events for tracking';
COMMENT ON TABLE newsletter_settings IS 'Organization-level newsletter configuration';
COMMENT ON TABLE newsletter_campaign_stats IS 'Aggregated statistics per campaign';
COMMENT ON TABLE newsletter_link_stats IS 'Per-link click statistics';
COMMENT ON TABLE newsletter_geo_stats IS 'Geographic distribution of opens/clicks';
