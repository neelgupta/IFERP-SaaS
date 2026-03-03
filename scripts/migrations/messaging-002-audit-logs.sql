-- Messaging System Database Schema
-- Migration 002: Audit Logs & Contact Violations

-- ============================================
-- MESSAGING AUDIT LOGS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS messaging_audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    
    -- Actor Information
    user_id UUID,
    user_name VARCHAR(255),
    user_email VARCHAR(255),
    user_role VARCHAR(50),
    
    -- Action Details
    action VARCHAR(50) NOT NULL,
    action_category VARCHAR(30) NOT NULL CHECK (action_category IN (
        'MESSAGE', 'THREAD', 'VIOLATION', 'ACCESS', 'SETTINGS', 'USER_MANAGEMENT'
    )),
    
    -- Target Information
    target_type VARCHAR(30), -- 'THREAD', 'MESSAGE', 'USER', 'SETTINGS'
    target_id UUID,
    target_name VARCHAR(255),
    
    -- Event Details
    description TEXT NOT NULL,
    severity VARCHAR(20) DEFAULT 'INFO' CHECK (severity IN ('INFO', 'WARNING', 'HIGH', 'CRITICAL')),
    
    -- Additional Data
    metadata JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- No foreign key constraints for audit logs (should persist even if related records deleted)
    CONSTRAINT valid_action CHECK (action IN (
        -- Message actions
        'MESSAGE_SENT', 'MESSAGE_READ', 'MESSAGE_DELETED',
        -- Thread actions  
        'THREAD_CREATED', 'THREAD_CLOSED', 'THREAD_ARCHIVED', 'THREAD_ASSIGNED',
        -- Violation actions
        'CONTACT_VIOLATION_ATTEMPT', 'CONTACT_VIOLATION_BLOCKED',
        -- Access actions
        'DATA_ACCESS', 'UNMASKED_VIEW', 'EXPORT_DATA',
        -- Settings actions
        'SETTINGS_UPDATED', 'MASKING_DISABLED', 'MASKING_ENABLED',
        -- User management
        'USER_ADDED', 'USER_REMOVED', 'USER_PERMISSION_CHANGED'
    ))
);

-- ============================================
-- CONTACT VIOLATIONS TABLE (Detailed tracking)
-- ============================================
CREATE TABLE IF NOT EXISTS messaging_contact_violations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    
    -- Violator Information
    user_id UUID NOT NULL,
    user_name VARCHAR(255) NOT NULL,
    user_email VARCHAR(255),
    
    -- Context
    thread_id UUID REFERENCES messaging_threads(id) ON DELETE SET NULL,
    message_draft_content TEXT, -- The attempted message content
    
    -- Violation Details
    violation_type VARCHAR(30) NOT NULL CHECK (violation_type IN (
        'EMAIL', 'PHONE', 'SOCIAL_MEDIA', 'WHATSAPP', 'SKYPE', 'OTHER'
    )),
    detected_content TEXT NOT NULL, -- The actual contact info detected
    detection_pattern VARCHAR(255), -- The regex pattern that matched
    
    -- Outcome
    was_blocked BOOLEAN DEFAULT TRUE,
    was_sent_anyway BOOLEAN DEFAULT FALSE, -- If admin override
    admin_override_by UUID,
    admin_override_reason TEXT,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- MESSAGING ANALYTICS (Aggregated stats)
-- ============================================
CREATE TABLE IF NOT EXISTS messaging_analytics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    
    -- Period
    period_type VARCHAR(10) NOT NULL CHECK (period_type IN ('DAILY', 'WEEKLY', 'MONTHLY')),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    
    -- Volume Metrics
    total_messages_sent INTEGER DEFAULT 0,
    total_messages_received INTEGER DEFAULT 0,
    total_threads_created INTEGER DEFAULT 0,
    total_threads_closed INTEGER DEFAULT 0,
    
    -- Response Metrics
    avg_response_time_minutes DECIMAL(10,2),
    median_response_time_minutes DECIMAL(10,2),
    first_response_time_minutes DECIMAL(10,2),
    
    -- Violation Metrics
    total_violation_attempts INTEGER DEFAULT 0,
    violations_by_type JSONB DEFAULT '{}',
    
    -- User Metrics
    active_sales_users INTEGER DEFAULT 0,
    messages_per_user JSONB DEFAULT '{}',
    
    -- Timestamps
    calculated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT unique_org_period UNIQUE (organization_id, period_type, period_start)
);

