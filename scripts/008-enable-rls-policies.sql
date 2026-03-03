-- Enable Row Level Security (RLS) on all tables
-- This script adds RLS policies to protect multi-tenant data

-- =====================================================
-- STEP 1: Enable RLS on all tables
-- =====================================================

ALTER TABLE "MessagingAttachment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MessagingAuditLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MessagingMessage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MessagingSettings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MessagingThread" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PlatformConfig" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SalesTeamMember" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "kb_articles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "kb_categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_campaign_groups" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_campaign_stats" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_campaigns" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_geo_stats" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_groups" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_link_stats" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_settings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_templates" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "org_health_metrics" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "permission_definitions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "platform_alerts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "support_ticket_messages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "support_tickets" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "team_permissions" ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- STEP 2: Create RLS Policies for Organization-scoped tables
-- =====================================================

-- MessagingSettings - scoped by organizationId
CREATE POLICY "MessagingSettings_org_isolation" ON "MessagingSettings"
  FOR ALL USING ("organizationId" = current_setting('app.organization_id', true)::text);

-- MessagingThread - scoped by organizationId
CREATE POLICY "MessagingThread_org_isolation" ON "MessagingThread"
  FOR ALL USING ("organizationId" = current_setting('app.organization_id', true)::text);

-- MessagingAuditLog - scoped by organizationId
CREATE POLICY "MessagingAuditLog_org_isolation" ON "MessagingAuditLog"
  FOR ALL USING ("organizationId" = current_setting('app.organization_id', true)::text);

-- SalesTeamMember - scoped by organizationId
CREATE POLICY "SalesTeamMember_org_isolation" ON "SalesTeamMember"
  FOR ALL USING ("organizationId" = current_setting('app.organization_id', true)::text);

-- audit_logs - scoped by organization_id
CREATE POLICY "audit_logs_org_isolation" ON "audit_logs"
  FOR ALL USING ("organization_id" = current_setting('app.organization_id', true)::text);

-- newsletter_campaigns - scoped by organization_id
CREATE POLICY "newsletter_campaigns_org_isolation" ON "newsletter_campaigns"
  FOR ALL USING ("organization_id"::text = current_setting('app.organization_id', true)::text);

-- newsletter_events - scoped by organization_id
CREATE POLICY "newsletter_events_org_isolation" ON "newsletter_events"
  FOR ALL USING ("organization_id"::text = current_setting('app.organization_id', true)::text);

-- newsletter_groups - scoped by organization_id
CREATE POLICY "newsletter_groups_org_isolation" ON "newsletter_groups"
  FOR ALL USING ("organization_id"::text = current_setting('app.organization_id', true)::text);

-- newsletter_settings - scoped by organization_id
CREATE POLICY "newsletter_settings_org_isolation" ON "newsletter_settings"
  FOR ALL USING ("organization_id"::text = current_setting('app.organization_id', true)::text);

-- newsletter_templates - scoped by organization_id
CREATE POLICY "newsletter_templates_org_isolation" ON "newsletter_templates"
  FOR ALL USING ("organization_id"::text = current_setting('app.organization_id', true)::text);

-- org_health_metrics - scoped by organization_id
CREATE POLICY "org_health_metrics_org_isolation" ON "org_health_metrics"
  FOR ALL USING ("organization_id" = current_setting('app.organization_id', true)::text);

-- platform_alerts - scoped by organization_id
CREATE POLICY "platform_alerts_org_isolation" ON "platform_alerts"
  FOR ALL USING ("organization_id" = current_setting('app.organization_id', true)::text);

-- support_tickets - scoped by organization_id
CREATE POLICY "support_tickets_org_isolation" ON "support_tickets"
  FOR ALL USING ("organization_id" = current_setting('app.organization_id', true)::text);

-- team_permissions - scoped by organization_id
CREATE POLICY "team_permissions_org_isolation" ON "team_permissions"
  FOR ALL USING ("organization_id"::text = current_setting('app.organization_id', true)::text);

-- =====================================================
-- STEP 3: Create RLS Policies for related tables (via JOIN)
-- =====================================================

