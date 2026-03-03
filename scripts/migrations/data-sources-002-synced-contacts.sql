-- Synced Contacts table - unified contact storage from all external sources
CREATE TABLE IF NOT EXISTS synced_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  source_id UUID REFERENCES external_data_sources(id) ON DELETE SET NULL,
  source_type VARCHAR(50) NOT NULL, -- MANUAL, CONFERENCE, REST_API, DATABASE, CSV, WEBHOOK
  external_id VARCHAR(255), -- ID from external system
  
  -- Core contact fields
  email VARCHAR(255) NOT NULL,
  name VARCHAR(255),
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  phone VARCHAR(50),
  company VARCHAR(255),
  job_title VARCHAR(255),
  department VARCHAR(255),
  
  -- Address fields
  address_line1 VARCHAR(255),
  address_line2 VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(100),
  country VARCHAR(100),
  postal_code VARCHAR(20),
  
  -- Custom fields (for mapped fields from external sources)
  custom_fields JSONB DEFAULT '{}',
  
  -- Metadata
  tags TEXT[] DEFAULT '{}',
  status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'UNSUBSCRIBED', 'BOUNCED')),
  subscribed_at TIMESTAMP WITH TIME ZONE,
  unsubscribed_at TIMESTAMP WITH TIME ZONE,
  last_activity_at TIMESTAMP WITH TIME ZONE,
  
  -- Sync tracking
  synced_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  sync_hash VARCHAR(64), -- Hash of contact data for change detection
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Unique constraint per organization and email
  UNIQUE(organization_id, email)
);

-- Newsletter recipient tracking - which contacts received which campaigns
CREATE TABLE IF NOT EXISTS newsletter_recipients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL, -- Reference to newsletter campaign
  contact_id UUID NOT NULL REFERENCES synced_contacts(id) ON DELETE CASCADE,
  segment_id UUID REFERENCES data_source_segments(id) ON DELETE SET NULL,
  group_id UUID REFERENCES newsletter_groups(id) ON DELETE SET NULL,
  
  -- Delivery tracking
  email VARCHAR(255) NOT NULL,
  status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SENT', 'DELIVERED', 'OPENED', 'CLICKED', 'BOUNCED', 'FAILED', 'UNSUBSCRIBED')),
  
  -- Event timestamps
  sent_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  opened_at TIMESTAMP WITH TIME ZONE,
  clicked_at TIMESTAMP WITH TIME ZONE,
  bounced_at TIMESTAMP WITH TIME ZONE,
  unsubscribed_at TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  open_count INTEGER DEFAULT 0,
  click_count INTEGER DEFAULT 0,
  bounce_type VARCHAR(20), -- hard, soft
  bounce_reason TEXT,
  user_agent TEXT,
  ip_address VARCHAR(45),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(campaign_id, contact_id)
);

-- Segment membership cache - pre-computed segment memberships
CREATE TABLE IF NOT EXISTS segment_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  segment_id UUID NOT NULL REFERENCES data_source_segments(id) ON DELETE CASCADE,
  contact_id UUID NOT NULL REFERENCES synced_contacts(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  computed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(segment_id, contact_id)
);

-- Webhook events log - incoming webhook events from external systems
CREATE TABLE IF NOT EXISTS webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  source_id UUID REFERENCES external_data_sources(id) ON DELETE SET NULL,
  
  -- Event details
  event_type VARCHAR(50) NOT NULL, -- contact.created, contact.updated, contact.deleted, campaign.sent, etc.
  payload JSONB NOT NULL,
  headers JSONB,
  
  -- Processing status
  status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSING', 'PROCESSED', 'FAILED')),
  processed_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sync jobs queue - for background sync processing
CREATE TABLE IF NOT EXISTS sync_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  source_id UUID NOT NULL REFERENCES external_data_sources(id) ON DELETE CASCADE,
  
  -- Job details
  job_type VARCHAR(20) NOT NULL CHECK (job_type IN ('FULL_SYNC', 'INCREMENTAL', 'SEGMENT_REFRESH')),
  status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED')),
  
  -- Progress tracking
  total_records INTEGER DEFAULT 0,
  processed_records INTEGER DEFAULT 0,
  failed_records INTEGER DEFAULT 0,
  
  -- Timing
  scheduled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  
  -- Error handling
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add segment_ids to newsletter campaigns if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'newsletter_campaigns' AND column_name = 'segment_ids'
  ) THEN
    ALTER TABLE newsletter_campaigns ADD COLUMN segment_ids UUID[] DEFAULT '{}';
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'newsletter_campaigns' AND column_name = 'total_recipients'
  ) THEN
    ALTER TABLE newsletter_campaigns ADD COLUMN total_recipients INTEGER DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'newsletter_campaigns' AND column_name = 'delivered_count'
  ) THEN
    ALTER TABLE newsletter_campaigns ADD COLUMN delivered_count INTEGER DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'newsletter_campaigns' AND column_name = 'opened_count'
  ) THEN
    ALTER TABLE newsletter_campaigns ADD COLUMN opened_count INTEGER DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'newsletter_campaigns' AND column_name = 'clicked_count'
  ) THEN
    ALTER TABLE newsletter_campaigns ADD COLUMN clicked_count INTEGER DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'newsletter_campaigns' AND column_name = 'bounced_count'
  ) THEN
    ALTER TABLE newsletter_campaigns ADD COLUMN bounced_count INTEGER DEFAULT 0;
  END IF;
END $$;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_synced_contacts_org ON synced_contacts(organization_id);
CREATE INDEX IF NOT EXISTS idx_synced_contacts_email ON synced_contacts(email);
CREATE INDEX IF NOT EXISTS idx_synced_contacts_source ON synced_contacts(source_id);
CREATE INDEX IF NOT EXISTS idx_synced_contacts_status ON synced_contacts(status);
CREATE INDEX IF NOT EXISTS idx_synced_contacts_country ON synced_contacts(country);
CREATE INDEX IF NOT EXISTS idx_synced_contacts_tags ON synced_contacts USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_synced_contacts_custom ON synced_contacts USING GIN(custom_fields);

CREATE INDEX IF NOT EXISTS idx_newsletter_recipients_campaign ON newsletter_recipients(campaign_id);
CREATE INDEX IF NOT EXISTS idx_newsletter_recipients_contact ON newsletter_recipients(contact_id);
CREATE INDEX IF NOT EXISTS idx_newsletter_recipients_status ON newsletter_recipients(status);

CREATE INDEX IF NOT EXISTS idx_segment_memberships_segment ON segment_memberships(segment_id);
CREATE INDEX IF NOT EXISTS idx_segment_memberships_contact ON segment_memberships(contact_id);

CREATE INDEX IF NOT EXISTS idx_webhook_events_org ON webhook_events(organization_id);
CREATE INDEX IF NOT EXISTS idx_webhook_events_status ON webhook_events(status);
CREATE INDEX IF NOT EXISTS idx_webhook_events_created ON webhook_events(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sync_jobs_org ON sync_jobs(organization_id);
CREATE INDEX IF NOT EXISTS idx_sync_jobs_status ON sync_jobs(status);
CREATE INDEX IF NOT EXISTS idx_sync_jobs_scheduled ON sync_jobs(scheduled_at);
