-- Migration script to add role-specific profile tables

-- Create AuthorProfile table
CREATE TABLE IF NOT EXISTS "AuthorProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL UNIQUE,
    "affiliation" TEXT,
    "department" TEXT,
    "position" TEXT,
    "researchInterests" TEXT[] DEFAULT '{}',
    "orcidId" TEXT,
    "googleScholarUrl" TEXT,
    "researchGateUrl" TEXT,
    "linkedInUrl" TEXT,
    "websiteUrl" TEXT,
    "bio" TEXT,
    "publications" INTEGER DEFAULT 0,
    "hIndex" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "AuthorProfile_userId_idx" ON "AuthorProfile"("userId");

-- Add new fields to ReviewerProfile
ALTER TABLE "ReviewerProfile" ADD COLUMN IF NOT EXISTS "languages" TEXT[] DEFAULT '{"English"}';
ALTER TABLE "ReviewerProfile" ADD COLUMN IF NOT EXISTS "availability" TEXT DEFAULT 'ACTIVE';
ALTER TABLE "ReviewerProfile" ADD COLUMN IF NOT EXISTS "preferredTopics" TEXT[] DEFAULT '{}';
ALTER TABLE "ReviewerProfile" ADD COLUMN IF NOT EXISTS "conflictOfInterestOrgs" TEXT[] DEFAULT '{}';

-- Create EditorialProfile table
CREATE TABLE IF NOT EXISTS "EditorialProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL UNIQUE,
    "editorialRole" TEXT,
    "assignedConferences" TEXT[] DEFAULT '{}',
    "experience" TEXT,
    "expertiseAreas" TEXT[] DEFAULT '{}',
    "decisionsMade" INTEGER DEFAULT 0,
    "avgDecisionTime" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "EditorialProfile_userId_idx" ON "EditorialProfile"("userId");

-- Create EventManagerProfile table
CREATE TABLE IF NOT EXISTS "EventManagerProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL UNIQUE,
    "organization" TEXT,
    "position" TEXT,
    "experience" TEXT,
    "emergencyContact" TEXT,
    "managedConferences" TEXT[] DEFAULT '{}',
    "totalEventsManaged" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "EventManagerProfile_userId_idx" ON "EventManagerProfile"("userId");

-- Create AdminProfile table
CREATE TABLE IF NOT EXISTS "AdminProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL UNIQUE,
    "permissionsLevel" TEXT DEFAULT 'full',
    "twoFactorEnabled" BOOLEAN DEFAULT FALSE,
    "twoFactorSecret" TEXT,
    "apiKeyEnabled" BOOLEAN DEFAULT FALSE,
    "apiKey" TEXT UNIQUE,
    "lastAdminAction" TIMESTAMP(3),
    "adminNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "AdminProfile_userId_idx" ON "AdminProfile"("userId");
CREATE INDEX IF NOT EXISTS "AdminProfile_apiKey_idx" ON "AdminProfile"("apiKey");

-- Migrate existing user data to AuthorProfile for users with AUTHOR role
INSERT INTO "AuthorProfile" ("id", "userId", "affiliation", "orcidId", "bio", "createdAt", "updatedAt")
SELECT 
    gen_random_uuid()::text,
    "id",
    "affiliation",
    "orcid",
    "bio",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "User"
WHERE 'AUTHOR' = ANY("roles")
ON CONFLICT ("userId") DO NOTHING;
