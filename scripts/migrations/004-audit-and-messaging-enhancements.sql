-- Audit and Messaging System Enhancements
-- Migration 004: Complete audit logging, messaging events, and analytics

-- ============================================
-- MESSAGING AUDIT LOG TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS messaging_audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    action_type VARCHAR(50) NOT NULL, -- PHONE_REVEALED, EMAIL_REVEALED, MESSAGE_SENT, CONTACT_EXPORTED, etc.
    
    -- Actor Information
    actor_user_id UUID,
    actor_role VARCHAR(50),
    actor_name VARCHAR(255),
    
    -- Target Information
    target_contact_id UUID,
    target_user_id UUID,
    target_email VARCHAR(255),
    target_phone VARCHAR(20),
    
    -- Metadata
    reason TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ip_address VARCHAR(45),
    user_agent TEXT,
    
    -- Additional Context
    context_data JSONB,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_org ON messaging_audit_logs(organization_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON messaging_audit_logs(actor_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON messaging_audit_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON messaging_audit_logs(timestamp DESC);

-- ============================================
-- NEWSLETTER ENGAGEMENT TRACKING
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_subscriber_engagement (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    subscriber_email_hash VARCHAR(64) NOT NULL,
    
    -- Engagement Scores
    engagement_score INT DEFAULT 0, -- 0-100
    last_open_at TIMESTAMPTZ,
    last_click_at TIMESTAMPTZ,
    total_opens INT DEFAULT 0,
    total_clicks INT DEFAULT 0,
    
    -- Engagement Status: ENGAGED, MODERATE, INACTIVE, AT_RISK
    status VARCHAR(20) DEFAULT 'MODERATE',
    
    -- Prediction
    predicted_churn BOOLEAN DEFAULT FALSE,
    churn_score DECIMAL(3,2), -- 0.0-1.0
    churn_predicted_at TIMESTAMPTZ,
    
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriber_engagement_org_email ON newsletter_subscriber_engagement(organization_id, subscriber_email_hash);
CREATE INDEX IF NOT EXISTS idx_subscriber_engagement_status ON newsletter_subscriber_engagement(status);
CREATE INDEX IF NOT EXISTS idx_subscriber_engagement_churn ON newsletter_subscriber_engagement(predicted_churn) WHERE predicted_churn = TRUE;

-- ============================================
-- NEWSLETTER CAMPAIGN CLONE TRACKING
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_campaign_clones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    original_campaign_id UUID NOT NULL REFERENCES newsletter_campaigns(id) ON DELETE CASCADE,
    cloned_campaign_id UUID NOT NULL REFERENCES newsletter_campaigns(id) ON DELETE CASCADE,
    cloned_by_id UUID,
    cloned_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_campaign_clones_original ON newsletter_campaign_clones(original_campaign_id);
CREATE INDEX IF NOT EXISTS idx_campaign_clones_cloned ON newsletter_campaign_clones(cloned_campaign_id);

-- ============================================
-- UNSUBSCRIBE REASONS TRACKING
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_unsubscribe_reasons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    campaign_id UUID REFERENCES newsletter_campaigns(id) ON DELETE SET NULL,
    subscriber_email_hash VARCHAR(64) NOT NULL,
    
    -- Reason (collected from unsubscribe page)
    reason VARCHAR(500),
    reason_category VARCHAR(50), -- TOO_MANY, NOT_RELEVANT, OFFENSIVE, OTHER, NOT_PROVIDED
    feedback TEXT,
    
    unsubscribed_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_unsub_reasons_org ON newsletter_unsubscribe_reasons(organization_id);
CREATE INDEX IF NOT EXISTS idx_unsub_reasons_campaign ON newsletter_unsubscribe_reasons(campaign_id);
CREATE INDEX IF NOT EXISTS idx_unsub_reasons_category ON newsletter_unsubscribe_reasons(reason_category);

-- ============================================
-- LINK CLICK DETAIL TRACKING
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_link_clicks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID NOT NULL REFERENCES newsletter_campaigns(id) ON DELETE CASCADE,
    link_stat_id UUID REFERENCES newsletter_link_stats(id) ON DELETE CASCADE,
    
    subscriber_email_hash VARCHAR(64) NOT NULL,
    
    -- Click Details
    url TEXT NOT NULL,
    click_timestamp TIMESTAMPTZ NOT NULL,
    
    -- User Info
    ip_address VARCHAR(45),
    user_agent TEXT,
    device_type VARCHAR(20),
    email_client VARCHAR(100),
    country VARCHAR(100),
    city VARCHAR(100),
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_link_clicks_campaign ON newsletter_link_clicks(campaign_id);
CREATE INDEX IF NOT EXISTS idx_link_clicks_subscriber ON newsletter_link_clicks(subscriber_email_hash);
CREATE INDEX IF NOT EXISTS idx_link_clicks_timestamp ON newsletter_link_clicks(click_timestamp DESC);

-- ============================================
-- DEVICE/CLIENT TRACKING
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_device_stats (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID NOT NULL REFERENCES newsletter_campaigns(id) ON DELETE CASCADE,
    
    -- Device Classification
    device_type VARCHAR(20) NOT NULL, -- DESKTOP, MOBILE, TABLET, OTHER
    email_client VARCHAR(100),
    
    -- Stats
    open_count INT DEFAULT 0,
    unique_opens INT DEFAULT 0,
    click_count INT DEFAULT 0,
    unique_clicks INT DEFAULT 0,
    
    CONSTRAINT unique_campaign_device_client UNIQUE (campaign_id, device_type, email_client)
);

CREATE INDEX IF NOT EXISTS idx_device_stats_campaign ON newsletter_device_stats(campaign_id);
CREATE INDEX IF NOT EXISTS idx_device_stats_device ON newsletter_device_stats(device_type);

-- ============================================
-- BOUNCE CLASSIFICATION TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_bounce_details (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    campaign_id UUID REFERENCES newsletter_campaigns(id) ON DELETE CASCADE,
    subscriber_email_hash VARCHAR(64) NOT NULL,
    
    -- Bounce Classification
    bounce_type VARCHAR(20) NOT NULL, -- HARD, SOFT
    bounce_reason VARCHAR(255),
    bounce_code VARCHAR(10), -- SMTP error codes
    
    -- SendGrid Details
    sg_bounce_code INT,
    sg_bounce_status VARCHAR(100),
    
    bounced_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bounce_details_org ON newsletter_bounce_details(organization_id);
CREATE INDEX IF NOT EXISTS idx_bounce_details_campaign ON newsletter_bounce_details(campaign_id);
CREATE INDEX IF NOT EXISTS idx_bounce_details_type ON newsletter_bounce_details(bounce_type);

-- ============================================
-- SENTIMENT & FEEDBACK TRACKING (For spam/complaints)
-- ============================================
CREATE TABLE IF NOT EXISTS newsletter_feedback (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    campaign_id UUID REFERENCES newsletter_campaigns(id) ON DELETE CASCADE,
    subscriber_email_hash VARCHAR(64) NOT NULL,
    
    -- Feedback Type
    feedback_type VARCHAR(50) NOT NULL, -- SPAM_REPORT, COMPLAINT, POSITIVE, NEUTRAL, NEGATIVE
    
    -- Details
    reason TEXT,
    isp VARCHAR(100), -- Which ISP/email provider reported it
    
    reported_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_feedback_org ON newsletter_feedback(organization_id);
CREATE INDEX IF NOT EXISTS idx_feedback_campaign ON newsletter_feedback(campaign_id);
CREATE INDEX IF NOT EXISTS idx_feedback_type ON newsletter_feedback(feedback_type);

-- ============================================
-- TRIGGERS FOR STATISTICS UPDATES
-- ============================================

-- Update campaign stats when events are recorded
CREATE OR REPLACE FUNCTION update_campaign_stats_on_event()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.event_type = 'DELIVERED' THEN
        UPDATE newsletter_campaign_stats SET total_delivered = total_delivered + 1 WHERE campaign_id = NEW.campaign_id;
    ELSIF NEW.event_type = 'OPENED' THEN
        UPDATE newsletter_campaign_stats SET total_opened = total_opened + 1 WHERE campaign_id = NEW.campaign_id;
    ELSIF NEW.event_type = 'CLICKED' THEN
        UPDATE newsletter_campaign_stats SET total_clicked = total_clicked + 1 WHERE campaign_id = NEW.campaign_id;
    ELSIF NEW.event_type = 'BOUNCED' THEN
        UPDATE newsletter_campaign_stats SET total_bounced = total_bounced + 1 WHERE campaign_id = NEW.campaign_id;
    ELSIF NEW.event_type = 'UNSUBSCRIBED' THEN
        UPDATE newsletter_campaign_stats SET total_unsubscribed = total_unsubscribed + 1 WHERE campaign_id = NEW.campaign_id;
    ELSIF NEW.event_type = 'SPAM' THEN
        UPDATE newsletter_campaign_stats SET total_spam_reports = total_spam_reports + 1 WHERE campaign_id = NEW.campaign_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_campaign_stats_update ON newsletter_events;
CREATE TRIGGER trigger_campaign_stats_update
    AFTER INSERT ON newsletter_events
    FOR EACH ROW
    EXECUTE FUNCTION update_campaign_stats_on_event();

-- ============================================
-- HELPER FUNCTIONS FOR ANALYTICS
-- ============================================

-- Calculate engagement score for a subscriber
CREATE OR REPLACE FUNCTION calculate_engagement_score(
    p_total_opens INT,
    p_total_clicks INT,
    p_days_since_last_open INT
) RETURNS INT AS $$
DECLARE
    v_score INT := 0;
    v_decay_factor DECIMAL;
BEGIN
    -- Base score from opens
    v_score := LEAST(p_total_opens * 5, 30);
    
    -- Bonus from clicks
    v_score := v_score + LEAST(p_total_clicks * 10, 30);
    
    -- Time decay
    IF p_days_since_last_open IS NULL THEN
        v_score := v_score + 40; -- Recent engagement
    ELSIF p_days_since_last_open <= 7 THEN
        v_score := v_score + 40;
    ELSIF p_days_since_last_open <= 30 THEN
        v_score := v_score + 20;
    ELSIF p_days_since_last_open <= 90 THEN
        v_score := v_score + 10;
    ELSE
        v_score := LEAST(v_score, 20); -- Cap score for inactive
    END IF;
    
    RETURN LEAST(v_score, 100);
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- COMMENTS
-- ============================================
COMMENT ON TABLE messaging_audit_logs IS 'Audit trail for all messaging actions including data reveals and exports';
COMMENT ON TABLE newsletter_subscriber_engagement IS 'Subscriber engagement tracking and churn prediction';
COMMENT ON TABLE newsletter_unsubscribe_reasons IS 'Detailed unsubscribe feedback and reasons';
COMMENT ON TABLE newsletter_link_clicks IS 'Individual link click tracking with device/location data';
COMMENT ON TABLE newsletter_device_stats IS 'Aggregated device and email client performance metrics';
COMMENT ON TABLE newsletter_bounce_details IS 'Detailed bounce classification and SMTP codes';
COMMENT ON TABLE newsletter_feedback IS 'Spam reports and user feedback';
