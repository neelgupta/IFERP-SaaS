-- Create schema and extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
CREATE TYPE "UserRole" AS ENUM ('AUTHOR', 'REVIEWER', 'EDITORIAL', 'ADMIN', 'EVENT_MANAGER', 'SALES_TEAM');
CREATE TYPE "SubscriptionPlan" AS ENUM ('BASIC', 'PRO', 'ENTERPRISE');
CREATE TYPE "BillingCycle" AS ENUM ('MONTHLY', 'ANNUAL');
CREATE TYPE "OrgStatus" AS ENUM ('TRIAL', 'ACTIVE', 'SUSPENDED', 'CANCELLED', 'EXPIRED');
CREATE TYPE "SubmissionStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'REVISION_REQUIRED', 'RESUBMITTED', 'ACCEPTED', 'REJECTED', 'CAMERA_READY', 'PUBLISHED');
CREATE TYPE "SubmissionType" AS ENUM ('FULL_PAPER', 'SHORT_PAPER', 'POSTER', 'DEMO');
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'DECLINED');
CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED');
CREATE TYPE "PaymentStatus" AS ENUM ('UNPAID', 'PENDING', 'PAID', 'REFUNDED', 'EXEMPTED', 'WAIVED');
CREATE TYPE "CertificateType" AS ENUM ('PARTICIPATION', 'PRESENTATION', 'BEST_PAPER', 'REVIEWER');
CREATE TYPE "NotificationType" AS ENUM ('SUBMISSION', 'REVIEW', 'PAYMENT', 'CERTIFICATE', 'DEADLINE', 'SYSTEM');
CREATE TYPE "CameraReadyStatus" AS ENUM ('PENDING', 'SUBMITTED', 'APPROVED', 'REJECTED');
CREATE TYPE "ConferenceStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ONGOING', 'CLOSED', 'ARCHIVED');
CREATE TYPE "SupportTier" AS ENUM ('TIER_1_PREMIUM', 'TIER_2_BASIC', 'TIER_3_COMMUNITY');

-- Organizations table
CREATE TABLE "Organization" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "slug" TEXT UNIQUE NOT NULL,
  "subdomain" TEXT UNIQUE NOT NULL,
  "primaryDomain" TEXT,
  "domainVerified" BOOLEAN DEFAULT false,
  "domainVerificationToken" TEXT,
  "brandName" TEXT NOT NULL,
  "logoUrl" TEXT,
  "faviconUrl" TEXT,
  "primaryColor" TEXT DEFAULT '#3B82F6',
  "secondaryColor" TEXT DEFAULT '#10B981',
  "accentColor" TEXT,
  "metaTitle" TEXT,
  "metaDescription" TEXT,
  "ogImageUrl" TEXT,
  "twitterHandle" TEXT,
  "googleSiteVerification" TEXT,
  "googleAnalyticsId" TEXT,
  "structuredDataEnabled" BOOLEAN DEFAULT true,
  "supportEmail" TEXT NOT NULL,
  "contactEmail" TEXT NOT NULL,
  "phone" TEXT,
  "address" TEXT,
  "plan" "SubscriptionPlan" DEFAULT 'BASIC',
  "status" "OrgStatus" DEFAULT 'TRIAL',
  "supportTier" "SupportTier" DEFAULT 'TIER_2_BASIC',
  "billingCycle" "BillingCycle" DEFAULT 'MONTHLY',
  "trialEndsAt" TIMESTAMP,
  "subscriptionStartedAt" TIMESTAMP,
  "subscriptionEndsAt" TIMESTAMP,
  "enabledFeatures" TEXT[] DEFAULT ARRAY['submissions', 'reviews', 'payments'],
  "subscribedModules" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "suspendedModules" JSONB,
  "maxConferences" INTEGER DEFAULT 5,
  "maxUsers" INTEGER DEFAULT 100,
  "maxSubmissions" INTEGER DEFAULT 500,
  "maxStorageGB" INTEGER DEFAULT 10,
  "timezone" TEXT DEFAULT 'UTC',
  "locale" TEXT DEFAULT 'en',
  "currency" TEXT DEFAULT 'USD',
  "isActive" BOOLEAN DEFAULT true,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "lastActivityAt" TIMESTAMP
);

CREATE INDEX "Organization_slug_idx" ON "Organization"("slug");
CREATE INDEX "Organization_status_idx" ON "Organization"("status");

