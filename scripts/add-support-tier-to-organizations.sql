-- Migration: Add support tier to existing organizations
-- This script adds supportTier field and sets initial values based on subscription plan

-- Set support tier based on existing subscription plan
UPDATE "Organization"
SET "supportTier" = CASE
  WHEN "plan" = 'ENTERPRISE' THEN 'TIER_4_ENTERPRISE'
  WHEN "plan" = 'PRO' THEN 'TIER_3_PROFESSIONAL'
  WHEN "plan" = 'BASIC' THEN 'TIER_2_BASIC'
  ELSE 'TIER_1_SELF_SERVICE'
END
WHERE "supportTier" IS NULL;

-- Log the migration
SELECT 
  'Migration completed' as status,
  COUNT(*) as total_organizations,
  SUM(CASE WHEN "supportTier" = 'TIER_1_SELF_SERVICE' THEN 1 ELSE 0 END) as tier_1,
  SUM(CASE WHEN "supportTier" = 'TIER_2_BASIC' THEN 1 ELSE 0 END) as tier_2,
  SUM(CASE WHEN "supportTier" = 'TIER_3_PROFESSIONAL' THEN 1 ELSE 0 END) as tier_3,
  SUM(CASE WHEN "supportTier" = 'TIER_4_ENTERPRISE' THEN 1 ELSE 0 END) as tier_4
FROM "Organization";
