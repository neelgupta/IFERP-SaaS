-- Create Feature Flags table for controlling feature rollouts
-- This allows SaaS admins to enable/disable features without code changes

CREATE TABLE IF NOT EXISTS "FeatureFlag" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "key" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "organizationId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "enabledAt" TIMESTAMP(3),
  "disabledAt" TIMESTAMP(3),
  
  CONSTRAINT "FeatureFlag_pkey" PRIMARY KEY ("id")
);

-- Create unique constraint on key + organizationId (allows same key for different orgs)
CREATE UNIQUE INDEX IF NOT EXISTS "FeatureFlag_key_organizationId_key" ON "FeatureFlag"("key", "organizationId");

-- Create index on key for fast lookups
CREATE INDEX IF NOT EXISTS "FeatureFlag_key_idx" ON "FeatureFlag"("key");

-- Create index on enabled for filtering
CREATE INDEX IF NOT EXISTS "FeatureFlag_enabled_idx" ON "FeatureFlag"("enabled");

-- Insert default feature flags
INSERT INTO "FeatureFlag" ("id", "key", "name", "description", "enabled", "createdAt", "updatedAt")
VALUES 
  (gen_random_uuid()::text, 'SIDEBAR_TOOLTIPS', 'Sidebar Tooltips', 'Show tooltips when hovering over collapsed sidebar menu icons', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'NEW_SUBMISSION_WORKFLOW', 'New Submission Workflow', 'Enable screening step before reviewer assignment in the submission workflow', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'BLIND_REVIEW_MODE', 'Blind Review Mode', 'Hide author information from reviewers during the review process', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'VIRTUAL_EVENT_CHALLENGES', 'Virtual Event Challenges', 'Enable challenge system for virtual conference participation certificates', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'AUTO_CERTIFICATE_GENERATION', 'Auto Certificate Generation', 'Automatically generate participation certificates based on attendance criteria', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("key", "organizationId") DO NOTHING;