-- Users table
CREATE TABLE "User" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT,
  "firstName" TEXT,
  "lastName" TEXT,
  "phone" TEXT,
  "country" TEXT,
  "avatarUrl" TEXT,
  "isEmailVerified" BOOLEAN DEFAULT false,
  "isProfileComplete" BOOLEAN DEFAULT false,
  "role" "UserRole" DEFAULT 'AUTHOR',
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "lastLoginAt" TIMESTAMP
);

CREATE UNIQUE INDEX "User_organizationId_email_idx" ON "User"("organizationId", "email");
CREATE INDEX "User_organizationId_idx" ON "User"("organizationId");
CREATE INDEX "User_email_idx" ON "User"("email");

-- Sessions table
CREATE TABLE "Session" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "token" TEXT UNIQUE NOT NULL,
  "organizationId" TEXT,
  "expiresAt" TIMESTAMP NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "Session_userId_idx" ON "Session"("userId");
CREATE INDEX "Session_token_idx" ON "Session"("token");

-- OTP Codes table
CREATE TABLE "OTPCode" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "code" TEXT UNIQUE NOT NULL,
  "expiresAt" TIMESTAMP NOT NULL,
  "usedAt" TIMESTAMP,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "OTPCode_userId_idx" ON "OTPCode"("userId");
CREATE INDEX "OTPCode_code_idx" ON "OTPCode"("code");

-- Conferences table
CREATE TABLE "Conference" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "shortName" TEXT NOT NULL,
  "description" TEXT,
  "startDate" TIMESTAMP NOT NULL,
  "endDate" TIMESTAMP NOT NULL,
  "submissionStartDate" TIMESTAMP NOT NULL,
  "submissionDeadline" TIMESTAMP NOT NULL,
  "registrationDeadline" TIMESTAMP NOT NULL,
  "cameraReadyDeadline" TIMESTAMP,
  "location" TEXT NOT NULL,
  "website" TEXT,
  "logoUrl" TEXT,
  "bannerUrl" TEXT,
  "status" "ConferenceStatus" DEFAULT 'DRAFT',
  "isDeleted" BOOLEAN DEFAULT false,
  "createdBy" TEXT NOT NULL,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "slug" TEXT,
  "metaTitle" TEXT,
  "metaDescription" TEXT,
  "keywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "ogImageUrl" TEXT,
  "isPublic" BOOLEAN DEFAULT true,
  "noIndex" BOOLEAN DEFAULT false
);

CREATE INDEX "Conference_organizationId_idx" ON "Conference"("organizationId");
CREATE INDEX "Conference_status_idx" ON "Conference"("status");
CREATE UNIQUE INDEX "Conference_organizationId_slug_idx" ON "Conference"("organizationId", "slug");

-- Tracks table
CREATE TABLE "Track" (
  "id" TEXT PRIMARY KEY,
  "conferenceId" TEXT NOT NULL REFERENCES "Conference"("id") ON DELETE CASCADE,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "sortOrder" INTEGER DEFAULT 0,
  "isActive" BOOLEAN DEFAULT true,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "Track_conferenceId_idx" ON "Track"("conferenceId");
CREATE INDEX "Track_organizationId_idx" ON "Track"("organizationId");

-- Submissions table
CREATE TABLE "Submission" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
  "conferenceId" TEXT NOT NULL REFERENCES "Conference"("id") ON DELETE CASCADE,
  "trackId" TEXT REFERENCES "Track"("id") ON DELETE SET NULL,
  "authorId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "title" TEXT NOT NULL,
  "abstract" TEXT NOT NULL,
  "keywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "type" "SubmissionType" DEFAULT 'FULL_PAPER',
  "status" "SubmissionStatus" DEFAULT 'DRAFT',
  "currentVersion" INTEGER DEFAULT 1,
  "submittedAt" TIMESTAMP,
  "lastUpdatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "plagiarismScore" FLOAT,
  "plagiarismReportUrl" TEXT,
  "plagiarismCheckedAt" TIMESTAMP,
  "paymentStatus" "PaymentStatus" DEFAULT 'PENDING',
  "paymentId" TEXT,
  "paymentDate" TIMESTAMP,
  "cameraReadyStatus" "CameraReadyStatus",
  "cameraReadySubmittedAt" TIMESTAMP,
  "cameraReadyApprovedAt" TIMESTAMP
);

CREATE INDEX "Submission_organizationId_idx" ON "Submission"("organizationId");
CREATE INDEX "Submission_conferenceId_idx" ON "Submission"("conferenceId");
CREATE INDEX "Submission_authorId_idx" ON "Submission"("authorId");
CREATE INDEX "Submission_status_idx" ON "Submission"("status");

-- More tables continue in next migration file...