-- ============================================
-- INDEXES FOR AUDIT & ANALYTICS
-- ============================================

-- Audit logs indexes
CREATE INDEX IF NOT EXISTS idx_audit_org ON messaging_audit_logs(organization_id);
CREATE INDEX IF NOT EXISTS idx_audit_user ON messaging_audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_action ON messaging_audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_category ON messaging_audit_logs(action_category);
CREATE INDEX IF NOT EXISTS idx_audit_severity ON messaging_audit_logs(severity);
CREATE INDEX IF NOT EXISTS idx_audit_created ON messaging_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_violations ON messaging_audit_logs(action_category) WHERE action_category = 'VIOLATION';

-- Contact violations indexes
CREATE INDEX IF NOT EXISTS idx_violations_org ON messaging_contact_violations(organization_id);
CREATE INDEX IF NOT EXISTS idx_violations_user ON messaging_contact_violations(user_id);
CREATE INDEX IF NOT EXISTS idx_violations_type ON messaging_contact_violations(violation_type);
CREATE INDEX IF NOT EXISTS idx_violations_created ON messaging_contact_violations(created_at DESC);

-- Analytics indexes
CREATE INDEX IF NOT EXISTS idx_analytics_org ON messaging_analytics(organization_id);
CREATE INDEX IF NOT EXISTS idx_analytics_period ON messaging_analytics(period_type, period_start);

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Function to log audit events
CREATE OR REPLACE FUNCTION log_messaging_audit(
    p_org_id UUID,
    p_user_id UUID,
    p_user_name VARCHAR(255),
    p_action VARCHAR(50),
    p_category VARCHAR(30),
    p_description TEXT,
    p_severity VARCHAR(20) DEFAULT 'INFO',
    p_metadata JSONB DEFAULT '{}'
)
RETURNS UUID AS $$
DECLARE
    v_audit_id UUID;
BEGIN
    INSERT INTO messaging_audit_logs (
        organization_id, user_id, user_name, action, action_category,
        description, severity, metadata
    ) VALUES (
        p_org_id, p_user_id, p_user_name, p_action, p_category,
        p_description, p_severity, p_metadata
    )
    RETURNING id INTO v_audit_id;
    
    RETURN v_audit_id;
END;
$$ LANGUAGE plpgsql;

-- Function to log contact violations
CREATE OR REPLACE FUNCTION log_contact_violation(
    p_org_id UUID,
    p_user_id UUID,
    p_user_name VARCHAR(255),
    p_thread_id UUID,
    p_content TEXT,
    p_violation_type VARCHAR(30),
    p_detected TEXT,
    p_was_blocked BOOLEAN DEFAULT TRUE
)
RETURNS UUID AS $$
DECLARE
    v_violation_id UUID;
BEGIN
    -- Insert violation record
    INSERT INTO messaging_contact_violations (
        organization_id, user_id, user_name, thread_id,
        message_draft_content, violation_type, detected_content, was_blocked
    ) VALUES (
        p_org_id, p_user_id, p_user_name, p_thread_id,
        p_content, p_violation_type, p_detected, p_was_blocked
    )
    RETURNING id INTO v_violation_id;
    
    -- Also log to audit
    PERFORM log_messaging_audit(
        p_org_id,
        p_user_id,
        p_user_name,
        CASE WHEN p_was_blocked THEN 'CONTACT_VIOLATION_BLOCKED' ELSE 'CONTACT_VIOLATION_ATTEMPT' END,
        'VIOLATION',
        'Attempted to share ' || p_violation_type || ': ' || p_detected,
        'HIGH',
        jsonb_build_object(
            'violation_id', v_violation_id,
            'violation_type', p_violation_type,
            'detected_content', p_detected,
            'was_blocked', p_was_blocked
        )
    );
    
    RETURN v_violation_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- COMMENTS
-- ============================================
COMMENT ON TABLE messaging_audit_logs IS 'Audit trail for all messaging system actions';
COMMENT ON TABLE messaging_contact_violations IS 'Detailed log of contact info sharing attempts';
COMMENT ON TABLE messaging_analytics IS 'Pre-aggregated analytics for dashboard';
COMMENT ON FUNCTION log_messaging_audit IS 'Helper to insert audit log entries';
COMMENT ON FUNCTION log_contact_violation IS 'Helper to log contact violations with audit trail';
