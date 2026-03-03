-- =====================================================
-- SECURITY MIGRATION: Enable Row Level Security (RLS)
-- Run this script to enable RLS on all tables
-- =====================================================

-- Enable RLS on all tables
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
-- RLS POLICIES FOR ORGANIZATION-SCOPED TABLES
-- =====================================================

-- MessagingSettings: Users can only access their organization's settings
CREATE POLICY "org_isolation_MessagingSettings" ON "MessagingSettings"
  FOR ALL USING ("organizationId" = current_setting('app.current_org_id', true));

-- MessagingThread: Users can only access their organization's threads  
CREATE POLICY "org_isolation_MessagingThread" ON "MessagingThread"
  FOR ALL USING ("organizationId" = current_setting('app.current_org_id', true));

-- MessagingMessage: Access through thread relationship
CREATE POLICY "org_isolation_MessagingMessage" ON "MessagingMessage"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "MessagingThread" t 
      WHERE t.id = "MessagingMessage"."threadId" 
      AND t."organizationId" = current_setting('app.current_org_id', true)
    )
  );

-- MessagingAttachment: Access through message relationship
CREATE POLICY "org_isolation_MessagingAttachment" ON "MessagingAttachment"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "MessagingMessage" m
      JOIN "MessagingThread" t ON t.id = m."threadId"
      WHERE m.id = "MessagingAttachment"."messageId"
      AND t."organizationId" = current_setting('app.current_org_id', true)
    )
  );

-- MessagingAuditLog: Users can only see their organization's audit logs
CREATE POLICY "org_isolation_MessagingAuditLog" ON "MessagingAuditLog"
  FOR ALL USING ("organizationId" = current_setting('app.current_org_id', true));

-- SalesTeamMember: Organization isolation
CREATE POLICY "org_isolation_SalesTeamMember" ON "SalesTeamMember"
  FOR ALL USING ("organizationId" = current_setting('app.current_org_id', true));

-- audit_logs: Organization isolation
CREATE POLICY "org_isolation_audit_logs" ON "audit_logs"
  FOR ALL USING ("organization_id" = current_setting('app.current_org_id', true));

-- newsletter_campaigns: Organization isolation
CREATE POLICY "org_isolation_newsletter_campaigns" ON "newsletter_campaigns"
  FOR ALL USING ("organization_id"::text = current_setting('app.current_org_id', true));

-- newsletter_campaign_groups: Access through campaign relationship
CREATE POLICY "org_isolation_newsletter_campaign_groups" ON "newsletter_campaign_groups"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "newsletter_campaigns" c 
      WHERE c.id = "newsletter_campaign_groups"."campaign_id"
      AND c."organization_id"::text = current_setting('app.current_org_id', true)
    )
  );

-- newsletter_campaign_stats: Access through campaign relationship
CREATE POLICY "org_isolation_newsletter_campaign_stats" ON "newsletter_campaign_stats"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "newsletter_campaigns" c 
      WHERE c.id = "newsletter_campaign_stats"."campaign_id"
      AND c."organization_id"::text = current_setting('app.current_org_id', true)
    )
  );

-- newsletter_events: Organization isolation
CREATE POLICY "org_isolation_newsletter_events" ON "newsletter_events"
  FOR ALL USING ("organization_id"::text = current_setting('app.current_org_id', true));

-- newsletter_geo_stats: Access through campaign relationship
CREATE POLICY "org_isolation_newsletter_geo_stats" ON "newsletter_geo_stats"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "newsletter_campaigns" c 
      WHERE c.id = "newsletter_geo_stats"."campaign_id"
      AND c."organization_id"::text = current_setting('app.current_org_id', true)
    )
  );

-- newsletter_groups: Organization isolation
CREATE POLICY "org_isolation_newsletter_groups" ON "newsletter_groups"
  FOR ALL USING ("organization_id"::text = current_setting('app.current_org_id', true));

