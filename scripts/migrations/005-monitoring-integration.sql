-- Create monitoring integrations table
CREATE TABLE IF NOT EXISTS monitoring_integrations (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL UNIQUE,
  better_stack_api_key TEXT, -- Will be encrypted at application level
  sentry_dsn TEXT, -- Will be encrypted at application level
  status VARCHAR(50) DEFAULT 'not_configured', -- not_configured, active, error
  last_sync_at TIMESTAMP,
  last_error TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  INDEX idx_org_id (organization_id),
  INDEX idx_status (status)
);

-- Create uptime incidents table
CREATE TABLE IF NOT EXISTS uptime_incidents (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  monitor_name VARCHAR(255) NOT NULL,
  monitor_type VARCHAR(50), -- api, browser, dns
  status VARCHAR(50), -- up, down, degraded
  started_at TIMESTAMP NOT NULL,
  resolved_at TIMESTAMP,
  duration_minutes INT,
  error_message TEXT,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  INDEX idx_org_id (organization_id),
  INDEX idx_status (status),
  INDEX idx_started_at (started_at)
);

-- Create error logs table
CREATE TABLE IF NOT EXISTS error_logs (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  sentry_event_id VARCHAR(255),
  error_title VARCHAR(255) NOT NULL,
  error_message TEXT,
  stack_trace TEXT,
  error_type VARCHAR(100),
  affected_users INT DEFAULT 1,
  first_seen TIMESTAMP NOT NULL,
  last_seen TIMESTAMP NOT NULL,
  status VARCHAR(50) DEFAULT 'new', -- new, acknowledged, resolved, ignored
  frequency INT DEFAULT 1,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  INDEX idx_org_id (organization_id),
  INDEX idx_status (status),
  INDEX idx_first_seen (first_seen),
  INDEX idx_sentry_event_id (sentry_event_id)
);

-- Create performance metrics table
CREATE TABLE IF NOT EXISTS performance_metrics (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  metric_name VARCHAR(255) NOT NULL,
  metric_type VARCHAR(50), -- response_time, cpu, memory, error_rate
  value DECIMAL(10, 2) NOT NULL,
  unit VARCHAR(50), -- ms, %, count, etc
  recorded_at TIMESTAMP NOT NULL,
  tags JSON, -- Additional metadata
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  INDEX idx_org_id_metric (organization_id, metric_name),
  INDEX idx_recorded_at (recorded_at)
);

-- Create alert configurations table
CREATE TABLE IF NOT EXISTS alert_configurations (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  alert_type VARCHAR(50), -- uptime, error, performance
  condition VARCHAR(255), -- e.g., "response_time > 5000"
  threshold DECIMAL(10, 2),
  enabled BOOLEAN DEFAULT true,
  slack_webhook_url TEXT, -- Will be encrypted
  email_recipients TEXT, -- JSON array
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  INDEX idx_org_id (organization_id),
  INDEX idx_enabled (enabled)
);

-- Create incident timeline table (for Phase 2)
CREATE TABLE IF NOT EXISTS incident_timeline (
  id TEXT PRIMARY KEY,
  incident_id TEXT NOT NULL,
  event_type VARCHAR(100), -- started, degraded, resolved, commented
  event_message TEXT,
  event_data JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_incident_id (incident_id),
  INDEX idx_created_at (created_at)
);
