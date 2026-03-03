-- Migration: Enable Row Level Security on all tables
-- This provides multi-tenant data isolation

-- Enable RLS on all existing tables
ALTER TABLE "Organization" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserSession" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "OTPCode" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserGroup" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "FacultyProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StudentProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RateLimit" ENABLE ROW LEVEL SECURITY;

-- Enable RLS on existing messaging tables
ALTER TABLE "MessagingAttachment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MessagingAuditLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MessagingMessage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MessagingSettings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MessagingThread" ENABLE ROW LEVEL SECURITY;

-- Enable RLS on platform tables
ALTER TABLE "PlatformConfig" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SalesTeamMember" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;

-- Enable RLS on knowledge base tables
ALTER TABLE "kb_articles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "kb_categories" ENABLE ROW LEVEL SECURITY;

-- Enable RLS on newsletter tables
ALTER TABLE "newsletter_campaign_groups" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_campaign_stats" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_campaigns" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_geo_stats" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_groups" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_link_stats" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_settings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_templates" ENABLE ROW LEVEL SECURITY;

-- Enable RLS on other tables
ALTER TABLE "org_health_metrics" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "permission_definitions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "platform_alerts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "support_ticket_messages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "support_tickets" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "team_permissions" ENABLE ROW LEVEL SECURITY;

-- =============================================
-- RLS POLICIES FOR ORGANIZATION TABLE
-- =============================================

-- Users can only view their own organization
DROP POLICY IF EXISTS "org_select_own" ON "Organization";
CREATE POLICY "org_select_own" ON "Organization"
    FOR SELECT
    USING (
        id = current_setting('app.organization_id', true)::text
        OR current_setting('app.user_role', true) = 'PLATFORM_ADMIN'
    );

-- Only platform admins can insert/update organizations
DROP POLICY IF EXISTS "org_insert_admin" ON "Organization";
CREATE POLICY "org_insert_admin" ON "Organization"
    FOR INSERT
    WITH CHECK (
        current_setting('app.user_role', true) = 'PLATFORM_ADMIN'
        OR current_setting('app.user_role', true) = 'ADMIN'
    );

DROP POLICY IF EXISTS "org_update_admin" ON "Organization";
CREATE POLICY "org_update_admin" ON "Organization"
    FOR UPDATE
    USING (
        id = current_setting('app.organization_id', true)::text
        AND current_setting('app.user_role', true) = 'ADMIN'
    );

-- =============================================
-- RLS POLICIES FOR USER TABLE
-- =============================================

-- Users can view users in their organization
DROP POLICY IF EXISTS "user_select_org" ON "User";
CREATE POLICY "user_select_org" ON "User"
    FOR SELECT
    USING (
        "organizationId" = current_setting('app.organization_id', true)::text
    );

-- Users can update their own profile
DROP POLICY IF EXISTS "user_update_self" ON "User";
CREATE POLICY "user_update_self" ON "User"
    FOR UPDATE
    USING (
        id = current_setting('app.user_id', true)::text
        OR (
            "organizationId" = current_setting('app.organization_id', true)::text
            AND current_setting('app.user_role', true) = 'ADMIN'
        )
    );

-- Admins can insert users in their organization
DROP POLICY IF EXISTS "user_insert_admin" ON "User";
CREATE POLICY "user_insert_admin" ON "User"
    FOR INSERT
    WITH CHECK (
        "organizationId" = current_setting('app.organization_id', true)::text
        AND (
            current_setting('app.user_role', true) = 'ADMIN'
            OR current_setting('app.is_signup', true) = 'true'
        )
    );

-- Admins can delete users in their organization
DROP POLICY IF EXISTS "user_delete_admin" ON "User";
CREATE POLICY "user_delete_admin" ON "User"
    FOR DELETE
    USING (
        "organizationId" = current_setting('app.organization_id', true)::text
        AND current_setting('app.user_role', true) = 'ADMIN'
    );

