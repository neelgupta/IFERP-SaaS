-- Privacy Compliance Updates
-- Adds retention policies, consent tracking, data anonymization

-- Add privacy-related fields to audit_logs
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS ip_hash TEXT;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS anonymized_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS retention_until TIMESTAMP WITH TIME ZONE;

-- Add retention policy to support tickets
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS retention_until TIMESTAMP WITH TIME ZONE;
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP WITH TIME ZONE;

-- Create user consent tracking table
CREATE TABLE IF NOT EXISTS user_privacy_consents (
  id TEXT PRIMARY KEY DEFAULT ('consent_' || gen_random_uuid()),
  user_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  consent_type TEXT NOT NULL CHECK (consent_type IN (
    'BEHAVIORAL_TRACKING',
    'PERFORMANCE_MONITORING', 
    'CHURN_PREDICTION',
    'MARKETING_ANALYTICS'
  )),
  granted BOOLEAN NOT NULL,
  granted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  revoked_at TIMESTAMP WITH TIME ZONE,
  ip_address TEXT,
  UNIQUE(user_id, consent_type)
);

CREATE INDEX IF NOT EXISTS idx_consents_user ON user_privacy_consents(user_id);
CREATE INDEX IF NOT EXISTS idx_consents_org ON user_privacy_consents(organization_id);

