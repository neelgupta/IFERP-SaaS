-- Add BillingCycle enum and update Organization table
-- This migration adds support for monthly vs annual billing cycles

-- Create BillingCycle enum
CREATE TYPE "BillingCycle" AS ENUM ('MONTHLY', 'ANNUAL');

-- Add billingCycle column to Organization table with default MONTHLY
ALTER TABLE "Organization" 
ADD COLUMN "billingCycle" "BillingCycle" NOT NULL DEFAULT 'MONTHLY';

-- Add index for billing cycle queries
CREATE INDEX "Organization_billingCycle_idx" ON "Organization"("billingCycle");

-- Update existing organizations to MONTHLY billing (default)
UPDATE "Organization" SET "billingCycle" = 'MONTHLY' WHERE "billingCycle" IS NULL;

COMMENT ON COLUMN "Organization"."billingCycle" IS 'Billing frequency: MONTHLY or ANNUAL with discount';
