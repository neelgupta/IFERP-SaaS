-- ==================== ROW LEVEL SECURITY ====================
-- Enable RLS on all tables and create organization-scoped policies

-- Helper function to set RLS context
CREATE OR REPLACE FUNCTION set_rls_context(org_id TEXT, user_id TEXT DEFAULT NULL)
RETURNS VOID AS $$
BEGIN
    PERFORM set_config('app.organization_id', COALESCE(org_id, ''), true);
    PERFORM set_config('app.user_id', COALESCE(user_id, ''), true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to get current organization
CREATE OR REPLACE FUNCTION current_org_id()
RETURNS TEXT AS $$
BEGIN
    RETURN NULLIF(current_setting('app.organization_id', true), '');
END;
$$ LANGUAGE plpgsql STABLE;

-- Helper function to get current user
CREATE OR REPLACE FUNCTION current_app_user_id()
RETURNS TEXT AS $$
BEGIN
    RETURN NULLIF(current_setting('app.user_id', true), '');
END;
$$ LANGUAGE plpgsql STABLE;

-- ==================== ENABLE RLS ON ALL TABLES ====================

-- Core Tables
ALTER TABLE "Organization" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "OTPCode" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Conference" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Submission" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Review" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Payment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Certificate" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EmailTemplate" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "OrganizationEmailSettings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PaymentGatewayConfig" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StorageConfig" ENABLE ROW LEVEL SECURITY;

-- Data Source Tables
ALTER TABLE "ExternalDataSource" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DataSourceSegment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SyncedContact" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SegmentMembership" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SyncJob" ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_batches ENABLE ROW LEVEL SECURITY;

-- Newsletter Tables
ALTER TABLE "NewsletterGroup" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NewsletterCampaign" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NewsletterRecipient" ENABLE ROW LEVEL SECURITY;
ALTER TABLE newsletter_templates ENABLE ROW LEVEL SECURITY;

-- Messaging Tables
ALTER TABLE "MessageConversation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Message" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MessageConversationParticipant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MessageAttachment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MessageRead" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MessageAuditLog" ENABLE ROW LEVEL SECURITY;

-- Monitoring Tables
ALTER TABLE "MonitoringIntegration" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UptimeIncident" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ErrorLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PerformanceMetric" ENABLE ROW LEVEL SECURITY;

-- Custom Domain Tables
ALTER TABLE "CustomDomain" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DomainVerificationLog" ENABLE ROW LEVEL SECURITY;

-- Conference Session Table (if exists)
DO $$ BEGIN
    ALTER TABLE "Session_Conference" ENABLE ROW LEVEL SECURITY;
EXCEPTION WHEN undefined_table THEN NULL; END $$;

-- ==================== CREATE RLS POLICIES ====================

-- Organization: Users can only see their own organization
DROP POLICY IF EXISTS org_isolation ON "Organization";
CREATE POLICY org_isolation ON "Organization"
    FOR ALL USING (id = current_org_id() OR current_org_id() IS NULL);

-- User: Organization-scoped
DROP POLICY IF EXISTS user_org_isolation ON "User";
CREATE POLICY user_org_isolation ON "User"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- Session: Organization-scoped
DROP POLICY IF EXISTS session_org_isolation ON "Session";
CREATE POLICY session_org_isolation ON "Session"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- OTPCode: Organization-scoped (nullable org for signup)
DROP POLICY IF EXISTS otp_org_isolation ON "OTPCode";
CREATE POLICY otp_org_isolation ON "OTPCode"
    FOR ALL USING ("organizationId" = current_org_id() OR "organizationId" IS NULL OR current_org_id() IS NULL);

-- Conference: Organization-scoped
DROP POLICY IF EXISTS conference_org_isolation ON "Conference";
CREATE POLICY conference_org_isolation ON "Conference"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- Submission: Organization-scoped
DROP POLICY IF EXISTS submission_org_isolation ON "Submission";
CREATE POLICY submission_org_isolation ON "Submission"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- Review: Organization-scoped
DROP POLICY IF EXISTS review_org_isolation ON "Review";
CREATE POLICY review_org_isolation ON "Review"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- Payment: Organization-scoped
DROP POLICY IF EXISTS payment_org_isolation ON "Payment";
CREATE POLICY payment_org_isolation ON "Payment"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- Certificate: Organization-scoped
DROP POLICY IF EXISTS certificate_org_isolation ON "Certificate";
CREATE POLICY certificate_org_isolation ON "Certificate"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- EmailTemplate: Organization-scoped
DROP POLICY IF EXISTS email_template_org_isolation ON "EmailTemplate";
CREATE POLICY email_template_org_isolation ON "EmailTemplate"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- OrganizationEmailSettings: Organization-scoped
DROP POLICY IF EXISTS org_email_settings_isolation ON "OrganizationEmailSettings";
CREATE POLICY org_email_settings_isolation ON "OrganizationEmailSettings"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- PaymentGatewayConfig: Organization-scoped
DROP POLICY IF EXISTS payment_gateway_org_isolation ON "PaymentGatewayConfig";
CREATE POLICY payment_gateway_org_isolation ON "PaymentGatewayConfig"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- StorageConfig: Organization-scoped
DROP POLICY IF EXISTS storage_config_org_isolation ON "StorageConfig";
CREATE POLICY storage_config_org_isolation ON "StorageConfig"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- ExternalDataSource: Organization-scoped
DROP POLICY IF EXISTS external_data_source_org_isolation ON "ExternalDataSource";
CREATE POLICY external_data_source_org_isolation ON "ExternalDataSource"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- DataSourceSegment: Organization-scoped
DROP POLICY IF EXISTS data_source_segment_org_isolation ON "DataSourceSegment";
CREATE POLICY data_source_segment_org_isolation ON "DataSourceSegment"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- SyncedContact: Organization-scoped
DROP POLICY IF EXISTS synced_contact_org_isolation ON "SyncedContact";
CREATE POLICY synced_contact_org_isolation ON "SyncedContact"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- SegmentMembership: Organization-scoped
DROP POLICY IF EXISTS segment_membership_org_isolation ON "SegmentMembership";
CREATE POLICY segment_membership_org_isolation ON "SegmentMembership"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- SyncJob: Organization-scoped
DROP POLICY IF EXISTS sync_job_org_isolation ON "SyncJob";
CREATE POLICY sync_job_org_isolation ON "SyncJob"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- sync_batches: Via SyncJob relationship
DROP POLICY IF EXISTS sync_batch_isolation ON sync_batches;
CREATE POLICY sync_batch_isolation ON sync_batches
    FOR ALL USING (
        job_id IN (SELECT id FROM "SyncJob" WHERE "organizationId" = current_org_id())
        OR current_org_id() IS NULL
    );

-- NewsletterGroup: Organization-scoped
DROP POLICY IF EXISTS newsletter_group_org_isolation ON "NewsletterGroup";
CREATE POLICY newsletter_group_org_isolation ON "NewsletterGroup"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- NewsletterCampaign: Organization-scoped
DROP POLICY IF EXISTS newsletter_campaign_org_isolation ON "NewsletterCampaign";
CREATE POLICY newsletter_campaign_org_isolation ON "NewsletterCampaign"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- NewsletterRecipient: Organization-scoped
DROP POLICY IF EXISTS newsletter_recipient_org_isolation ON "NewsletterRecipient";
CREATE POLICY newsletter_recipient_org_isolation ON "NewsletterRecipient"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- newsletter_templates: Organization-scoped
DROP POLICY IF EXISTS newsletter_template_org_isolation ON newsletter_templates;
CREATE POLICY newsletter_template_org_isolation ON newsletter_templates
    FOR ALL USING (organization_id = current_org_id() OR current_org_id() IS NULL);

-- MessageConversation: Organization-scoped
DROP POLICY IF EXISTS message_conversation_org_isolation ON "MessageConversation";
CREATE POLICY message_conversation_org_isolation ON "MessageConversation"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- Message: Organization-scoped
DROP POLICY IF EXISTS message_org_isolation ON "Message";
CREATE POLICY message_org_isolation ON "Message"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- MessageConversationParticipant: Organization-scoped
DROP POLICY IF EXISTS message_participant_org_isolation ON "MessageConversationParticipant";
CREATE POLICY message_participant_org_isolation ON "MessageConversationParticipant"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- MessageAttachment: Organization-scoped
DROP POLICY IF EXISTS message_attachment_org_isolation ON "MessageAttachment";
CREATE POLICY message_attachment_org_isolation ON "MessageAttachment"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- MessageRead: Organization-scoped
DROP POLICY IF EXISTS message_read_org_isolation ON "MessageRead";
CREATE POLICY message_read_org_isolation ON "MessageRead"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- MessageAuditLog: Organization-scoped
DROP POLICY IF EXISTS message_audit_org_isolation ON "MessageAuditLog";
CREATE POLICY message_audit_org_isolation ON "MessageAuditLog"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- MonitoringIntegration: Organization-scoped
DROP POLICY IF EXISTS monitoring_integration_org_isolation ON "MonitoringIntegration";
CREATE POLICY monitoring_integration_org_isolation ON "MonitoringIntegration"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- UptimeIncident: Organization-scoped
DROP POLICY IF EXISTS uptime_incident_org_isolation ON "UptimeIncident";
CREATE POLICY uptime_incident_org_isolation ON "UptimeIncident"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- ErrorLog: Organization-scoped
DROP POLICY IF EXISTS error_log_org_isolation ON "ErrorLog";
CREATE POLICY error_log_org_isolation ON "ErrorLog"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- PerformanceMetric: Organization-scoped
DROP POLICY IF EXISTS performance_metric_org_isolation ON "PerformanceMetric";
CREATE POLICY performance_metric_org_isolation ON "PerformanceMetric"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- CustomDomain: Organization-scoped
DROP POLICY IF EXISTS custom_domain_org_isolation ON "CustomDomain";
CREATE POLICY custom_domain_org_isolation ON "CustomDomain"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- DomainVerificationLog: Organization-scoped
DROP POLICY IF EXISTS domain_verification_log_org_isolation ON "DomainVerificationLog";
CREATE POLICY domain_verification_log_org_isolation ON "DomainVerificationLog"
    FOR ALL USING ("organizationId" = current_org_id() OR current_org_id() IS NULL);

-- Session_Conference: Via Conference relationship (if table exists)
DO $$ BEGIN
    DROP POLICY IF EXISTS session_conference_isolation ON "Session_Conference";
    CREATE POLICY session_conference_isolation ON "Session_Conference"
        FOR ALL USING (
            "conferenceId" IN (SELECT id FROM "Conference" WHERE "organizationId" = current_org_id())
            OR current_org_id() IS NULL
        );
EXCEPTION WHEN undefined_table THEN NULL; END $$;

SELECT 'Row Level Security enabled on all tables!' as status;