-- =============================================
-- RLS POLICIES FOR USER SESSION TABLE
-- =============================================

-- Users can only see their own sessions
DROP POLICY IF EXISTS "session_select_own" ON "UserSession";
CREATE POLICY "session_select_own" ON "UserSession"
    FOR SELECT
    USING (
        "userId" = current_setting('app.user_id', true)::text
        OR current_setting('app.user_role', true) = 'ADMIN'
    );

-- Sessions can be created during login
DROP POLICY IF EXISTS "session_insert" ON "UserSession";
CREATE POLICY "session_insert" ON "UserSession"
    FOR INSERT
    WITH CHECK (true);

-- Users can delete their own sessions
DROP POLICY IF EXISTS "session_delete_own" ON "UserSession";
CREATE POLICY "session_delete_own" ON "UserSession"
    FOR DELETE
    USING (
        "userId" = current_setting('app.user_id', true)::text
        OR "organizationId" = current_setting('app.organization_id', true)::text
    );

-- =============================================
-- RLS POLICIES FOR OTP CODE TABLE
-- =============================================

-- OTP codes are accessed by email during verification
DROP POLICY IF EXISTS "otp_select" ON "OTPCode";
CREATE POLICY "otp_select" ON "OTPCode"
    FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "otp_insert" ON "OTPCode";
CREATE POLICY "otp_insert" ON "OTPCode"
    FOR INSERT
    WITH CHECK (true);

DROP POLICY IF EXISTS "otp_update" ON "OTPCode";
CREATE POLICY "otp_update" ON "OTPCode"
    FOR UPDATE
    USING (true);

DROP POLICY IF EXISTS "otp_delete" ON "OTPCode";
CREATE POLICY "otp_delete" ON "OTPCode"
    FOR DELETE
    USING (true);

-- =============================================
-- RLS POLICIES FOR USER GROUP TABLE
-- =============================================

DROP POLICY IF EXISTS "usergroup_select" ON "UserGroup";
CREATE POLICY "usergroup_select" ON "UserGroup"
    FOR SELECT
    USING (
        "userId" = current_setting('app.user_id', true)::text
        OR current_setting('app.user_role', true) = 'ADMIN'
    );

DROP POLICY IF EXISTS "usergroup_insert_admin" ON "UserGroup";
CREATE POLICY "usergroup_insert_admin" ON "UserGroup"
    FOR INSERT
    WITH CHECK (
        current_setting('app.user_role', true) = 'ADMIN'
    );

DROP POLICY IF EXISTS "usergroup_update_admin" ON "UserGroup";
CREATE POLICY "usergroup_update_admin" ON "UserGroup"
    FOR UPDATE
    USING (
        current_setting('app.user_role', true) = 'ADMIN'
    );

DROP POLICY IF EXISTS "usergroup_delete_admin" ON "UserGroup";
CREATE POLICY "usergroup_delete_admin" ON "UserGroup"
    FOR DELETE
    USING (
        current_setting('app.user_role', true) = 'ADMIN'
    );

-- =============================================
-- RLS POLICIES FOR MESSAGING TABLES
-- =============================================

-- Messaging threads - org scoped
DROP POLICY IF EXISTS "messaging_thread_org" ON "MessagingThread";
CREATE POLICY "messaging_thread_org" ON "MessagingThread"
    FOR ALL
    USING (
        "organizationId" = current_setting('app.organization_id', true)::text
    );

-- Messaging settings - org scoped
DROP POLICY IF EXISTS "messaging_settings_org" ON "MessagingSettings";
CREATE POLICY "messaging_settings_org" ON "MessagingSettings"
    FOR ALL
    USING (
        "organizationId" = current_setting('app.organization_id', true)::text
    );

-- Messaging audit log - org scoped
DROP POLICY IF EXISTS "messaging_audit_org" ON "MessagingAuditLog";
CREATE POLICY "messaging_audit_org" ON "MessagingAuditLog"
    FOR ALL
    USING (
        "organizationId" = current_setting('app.organization_id', true)::text
    );

