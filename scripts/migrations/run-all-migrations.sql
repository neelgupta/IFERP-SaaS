-- ============================================================================
-- IFERP Conference Management Platform
-- COMPLETE DATABASE MIGRATION RUNNER
-- ============================================================================
-- 
-- This script runs ALL migrations in the correct dependency order.
-- Run this AFTER Prisma has created the base schema.
--
-- Prerequisites:
--   1. PostgreSQL 14+ database created
--   2. Run: npx prisma migrate deploy (creates base Prisma tables)
--   3. Then run this script for additional tables/features
--
-- Usage:
--   psql -h your-host -U your-user -d your-database -f run-all-migrations.sql
--
-- Or via Prisma:
--   npx prisma db execute --file scripts/migrations/run-all-migrations.sql
--
-- ============================================================================

-- Create migration tracking table if not exists
CREATE TABLE IF NOT EXISTS _migrations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- PHASE 1: CORE SYSTEM TABLES
-- ============================================================================

-- Check and run: 001-init-database.sql (Core tables, enums, triggers)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM _migrations WHERE name = '001-init-database') THEN
        RAISE NOTICE 'Running Migration: 001-init-database...';
        -- Core enums
        CREATE TYPE IF NOT EXISTS submission_status AS ENUM (
            'draft', 'submitted', 'under_review', 'revision_requested',
            'revised', 'accepted', 'rejected', 'withdrawn', 'published'
        );
        CREATE TYPE IF NOT EXISTS user_role AS ENUM (
            'super_admin', 'org_admin', 'admin', 'reviewer', 
            'author', 'attendee', 'campus_partner'
        );
        CREATE TYPE IF NOT EXISTS payment_status AS ENUM (
            'pending', 'processing', 'completed', 'failed', 
            'refunded', 'cancelled'
        );
        CREATE TYPE IF NOT EXISTS ticket_status AS ENUM (
            'open', 'in_progress', 'waiting_on_customer', 
            'resolved', 'closed'
        );
        CREATE TYPE IF NOT EXISTS ticket_priority AS ENUM (
            'low', 'medium', 'high', 'urgent'
        );
        INSERT INTO _migrations (name) VALUES ('001-init-database');
        RAISE NOTICE 'Migration 001-init-database complete.';
    ELSE
        RAISE NOTICE 'Skipping 001-init-database (already executed)';
    END IF;
END $$;

