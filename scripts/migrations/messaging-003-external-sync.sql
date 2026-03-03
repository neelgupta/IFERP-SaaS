-- External Data Sources table
CREATE TABLE IF NOT EXISTS external_data_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  source_type VARCHAR(50) NOT NULL CHECK (source_type IN ('REST_API', 'DATABASE', 'CSV', 'WEBHOOK')),
  connection_config JSONB NOT NULL DEFAULT '{}',
  field_mappings JSONB NOT NULL DEFAULT '{}',
  sync_interval VARCHAR(20) NOT NULL DEFAULT '1h' CHECK (sync_interval IN ('5m', '15m', '30m', '1h', '6h', '12h', '24h')),
  last_sync_at TIMESTAMP WITH TIME ZONE,
  next_sync_at TIMESTAMP WITH TIME ZONE,
  status VARCHAR(20) NOT NULL DEFAULT 'INACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'ERROR', 'SYNCING')),
  error_message TEXT,
  records_synced INTEGER DEFAULT 0,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- External Sync Logs table
CREATE TABLE IF NOT EXISTS external_sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID NOT NULL REFERENCES external_data_sources(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL CHECK (status IN ('SUCCESS', 'PARTIAL', 'FAILED')),
  records_added INTEGER DEFAULT 0,
  records_updated INTEGER DEFAULT 0,
  records_skipped INTEGER DEFAULT 0,
  records_failed INTEGER DEFAULT 0,
  error_details JSONB,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE,
  duration_ms INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Synced Authors table (for storing imported author data)
CREATE TABLE IF NOT EXISTS synced_authors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  source_id UUID REFERENCES external_data_sources(id) ON DELETE SET NULL,
  external_id VARCHAR(255) NOT NULL,
  paper_id VARCHAR(100),
  paper_title TEXT,
  author_name VARCHAR(255),
  author_email VARCHAR(255),
  author_phone VARCHAR(50),
  author_affiliation TEXT,
  submission_date DATE,
  status VARCHAR(50),
  metadata JSONB DEFAULT '{}',
  synced_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(organization_id, external_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_external_data_sources_org ON external_data_sources(organization_id);
CREATE INDEX IF NOT EXISTS idx_external_data_sources_status ON external_data_sources(status);
CREATE INDEX IF NOT EXISTS idx_external_sync_logs_source ON external_sync_logs(source_id);
CREATE INDEX IF NOT EXISTS idx_external_sync_logs_created ON external_sync_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_synced_authors_org ON synced_authors(organization_id);
CREATE INDEX IF NOT EXISTS idx_synced_authors_paper ON synced_authors(paper_id);
CREATE INDEX IF NOT EXISTS idx_synced_authors_external ON synced_authors(external_id);
