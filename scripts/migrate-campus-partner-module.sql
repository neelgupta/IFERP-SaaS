-- Campus Partner Module Migration
-- This script adds the subscribedModules field to Organization and ensures Campus Partner tables exist

-- Step 1: Add subscribedModules field to Organization if not exists
ALTER TABLE "Organization" 
ADD COLUMN IF NOT EXISTS "subscribedModules" TEXT[] DEFAULT ARRAY['module-cms']::TEXT[];

-- Step 2: Ensure all Campus Partner tables exist (run schema.prisma sync first via Prisma)
-- The following tables should be created via `prisma db push`:
-- - CampusPartner
-- - Faculty
-- - Student
-- - Course
-- - CourseEnrollment
-- - Publication
-- - PublicationAuthor
-- - BenefitUsage
-- - Achievement
-- - Certification
-- - PartnerInvitation
-- - StudentMentor

-- Step 3: Seed default benefit data for existing active campus partners
-- This ensures any partners created before benefit tracking get their allocations

INSERT INTO "BenefitUsage" (
  "id",
  "campusPartnerId",
  "benefitType",
  "allocated",
  "used",
  "remaining",
  "periodStart",
  "periodEnd"
)
SELECT 
  gen_random_uuid(),
  cp.id,
  unnest(ARRAY[
    'PRIME_MEMBERSHIPS'::text,
    'ACADEMIC_EVENTS'::text,
    'IFDP_SEATS'::text,
    'PLAGIARISM_CHECKS'::text,
    'RESUME_BUILDER_ACCOUNTS'::text
  ]::"BenefitType"[]),
  CASE cp.plan
    WHEN 'SPARK' THEN CASE unnest(ARRAY[
      'PRIME_MEMBERSHIPS'::text,
      'ACADEMIC_EVENTS'::text,
      'IFDP_SEATS'::text,
      'PLAGIARISM_CHECKS'::text,
      'RESUME_BUILDER_ACCOUNTS'::text
    ])
      WHEN 'PRIME_MEMBERSHIPS' THEN 5
      WHEN 'ACADEMIC_EVENTS' THEN 1
      WHEN 'IFDP_SEATS' THEN 10
      WHEN 'PLAGIARISM_CHECKS' THEN 5
      WHEN 'RESUME_BUILDER_ACCOUNTS' THEN 5
    END
    WHEN 'RISE' THEN CASE unnest(ARRAY[
      'PRIME_MEMBERSHIPS'::text,
      'ACADEMIC_EVENTS'::text,
      'IFDP_SEATS'::text,
      'PLAGIARISM_CHECKS'::text,
      'RESUME_BUILDER_ACCOUNTS'::text
    ])
      WHEN 'PRIME_MEMBERSHIPS' THEN 10
      WHEN 'ACADEMIC_EVENTS' THEN 2
      WHEN 'IFDP_SEATS' THEN 25
      WHEN 'PLAGIARISM_CHECKS' THEN 10
      WHEN 'RESUME_BUILDER_ACCOUNTS' THEN 10
    END
    WHEN 'EXCEL' THEN CASE unnest(ARRAY[
      'PRIME_MEMBERSHIPS'::text,
      'ACADEMIC_EVENTS'::text,
      'IFDP_SEATS'::text,
      'PLAGIARISM_CHECKS'::text,
      'RESUME_BUILDER_ACCOUNTS'::text
    ])
      WHEN 'PRIME_MEMBERSHIPS' THEN 20
      WHEN 'ACADEMIC_EVENTS' THEN 3
      WHEN 'IFDP_SEATS' THEN 50
      WHEN 'PLAGIARISM_CHECKS' THEN 20
      WHEN 'RESUME_BUILDER_ACCOUNTS' THEN 20
    END
    WHEN 'GLOBAL' THEN CASE unnest(ARRAY[
      'PRIME_MEMBERSHIPS'::text,
      'ACADEMIC_EVENTS'::text,
      'IFDP_SEATS'::text,
      'PLAGIARISM_CHECKS'::text,
      'RESUME_BUILDER_ACCOUNTS'::text
    ])
      WHEN 'PRIME_MEMBERSHIPS' THEN 30
      WHEN 'ACADEMIC_EVENTS' THEN 4
      WHEN 'IFDP_SEATS' THEN 100
      WHEN 'PLAGIARISM_CHECKS' THEN 30
      WHEN 'RESUME_BUILDER_ACCOUNTS' THEN 30
    END
  END,
  0,
  CASE cp.plan
    WHEN 'SPARK' THEN CASE unnest(ARRAY[
      'PRIME_MEMBERSHIPS'::text,
      'ACADEMIC_EVENTS'::text,
      'IFDP_SEATS'::text,
      'PLAGIARISM_CHECKS'::text,
      'RESUME_BUILDER_ACCOUNTS'::text
    ])
      WHEN 'PRIME_MEMBERSHIPS' THEN 5
      WHEN 'ACADEMIC_EVENTS' THEN 1
      WHEN 'IFDP_SEATS' THEN 10
      WHEN 'PLAGIARISM_CHECKS' THEN 5
      WHEN 'RESUME_BUILDER_ACCOUNTS' THEN 5
    END
    WHEN 'RISE' THEN CASE unnest(ARRAY[
      'PRIME_MEMBERSHIPS'::text,
      'ACADEMIC_EVENTS'::text,
      'IFDP_SEATS'::text,
      'PLAGIARISM_CHECKS'::text,
      'RESUME_BUILDER_ACCOUNTS'::text
    ])
      WHEN 'PRIME_MEMBERSHIPS' THEN 10
      WHEN 'ACADEMIC_EVENTS' THEN 2
      WHEN 'IFDP_SEATS' THEN 25
      WHEN 'PLAGIARISM_CHECKS' THEN 10
      WHEN 'RESUME_BUILDER_ACCOUNTS' THEN 10
    END
    WHEN 'EXCEL' THEN CASE unnest(ARRAY[
      'PRIME_MEMBERSHIPS'::text,
      'ACADEMIC_EVENTS'::text,
      'IFDP_SEATS'::text,
      'PLAGIARISM_CHECKS'::text,
      'RESUME_BUILDER_ACCOUNTS'::text
    ])
      WHEN 'PRIME_MEMBERSHIPS' THEN 20
      WHEN 'ACADEMIC_EVENTS' THEN 3
      WHEN 'IFDP_SEATS' THEN 50
      WHEN 'PLAGIARISM_CHECKS' THEN 20
      WHEN 'RESUME_BUILDER_ACCOUNTS' THEN 20
    END
    WHEN 'GLOBAL' THEN CASE unnest(ARRAY[
      'PRIME_MEMBERSHIPS'::text,
      'ACADEMIC_EVENTS'::text,
      'IFDP_SEATS'::text,
      'PLAGIARISM_CHECKS'::text,
      'RESUME_BUILDER_ACCOUNTS'::text
    ])
      WHEN 'PRIME_MEMBERSHIPS' THEN 30
      WHEN 'ACADEMIC_EVENTS' THEN 4
      WHEN 'IFDP_SEATS' THEN 100
      WHEN 'PLAGIARISM_CHECKS' THEN 30
      WHEN 'RESUME_BUILDER_ACCOUNTS' THEN 30
    END
  END,
  DATE_TRUNC('year', CURRENT_DATE),
  DATE_TRUNC('year', CURRENT_DATE) + INTERVAL '1 year'
FROM "CampusPartner" cp
WHERE cp.status = 'ACTIVE'
AND NOT EXISTS (
  SELECT 1 FROM "BenefitUsage" bu 
  WHERE bu."campusPartnerId" = cp.id
)
ON CONFLICT DO NOTHING;

-- Step 4: Create indexes for performance
CREATE INDEX IF NOT EXISTS "Organization_subscribedModules_idx" ON "Organization" USING GIN ("subscribedModules");
CREATE INDEX IF NOT EXISTS "CampusPartner_organizationId_status_idx" ON "CampusPartner"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "Faculty_campusPartnerId_isActivated_idx" ON "Faculty"("campusPartnerId", "isActivated");
CREATE INDEX IF NOT EXISTS "Student_campusPartnerId_isActivated_idx" ON "Student"("campusPartnerId", "isActivated");
CREATE INDEX IF NOT EXISTS "Publication_campusPartnerId_status_idx" ON "Publication"("campusPartnerId", "status");
CREATE INDEX IF NOT EXISTS "BenefitUsage_campusPartnerId_periodEnd_idx" ON "BenefitUsage"("campusPartnerId", "periodEnd");

-- Migration complete
SELECT 'Campus Partner Module migration completed successfully' AS status;
