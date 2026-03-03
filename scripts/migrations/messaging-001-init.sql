-- Messaging System Database Schema
-- Migration 001: Initial Setup

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- MESSAGING THREADS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS messaging_threads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    
    -- Author/Customer Information (encrypted at rest)
    paper_id VARCHAR(50) NOT NULL,
    paper_title TEXT NOT NULL,
    author_name VARCHAR(255) NOT NULL,
    author_email VARCHAR(255) NOT NULL,
    
    -- Assignment
    assigned_to_user_id UUID,
    assigned_to_name VARCHAR(255),
    
    -- Thread Metadata
    subject VARCHAR(500) NOT NULL,
    status VARCHAR(20) DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'CLOSED', 'PENDING', 'ARCHIVED')),
    priority VARCHAR(20) DEFAULT 'NORMAL' CHECK (priority IN ('LOW', 'NORMAL', 'HIGH', 'URGENT')),
    
    -- Flags
    is_starred BOOLEAN DEFAULT FALSE,
    is_read BOOLEAN DEFAULT FALSE,
    
    -- Counters
    unread_count INTEGER DEFAULT 0,
    message_count INTEGER DEFAULT 0,
    
    -- Timestamps
    last_message_at TIMESTAMPTZ,
    last_customer_message_at TIMESTAMPTZ,
    last_staff_message_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Foreign Keys (commented - add based on your schema)
    -- FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    -- FOREIGN KEY (assigned_to_user_id) REFERENCES users(id) ON DELETE SET NULL
    
    -- Indexes will be created below
    CONSTRAINT unique_paper_org UNIQUE (organization_id, paper_id)
);

-- ============================================
-- MESSAGING MESSAGES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS messaging_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    thread_id UUID NOT NULL REFERENCES messaging_threads(id) ON DELETE CASCADE,
    
    -- Sender Information
    sender_id UUID, -- NULL for external/customer messages
    sender_name VARCHAR(255) NOT NULL,
    sender_email VARCHAR(255),
    sender_type VARCHAR(20) NOT NULL CHECK (sender_type IN ('STAFF', 'CUSTOMER', 'SYSTEM')),
    
    -- Content
    subject VARCHAR(500),
    content TEXT NOT NULL,
    content_html TEXT, -- Rich text version
    content_redacted TEXT, -- Version with contact info redacted (for sales view)
    
    -- Email Metadata (for inbound emails)
    external_message_id VARCHAR(255), -- SendGrid message ID
    in_reply_to VARCHAR(255),
    email_headers JSONB,
    
    -- Flags
    is_read BOOLEAN DEFAULT FALSE,
    is_internal BOOLEAN DEFAULT FALSE, -- Internal notes not visible to customer
    has_attachments BOOLEAN DEFAULT FALSE,
    has_contact_info_redacted BOOLEAN DEFAULT FALSE,
    
    -- Timestamps
    read_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Indexes will be created below
    CONSTRAINT valid_sender CHECK (
        (sender_type = 'CUSTOMER' AND sender_id IS NULL) OR
        (sender_type IN ('STAFF', 'SYSTEM') AND sender_id IS NOT NULL) OR
        (sender_type = 'STAFF' AND sender_id IS NULL) -- Allow anonymous staff for legacy
    )
);

-- ============================================
-- MESSAGING ATTACHMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS messaging_attachments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    message_id UUID NOT NULL REFERENCES messaging_messages(id) ON DELETE CASCADE,
    
    -- File Information
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(100),
    file_size BIGINT, -- Size in bytes
    file_url TEXT NOT NULL,
    storage_key VARCHAR(500), -- For blob storage reference
    
    -- Metadata
    content_type VARCHAR(100),
    checksum VARCHAR(64), -- SHA256 hash
    
    -- Security
    is_safe BOOLEAN DEFAULT TRUE, -- Virus scan result
    scan_result JSONB,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Index
    CONSTRAINT valid_file_size CHECK (file_size >= 0)
);

