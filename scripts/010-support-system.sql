-- Support System Database Schema
-- Creates tables for ticketing, audit logs, KB, alerts, diagnostics

-- Support Tickets
CREATE TABLE IF NOT EXISTS support_tickets (
  id TEXT PRIMARY KEY DEFAULT ('ticket_' || gen_random_uuid()),
  organization_id TEXT NOT NULL,
  organization_name TEXT NOT NULL,
  user_id TEXT NOT NULL,
  user_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('BILLING', 'TECHNICAL', 'FEATURE_REQUEST', 'BUG_REPORT', 'OTHER')),
  priority TEXT NOT NULL CHECK (priority IN ('NORMAL', 'HIGH', 'CRITICAL')),
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')),
  assigned_to TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_tickets_organization ON support_tickets(organization_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON support_tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON support_tickets(priority);

-- Support Ticket Messages
CREATE TABLE IF NOT EXISTS support_ticket_messages (
  id TEXT PRIMARY KEY DEFAULT ('msg_' || gen_random_uuid()),
  ticket_id TEXT NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  user_email TEXT NOT NULL,
  message TEXT NOT NULL,
  is_internal_note BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_messages_ticket ON support_ticket_messages(ticket_id);

-- Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY DEFAULT ('audit_' || gen_random_uuid()),
  organization_id TEXT,
  user_id TEXT,
  user_email TEXT,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  old_values JSONB,
  new_values JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_organization ON audit_logs(organization_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_logs(action);

-- Knowledge Base Categories
CREATE TABLE IF NOT EXISTS kb_categories (
  id TEXT PRIMARY KEY DEFAULT ('cat_' || gen_random_uuid()),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  parent_id TEXT REFERENCES kb_categories(id),
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Knowledge Base Articles
CREATE TABLE IF NOT EXISTS kb_articles (
  id TEXT PRIMARY KEY DEFAULT ('article_' || gen_random_uuid()),
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  content TEXT NOT NULL,
  category_id TEXT REFERENCES kb_categories(id),
  tags TEXT[],
  views INTEGER DEFAULT 0,
  helpful_count INTEGER DEFAULT 0,
  not_helpful_count INTEGER DEFAULT 0,
  is_published BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_articles_category ON kb_articles(category_id);
CREATE INDEX IF NOT EXISTS idx_articles_published ON kb_articles(is_published);

-- Platform Alerts
CREATE TABLE IF NOT EXISTS platform_alerts (
  id TEXT PRIMARY KEY DEFAULT ('alert_' || gen_random_uuid()),
  organization_id TEXT,
  organization_name TEXT,
  alert_type TEXT NOT NULL CHECK (alert_type IN (
    'USAGE_THRESHOLD', 'PAYMENT_FAILED', 'TRIAL_ENDING', 
    'HIGH_ERROR_RATE', 'LOW_ACTIVITY', 'UPSELL_OPPORTUNITY'
  )),
  severity TEXT NOT NULL CHECK (severity IN ('INFO', 'WARNING', 'CRITICAL')),
  message TEXT NOT NULL,
  threshold_value NUMERIC,
  current_value NUMERIC,
  is_resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_alerts_organization ON platform_alerts(organization_id);
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON platform_alerts(severity);
CREATE INDEX IF NOT EXISTS idx_alerts_resolved ON platform_alerts(is_resolved);

-- Organization Health Metrics
CREATE TABLE IF NOT EXISTS org_health_metrics (
  id TEXT PRIMARY KEY DEFAULT ('health_' || gen_random_uuid()),
  organization_id TEXT NOT NULL,
  metric_date DATE NOT NULL DEFAULT CURRENT_DATE,
  performance_score INTEGER CHECK (performance_score >= 0 AND performance_score <= 100),
  reliability_score INTEGER CHECK (reliability_score >= 0 AND reliability_score <= 100),
  engagement_score INTEGER CHECK (engagement_score >= 0 AND engagement_score <= 100),
  support_score INTEGER CHECK (support_score >= 0 AND support_score <= 100),
  overall_health_score INTEGER CHECK (overall_health_score >= 0 AND overall_health_score <= 100),
  error_count INTEGER DEFAULT 0,
  avg_response_time_ms INTEGER,
  active_users INTEGER DEFAULT 0,
  open_tickets INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(organization_id, metric_date)
);

CREATE INDEX IF NOT EXISTS idx_health_organization ON org_health_metrics(organization_id);
CREATE INDEX IF NOT EXISTS idx_health_date ON org_health_metrics(metric_date DESC);

-- Insert default KB categories
INSERT INTO kb_categories (id, name, slug, description, display_order) VALUES
('cat-getting-started', 'Getting Started', 'getting-started', 'Quick start guides and introductions', 1),
('cat-conference', 'Conference Management', 'conference-management', 'Managing conferences and submissions', 2),
('cat-billing', 'Billing & Subscriptions', 'billing', 'Payment, invoices, and plan management', 3),
('cat-modules', 'Modules', 'modules', 'Additional module documentation', 4),
('cat-troubleshooting', 'Troubleshooting', 'troubleshooting', 'Common issues and solutions', 5)
ON CONFLICT (id) DO NOTHING;

-- Insert sample KB articles
INSERT INTO kb_articles (id, title, slug, content, category_id, tags, is_published) VALUES
('article-1', 'Getting Started with Your Conference Platform', 'getting-started-platform', 
 E'# Getting Started\n\nWelcome to the Conference Management System! This guide will help you set up your first conference.\n\n## Step 1: Create Your Conference\n\n1. Navigate to Conferences from your dashboard\n2. Click "Create New Conference"\n3. Fill in the conference details\n\n## Step 2: Configure Submission Settings\n\nSet up how authors will submit their papers...', 
 'cat-getting-started', ARRAY['getting-started', 'setup'], true),
 
('article-2', 'Understanding Your Plan and Pricing', 'understanding-plans', 
 E'# Subscription Plans\n\n## Basic Plan\nPerfect for small conferences with up to 3 conferences per year.\n\n## Professional Plan\nFor growing organizations running multiple conferences.\n\n## Enterprise Plan\nUnlimited scale with premium features.', 
 'cat-billing', ARRAY['plans', 'pricing', 'billing'], true),
 
('article-3', 'How to Invite Reviewers', 'invite-reviewers', 
 E'# Inviting Reviewers\n\nReviewers are essential for the peer review process. Here''s how to invite them:\n\n1. Go to your Conference > Reviewers\n2. Click "Invite Reviewer"\n3. Enter their email address\n4. Set their expertise areas\n\nThe reviewer will receive an email invitation...', 
 'cat-conference', ARRAY['reviewers', 'invitations'], true)
ON CONFLICT (id) DO NOTHING;

SELECT 'Support system tables created successfully' as message;
