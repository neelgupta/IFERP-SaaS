-- Add unsubscribed_at column to synced_contacts table
ALTER TABLE synced_contacts ADD COLUMN IF NOT EXISTS unsubscribed_at TIMESTAMPTZ DEFAULT NULL;

-- Create index for fast filtering during campaign sends
CREATE INDEX IF NOT EXISTS idx_synced_contacts_unsubscribed_at ON synced_contacts(unsubscribed_at) WHERE unsubscribed_at IS NOT NULL;