-- ============================================================================
-- PHASE 2: CAMPUS PARTNER MODULE
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM _migrations WHERE name = '002-campus-partner-integration') THEN
        RAISE NOTICE 'Running Migration: 002-campus-partner-integration...';
        
        -- Campus Partner Profile extension
        CREATE TABLE IF NOT EXISTS campus_partner_profiles (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
            organization_id UUID NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
            institution_name VARCHAR(255) NOT NULL,
            institution_type VARCHAR(100),
            department VARCHAR(255),
            designation VARCHAR(255),
            employee_id VARCHAR(100),
            verified BOOLEAN DEFAULT false,
            verified_at TIMESTAMP,
            verified_by UUID REFERENCES "User"(id),
            commission_rate DECIMAL(5,2) DEFAULT 10.00,
            total_earnings DECIMAL(12,2) DEFAULT 0,
            pending_payout DECIMAL(12,2) DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_id, organization_id)
        );
        
        -- Referral tracking
        CREATE TABLE IF NOT EXISTS campus_referrals (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            partner_id UUID NOT NULL REFERENCES campus_partner_profiles(id) ON DELETE CASCADE,
            referred_user_id UUID REFERENCES "User"(id),
            referral_code VARCHAR(50) NOT NULL,
            status VARCHAR(50) DEFAULT 'pending',
            commission_amount DECIMAL(10,2),
            commission_paid BOOLEAN DEFAULT false,
            paid_at TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Indexes
        CREATE INDEX IF NOT EXISTS idx_campus_partner_user ON campus_partner_profiles(user_id);
        CREATE INDEX IF NOT EXISTS idx_campus_partner_org ON campus_partner_profiles(organization_id);
        CREATE INDEX IF NOT EXISTS idx_campus_referrals_partner ON campus_referrals(partner_id);
        CREATE INDEX IF NOT EXISTS idx_campus_referrals_code ON campus_referrals(referral_code);
        
        INSERT INTO _migrations (name) VALUES ('002-campus-partner-integration');
        RAISE NOTICE 'Migration 002-campus-partner-integration complete.';
    ELSE
        RAISE NOTICE 'Skipping 002-campus-partner-integration (already executed)';
    END IF;
END $$;

-- ============================================================================
-- PHASE 3: SUPPORT SYSTEM
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM _migrations WHERE name = '010-support-system') THEN
        RAISE NOTICE 'Running Migration: 010-support-system...';
        
        -- Support tickets
        CREATE TABLE IF NOT EXISTS support_tickets (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            organization_id UUID NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
            user_id UUID NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
            ticket_number VARCHAR(20) NOT NULL UNIQUE,
            subject VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            category VARCHAR(100),
            priority ticket_priority DEFAULT 'medium',
            status ticket_status DEFAULT 'open',
            assigned_to UUID REFERENCES "User"(id),
            resolved_at TIMESTAMP,
            resolved_by UUID REFERENCES "User"(id),
            satisfaction_rating INTEGER CHECK (satisfaction_rating BETWEEN 1 AND 5),
            satisfaction_feedback TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Ticket responses
        CREATE TABLE IF NOT EXISTS ticket_responses (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            ticket_id UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
            user_id UUID NOT NULL REFERENCES "User"(id),
            message TEXT NOT NULL,
            is_internal BOOLEAN DEFAULT false,
            attachments JSONB DEFAULT '[]',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Indexes
        CREATE INDEX IF NOT EXISTS idx_tickets_org ON support_tickets(organization_id);
        CREATE INDEX IF NOT EXISTS idx_tickets_user ON support_tickets(user_id);
        CREATE INDEX IF NOT EXISTS idx_tickets_status ON support_tickets(status);
        CREATE INDEX IF NOT EXISTS idx_ticket_responses_ticket ON ticket_responses(ticket_id);
        
        INSERT INTO _migrations (name) VALUES ('010-support-system');
        RAISE NOTICE 'Migration 010-support-system complete.';
    ELSE
        RAISE NOTICE 'Skipping 010-support-system (already executed)';
    END IF;
END $$;

-- ============================================================================
-- PHASE 4: CUSTOM DOMAINS
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM _migrations WHERE name = '001-custom-domains-init') THEN
        RAISE NOTICE 'Running Migration: 001-custom-domains-init...';
        
        CREATE TABLE IF NOT EXISTS custom_domains (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            organization_id UUID NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
            domain VARCHAR(255) NOT NULL UNIQUE,
            subdomain VARCHAR(100),
            verification_status VARCHAR(50) DEFAULT 'pending',
            verification_token VARCHAR(255),
            ssl_status VARCHAR(50) DEFAULT 'pending',
            ssl_certificate_id VARCHAR(255),
            dns_configured BOOLEAN DEFAULT false,
            cname_target VARCHAR(255),
            is_primary BOOLEAN DEFAULT false,
            enabled BOOLEAN DEFAULT true,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            verified_at TIMESTAMP
        );
        
        CREATE TABLE IF NOT EXISTS domain_verification_logs (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            domain_id UUID NOT NULL REFERENCES custom_domains(id) ON DELETE CASCADE,
            check_type VARCHAR(50) NOT NULL,
            status VARCHAR(50) NOT NULL,
            details JSONB,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE INDEX IF NOT EXISTS idx_custom_domains_org ON custom_domains(organization_id);
        CREATE INDEX IF NOT EXISTS idx_custom_domains_domain ON custom_domains(domain);
        CREATE INDEX IF NOT EXISTS idx_domain_logs_domain ON domain_verification_logs(domain_id);
        
        INSERT INTO _migrations (name) VALUES ('001-custom-domains-init');
        RAISE NOTICE 'Migration 001-custom-domains-init complete.';
    ELSE
        RAISE NOTICE 'Skipping 001-custom-domains-init (already executed)';
    END IF;
END $$;

-- ============================================================================
-- PHASE 5: MESSAGING SYSTEM
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM _migrations WHERE name = 'messaging-001-init') THEN
        RAISE NOTICE 'Running Migration: messaging-001-init...';
        
        -- Message threads
        CREATE TABLE IF NOT EXISTS message_threads (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            organization_id UUID NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
            subject VARCHAR(255) NOT NULL,
            thread_type VARCHAR(50) DEFAULT 'direct',
            status VARCHAR(50) DEFAULT 'active',
            metadata JSONB DEFAULT '{}',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Thread participants
        CREATE TABLE IF NOT EXISTS thread_participants (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            thread_id UUID NOT NULL REFERENCES message_threads(id) ON DELETE CASCADE,
            user_id UUID NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
            role VARCHAR(50) DEFAULT 'participant',
            last_read_at TIMESTAMP,
            is_muted BOOLEAN DEFAULT false,
            joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(thread_id, user_id)
        );
        
        -- Messages
        CREATE TABLE IF NOT EXISTS messages (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            thread_id UUID NOT NULL REFERENCES message_threads(id) ON DELETE CASCADE,
            sender_id UUID NOT NULL REFERENCES "User"(id),
            content TEXT NOT NULL,
            content_type VARCHAR(50) DEFAULT 'text',
            attachments JSONB DEFAULT '[]',
            is_system_message BOOLEAN DEFAULT false,
            reply_to_id UUID REFERENCES messages(id),
            edited_at TIMESTAMP,
            deleted_at TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Message read receipts
        CREATE TABLE IF NOT EXISTS message_read_receipts (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
            user_id UUID NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
            read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(message_id, user_id)
        );
        
        -- Indexes
        CREATE INDEX IF NOT EXISTS idx_threads_org ON message_threads(organization_id);
        CREATE INDEX IF NOT EXISTS idx_participants_thread ON thread_participants(thread_id);
        CREATE INDEX IF NOT EXISTS idx_participants_user ON thread_participants(user_id);
        CREATE INDEX IF NOT EXISTS idx_messages_thread ON messages(thread_id);
        CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
        CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at DESC);
        
        INSERT INTO _migrations (name) VALUES ('messaging-001-init');
        RAISE NOTICE 'Migration messaging-001-init complete.';
    ELSE
        RAISE NOTICE 'Skipping messaging-001-init (already executed)';
    END IF;
END $$;

-- ============================================================================
-- PHASE 6: EXTERNAL DATA SOURCES
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM _migrations WHERE name = 'messaging-003-external-sync') THEN
        RAISE NOTICE 'Running Migration: messaging-003-external-sync...';
        
        CREATE TABLE IF NOT EXISTS external_data_sources (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            organization_id UUID NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
            name VARCHAR(255) NOT NULL,
            source_type VARCHAR(50) NOT NULL,
            api_endpoint VARCHAR(500),
            auth_type VARCHAR(50),
            auth_config JSONB DEFAULT '{}',
            field_mapping JSONB DEFAULT '{}',
            sync_interval VARCHAR(50) DEFAULT 'daily',
            last_sync_at TIMESTAMP,
            last_sync_status VARCHAR(50),
            last_sync_count INTEGER DEFAULT 0,
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE TABLE IF NOT EXISTS external_contacts (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            source_id UUID NOT NULL REFERENCES external_data_sources(id) ON DELETE CASCADE,
            external_id VARCHAR(255) NOT NULL,
            email VARCHAR(255) NOT NULL,
            name VARCHAR(255),
            first_name VARCHAR(100),
            last_name VARCHAR(100),
            phone VARCHAR(50),
            department VARCHAR(255),
            title VARCHAR(255),
            country VARCHAR(100),
            city VARCHAR(100),
            contact_type VARCHAR(50),
            years_experience INTEGER,
            raw_data JSONB DEFAULT '{}',
            synced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(source_id, external_id)
        );
        
        CREATE INDEX IF NOT EXISTS idx_external_sources_org ON external_data_sources(organization_id);
        CREATE INDEX IF NOT EXISTS idx_external_contacts_source ON external_contacts(source_id);
        CREATE INDEX IF NOT EXISTS idx_external_contacts_email ON external_contacts(email);
        
        INSERT INTO _migrations (name) VALUES ('messaging-003-external-sync');
        RAISE NOTICE 'Migration messaging-003-external-sync complete.';
    ELSE
        RAISE NOTICE 'Skipping messaging-003-external-sync (already executed)';
    END IF;
END $$;

-- ============================================================================
-- PHASE 7: DATA SOURCE SEGMENTS
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM _migrations WHERE name = 'data-sources-001-segments') THEN
        RAISE NOTICE 'Running Migration: data-sources-001-segments...';
        
        CREATE TABLE IF NOT EXISTS data_source_segments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            source_id UUID NOT NULL REFERENCES external_data_sources(id) ON DELETE CASCADE,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            criteria JSONB NOT NULL DEFAULT '[]',
            criteria_logic VARCHAR(10) DEFAULT 'AND',
            contact_count INTEGER DEFAULT 0,
            auto_sync BOOLEAN DEFAULT true,
            last_synced_at TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE INDEX IF NOT EXISTS idx_segments_source ON data_source_segments(source_id);
        
        INSERT INTO _migrations (name) VALUES ('data-sources-001-segments');
        RAISE NOTICE 'Migration data-sources-001-segments complete.';
    ELSE
        RAISE NOTICE 'Skipping data-sources-001-segments (already executed)';
    END IF;
END $$;

-- ============================================================================
-- PHASE 8: NEWSLETTER SYSTEM
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM _migrations WHERE name = 'newsletter-001-init') THEN
        RAISE NOTICE 'Running Migration: newsletter-001-init...';
        
        -- Newsletter campaigns
        CREATE TABLE IF NOT EXISTS newsletter_campaigns (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            organization_id UUID NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
            name VARCHAR(255) NOT NULL,
            subject VARCHAR(255) NOT NULL,
            preview_text VARCHAR(255),
            from_name VARCHAR(255),
            from_email VARCHAR(255),
            reply_to VARCHAR(255),
            html_content TEXT,
            text_content TEXT,
            template_id UUID,
            status VARCHAR(50) DEFAULT 'draft',
            scheduled_at TIMESTAMP,
            sent_at TIMESTAMP,
            total_recipients INTEGER DEFAULT 0,
            total_sent INTEGER DEFAULT 0,
            total_delivered INTEGER DEFAULT 0,
            total_opened INTEGER DEFAULT 0,
            total_clicked INTEGER DEFAULT 0,
            total_bounced INTEGER DEFAULT 0,
            total_unsubscribed INTEGER DEFAULT 0,
            total_complained INTEGER DEFAULT 0,
            created_by UUID REFERENCES "User"(id),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Contact groups
        CREATE TABLE IF NOT EXISTS newsletter_contact_groups (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            organization_id UUID NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            source VARCHAR(100) DEFAULT 'manual',
            source_id UUID,
            contact_count INTEGER DEFAULT 0,
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Campaign recipients
        CREATE TABLE IF NOT EXISTS newsletter_recipients (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            campaign_id UUID NOT NULL REFERENCES newsletter_campaigns(id) ON DELETE CASCADE,
            email VARCHAR(255) NOT NULL,
            name VARCHAR(255),
            status VARCHAR(50) DEFAULT 'pending',
            sent_at TIMESTAMP,
            delivered_at TIMESTAMP,
            opened_at TIMESTAMP,
            clicked_at TIMESTAMP,
            bounced_at TIMESTAMP,
            bounce_type VARCHAR(50),
            unsubscribed_at TIMESTAMP,
            complained_at TIMESTAMP,
            metadata JSONB DEFAULT '{}'
        );
        
        -- Newsletter templates
        CREATE TABLE IF NOT EXISTS newsletter_templates (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            organization_id UUID NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            category VARCHAR(100),
            html_content TEXT NOT NULL,
            text_content TEXT,
            thumbnail_url VARCHAR(500),
            variables JSONB DEFAULT '[]',
            is_default BOOLEAN DEFAULT false,
            is_active BOOLEAN DEFAULT true,
            created_by UUID REFERENCES "User"(id),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Indexes
        CREATE INDEX IF NOT EXISTS idx_campaigns_org ON newsletter_campaigns(organization_id);
        CREATE INDEX IF NOT EXISTS idx_campaigns_status ON newsletter_campaigns(status);
        CREATE INDEX IF NOT EXISTS idx_contact_groups_org ON newsletter_contact_groups(organization_id);
        CREATE INDEX IF NOT EXISTS idx_recipients_campaign ON newsletter_recipients(campaign_id);
        CREATE INDEX IF NOT EXISTS idx_recipients_email ON newsletter_recipients(email);
        CREATE INDEX IF NOT EXISTS idx_templates_org ON newsletter_templates(organization_id);
        
        INSERT INTO _migrations (name) VALUES ('newsletter-001-init');
        RAISE NOTICE 'Migration newsletter-001-init complete.';
    ELSE
        RAISE NOTICE 'Skipping newsletter-001-init (already executed)';
    END IF;
END $$;

-- ============================================================================
-- PHASE 9: TEAM PERMISSIONS
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM _migrations WHERE name = 'team-permissions-001-init') THEN
        RAISE NOTICE 'Running Migration: team-permissions-001-init...';
        
        -- Permission definitions
        CREATE TABLE IF NOT EXISTS permissions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            code VARCHAR(100) NOT NULL UNIQUE,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            category VARCHAR(100),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Role definitions
        CREATE TABLE IF NOT EXISTS roles (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            organization_id UUID REFERENCES "Organization"(id) ON DELETE CASCADE,
            name VARCHAR(100) NOT NULL,
            description TEXT,
            is_system BOOLEAN DEFAULT false,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(organization_id, name)
        );
        
        -- Role-Permission mapping
        CREATE TABLE IF NOT EXISTS role_permissions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
            permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(role_id, permission_id)
        );
        
        -- User-Role mapping
        CREATE TABLE IF NOT EXISTS user_roles (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
            role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
            organization_id UUID NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
            granted_by UUID REFERENCES "User"(id),
            granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            expires_at TIMESTAMP,
            UNIQUE(user_id, role_id, organization_id)
        );
        
        -- Indexes
        CREATE INDEX IF NOT EXISTS idx_roles_org ON roles(organization_id);
        CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role_id);
        CREATE INDEX IF NOT EXISTS idx_user_roles_user ON user_roles(user_id);
        CREATE INDEX IF NOT EXISTS idx_user_roles_org ON user_roles(organization_id);
        
        -- Seed default permissions
        INSERT INTO permissions (code, name, category) VALUES
            ('users.view', 'View Users', 'Users'),
            ('users.create', 'Create Users', 'Users'),
            ('users.edit', 'Edit Users', 'Users'),
            ('users.delete', 'Delete Users', 'Users'),
            ('conferences.view', 'View Conferences', 'Conferences'),
            ('conferences.create', 'Create Conferences', 'Conferences'),
            ('conferences.edit', 'Edit Conferences', 'Conferences'),
            ('conferences.delete', 'Delete Conferences', 'Conferences'),
            ('submissions.view', 'View Submissions', 'Submissions'),
            ('submissions.review', 'Review Submissions', 'Submissions'),
            ('submissions.assign', 'Assign Reviewers', 'Submissions'),
            ('payments.view', 'View Payments', 'Payments'),
            ('payments.manage', 'Manage Payments', 'Payments'),
            ('payments.refund', 'Process Refunds', 'Payments'),
            ('newsletters.view', 'View Newsletters', 'Newsletters'),
            ('newsletters.send', 'Send Newsletters', 'Newsletters'),
            ('messaging.view', 'View Messages', 'Messaging'),
            ('messaging.send', 'Send Messages', 'Messaging'),
            ('settings.view', 'View Settings', 'Settings'),
            ('settings.edit', 'Edit Settings', 'Settings')
        ON CONFLICT (code) DO NOTHING;
        
        INSERT INTO _migrations (name) VALUES ('team-permissions-001-init');
        RAISE NOTICE 'Migration team-permissions-001-init complete.';
    ELSE
        RAISE NOTICE 'Skipping team-permissions-001-init (already executed)';
    END IF;