-- Create data access log table (audit who accesses personal data)
CREATE TABLE IF NOT EXISTS data_access_logs (
  id TEXT PRIMARY KEY DEFAULT ('access_' || gen_random_uuid()),
  admin_user_id TEXT NOT NULL,
  admin_email TEXT NOT NULL,
  accessed_resource_type TEXT NOT NULL,
  accessed_resource_id TEXT NOT NULL,
  accessed_organization_id TEXT,
  justification TEXT,
  access_level TEXT CHECK (access_level IN ('READ', 'WRITE', 'DELETE')),
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_data_access_admin ON data_access_logs(admin_user_id);
CREATE INDEX IF NOT EXISTS idx_data_access_org ON data_access_logs(accessed_organization_id);
CREATE INDEX IF NOT EXISTS idx_data_access_created ON data_access_logs(created_at DESC);

-- Create sensitive data redaction rules
CREATE TABLE IF NOT EXISTS sensitive_data_patterns (
  id TEXT PRIMARY KEY DEFAULT ('pattern_' || gen_random_uuid()),
  pattern_name TEXT NOT NULL,
  regex_pattern TEXT NOT NULL,
  replacement_text TEXT NOT NULL,
  enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Insert default redaction patterns
INSERT INTO sensitive_data_patterns (pattern_name, regex_pattern, replacement_text) VALUES
('Credit Card', '\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b', '[CARD-REDACTED]'),
('SSN', '\b\d{3}-\d{2}-\d{4}\b', '[SSN-REDACTED]'),
('Email', '\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', '[EMAIL-REDACTED]'),
('Phone', '\b\d{3}[-.]?\d{3}[-.]?\d{4}\b', '[PHONE-REDACTED]'),
('Password Keywords', '\b(password|passwd|pwd)[\s:=]+[^\s]+', 'password: [REDACTED]')
ON CONFLICT DO NOTHING;

-- Update org_health_metrics to aggregate only (no individual user tracking)
ALTER TABLE org_health_metrics ADD COLUMN IF NOT EXISTS consent_obtained BOOLEAN DEFAULT false;
ALTER TABLE org_health_metrics ADD COLUMN IF NOT EXISTS anonymization_level TEXT DEFAULT 'AGGREGATED';

-- Create data retention policy table
CREATE TABLE IF NOT EXISTS data_retention_policies (
  id TEXT PRIMARY KEY DEFAULT ('policy_' || gen_random_uuid()),
  data_type TEXT NOT NULL UNIQUE CHECK (data_type IN (
    'AUDIT_LOGS',
    'SUPPORT_TICKETS',
    'ERROR_LOGS',
    'PERFORMANCE_METRICS',
    'ALERT_HISTORY',
    'KB_ANALYTICS'
  )),
  retention_days INTEGER NOT NULL,
  auto_delete BOOLEAN DEFAULT true,
  requires_user_consent BOOLEAN DEFAULT false,
  description TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Insert retention policies (GDPR-compliant)
INSERT INTO data_retention_policies (data_type, retention_days, auto_delete, requires_user_consent, description) VALUES
('AUDIT_LOGS', 365, true, false, 'Security and compliance logs - 12 months retention'),
('SUPPORT_TICKETS', 730, true, false, 'Closed support tickets - 24 months retention'),
('ERROR_LOGS', 90, true, false, 'System error logs - 90 days retention'),
('PERFORMANCE_METRICS', 365, true, true, 'Organization performance tracking - requires consent'),
('ALERT_HISTORY', 180, true, false, 'Historical alerts - 6 months retention'),
('KB_ANALYTICS', 365, false, false, 'Article view analytics - 12 months aggregated')
ON CONFLICT (data_type) DO UPDATE SET
  retention_days = EXCLUDED.retention_days,
  updated_at = CURRENT_TIMESTAMP;

-- Function to anonymize IP addresses
CREATE OR REPLACE FUNCTION anonymize_ip_address(ip TEXT) RETURNS TEXT AS $$
BEGIN
  -- Hash the IP address for anonymization
  RETURN encode(digest(ip || 'salt_12345', 'sha256'), 'hex');
END;
$$ LANGUAGE plpgsql;

-- Function to apply retention policies (called by cron job)
CREATE OR REPLACE FUNCTION apply_retention_policies() RETURNS void AS $$
DECLARE
  policy RECORD;
BEGIN
  -- Apply audit log retention
  SELECT retention_days INTO policy FROM data_retention_policies WHERE data_type = 'AUDIT_LOGS';
  UPDATE audit_logs 
  SET retention_until = created_at + (policy.retention_days || ' days')::INTERVAL
  WHERE retention_until IS NULL;
  
  -- Delete expired audit logs
  DELETE FROM audit_logs WHERE retention_until < CURRENT_TIMESTAMP;
  
  -- Anonymize IP addresses older than 30 days
  UPDATE audit_logs 
  SET ip_hash = anonymize_ip_address(ip_address),
      ip_address = NULL,
      user_agent = NULL,
      anonymized_at = CURRENT_TIMESTAMP
  WHERE created_at < CURRENT_TIMESTAMP - INTERVAL '30 days'
    AND ip_address IS NOT NULL;
    
  -- Apply support ticket retention
  SELECT retention_days INTO policy FROM data_retention_policies WHERE data_type = 'SUPPORT_TICKETS';
  UPDATE support_tickets
  SET retention_until = resolved_at + (policy.retention_days || ' days')::INTERVAL
  WHERE status = 'CLOSED' 
    AND resolved_at IS NOT NULL 
    AND retention_until IS NULL;
    
  -- Archive expired tickets
  UPDATE support_tickets 
  SET archived_at = CURRENT_TIMESTAMP
  WHERE retention_until < CURRENT_TIMESTAMP AND archived_at IS NULL;
END;
$$ LANGUAGE plpgsql;

-- Create organization data export view (GDPR Article 20 - Data Portability)
CREATE OR REPLACE VIEW org_data_export AS
SELECT 
  o.id as organization_id,
  o.name as organization_name,
  json_build_object(
    'audit_logs', (
      SELECT json_agg(json_build_object(
        'action', action,
        'resource_type', resource_type,
        'timestamp', created_at
      ))
      FROM audit_logs 
      WHERE organization_id = o.id
    ),
    'support_tickets', (
      SELECT json_agg(json_build_object(
        'subject', subject,
        'category', category,
        'status', status,
        'created', created_at
      ))
      FROM support_tickets 
      WHERE organization_id = o.id
    ),
    'health_metrics', (
      SELECT json_agg(json_build_object(
        'date', metric_date,
        'health_score', overall_health_score
      ))
      FROM org_health_metrics 
      WHERE organization_id = o.id
    )
  ) as exported_data
FROM organizations o;

SELECT 'Privacy compliance tables created successfully' as message;
