-- Add plan_name column to synced_contacts table
ALTER TABLE synced_contacts
ADD COLUMN IF NOT EXISTS plan_name TEXT DEFAULT NULL;
