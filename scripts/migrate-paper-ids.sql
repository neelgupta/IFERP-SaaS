-- Migration script to convert existing paper IDs to new YYYY-MM-DD-NNNNNN format
-- This script:
-- 1. Groups submissions by their submission date
-- 2. Assigns sequential numbers within each day
-- 3. Updates the submissionNumber field to the new format

-- First, let's update the PaperIdCounter table with counts from existing submissions
-- to ensure the counter is in sync after migration

WITH submission_counts AS (
  SELECT 
    DATE("submittedAt") as submission_date,
    COUNT(*) as count
  FROM "Submission"
  WHERE "submittedAt" IS NOT NULL
  GROUP BY DATE("submittedAt")
)
INSERT INTO "PaperIdCounter" ("date", "lastNumber", "updatedAt")
SELECT submission_date, count, NOW()
FROM submission_counts
ON CONFLICT ("date") 
DO UPDATE SET 
  "lastNumber" = GREATEST("PaperIdCounter"."lastNumber", EXCLUDED."lastNumber"),
  "updatedAt" = NOW();

-- Now update all submissions to the new format
-- Using a window function to assign sequential numbers per day
WITH numbered_submissions AS (
  SELECT 
    id,
    "submittedAt",
    ROW_NUMBER() OVER (
      PARTITION BY DATE("submittedAt") 
      ORDER BY "submittedAt" ASC, "createdAt" ASC
    ) as daily_sequence
  FROM "Submission"
  WHERE "submittedAt" IS NOT NULL
)
UPDATE "Submission" s
SET "submissionNumber" = 
  TO_CHAR(ns."submittedAt", 'YYYY-MM-DD') || '-' || LPAD(ns.daily_sequence::text, 6, '0')
FROM numbered_submissions ns
WHERE s.id = ns.id;

-- For submissions without submittedAt, use createdAt instead
WITH numbered_submissions AS (
  SELECT 
    id,
    "createdAt",
    ROW_NUMBER() OVER (
      PARTITION BY DATE("createdAt") 
      ORDER BY "createdAt" ASC
    ) as daily_sequence
  FROM "Submission"
  WHERE "submittedAt" IS NULL
)
UPDATE "Submission" s
SET "submissionNumber" = 
  TO_CHAR(ns."createdAt", 'YYYY-MM-DD') || '-' || LPAD(ns.daily_sequence::text, 6, '0')
FROM numbered_submissions ns
WHERE s.id = ns.id
  AND s."submittedAt" IS NULL;

-- Verify the migration
SELECT id, "submissionNumber", "submittedAt", "createdAt" 
FROM "Submission" 
ORDER BY "submittedAt" DESC NULLS LAST
LIMIT 10;
