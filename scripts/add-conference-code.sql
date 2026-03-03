-- Add conferenceCode column to Conference table
ALTER TABLE "Conference" ADD COLUMN IF NOT EXISTS "conferenceCode" text;

-- Backfill existing conferences: derive code from slug (uppercase, replace hyphens with dashes)
UPDATE "Conference"
SET "conferenceCode" = UPPER(REPLACE(slug, '-', '-'))
WHERE "conferenceCode" IS NULL AND slug IS NOT NULL;

-- For any conferences without a slug, use first 8 chars of id
UPDATE "Conference"
SET "conferenceCode" = UPPER(LEFT(id, 8))
WHERE "conferenceCode" IS NULL;

-- Add unique constraint
CREATE UNIQUE INDEX IF NOT EXISTS "Conference_conferenceCode_key" ON "Conference" ("conferenceCode");