-- Sales team member - org scoped
DROP POLICY IF EXISTS "sales_team_org" ON "SalesTeamMember";
CREATE POLICY "sales_team_org" ON "SalesTeamMember"
    FOR ALL
    USING (
        "organizationId" = current_setting('app.organization_id', true)::text
    );

-- =============================================
-- RLS POLICIES FOR NEWSLETTER TABLES
-- =============================================

DROP POLICY IF EXISTS "newsletter_campaigns_org" ON "newsletter_campaigns";
CREATE POLICY "newsletter_campaigns_org" ON "newsletter_campaigns"
    FOR ALL
    USING (
        "organization_id"::text = current_setting('app.organization_id', true)::text
    );

DROP POLICY IF EXISTS "newsletter_groups_org" ON "newsletter_groups";
CREATE POLICY "newsletter_groups_org" ON "newsletter_groups"
    FOR ALL
    USING (
        "organization_id"::text = current_setting('app.organization_id', true)::text
    );

DROP POLICY IF EXISTS "newsletter_settings_org" ON "newsletter_settings";
CREATE POLICY "newsletter_settings_org" ON "newsletter_settings"
    FOR ALL
    USING (
        "organization_id"::text = current_setting('app.organization_id', true)::text
    );

DROP POLICY IF EXISTS "newsletter_templates_org" ON "newsletter_templates";
CREATE POLICY "newsletter_templates_org" ON "newsletter_templates"
    FOR ALL
    USING (
        "organization_id"::text = current_setting('app.organization_id', true)::text
    );

DROP POLICY IF EXISTS "newsletter_events_org" ON "newsletter_events";
CREATE POLICY "newsletter_events_org" ON "newsletter_events"
    FOR ALL
    USING (
        "organization_id"::text = current_setting('app.organization_id', true)::text
    );

-- =============================================
-- RLS POLICIES FOR SUPPORT TABLES
-- =============================================

DROP POLICY IF EXISTS "support_tickets_org" ON "support_tickets";
CREATE POLICY "support_tickets_org" ON "support_tickets"
    FOR ALL
    USING (
        "organization_id" = current_setting('app.organization_id', true)::text
    );

DROP POLICY IF EXISTS "audit_logs_org" ON "audit_logs";
CREATE POLICY "audit_logs_org" ON "audit_logs"
    FOR ALL
    USING (
        "organization_id" = current_setting('app.organization_id', true)::text
    );

DROP POLICY IF EXISTS "team_permissions_org" ON "team_permissions";
CREATE POLICY "team_permissions_org" ON "team_permissions"
    FOR ALL
    USING (
        "organization_id"::text = current_setting('app.organization_id', true)::text
    );

DROP POLICY IF EXISTS "org_health_metrics_org" ON "org_health_metrics";
CREATE POLICY "org_health_metrics_org" ON "org_health_metrics"
    FOR ALL
    USING (
        "organization_id" = current_setting('app.organization_id', true)::text
    );

DROP POLICY IF EXISTS "platform_alerts_org" ON "platform_alerts";
CREATE POLICY "platform_alerts_org" ON "platform_alerts"
    FOR ALL
    USING (
        "organization_id" = current_setting('app.organization_id', true)::text
    );

-- =============================================
-- RLS POLICIES FOR RATE LIMITING (PUBLIC ACCESS)
-- =============================================

DROP POLICY IF EXISTS "rate_limit_all" ON "RateLimit";
CREATE POLICY "rate_limit_all" ON "RateLimit"
    FOR ALL
    USING (true);

-- =============================================
-- RLS POLICIES FOR PLATFORM CONFIG (ADMIN ONLY)
-- =============================================

DROP POLICY IF EXISTS "platform_config_admin" ON "PlatformConfig";
CREATE POLICY "platform_config_admin" ON "PlatformConfig"
    FOR ALL
    USING (
        current_setting('app.user_role', true) IN ('ADMIN', 'PLATFORM_ADMIN')
    );

