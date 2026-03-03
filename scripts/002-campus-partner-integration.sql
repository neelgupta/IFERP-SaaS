-- Migration: Integrate Conference Management with Campus Partner Program
-- Description: Add relationships, tracking, and benefit management for campus partners

-- Step 1: Add campus partner fields to Conference table
ALTER TABLE "Conference" 
  ADD COLUMN IF NOT EXISTS "visibleToCampusPartners" BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS "campusPartnerDiscount" DOUBLE PRECISION DEFAULT 0;

-- Create index for campus partner visibility
CREATE INDEX IF NOT EXISTS "Conference_visibleToCampusPartners_idx" ON "Conference"("visibleToCampusPartners");

-- Step 2: Add campus partner fields to Submission table
ALTER TABLE "Submission"
  ADD COLUMN IF NOT EXISTS "campusPartnerId" TEXT,
  ADD COLUMN IF NOT EXISTS "facultyId" TEXT,
  ADD COLUMN IF NOT EXISTS "studentId" TEXT,
  ADD COLUMN IF NOT EXISTS "submittedBy" TEXT DEFAULT 'INDIVIDUAL',
  ADD COLUMN IF NOT EXISTS "benefitUsed" BOOLEAN DEFAULT false;

-- Create indexes for campus partner submission queries
CREATE INDEX IF NOT EXISTS "Submission_campusPartnerId_idx" ON "Submission"("campusPartnerId");
CREATE INDEX IF NOT EXISTS "Submission_facultyId_idx" ON "Submission"("facultyId");
CREATE INDEX IF NOT EXISTS "Submission_studentId_idx" ON "Submission"("studentId");
CREATE INDEX IF NOT EXISTS "Submission_submittedBy_idx" ON "Submission"("submittedBy");

-- Step 3: Create ConferenceRegistration table
CREATE TABLE IF NOT EXISTS "ConferenceRegistration" (
  "id" TEXT PRIMARY KEY,
  "conferenceId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "registrationType" TEXT NOT NULL DEFAULT 'ATTENDEE',
  "campusPartnerId" TEXT,
  "facultyId" TEXT,
  "studentId" TEXT,
  "benefitUsed" BOOLEAN DEFAULT false,
  "status" TEXT DEFAULT 'REGISTERED',
  "registeredAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "attendedAt" TIMESTAMP,
  "cancelledAt" TIMESTAMP,
  "paymentStatus" TEXT DEFAULT 'PENDING',
  "paymentId" TEXT,
  "amountPaid" DOUBLE PRECISION,
  "passId" TEXT UNIQUE,
  "passGenerated" BOOLEAN DEFAULT false,
  "passGeneratedAt" TIMESTAMP,
  "qrCode" TEXT,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ConferenceRegistration_conferenceUserId_unique" UNIQUE("conferenceId", "userId")
);

-- Create indexes for ConferenceRegistration
CREATE INDEX IF NOT EXISTS "ConferenceRegistration_conferenceId_idx" ON "ConferenceRegistration"("conferenceId");
CREATE INDEX IF NOT EXISTS "ConferenceRegistration_userId_idx" ON "ConferenceRegistration"("userId");
CREATE INDEX IF NOT EXISTS "ConferenceRegistration_campusPartnerId_idx" ON "ConferenceRegistration"("campusPartnerId");
CREATE INDEX IF NOT EXISTS "ConferenceRegistration_status_idx" ON "ConferenceRegistration"("conferenceId", "status");