-- newsletter_link_stats: Access through campaign relationship
CREATE POLICY "org_isolation_newsletter_link_stats" ON "newsletter_link_stats"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "newsletter_campaigns" c 
      WHERE c.id = "newsletter_link_stats"."campaign_id"
      AND c."organization_id"::text = current_setting('app.current_org_id', true)
    )
  );

-- newsletter_settings: Organization isolation
CREATE POLICY "org_isolation_newsletter_settings" ON "newsletter_settings"
  FOR ALL USING ("organization_id"::text = current_setting('app.current_org_id', true));

-- newsletter_templates: Organization isolation
CREATE POLICY "org_isolation_newsletter_templates" ON "newsletter_templates"
  FOR ALL USING ("organization_id"::text = current_setting('app.current_org_id', true));

-- org_health_metrics: Organization isolation
CREATE POLICY "org_isolation_org_health_metrics" ON "org_health_metrics"
  FOR ALL USING ("organization_id" = current_setting('app.current_org_id', true));

-- platform_alerts: Organization isolation
CREATE POLICY "org_isolation_platform_alerts" ON "platform_alerts"
  FOR ALL USING ("organization_id" = current_setting('app.current_org_id', true));

-- support_tickets: Organization isolation
CREATE POLICY "org_isolation_support_tickets" ON "support_tickets"
  FOR ALL USING ("organization_id" = current_setting('app.current_org_id', true));

-- support_ticket_messages: Access through ticket relationship  
CREATE POLICY "org_isolation_support_ticket_messages" ON "support_ticket_messages"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "support_tickets" t 
      WHERE t.id = "support_ticket_messages"."ticket_id"
      AND t."organization_id" = current_setting('app.current_org_id', true)
    )
  );

-- team_permissions: Organization isolation
CREATE POLICY "org_isolation_team_permissions" ON "team_permissions"
  FOR ALL USING ("organization_id"::text = current_setting('app.current_org_id', true));

-- =====================================================
-- RLS POLICIES FOR PUBLIC/GLOBAL TABLES
-- =====================================================

-- kb_articles: Public read access for published articles
CREATE POLICY "public_read_kb_articles" ON "kb_articles"
  FOR SELECT USING ("is_published" = true);

-- kb_articles: Admin can manage all
CREATE POLICY "admin_all_kb_articles" ON "kb_articles"
  FOR ALL USING (current_setting('app.current_user_role', true) IN ('ADMIN', 'SUPERADMIN'));

-- kb_categories: Public read access
CREATE POLICY "public_read_kb_categories" ON "kb_categories"
  FOR SELECT USING (true);

-- kb_categories: Admin can manage
CREATE POLICY "admin_all_kb_categories" ON "kb_categories"
  FOR ALL USING (current_setting('app.current_user_role', true) IN ('ADMIN', 'SUPERADMIN'));

-- permission_definitions: Public read access for active permissions
CREATE POLICY "public_read_permission_definitions" ON "permission_definitions"
  FOR SELECT USING ("is_active" = true);

-- permission_definitions: Admin can manage
CREATE POLICY "admin_all_permission_definitions" ON "permission_definitions"
  FOR ALL USING (current_setting('app.current_user_role', true) = 'SUPERADMIN');

-- PlatformConfig: SuperAdmin only
CREATE POLICY "superadmin_only_PlatformConfig" ON "PlatformConfig"
  FOR ALL USING (current_setting('app.current_user_role', true) = 'SUPERADMIN');

-- =====================================================
-- Create helper function to set RLS context
-- =====================================================

CREATE OR REPLACE FUNCTION set_rls_context(org_id TEXT, user_role TEXT DEFAULT NULL)
RETURNS VOID AS $$
BEGIN
  PERFORM set_config('app.current_org_id', org_id, true);
  IF user_role IS NOT NULL THEN
    PERFORM set_config('app.current_user_role', user_role, true);
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute to public (app will call this with proper auth)
GRANT EXECUTE ON FUNCTION set_rls_context(TEXT, TEXT) TO PUBLIC;
