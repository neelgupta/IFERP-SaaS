-- Migration: Add SEO fields to Organization and Conference tables
-- Run this migration to add SEO optimization fields

-- Add SEO fields to Organization
ALTER TABLE "Organization" 
ADD COLUMN IF NOT EXISTS "metaTitle" TEXT,
ADD COLUMN IF NOT EXISTS "metaDescription" TEXT,
ADD COLUMN IF NOT EXISTS "ogImageUrl" TEXT,
ADD COLUMN IF NOT EXISTS "twitterHandle" TEXT,
ADD COLUMN IF NOT EXISTS "googleSiteVerification" TEXT,
ADD COLUMN IF NOT EXISTS "googleAnalyticsId" TEXT,
ADD COLUMN IF NOT EXISTS "structuredDataEnabled" BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS "lastSitemapGeneration" TIMESTAMP,
ADD COLUMN IF NOT EXISTS "sitemapUrl" TEXT;

-- Add SEO fields to Conference
ALTER TABLE "Conference"
ADD COLUMN IF NOT EXISTS "slug" TEXT,
ADD COLUMN IF NOT EXISTS "metaTitle" TEXT,
ADD COLUMN IF NOT EXISTS "metaDescription" TEXT,
ADD COLUMN IF NOT EXISTS "keywords" TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS "ogImageUrl" TEXT,
ADD COLUMN IF NOT EXISTS "isPublic" BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS "noIndex" BOOLEAN DEFAULT false;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS "Conference_slug_idx" ON "Conference"("slug");
CREATE INDEX IF NOT EXISTS "Conference_organizationId_slug_idx" ON "Conference"("organizationId", "slug");
CREATE INDEX IF NOT EXISTS "Conference_isPublic_idx" ON "Conference"("isPublic");

-- Generate slugs for existing conferences (using shortName as base)
UPDATE "Conference"
SET "slug" = LOWER(REGEXP_REPLACE(REGEXP_REPLACE("shortName", '[^a-zA-Z0-9\s-]', '', 'g'), '\s+', '-', 'g'))
WHERE "slug" IS NULL AND "isDeleted" = false;

-- Ensure slug uniqueness by appending ID where duplicates exist
WITH duplicates AS (
  SELECT "slug", "organizationId", COUNT(*) as cnt
  FROM "Conference"
  WHERE "slug" IS NOT NULL
  GROUP BY "slug", "organizationId"
  HAVING COUNT(*) > 1
)
UPDATE "Conference" c
SET "slug" = c."slug" || '-' || SUBSTRING(c."id", 1, 8)
FROM duplicates d
WHERE c."slug" = d."slug" 
  AND c."organizationId" = d."organizationId"
  AND c."id" != (
    SELECT "id" FROM "Conference" c2 
    WHERE c2."slug" = d."slug" 
      AND c2."organizationId" = d."organizationId" 
    ORDER BY "createdAt" 
    LIMIT 1
  );
