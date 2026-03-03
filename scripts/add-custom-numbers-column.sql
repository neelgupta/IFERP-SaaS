-- Add customNumbers JSONB column to WhatsAppBroadcast table
-- Stores array of {name, phone} objects for custom broadcast recipients
ALTER TABLE "WhatsAppBroadcast" ADD COLUMN IF NOT EXISTS "customNumbers" JSONB;