-- =============================================
-- RLS POLICIES FOR KNOWLEDGE BASE (PUBLIC READ)
-- =============================================

DROP POLICY IF EXISTS "kb_articles_read" ON "kb_articles";
CREATE POLICY "kb_articles_read" ON "kb_articles"
    FOR SELECT
    USING ("is_published" = true);

DROP POLICY IF EXISTS "kb_articles_admin" ON "kb_articles";
CREATE POLICY "kb_articles_admin" ON "kb_articles"
    FOR ALL
    USING (
        current_setting('app.user_role', true) = 'ADMIN'
    );

DROP POLICY IF EXISTS "kb_categories_all" ON "kb_categories";
CREATE POLICY "kb_categories_all" ON "kb_categories"
    FOR SELECT
    USING (true);

-- =============================================
-- RLS POLICIES FOR PERMISSION DEFINITIONS (PUBLIC READ)
-- =============================================

DROP POLICY IF EXISTS "permission_definitions_read" ON "permission_definitions";
CREATE POLICY "permission_definitions_read" ON "permission_definitions"
    FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "permission_definitions_admin" ON "permission_definitions";
CREATE POLICY "permission_definitions_admin" ON "permission_definitions"
    FOR ALL
    USING (
        current_setting('app.user_role', true) = 'ADMIN'
    );

-- =============================================
-- RLS POLICIES FOR PROFILE TABLES
-- =============================================

DROP POLICY IF EXISTS "faculty_profile_select" ON "FacultyProfile";
CREATE POLICY "faculty_profile_select" ON "FacultyProfile"
    FOR SELECT
    USING (
        "userId" = current_setting('app.user_id', true)::text
        OR current_setting('app.user_role', true) = 'ADMIN'
    );

DROP POLICY IF EXISTS "faculty_profile_modify" ON "FacultyProfile";
CREATE POLICY "faculty_profile_modify" ON "FacultyProfile"
    FOR ALL
    USING (
        "userId" = current_setting('app.user_id', true)::text
        OR current_setting('app.user_role', true) = 'ADMIN'
    );

DROP POLICY IF EXISTS "student_profile_select" ON "StudentProfile";
CREATE POLICY "student_profile_select" ON "StudentProfile"
    FOR SELECT
    USING (
        "userId" = current_setting('app.user_id', true)::text
        OR current_setting('app.user_role', true) = 'ADMIN'
    );

DROP POLICY IF EXISTS "student_profile_modify" ON "StudentProfile";
CREATE POLICY "student_profile_modify" ON "StudentProfile"
    FOR ALL
    USING (
        "userId" = current_setting('app.user_id', true)::text
        OR current_setting('app.user_role', true) = 'ADMIN'
    );

-- Force RLS for table owners (security best practice)
ALTER TABLE "Organization" FORCE ROW LEVEL SECURITY;
ALTER TABLE "User" FORCE ROW LEVEL SECURITY;
ALTER TABLE "UserSession" FORCE ROW LEVEL SECURITY;
ALTER TABLE "OTPCode" FORCE ROW LEVEL SECURITY;
ALTER TABLE "UserGroup" FORCE ROW LEVEL SECURITY;
ALTER TABLE "MessagingThread" FORCE ROW LEVEL SECURITY;
ALTER TABLE "MessagingSettings" FORCE ROW LEVEL SECURITY;
ALTER TABLE "MessagingAuditLog" FORCE ROW LEVEL SECURITY;
ALTER TABLE "SalesTeamMember" FORCE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_campaigns" FORCE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_groups" FORCE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_settings" FORCE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_templates" FORCE ROW LEVEL SECURITY;
ALTER TABLE "support_tickets" FORCE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs" FORCE ROW LEVEL SECURITY;
ALTER TABLE "team_permissions" FORCE ROW LEVEL SECURITY;
