-- Migration: Co-Author System Tables
-- Description: Creates tables for managing submission co-authors with invitation and authentication flow

-- SubmissionAuthor table - Links authors to submissions with roles and permissions
CREATE TABLE IF NOT EXISTS "SubmissionAuthor" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "submissionId" TEXT NOT NULL REFERENCES "Submission"("id") ON DELETE CASCADE,
    "userId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    
    -- Author details (copied from User or entered manually for unregistered)
    "email" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "affiliation" TEXT,
    "country" TEXT,
    "orcid" TEXT,
    "phone" TEXT,
    "phoneCountryCode" TEXT,
    
    -- Role and order
    "role" TEXT NOT NULL DEFAULT 'co-author' CHECK ("role" IN ('primary', 'secondary', 'co-author')),
    "authorOrder" INTEGER NOT NULL DEFAULT 1,
    "isCorresponding" BOOLEAN NOT NULL DEFAULT false,
    
    -- Invitation tracking
    "invitationToken" TEXT UNIQUE,
    "invitationSentAt" TIMESTAMP,
    "invitationExpiresAt" TIMESTAMP,
    "invitationAcceptedAt" TIMESTAMP,
    "invitationStatus" TEXT DEFAULT 'pending' CHECK ("invitationStatus" IN ('pending', 'sent', 'accepted', 'declined', 'expired')),
    
    -- Permissions
    "canMakePayment" BOOLEAN NOT NULL DEFAULT false,
    "canViewComments" BOOLEAN NOT NULL DEFAULT true,
    "canDownloadCertificate" BOOLEAN NOT NULL DEFAULT true,
    "canDownloadAcceptanceLetter" BOOLEAN NOT NULL DEFAULT true,
    
    -- Payment tracking
    "paymentMadeByThis" BOOLEAN NOT NULL DEFAULT false,
    "paymentId" TEXT REFERENCES "Payment"("id") ON DELETE SET NULL,
    
    -- Pass tracking
    "passId" TEXT REFERENCES "ConferencePass"("id") ON DELETE SET NULL,
    "passIssuedAt" TIMESTAMP,
    
    -- Certificate tracking
    "certificateId" TEXT REFERENCES "Certificate"("id") ON DELETE SET NULL,
    "certificateIssuedAt" TIMESTAMP,
    
    -- Metadata
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    
    -- Unique constraint: one author per email per submission
    UNIQUE("submissionId", "email")
);

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS "idx_submission_author_submission" ON "SubmissionAuthor"("submissionId");
CREATE INDEX IF NOT EXISTS "idx_submission_author_user" ON "SubmissionAuthor"("userId");
CREATE INDEX IF NOT EXISTS "idx_submission_author_email" ON "SubmissionAuthor"("email");
CREATE INDEX IF NOT EXISTS "idx_submission_author_org" ON "SubmissionAuthor"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_submission_author_token" ON "SubmissionAuthor"("invitationToken");
CREATE INDEX IF NOT EXISTS "idx_submission_author_role" ON "SubmissionAuthor"("role");

-- CoAuthorSession table - For co-author authentication sessions (separate from main user sessions)
CREATE TABLE IF NOT EXISTS "CoAuthorSession" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "submissionAuthorId" TEXT NOT NULL REFERENCES "SubmissionAuthor"("id") ON DELETE CASCADE,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    
    -- Session data
    "token" TEXT NOT NULL UNIQUE,
    "email" TEXT NOT NULL,
    "authMethod" TEXT NOT NULL CHECK ("authMethod" IN ('email_otp', 'whatsapp_otp', 'basic_details', 'existing_user')),
    
    -- Device info
    "userAgent" TEXT,
    "ipAddress" TEXT,
    "city" TEXT,
    "region" TEXT,
    "country" TEXT,
    
    -- Timing
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "lastActivityAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "expiresAt" TIMESTAMP NOT NULL,
    
    UNIQUE("token")
);

CREATE INDEX IF NOT EXISTS "idx_coauthor_session_token" ON "CoAuthorSession"("token");
CREATE INDEX IF NOT EXISTS "idx_coauthor_session_author" ON "CoAuthorSession"("submissionAuthorId");
CREATE INDEX IF NOT EXISTS "idx_coauthor_session_expires" ON "CoAuthorSession"("expiresAt");

-- CoAuthorOTP table - OTP codes for co-author authentication
CREATE TABLE IF NOT EXISTS "CoAuthorOTP" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "submissionAuthorId" TEXT NOT NULL REFERENCES "SubmissionAuthor"("id") ON DELETE CASCADE,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "code" TEXT NOT NULL,
    "type" TEXT NOT NULL CHECK ("type" IN ('email', 'whatsapp')),
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "expiresAt" TIMESTAMP NOT NULL,
    "usedAt" TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "idx_coauthor_otp_email" ON "CoAuthorOTP"("email");
CREATE INDEX IF NOT EXISTS "idx_coauthor_otp_author" ON "CoAuthorOTP"("submissionAuthorId");

-- Add coAuthorId column to ConferencePass if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'ConferencePass' AND column_name = 'coAuthorId') THEN
        ALTER TABLE "ConferencePass" ADD COLUMN "coAuthorId" TEXT REFERENCES "SubmissionAuthor"("id") ON DELETE SET NULL;
    END IF;
END $$;

-- Add coAuthorId column to Certificate if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'Certificate' AND column_name = 'coAuthorId') THEN
        ALTER TABLE "Certificate" ADD COLUMN "coAuthorId" TEXT REFERENCES "SubmissionAuthor"("id") ON DELETE SET NULL;
    END IF;
END $$;

-- Add paidByCoAuthorId to Payment if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'Payment' AND column_name = 'paidByCoAuthorId') THEN
        ALTER TABLE "Payment" ADD COLUMN "paidByCoAuthorId" TEXT REFERENCES "SubmissionAuthor"("id") ON DELETE SET NULL;
    END IF;
END $$;

-- Enable RLS on new tables
ALTER TABLE "SubmissionAuthor" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CoAuthorSession" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CoAuthorOTP" ENABLE ROW LEVEL SECURITY;

-- RLS Policies for SubmissionAuthor
CREATE POLICY "submission_author_org_isolation" ON "SubmissionAuthor"
    FOR ALL USING ("organizationId" = current_setting('app.organization_id', true));

-- RLS Policies for CoAuthorSession
CREATE POLICY "coauthor_session_org_isolation" ON "CoAuthorSession"
    FOR ALL USING ("organizationId" = current_setting('app.organization_id', true));

-- Function to update timestamps
CREATE OR REPLACE FUNCTION update_submission_author_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW."updatedAt" = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for SubmissionAuthor
DROP TRIGGER IF EXISTS update_submission_author_timestamp ON "SubmissionAuthor";
CREATE TRIGGER update_submission_author_timestamp
    BEFORE UPDATE ON "SubmissionAuthor"
    FOR EACH ROW
    EXECUTE FUNCTION update_submission_author_timestamp();

-- Comments for documentation
COMMENT ON TABLE "SubmissionAuthor" IS 'Links authors (primary, secondary, co-authors) to submissions with invitation and permission tracking';
COMMENT ON TABLE "CoAuthorSession" IS 'Stores authenticated sessions for co-authors accessing the paper tracking portal';
COMMENT ON TABLE "CoAuthorOTP" IS 'Stores OTP codes for co-author email/whatsapp verification';
COMMENT ON COLUMN "SubmissionAuthor"."role" IS 'primary: main submitter, secondary: can make payments, co-author: view-only';
COMMENT ON COLUMN "SubmissionAuthor"."canMakePayment" IS 'Only true for primary and secondary authors by default';
