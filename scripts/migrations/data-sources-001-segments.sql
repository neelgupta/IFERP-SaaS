-- Data Source Segments table for unified segmentation
CREATE TABLE IF NOT EXISTS data_source_segments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID NOT NULL REFERENCES external_data_sources(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  conditions JSONB NOT NULL DEFAULT '[]',
  target_group_id UUID REFERENCES newsletter_groups(id) ON DELETE SET NULL,
  auto_sync BOOLEAN DEFAULT false,
  contact_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add segments field mapping to external_data_sources if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'external_data_sources' AND column_name = 'segments_config'
  ) THEN
    ALTER TABLE external_data_sources ADD COLUMN segments_config JSONB DEFAULT '[]';
  END IF;
END $$;

-- Internal data sources (Conference Attendees, Manual Entry)
-- These are built-in sources available to all organizations
INSERT INTO external_data_sources (
  id, 
  organization_id, 
  name, 
  source_type, 
  connection_config, 
  status,
  sync_interval
) 
SELECT 
  gen_random_uuid(),
  o.id,
  'Manual Entry',
  'INTERNAL',
  '{"type": "manual", "description": "Manually entered contacts"}'::jsonb,
  'ACTIVE',
  '24h'
FROM organizations o
WHERE NOT EXISTS (
  SELECT 1 FROM external_data_sources eds 
  WHERE eds.organization_id = o.id 
  AND eds.name = 'Manual Entry'
)
ON CONFLICT DO NOTHING;

INSERT INTO external_data_sources (
  id, 
  organization_id, 
  name, 
  source_type, 
  connection_config, 
  status,
  sync_interval
) 
SELECT 
  gen_random_uuid(),
  o.id,
  'Conference Attendees',
  'INTERNAL',
  '{"type": "conference", "description": "Contacts from conference registrations"}'::jsonb,
  'ACTIVE',
  '1h'
FROM organizations o
WHERE NOT EXISTS (
  SELECT 1 FROM external_data_sources eds 
  WHERE eds.organization_id = o.id 
  AND eds.name = 'Conference Attendees'
)
ON CONFLICT DO NOTHING;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_data_source_segments_source ON data_source_segments(source_id);
CREATE INDEX IF NOT EXISTS idx_data_source_segments_org ON data_source_segments(organization_id);
CREATE INDEX IF NOT EXISTS idx_data_source_segments_active ON data_source_segments(is_active);
CREATE INDEX IF NOT EXISTS idx_external_data_sources_type ON external_data_sources(source_type);
