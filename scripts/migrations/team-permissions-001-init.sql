-- Team Permissions Database Schema
-- Migration 001: Initial Setup
-- Allows admins to configure which features each team/role can access

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TEAM PERMISSIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS team_permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    
    -- Role this permission applies to
    role VARCHAR(50) NOT NULL, -- e.g., 'SALES_TEAM', 'EVENT_MANAGER', etc.
    
    -- Permission key
    permission_key VARCHAR(100) NOT NULL,
    -- Examples:
    -- 'newsletter_access' - Can view newsletters section
    -- 'newsletter_send' - Can send campaigns
    -- 'newsletter_reports' - Can view reports
    -- 'messaging_access' - Can access messaging
    -- 'contacts_reveal' - Can reveal masked contact data
    -- 'contacts_delete' - Can delete contacts
    
    -- Whether this permission is enabled
    enabled BOOLEAN DEFAULT FALSE,
    
    -- Metadata
    updated_by_id UUID,
    updated_by_name VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Ensure unique permission per role per org
    CONSTRAINT unique_org_role_permission UNIQUE (organization_id, role, permission_key)
);

-- ============================================
-- DEFAULT PERMISSION DEFINITIONS
-- ============================================
-- This table stores the available permissions and their defaults
CREATE TABLE IF NOT EXISTS permission_definitions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Permission metadata
    permission_key VARCHAR(100) NOT NULL UNIQUE,
    display_name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL, -- 'newsletter', 'messaging', 'contacts', etc.
    
    -- Default value for new organizations
    default_enabled BOOLEAN DEFAULT FALSE,
    
    -- Which roles can this permission apply to
    applicable_roles TEXT[] DEFAULT ARRAY['SALES_TEAM'],
    
    -- Ordering for UI
    sort_order INTEGER DEFAULT 0,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- INSERT DEFAULT PERMISSION DEFINITIONS
-- ============================================
INSERT INTO permission_definitions (permission_key, display_name, description, category, default_enabled, applicable_roles, sort_order)
VALUES 
    -- Newsletter Permissions
    ('newsletter_access', 'Newsletter Access', 'Can view the Newsletters section in navigation', 'newsletter', FALSE, ARRAY['SALES_TEAM'], 1),
    ('newsletter_view_campaigns', 'View Campaigns', 'Can view campaign list and details', 'newsletter', FALSE, ARRAY['SALES_TEAM'], 2),
    ('newsletter_create_campaigns', 'Create Campaigns', 'Can create and edit draft campaigns', 'newsletter', FALSE, ARRAY['SALES_TEAM'], 3),
    ('newsletter_send_campaigns', 'Send Campaigns', 'Can schedule and send campaigns', 'newsletter', FALSE, ARRAY['SALES_TEAM'], 4),
    ('newsletter_view_reports', 'View Reports', 'Can view campaign analytics and reports', 'newsletter', FALSE, ARRAY['SALES_TEAM'], 5),
    ('newsletter_manage_templates', 'Manage Templates', 'Can create, edit, and delete templates', 'newsletter', FALSE, ARRAY['SALES_TEAM'], 6),
    ('newsletter_manage_settings', 'Manage Settings', 'Can configure newsletter settings and API keys', 'newsletter', FALSE, ARRAY['SALES_TEAM'], 7),
    
    -- Contact Permissions
    ('contacts_reveal_data', 'Reveal Contact Data', 'Can reveal masked email addresses and phone numbers', 'contacts', FALSE, ARRAY['SALES_TEAM'], 10),
    ('contacts_delete', 'Delete Contacts', 'Can remove contacts from lists', 'contacts', FALSE, ARRAY['SALES_TEAM'], 11),
    ('contacts_export', 'Export Contacts', 'Can export contact lists', 'contacts', FALSE, ARRAY['SALES_TEAM'], 12),
    
    -- Messaging Permissions
    ('messaging_view_analytics', 'View Messaging Analytics', 'Can view messaging analytics dashboard', 'messaging', FALSE, ARRAY['SALES_TEAM'], 20),
    ('messaging_view_audit_logs', 'View Audit Logs', 'Can view messaging audit logs', 'messaging', FALSE, ARRAY['SALES_TEAM'], 21)
ON CONFLICT (permission_key) DO NOTHING;

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_team_permissions_org ON team_permissions(organization_id);
CREATE INDEX IF NOT EXISTS idx_team_permissions_role ON team_permissions(role);
CREATE INDEX IF NOT EXISTS idx_team_permissions_key ON team_permissions(permission_key);
CREATE INDEX IF NOT EXISTS idx_team_permissions_org_role ON team_permissions(organization_id, role);

CREATE INDEX IF NOT EXISTS idx_permission_defs_category ON permission_definitions(category);
CREATE INDEX IF NOT EXISTS idx_permission_defs_active ON permission_definitions(is_active) WHERE is_active = TRUE;

-- ============================================
-- TRIGGERS
-- ============================================
CREATE OR REPLACE FUNCTION update_team_permission_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_team_permission_updated
    BEFORE UPDATE ON team_permissions
    FOR EACH ROW
    EXECUTE FUNCTION update_team_permission_timestamp();

-- ============================================
-- HELPER FUNCTION: Check Permission
-- ============================================
CREATE OR REPLACE FUNCTION check_team_permission(
    p_org_id UUID,
    p_role VARCHAR(50),
    p_permission_key VARCHAR(100)
) RETURNS BOOLEAN AS $$
DECLARE
    v_enabled BOOLEAN;
BEGIN
    SELECT enabled INTO v_enabled
    FROM team_permissions
    WHERE organization_id = p_org_id 
      AND role = p_role 
      AND permission_key = p_permission_key;
    
    -- Return false if no explicit permission set
    RETURN COALESCE(v_enabled, FALSE);
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- COMMENTS
-- ============================================
COMMENT ON TABLE team_permissions IS 'Configurable permissions for different roles per organization';
COMMENT ON TABLE permission_definitions IS 'Master list of available permissions and their metadata';
COMMENT ON FUNCTION check_team_permission IS 'Helper function to check if a role has a specific permission';