END $$;

-- ============================================================================
-- PHASE 10: MONITORING INTEGRATION
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM _migrations WHERE name = '005-monitoring-integration') THEN
        RAISE NOTICE 'Running Migration: 005-monitoring-integration...';
        
        CREATE TABLE IF NOT EXISTS monitoring_configs (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            organization_id UUID NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
            provider VARCHAR(50) NOT NULL,
            api_key_encrypted VARCHAR(500),
            project_id VARCHAR(255),
            config JSONB DEFAULT '{}',
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(organization_id, provider)
        );
        
        CREATE TABLE IF NOT EXISTS health_checks (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            organization_id UUID NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
            name VARCHAR(255) NOT NULL,
            check_type VARCHAR(50) NOT NULL,
            endpoint VARCHAR(500),
            interval_seconds INTEGER DEFAULT 300,
            timeout_seconds INTEGER DEFAULT 30,
            expected_status INTEGER DEFAULT 200,
            last_check_at TIMESTAMP,
            last_status VARCHAR(50),
            last_response_time INTEGER,
            consecutive_failures INTEGER DEFAULT 0,
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE TABLE IF NOT EXISTS incidents (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            organization_id UUID NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
            health_check_id UUID REFERENCES health_checks(id) ON DELETE SET NULL,
            title VARCHAR(255) NOT NULL,
            description TEXT,
            severity VARCHAR(50) DEFAULT 'warning',
            status VARCHAR(50) DEFAULT 'open',
            started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            resolved_at TIMESTAMP,
            resolved_by UUID REFERENCES "User"(id),
            metadata JSONB DEFAULT '{}'
        );
        
        CREATE INDEX IF NOT EXISTS idx_monitoring_org ON monitoring_configs(organization_id);
        CREATE INDEX IF NOT EXISTS idx_health_checks_org ON health_checks(organization_id);
        CREATE INDEX IF NOT EXISTS idx_incidents_org ON incidents(organization_id);
        CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
        
        INSERT INTO _migrations (name) VALUES ('005-monitoring-integration');
        RAISE NOTICE 'Migration 005-monitoring-integration complete.';
    ELSE
        RAISE NOTICE 'Skipping 005-monitoring-integration (already executed)';
    END IF;
END $$;

-- ============================================================================
-- PHASE 11: PRIVACY & COMPLIANCE
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM _migrations WHERE name = '011-privacy-compliance') THEN
        RAISE NOTICE 'Running Migration: 011-privacy-compliance...';
        
        -- Consent records
        CREATE TABLE IF NOT EXISTS consent_records (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID REFERENCES "User"(id) ON DELETE SET NULL,
            email VARCHAR(255),
            consent_type VARCHAR(100) NOT NULL,
            granted BOOLEAN NOT NULL,
            ip_address VARCHAR(50),
            user_agent TEXT,
            source VARCHAR(100),
            granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            revoked_at TIMESTAMP
        );
        
        -- Data export requests
        CREATE TABLE IF NOT EXISTS data_export_requests (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
            status VARCHAR(50) DEFAULT 'pending',
            requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            completed_at TIMESTAMP,
            download_url VARCHAR(500),
            expires_at TIMESTAMP
        );
        
        -- Data deletion requests
        CREATE TABLE IF NOT EXISTS data_deletion_requests (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL REFERENCES "User"(id),
            email VARCHAR(255) NOT NULL,
            status VARCHAR(50) DEFAULT 'pending',
            reason TEXT,
            requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            processed_at TIMESTAMP,
            processed_by UUID REFERENCES "User"(id)
        );
        
        CREATE INDEX IF NOT EXISTS idx_consent_user ON consent_records(user_id);
        CREATE INDEX IF NOT EXISTS idx_consent_email ON consent_records(email);
        CREATE INDEX IF NOT EXISTS idx_export_user ON data_export_requests(user_id);
        CREATE INDEX IF NOT EXISTS idx_deletion_user ON data_deletion_requests(user_id);
        
        INSERT INTO _migrations (name) VALUES ('011-privacy-compliance');
        RAISE NOTICE 'Migration 011-privacy-compliance complete.';
    ELSE
        RAISE NOTICE 'Skipping 011-privacy-compliance (already executed)';
    END IF;