-- ============================================
-- MESSAGING SETTINGS TABLE (Org-level config)
-- ============================================
CREATE TABLE IF NOT EXISTS messaging_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL UNIQUE,
    
    -- Feature Flags
    is_enabled BOOLEAN DEFAULT TRUE,
    enable_contact_masking BOOLEAN DEFAULT TRUE,
    enable_audit_logging BOOLEAN DEFAULT TRUE,
    enable_bulk_messaging BOOLEAN DEFAULT TRUE,
    
    -- Masking Settings
    masking_level VARCHAR(20) DEFAULT 'STRICT' CHECK (masking_level IN ('OFF', 'MODERATE', 'STRICT')),
    
    -- Email Configuration
    sender_name VARCHAR(255) DEFAULT 'Conference Team',
    sender_email VARCHAR(255),
    reply_to_email VARCHAR(255),
    email_signature TEXT,
    
    -- Limits
    max_bulk_recipients INTEGER DEFAULT 500,
    max_attachment_size_mb INTEGER DEFAULT 25,
    max_attachments_per_message INTEGER DEFAULT 10,
    
    -- Retention
    retention_days INTEGER DEFAULT 365,
    auto_archive_days INTEGER DEFAULT 90,
    
    -- SendGrid Configuration
    sendgrid_api_key_encrypted TEXT,
    sendgrid_inbound_domain VARCHAR(255),
    sendgrid_webhook_secret TEXT,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- SALES TEAM MEMBERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS messaging_sales_team (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    user_id UUID NOT NULL,
    
    -- Profile
    display_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    can_compose BOOLEAN DEFAULT TRUE,
    can_view_all_threads BOOLEAN DEFAULT FALSE, -- Admin only
    can_view_unmasked BOOLEAN DEFAULT FALSE, -- Admin only
    
    -- Assignment
    auto_assign BOOLEAN DEFAULT FALSE,
    max_active_threads INTEGER DEFAULT 50,
    current_thread_count INTEGER DEFAULT 0,
    
    -- Stats
    total_messages_sent INTEGER DEFAULT 0,
    total_threads_handled INTEGER DEFAULT 0,
    avg_response_time_minutes INTEGER,
    
    -- Timestamps
    last_active_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT unique_org_user UNIQUE (organization_id, user_id)
);

-- ============================================
-- INDEXES
-- ============================================

-- Threads indexes
CREATE INDEX IF NOT EXISTS idx_threads_org ON messaging_threads(organization_id);
CREATE INDEX IF NOT EXISTS idx_threads_paper ON messaging_threads(paper_id);
CREATE INDEX IF NOT EXISTS idx_threads_assigned ON messaging_threads(assigned_to_user_id);
CREATE INDEX IF NOT EXISTS idx_threads_status ON messaging_threads(status);
CREATE INDEX IF NOT EXISTS idx_threads_starred ON messaging_threads(is_starred) WHERE is_starred = TRUE;
CREATE INDEX IF NOT EXISTS idx_threads_last_message ON messaging_threads(last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_threads_search ON messaging_threads USING gin(to_tsvector('english', author_name || ' ' || paper_title || ' ' || subject));

-- Messages indexes
CREATE INDEX IF NOT EXISTS idx_messages_thread ON messaging_messages(thread_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messaging_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_created ON messaging_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_external ON messaging_messages(external_message_id) WHERE external_message_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_messages_unread ON messaging_messages(is_read) WHERE is_read = FALSE;

-- Attachments indexes
CREATE INDEX IF NOT EXISTS idx_attachments_message ON messaging_attachments(message_id);

-- Sales team indexes
CREATE INDEX IF NOT EXISTS idx_sales_team_org ON messaging_sales_team(organization_id);
CREATE INDEX IF NOT EXISTS idx_sales_team_user ON messaging_sales_team(user_id);
CREATE INDEX IF NOT EXISTS idx_sales_team_active ON messaging_sales_team(is_active) WHERE is_active = TRUE;

-- ============================================
-- TRIGGERS
-- ============================================

-- Update thread's updated_at on change
CREATE OR REPLACE FUNCTION update_thread_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_thread_updated
    BEFORE UPDATE ON messaging_threads
    FOR EACH ROW
    EXECUTE FUNCTION update_thread_timestamp();

-- Update thread counters when message is added
CREATE OR REPLACE FUNCTION update_thread_on_message()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE messaging_threads
    SET 
        message_count = message_count + 1,
        last_message_at = NEW.created_at,
        last_customer_message_at = CASE 
            WHEN NEW.sender_type = 'CUSTOMER' THEN NEW.created_at 
            ELSE last_customer_message_at 
        END,
        last_staff_message_at = CASE 
            WHEN NEW.sender_type = 'STAFF' THEN NEW.created_at 
            ELSE last_staff_message_at 
        END,
        unread_count = CASE 
            WHEN NEW.sender_type = 'CUSTOMER' THEN unread_count + 1 
            ELSE unread_count 
        END,
        updated_at = NOW()
    WHERE id = NEW.thread_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_message_added
    AFTER INSERT ON messaging_messages
    FOR EACH ROW
    EXECUTE FUNCTION update_thread_on_message();

-- ============================================
-- COMMENTS
-- ============================================
COMMENT ON TABLE messaging_threads IS 'Email conversation threads between staff and authors/customers';
COMMENT ON TABLE messaging_messages IS 'Individual messages within threads';
COMMENT ON TABLE messaging_attachments IS 'File attachments for messages';
COMMENT ON TABLE messaging_settings IS 'Organization-level messaging configuration';
COMMENT ON TABLE messaging_sales_team IS 'Sales team members who can send messages';

COMMENT ON COLUMN messaging_threads.content_redacted IS 'Message content with contact info replaced by [REDACTED]';
COMMENT ON COLUMN messaging_messages.has_contact_info_redacted IS 'Flag indicating customer message had contact info removed';
COMMENT ON COLUMN messaging_settings.masking_level IS 'OFF=no masking, MODERATE=mask in UI only, STRICT=mask everywhere';
