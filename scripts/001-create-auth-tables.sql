-- Migration: Create missing authentication tables
-- This script creates the core auth tables required for the application

-- Create ENUM types for user roles and org status if they don't exist
DO $$ BEGIN
    CREATE TYPE "UserRole" AS ENUM ('AUTHOR', 'REVIEWER', 'EDITORIAL', 'ADMIN', 'EVENT_MANAGER', 'SALES_TEAM');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "SubscriptionPlan" AS ENUM ('BASIC', 'PRO', 'ENTERPRISE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "BillingCycle" AS ENUM ('MONTHLY', 'ANNUAL');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "OrgStatus" AS ENUM ('TRIAL', 'ACTIVE', 'SUSPENDED', 'CANCELLED', 'EXPIRED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create organizations table
CREATE TABLE IF NOT EXISTS "Organization" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "domain" TEXT,
    "logo" TEXT,
    "logoUrl" TEXT,
    "description" TEXT,
    "brandName" TEXT NOT NULL DEFAULT 'My Organization',
    "primaryColor" TEXT DEFAULT '#3B82F6',
    "secondaryColor" TEXT DEFAULT '#10B981',
    "supportEmail" TEXT DEFAULT 'support@example.com',
    "subscribedModules" TEXT[] DEFAULT ARRAY['module-cms']::TEXT[],
    "status" "OrgStatus" NOT NULL DEFAULT 'TRIAL',
    "subscriptionPlan" "SubscriptionPlan" NOT NULL DEFAULT 'BASIC',
    "billingCycle" "BillingCycle" NOT NULL DEFAULT 'MONTHLY',
    "trialStartDate" TIMESTAMP(3),
    "trialEndDate" TIMESTAMP(3),
    "subscriptionStartDate" TIMESTAMP(3),
    "subscriptionEndDate" TIMESTAMP(3),
    "maxUsers" INTEGER NOT NULL DEFAULT 10,
    "maxConferences" INTEGER NOT NULL DEFAULT 5,
    "settings" JSONB,
    "features" JSONB,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "locale" TEXT NOT NULL DEFAULT 'en',
    "defaultCurrency" TEXT NOT NULL DEFAULT 'USD',
    "ssoEnabled" BOOLEAN NOT NULL DEFAULT false,
    "twoFactorRequired" BOOLEAN NOT NULL DEFAULT false,
    "ipWhitelist" TEXT,
    "sessionTimeout" INTEGER NOT NULL DEFAULT 30,
    "maxLoginAttempts" INTEGER NOT NULL DEFAULT 5,
    "requireEmailVerification" BOOLEAN NOT NULL DEFAULT true,
    "subdomain" TEXT,
    "primaryDomain" TEXT,
    "domainVerified" BOOLEAN NOT NULL DEFAULT false,
    "domainVerificationToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- Create unique indexes for Organization
CREATE UNIQUE INDEX IF NOT EXISTS "Organization_slug_key" ON "Organization"("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "Organization_domain_key" ON "Organization"("domain");
CREATE UNIQUE INDEX IF NOT EXISTS "Organization_subdomain_key" ON "Organization"("subdomain");
CREATE UNIQUE INDEX IF NOT EXISTS "Organization_primaryDomain_key" ON "Organization"("primaryDomain");
CREATE INDEX IF NOT EXISTS "Organization_slug_idx" ON "Organization"("slug");
CREATE INDEX IF NOT EXISTS "Organization_status_idx" ON "Organization"("status");

-- Create users table
CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "firstName" TEXT,
    "lastName" TEXT,
    "affiliation" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'AUTHOR',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isEmailVerified" BOOLEAN NOT NULL DEFAULT false,
    "isProfileComplete" BOOLEAN NOT NULL DEFAULT false,
    "emailVerified" TIMESTAMP(3),
    "lastLoginAt" TIMESTAMP(3),
    "invitationToken" TEXT,
    "invitationExpiresAt" TIMESTAMP(3),
    "invitationAcceptedAt" TIMESTAMP(3),
    "passwordSetAt" TIMESTAMP(3),
    "hasMessagingAccess" BOOLEAN NOT NULL DEFAULT false,
    "hasNewsletterAccess" BOOLEAN NOT NULL DEFAULT false,
    "invitedBy" TEXT,
    "invitedAt" TIMESTAMP(3),
    "lastPasswordChangeAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- Create unique indexes for User
CREATE UNIQUE INDEX IF NOT EXISTS "User_organizationId_email_key" ON "User"("organizationId", "email");
CREATE UNIQUE INDEX IF NOT EXISTS "User_invitationToken_key" ON "User"("invitationToken");
CREATE INDEX IF NOT EXISTS "User_organizationId_idx" ON "User"("organizationId");
CREATE INDEX IF NOT EXISTS "User_role_idx" ON "User"("role");
CREATE INDEX IF NOT EXISTS "User_invitationToken_idx" ON "User"("invitationToken");

-- Create user sessions table for authentication
CREATE TABLE IF NOT EXISTS "UserSession" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "userId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserSession_pkey" PRIMARY KEY ("id")
);

-- Create unique indexes for UserSession
CREATE UNIQUE INDEX IF NOT EXISTS "UserSession_token_key" ON "UserSession"("token");
CREATE INDEX IF NOT EXISTS "UserSession_userId_idx" ON "UserSession"("userId");
CREATE INDEX IF NOT EXISTS "UserSession_organizationId_idx" ON "UserSession"("organizationId");
CREATE INDEX IF NOT EXISTS "UserSession_expiresAt_idx" ON "UserSession"("expiresAt");

-- Create OTP codes table for verification
CREATE TABLE IF NOT EXISTS "OTPCode" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "email" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "userId" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OTPCode_pkey" PRIMARY KEY ("id")
);