END $$;

-- ============================================================================
-- PHASE 12: AUDIT LOGS
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM _migrations WHERE name = 'messaging-002-audit-logs') THEN
        RAISE NOTICE 'Running Migration: messaging-002-audit-logs...';
        
        CREATE TABLE IF NOT EXISTS audit_logs (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            organization_id UUID REFERENCES "Organization"(id) ON DELETE CASCADE,
            user_id UUID REFERENCES "User"(id) ON DELETE SET NULL,
            action VARCHAR(100) NOT NULL,
            entity_type VARCHAR(100),
            entity_id UUID,
            old_values JSONB,
            new_values JSONB,
            ip_address VARCHAR(50),
            user_agent TEXT,
            metadata JSONB DEFAULT '{}',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE INDEX IF NOT EXISTS idx_audit_org ON audit_logs(organization_id);
        CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_logs(user_id);
        CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_logs(action);
        CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs(entity_type, entity_id);
        CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
        
        INSERT INTO _migrations (name) VALUES ('messaging-002-audit-logs');
        RAISE NOTICE 'Migration messaging-002-audit-logs complete.';
    ELSE
        RAISE NOTICE 'Skipping messaging-002-audit-logs (already executed)';
    END IF;
END $$;

-- ============================================================================
-- VERIFICATION
-- ============================================================================

SELECT '=============================================' AS status;
SELECT 'Migration Summary' AS status;
SELECT '=============================================' AS status;

SELECT name, executed_at FROM _migrations ORDER BY executed_at;

SELECT '=============================================' AS status;
SELECT 'All migrations complete!' AS status;
SELECT '=============================================' AS status;