-- MessagingMessage - related to MessagingThread
CREATE POLICY "MessagingMessage_thread_isolation" ON "MessagingMessage"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "MessagingThread" t 
      WHERE t.id = "MessagingMessage"."threadId" 
      AND t."organizationId" = current_setting('app.organization_id', true)::text
    )
  );

-- MessagingAttachment - related to MessagingMessage
CREATE POLICY "MessagingAttachment_thread_isolation" ON "MessagingAttachment"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "MessagingMessage" m
      JOIN "MessagingThread" t ON t.id = m."threadId"
      WHERE m.id = "MessagingAttachment"."messageId"
      AND t."organizationId" = current_setting('app.organization_id', true)::text
    )
  );

-- newsletter_campaign_groups - related to newsletter_campaigns
CREATE POLICY "newsletter_campaign_groups_org_isolation" ON "newsletter_campaign_groups"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "newsletter_campaigns" c
      WHERE c.id = "newsletter_campaign_groups"."campaign_id"
      AND c."organization_id"::text = current_setting('app.organization_id', true)::text
    )
  );

-- newsletter_campaign_stats - related to newsletter_campaigns
CREATE POLICY "newsletter_campaign_stats_org_isolation" ON "newsletter_campaign_stats"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "newsletter_campaigns" c
      WHERE c.id = "newsletter_campaign_stats"."campaign_id"
      AND c."organization_id"::text = current_setting('app.organization_id', true)::text
    )
  );

-- newsletter_geo_stats - related to newsletter_campaigns
CREATE POLICY "newsletter_geo_stats_org_isolation" ON "newsletter_geo_stats"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "newsletter_campaigns" c
      WHERE c.id = "newsletter_geo_stats"."campaign_id"
      AND c."organization_id"::text = current_setting('app.organization_id', true)::text
    )
  );

-- newsletter_link_stats - related to newsletter_campaigns
CREATE POLICY "newsletter_link_stats_org_isolation" ON "newsletter_link_stats"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "newsletter_campaigns" c
      WHERE c.id = "newsletter_link_stats"."campaign_id"
      AND c."organization_id"::text = current_setting('app.organization_id', true)::text
    )
  );

-- support_ticket_messages - related to support_tickets
CREATE POLICY "support_ticket_messages_org_isolation" ON "support_ticket_messages"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "support_tickets" t
      WHERE t.id = "support_ticket_messages"."ticket_id"
      AND t."organization_id" = current_setting('app.organization_id', true)::text
    )
  );

-- =====================================================
-- STEP 4: Public/Global tables (read-only for all)
-- =====================================================

-- kb_articles - public read access
CREATE POLICY "kb_articles_public_read" ON "kb_articles"
  FOR SELECT USING (true);

CREATE POLICY "kb_articles_admin_write" ON "kb_articles"
  FOR ALL USING (current_setting('app.user_role', true) IN ('ADMIN', 'SUPERADMIN'));

-- kb_categories - public read access
CREATE POLICY "kb_categories_public_read" ON "kb_categories"
  FOR SELECT USING (true);

CREATE POLICY "kb_categories_admin_write" ON "kb_categories"
  FOR ALL USING (current_setting('app.user_role', true) IN ('ADMIN', 'SUPERADMIN'));

-- PlatformConfig - superadmin only
CREATE POLICY "PlatformConfig_superadmin_only" ON "PlatformConfig"
  FOR ALL USING (current_setting('app.user_role', true) = 'SUPERADMIN');

-- permission_definitions - read by all, write by admin
CREATE POLICY "permission_definitions_public_read" ON "permission_definitions"
  FOR SELECT USING (true);

CREATE POLICY "permission_definitions_admin_write" ON "permission_definitions"
  FOR ALL USING (current_setting('app.user_role', true) IN ('ADMIN', 'SUPERADMIN'));

-- =====================================================
-- STEP 5: Create helper function for setting context
-- =====================================================

CREATE OR REPLACE FUNCTION set_tenant_context(org_id text, user_role text DEFAULT 'AUTHOR')
RETURNS void AS $$
BEGIN
  PERFORM set_config('app.organization_id', org_id, true);
  PERFORM set_config('app.user_role', user_role, true);
END;
$$ LANGUAGE plpgsql;

-- Grant execute to public (will be called from application)
GRANT EXECUTE ON FUNCTION set_tenant_context(text, text) TO PUBLIC;