-- Create indexes for OTPCode
CREATE INDEX IF NOT EXISTS "OTPCode_email_type_idx" ON "OTPCode"("email", "type");
CREATE INDEX IF NOT EXISTS "OTPCode_expiresAt_idx" ON "OTPCode"("expiresAt");

-- Create user groups table for module roles
CREATE TABLE IF NOT EXISTS "UserGroup" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "userId" TEXT NOT NULL,
    "moduleId" TEXT NOT NULL,
    "moduleRole" TEXT,
    "campusPartnerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserGroup_pkey" PRIMARY KEY ("id")
);

-- Create unique and regular indexes for UserGroup
CREATE UNIQUE INDEX IF NOT EXISTS "UserGroup_userId_moduleId_key" ON "UserGroup"("userId", "moduleId");
CREATE INDEX IF NOT EXISTS "UserGroup_userId_idx" ON "UserGroup"("userId");
CREATE INDEX IF NOT EXISTS "UserGroup_moduleId_idx" ON "UserGroup"("moduleId");

-- Create rate limiting table
CREATE TABLE IF NOT EXISTS "RateLimit" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "windowStart" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "windowEnd" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("id")
);

-- Create unique index for RateLimit
CREATE UNIQUE INDEX IF NOT EXISTS "RateLimit_key_key" ON "RateLimit"("key");
CREATE INDEX IF NOT EXISTS "RateLimit_windowEnd_idx" ON "RateLimit"("windowEnd");

-- Create faculty profile table
CREATE TABLE IF NOT EXISTS "FacultyProfile" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "userId" TEXT NOT NULL,
    "department" TEXT,
    "title" TEXT,
    "specialization" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FacultyProfile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "FacultyProfile_userId_key" ON "FacultyProfile"("userId");

-- Create student profile table  
CREATE TABLE IF NOT EXISTS "StudentProfile" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "userId" TEXT NOT NULL,
    "studentId" TEXT,
    "major" TEXT,
    "year" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentProfile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "StudentProfile_userId_key" ON "StudentProfile"("userId");

-- Add foreign key constraints
ALTER TABLE "User" 
    DROP CONSTRAINT IF EXISTS "User_organizationId_fkey";
ALTER TABLE "User" 
    ADD CONSTRAINT "User_organizationId_fkey" 
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "UserSession" 
    DROP CONSTRAINT IF EXISTS "UserSession_userId_fkey";
ALTER TABLE "UserSession" 
    ADD CONSTRAINT "UserSession_userId_fkey" 
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "UserSession" 
    DROP CONSTRAINT IF EXISTS "UserSession_organizationId_fkey";
ALTER TABLE "UserSession" 
    ADD CONSTRAINT "UserSession_organizationId_fkey" 
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "OTPCode" 
    DROP CONSTRAINT IF EXISTS "OTPCode_userId_fkey";
ALTER TABLE "OTPCode" 
    ADD CONSTRAINT "OTPCode_userId_fkey" 
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "UserGroup" 
    DROP CONSTRAINT IF EXISTS "UserGroup_userId_fkey";
ALTER TABLE "UserGroup" 
    ADD CONSTRAINT "UserGroup_userId_fkey" 
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FacultyProfile" 
    DROP CONSTRAINT IF EXISTS "FacultyProfile_userId_fkey";
ALTER TABLE "FacultyProfile" 
    ADD CONSTRAINT "FacultyProfile_userId_fkey" 
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "StudentProfile" 
    DROP CONSTRAINT IF EXISTS "StudentProfile_userId_fkey";
ALTER TABLE "StudentProfile" 
    ADD CONSTRAINT "StudentProfile_userId_fkey" 
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Insert default organization
INSERT INTO "Organization" ("id", "name", "slug", "brandName", "supportEmail", "subscribedModules", "status")
VALUES ('default-org-id', 'Default Organization', 'default', 'CMS Platform', 'support@example.com', ARRAY['module-cms', 'module-campus-partner']::TEXT[], 'ACTIVE')
ON CONFLICT ("id") DO NOTHING;

-- Grant necessary permissions
GRANT ALL ON ALL TABLES IN SCHEMA public TO PUBLIC;