-- Step 4: Create ConferenceRegistrationEligibility table
CREATE TABLE IF NOT EXISTS "ConferenceRegistrationEligibility" (
  "id" TEXT PRIMARY KEY,
  "submissionId" TEXT UNIQUE NOT NULL,
  "userId" TEXT NOT NULL,
  "conferenceId" TEXT NOT NULL,
  "campusPartnerId" TEXT,
  "facultyId" TEXT,
  "studentId" TEXT,
  "eligibleAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "eligibleUntil" TIMESTAMP,
  "registered" BOOLEAN DEFAULT false,
  "registeredAt" TIMESTAMP,
  "notifiedAt" TIMESTAMP,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for eligibility queries
CREATE INDEX IF NOT EXISTS "ConferenceRegistrationEligibility_userId_idx" ON "ConferenceRegistrationEligibility"("userId", "registered");
CREATE INDEX IF NOT EXISTS "ConferenceRegistrationEligibility_campusPartnerId_idx" ON "ConferenceRegistrationEligibility"("campusPartnerId");
CREATE INDEX IF NOT EXISTS "ConferenceRegistrationEligibility_conferenceId_idx" ON "ConferenceRegistrationEligibility"("conferenceId");

-- Step 5: Create BenefitUsage table (if not exists)
CREATE TABLE IF NOT EXISTS "BenefitUsage" (
  "id" TEXT PRIMARY KEY,
  "campusPartnerId" TEXT NOT NULL,
  "benefitType" TEXT NOT NULL,
  "allocated" INTEGER NOT NULL,
  "used" INTEGER DEFAULT 0,
  "remaining" INTEGER NOT NULL,
  "periodStart" TIMESTAMP NOT NULL,
  "periodEnd" TIMESTAMP NOT NULL,
  "lastUsedAt" TIMESTAMP,
  "resetAt" TIMESTAMP,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BenefitUsage_campusPartner_benefit_period_unique" UNIQUE("campusPartnerId", "benefitType", "periodStart")
);

-- Create indexes for benefit usage
CREATE INDEX IF NOT EXISTS "BenefitUsage_campusPartnerId_idx" ON "BenefitUsage"("campusPartnerId", "benefitType");
CREATE INDEX IF NOT EXISTS "BenefitUsage_benefitType_idx" ON "BenefitUsage"("benefitType");

-- Step 6: Create BenefitUsageHistory table
CREATE TABLE IF NOT EXISTS "BenefitUsageHistory" (
  "id" TEXT PRIMARY KEY,
  "benefitUsageId" TEXT NOT NULL,
  "campusPartnerId" TEXT NOT NULL,
  "benefitType" TEXT NOT NULL,
  "actionType" TEXT NOT NULL,
  "resourceId" TEXT,
  "resourceType" TEXT,
  "userId" TEXT,
  "facultyId" TEXT,
  "studentId" TEXT,
  "consumed" INTEGER DEFAULT 1,
  "usedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "description" TEXT,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for benefit usage history
CREATE INDEX IF NOT EXISTS "BenefitUsageHistory_benefitUsageId_idx" ON "BenefitUsageHistory"("benefitUsageId");
CREATE INDEX IF NOT EXISTS "BenefitUsageHistory_campusPartnerId_idx" ON "BenefitUsageHistory"("campusPartnerId", "usedAt");
CREATE INDEX IF NOT EXISTS "BenefitUsageHistory_resourceType_idx" ON "BenefitUsageHistory"("resourceType", "resourceId");

-- Step 7: Initialize benefit usage for existing campus partners
-- This will create benefit allocations for any campus partners that don't have them yet
INSERT INTO "BenefitUsage" ("id", "campusPartnerId", "benefitType", "allocated", "used", "remaining", "periodStart", "periodEnd")
SELECT 
  'benefit-' || cp.id || '-' || bt.type,
  cp.id,
  bt.type,
  CASE bt.type
    WHEN 'ACADEMIC_EVENTS' THEN 
      CASE cp.plan 
        WHEN 'SPARK' THEN 1
        WHEN 'RISE' THEN 2
        WHEN 'EXCEL' THEN 3
        WHEN 'GLOBAL' THEN 4
        ELSE 0
      END
    WHEN 'PAPER_SUBMISSIONS' THEN
      CASE cp.plan
        WHEN 'SPARK' THEN 5
        WHEN 'RISE' THEN 10
        WHEN 'EXCEL' THEN 20
        WHEN 'GLOBAL' THEN 30
        ELSE 0
      END
    WHEN 'PLAGIARISM_CHECKS' THEN
      CASE cp.plan
        WHEN 'SPARK' THEN 5
        WHEN 'RISE' THEN 10
        WHEN 'EXCEL' THEN 20
        WHEN 'GLOBAL' THEN 30
        ELSE 0
      END
    ELSE 0
  END as allocated,
  0,
  CASE bt.type
    WHEN 'ACADEMIC_EVENTS' THEN 
      CASE cp.plan 
        WHEN 'SPARK' THEN 1
        WHEN 'RISE' THEN 2
        WHEN 'EXCEL' THEN 3
        WHEN 'GLOBAL' THEN 4
        ELSE 0
      END
    WHEN 'PAPER_SUBMISSIONS' THEN
      CASE cp.plan
        WHEN 'SPARK' THEN 5
        WHEN 'RISE' THEN 10
        WHEN 'EXCEL' THEN 20
        WHEN 'GLOBAL' THEN 30
        ELSE 0
      END
    WHEN 'PLAGIARISM_CHECKS' THEN
      CASE cp.plan
        WHEN 'SPARK' THEN 5
        WHEN 'RISE' THEN 10
        WHEN 'EXCEL' THEN 20
        WHEN 'GLOBAL' THEN 30
        ELSE 0
      END
    ELSE 0
  END as remaining,
  COALESCE(cp."subscriptionStartDate", CURRENT_TIMESTAMP),
  COALESCE(cp."subscriptionEndDate", CURRENT_TIMESTAMP + INTERVAL '1 year')
FROM "CampusPartner" cp
CROSS JOIN (
  SELECT 'ACADEMIC_EVENTS' as type
  UNION ALL SELECT 'PAPER_SUBMISSIONS'
  UNION ALL SELECT 'PLAGIARISM_CHECKS'
) bt
WHERE NOT EXISTS (
  SELECT 1 FROM "BenefitUsage" bu
  WHERE bu."campusPartnerId" = cp.id
  AND bu."benefitType" = bt.type
);

-- Step 8: Add helpful comments
COMMENT ON TABLE "ConferenceRegistration" IS 'Tracks conference registrations for individuals and campus partner members';
COMMENT ON TABLE "ConferenceRegistrationEligibility" IS 'Tracks which users are eligible to register based on accepted paper submissions';
COMMENT ON TABLE "BenefitUsage" IS 'Tracks allocated vs consumed benefits for each campus partner';
COMMENT ON TABLE "BenefitUsageHistory" IS 'Audit trail of benefit consumption with detailed context';

-- Migration complete
SELECT 'Campus Partner Integration migration completed successfully' as status;
