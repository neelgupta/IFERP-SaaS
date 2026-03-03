-- Add ORCID and Google Scholar fields to AuthorProfile table
-- These fields were previously in a separate Academic tab but are now consolidated

-- Add orcid column if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'AuthorProfile' AND column_name = 'orcid'
  ) THEN
    ALTER TABLE "AuthorProfile" ADD COLUMN "orcid" text;
  END IF;
END $$;

-- Add googleScholarUrl column if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'AuthorProfile' AND column_name = 'googleScholarUrl'
  ) THEN
    ALTER TABLE "AuthorProfile" ADD COLUMN "googleScholarUrl" text;
  END IF;
END $$;

-- Add index for ORCID lookups (ORCID is a unique identifier)
CREATE INDEX IF NOT EXISTS "idx_author_profile_orcid" ON "AuthorProfile" ("orcid") WHERE "orcid" IS NOT NULL;
