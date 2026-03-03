-- Migration: Add author profile fields for progressive profile completion
-- This migration adds salutation, phone details, user type, and creates AuthorProfile table

-- Add new columns to User table
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "salutation" text;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "phone" text;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "phoneCountryCode" text;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "whatsappNumber" text;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "whatsappCountryCode" text;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "sameWhatsappAsPhone" boolean DEFAULT false;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "country" text;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "userType" text; -- 'STUDENT' or 'PROFESSIONAL'

-- Create AuthorProfile table for extended author data
CREATE TABLE IF NOT EXISTS "AuthorProfile" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId" text UNIQUE NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  "organizationId" text REFERENCES "Organization"(id) ON DELETE CASCADE,
  
  -- Student fields
  "course" text,
  "department" text,
  "university" text,
  "institution" text,
  "courseStatus" text, -- 'PURSUING' or 'COMPLETED'
  "expectedCompletionYear" integer,
  "completionYear" integer,
  
  -- Additional degrees (JSON array)
  "additionalDegrees" jsonb DEFAULT '[]',
  
  -- Professional fields
  "totalYearsExperience" integer,
  "currentOrganization" text,
  "currentDepartment" text,
  "designation" text,
  "workCountry" text,
  "workState" text,
  "currentJobExperience" integer,
  
  -- Work history (JSON array)
  "workHistory" jsonb DEFAULT '[]',
  
  -- Research areas (JSON array)
  "researchAreas" jsonb DEFAULT '[]',
  
  "createdAt" timestamp without time zone DEFAULT now(),
  "updatedAt" timestamp without time zone DEFAULT now()
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS "idx_author_profile_user_id" ON "AuthorProfile"("userId");
CREATE INDEX IF NOT EXISTS "idx_author_profile_org_id" ON "AuthorProfile"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_user_user_type" ON "User"("userType");

-- Add RLS policy for AuthorProfile
ALTER TABLE "AuthorProfile" ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see and modify their own author profile
CREATE POLICY "author_profile_select_own" ON "AuthorProfile"
  FOR SELECT USING (
    "userId" = current_setting('app.current_user_id', true)::text
    OR current_setting('app.current_user_role', true) IN ('ADMIN', 'SUPER_ADMIN')
  );

CREATE POLICY "author_profile_modify_own" ON "AuthorProfile"
  FOR ALL USING (
    "userId" = current_setting('app.current_user_id', true)::text
  );

-- Add comment for documentation
COMMENT ON TABLE "AuthorProfile" IS 'Extended profile data for authors including education and professional details';
COMMENT ON COLUMN "User"."salutation" IS 'Title/salutation: Mr., Mrs., Ms., Dr., Prof.';
COMMENT ON COLUMN "User"."userType" IS 'Type of user: STUDENT or PROFESSIONAL';
