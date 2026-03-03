-- Add new columns to WhatsAppTemplate for full MSG91 API support
-- Migration: Add header, footer, buttons, TTL, and sample values

-- Add header fields
ALTER TABLE "WhatsAppTemplate" 
ADD COLUMN IF NOT EXISTS "headerType" text DEFAULT 'none',
ADD COLUMN IF NOT EXISTS "headerContent" text,
ADD COLUMN IF NOT EXISTS "headerMediaUrl" text;

-- Add footer field
ALTER TABLE "WhatsAppTemplate" 
ADD COLUMN IF NOT EXISTS "footerText" text;

-- Add buttons as JSONB array
ALTER TABLE "WhatsAppTemplate" 
ADD COLUMN IF NOT EXISTS "buttons" jsonb DEFAULT '[]'::jsonb;

-- Add TTL (time to live) in seconds
ALTER TABLE "WhatsAppTemplate" 
ADD COLUMN IF NOT EXISTS "ttl" integer;

-- Add sample values for template variables
ALTER TABLE "WhatsAppTemplate" 
ADD COLUMN IF NOT EXISTS "sampleValues" jsonb DEFAULT '{}'::jsonb;

-- Add template type (custom, product, carousel)
ALTER TABLE "WhatsAppTemplate" 
ADD COLUMN IF NOT EXISTS "templateType" text DEFAULT 'custom';

-- Add status field if not exists (for tracking approval status)
ALTER TABLE "WhatsAppTemplate" 
ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'draft';

-- Add index on status for faster queries
CREATE INDEX IF NOT EXISTS idx_whatsapp_template_status ON "WhatsAppTemplate" (status);

-- Add index on organization + status for common queries
CREATE INDEX IF NOT EXISTS idx_whatsapp_template_org_status ON "WhatsAppTemplate" ("organizationId", status);

-- Comment on columns for documentation
COMMENT ON COLUMN "WhatsAppTemplate"."headerType" IS 'Type of header: none, text, image, video, document, location';
COMMENT ON COLUMN "WhatsAppTemplate"."headerContent" IS 'Text content for text headers, or caption for media headers';
COMMENT ON COLUMN "WhatsAppTemplate"."headerMediaUrl" IS 'URL of media file for image/video/document headers';
COMMENT ON COLUMN "WhatsAppTemplate"."footerText" IS 'Optional footer text at bottom of message';
COMMENT ON COLUMN "WhatsAppTemplate"."buttons" IS 'JSON array of buttons: [{type, text, url?, phoneNumber?}]';
COMMENT ON COLUMN "WhatsAppTemplate"."ttl" IS 'Time to live in seconds for template messages';
COMMENT ON COLUMN "WhatsAppTemplate"."sampleValues" IS 'Sample values for template variables, used for approval';
COMMENT ON COLUMN "WhatsAppTemplate"."templateType" IS 'Template type: custom, product, carousel';
COMMENT ON COLUMN "WhatsAppTemplate"."status" IS 'Template status: draft, pending, approved, rejected';
