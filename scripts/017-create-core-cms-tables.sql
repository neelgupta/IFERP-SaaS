-- Migration: Create Core CMS Tables for Organization Admin
-- Tables: Conference, Submission, Paper, Review, Reviewer, Payment, Certificate, Session, SessionSlot

-- ============================================================
-- 1. CONFERENCE TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS "Conference" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "shortDescription" TEXT,
    "startDate" TIMESTAMP NOT NULL,
    "endDate" TIMESTAMP NOT NULL,
    "submissionDeadline" TIMESTAMP,
    "reviewDeadline" TIMESTAMP,
    "registrationDeadline" TIMESTAMP,
    "earlyBirdDeadline" TIMESTAMP,
    "venue" TEXT,
    "city" TEXT,
    "country" TEXT,
    "address" TEXT,
    "isVirtual" BOOLEAN DEFAULT FALSE,
    "virtualPlatformUrl" TEXT,
    "websiteUrl" TEXT,
    "contactEmail" TEXT,
    "maxAttendees" INTEGER,
    "currentAttendees" INTEGER DEFAULT 0,
    "registrationFee" DECIMAL(10,2),
    "earlyBirdFee" DECIMAL(10,2),
    "currency" TEXT DEFAULT 'USD',
    "status" TEXT DEFAULT 'DRAFT' CHECK ("status" IN ('DRAFT', 'PUBLISHED', 'ONGOING', 'COMPLETED', 'CANCELLED')),
    "isPublished" BOOLEAN DEFAULT FALSE,
    "logoUrl" TEXT,
    "bannerUrl" TEXT,
    "topics" JSONB DEFAULT '[]',
    "tracks" JSONB DEFAULT '[]',
    "sponsors" JSONB DEFAULT '[]',
    "committees" JSONB DEFAULT '[]',
    "settings" JSONB DEFAULT '{}',
    "metadata" JSONB DEFAULT '{}',
    "createdBy" TEXT REFERENCES "User"("id"),
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE("organizationId", "slug")
);

CREATE INDEX IF NOT EXISTS "idx_conference_org" ON "Conference"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_conference_status" ON "Conference"("status");
CREATE INDEX IF NOT EXISTS "idx_conference_dates" ON "Conference"("startDate", "endDate");

-- ============================================================
-- 2. REVIEWER TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS "Reviewer" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "userId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
    "conferenceId" TEXT REFERENCES "Conference"("id") ON DELETE CASCADE,
    "email" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "affiliation" TEXT,
    "title" TEXT,
    "expertise" JSONB DEFAULT '[]',
    "topics" JSONB DEFAULT '[]',
    "bio" TEXT,
    "maxAssignments" INTEGER DEFAULT 5,
    "currentAssignments" INTEGER DEFAULT 0,
    "completedReviews" INTEGER DEFAULT 0,
    "averageRating" DECIMAL(3,2),
    "status" TEXT DEFAULT 'PENDING' CHECK ("status" IN ('PENDING', 'INVITED', 'ACCEPTED', 'DECLINED', 'ACTIVE', 'INACTIVE')),
    "invitedAt" TIMESTAMP,
    "acceptedAt" TIMESTAMP,
    "declinedAt" TIMESTAMP,
    "invitationToken" TEXT,
    "invitationExpiresAt" TIMESTAMP,
    "notes" TEXT,
    "isActive" BOOLEAN DEFAULT TRUE,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE("organizationId", "email", "conferenceId")
);

CREATE INDEX IF NOT EXISTS "idx_reviewer_org" ON "Reviewer"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_reviewer_conference" ON "Reviewer"("conferenceId");
CREATE INDEX IF NOT EXISTS "idx_reviewer_user" ON "Reviewer"("userId");
CREATE INDEX IF NOT EXISTS "idx_reviewer_status" ON "Reviewer"("status");

-- ============================================================
-- 3. SUBMISSION TABLE (Papers/Abstracts submitted to conferences)
-- ============================================================
CREATE TABLE IF NOT EXISTS "Submission" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "conferenceId" TEXT NOT NULL REFERENCES "Conference"("id") ON DELETE CASCADE,
    "submissionNumber" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "abstract" TEXT,
    "keywords" JSONB DEFAULT '[]',
    "topics" JSONB DEFAULT '[]',
    "track" TEXT,
    "type" TEXT DEFAULT 'PAPER' CHECK ("type" IN ('PAPER', 'ABSTRACT', 'POSTER', 'WORKSHOP', 'TUTORIAL', 'DEMO')),
    "status" TEXT DEFAULT 'SUBMITTED' CHECK ("status" IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'REVISION_REQUIRED', 'REVISED', 'ACCEPTED', 'CONDITIONALLY_ACCEPTED', 'REJECTED', 'WITHDRAWN', 'PUBLISHED')),
    "submittedBy" TEXT NOT NULL REFERENCES "User"("id"),
    "correspondingAuthorId" TEXT REFERENCES "User"("id"),
    "authors" JSONB DEFAULT '[]',
    "fileUrl" TEXT,
    "fileName" TEXT,
    "fileSize" INTEGER,
    "blindedFileUrl" TEXT,
    "supplementaryFiles" JSONB DEFAULT '[]',
    "plagiarismScore" DECIMAL(5,2),
    "plagiarismReportUrl" TEXT,
    "plagiarismCheckedAt" TIMESTAMP,
    "reviewScore" DECIMAL(5,2),
    "reviewCount" INTEGER DEFAULT 0,
    "decisionDate" TIMESTAMP,
    "decisionBy" TEXT REFERENCES "User"("id"),
    "decisionNotes" TEXT,
    "cameraReadyUrl" TEXT,
    "cameraReadyDeadline" TIMESTAMP,
    "cameraReadySubmittedAt" TIMESTAMP,
    "presentationType" TEXT,
    "sessionId" TEXT,
    "isPresented" BOOLEAN DEFAULT FALSE,
    "presentedAt" TIMESTAMP,
    "certificateGenerated" BOOLEAN DEFAULT FALSE,
    "metadata" JSONB DEFAULT '{}',
    "submittedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE("organizationId", "submissionNumber")
);

CREATE INDEX IF NOT EXISTS "idx_submission_org" ON "Submission"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_submission_conference" ON "Submission"("conferenceId");
CREATE INDEX IF NOT EXISTS "idx_submission_status" ON "Submission"("status");
CREATE INDEX IF NOT EXISTS "idx_submission_submitter" ON "Submission"("submittedBy");
CREATE INDEX IF NOT EXISTS "idx_submission_type" ON "Submission"("type");

-- ============================================================
-- 4. REVIEW TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS "Review" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "submissionId" TEXT NOT NULL REFERENCES "Submission"("id") ON DELETE CASCADE,
    "reviewerId" TEXT NOT NULL REFERENCES "Reviewer"("id") ON DELETE CASCADE,
    "conferenceId" TEXT NOT NULL REFERENCES "Conference"("id") ON DELETE CASCADE,
    "assignedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "assignedBy" TEXT REFERENCES "User"("id"),
    "dueDate" TIMESTAMP,
    "status" TEXT DEFAULT 'ASSIGNED' CHECK ("status" IN ('ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'DECLINED', 'OVERDUE', 'REASSIGNED')),
    "overallScore" DECIMAL(5,2),
    "confidenceScore" DECIMAL(5,2),
    "recommendation" TEXT CHECK ("recommendation" IN ('STRONG_ACCEPT', 'ACCEPT', 'WEAK_ACCEPT', 'BORDERLINE', 'WEAK_REJECT', 'REJECT', 'STRONG_REJECT')),
    "scores" JSONB DEFAULT '{}',
    "commentsToAuthors" TEXT,
    "commentsToChairs" TEXT,
    "internalNotes" TEXT,
    "strengths" TEXT,
    "weaknesses" TEXT,
    "questionsForAuthors" TEXT,
    "isBlinded" BOOLEAN DEFAULT TRUE,
    "startedAt" TIMESTAMP,
    "completedAt" TIMESTAMP,
    "lastEditedAt" TIMESTAMP,
    "declinedAt" TIMESTAMP,
    "declineReason" TEXT,
    "reminderSentAt" TIMESTAMP,
    "reminderCount" INTEGER DEFAULT 0,
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE("submissionId", "reviewerId")
);

CREATE INDEX IF NOT EXISTS "idx_review_org" ON "Review"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_review_submission" ON "Review"("submissionId");
CREATE INDEX IF NOT EXISTS "idx_review_reviewer" ON "Review"("reviewerId");
CREATE INDEX IF NOT EXISTS "idx_review_conference" ON "Review"("conferenceId");
CREATE INDEX IF NOT EXISTS "idx_review_status" ON "Review"("status");

-- ============================================================
-- 5. PAYMENT TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS "Payment" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "conferenceId" TEXT REFERENCES "Conference"("id") ON DELETE SET NULL,
    "userId" TEXT NOT NULL REFERENCES "User"("id"),
    "submissionId" TEXT REFERENCES "Submission"("id") ON DELETE SET NULL,
    "paymentNumber" TEXT NOT NULL,
    "type" TEXT NOT NULL CHECK ("type" IN ('REGISTRATION', 'SUBMISSION', 'PUBLICATION', 'MEMBERSHIP', 'OTHER')),
    "amount" DECIMAL(10,2) NOT NULL,
    "currency" TEXT DEFAULT 'USD',
    "exchangeRate" DECIMAL(10,6) DEFAULT 1,
    "amountInBaseCurrency" DECIMAL(10,2),
    "taxAmount" DECIMAL(10,2) DEFAULT 0,
    "discountAmount" DECIMAL(10,2) DEFAULT 0,
    "totalAmount" DECIMAL(10,2) NOT NULL,
    "status" TEXT DEFAULT 'PENDING' CHECK ("status" IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED', 'CANCELLED', 'EXPIRED')),
    "paymentMethod" TEXT,
    "gateway" TEXT,
    "gatewayTransactionId" TEXT,
    "gatewayResponse" JSONB DEFAULT '{}',
    "invoiceNumber" TEXT,
    "invoiceUrl" TEXT,
    "receiptUrl" TEXT,
    "billingName" TEXT,
    "billingEmail" TEXT,
    "billingAddress" JSONB DEFAULT '{}',
    "paidAt" TIMESTAMP,
    "refundedAt" TIMESTAMP,
    "refundAmount" DECIMAL(10,2),
    "refundReason" TEXT,
    "failureReason" TEXT,
    "metadata" JSONB DEFAULT '{}',
    "notes" TEXT,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE("organizationId", "paymentNumber")
);

CREATE INDEX IF NOT EXISTS "idx_payment_org" ON "Payment"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_payment_user" ON "Payment"("userId");
CREATE INDEX IF NOT EXISTS "idx_payment_conference" ON "Payment"("conferenceId");
CREATE INDEX IF NOT EXISTS "idx_payment_status" ON "Payment"("status");
CREATE INDEX IF NOT EXISTS "idx_payment_gateway_txn" ON "Payment"("gatewayTransactionId");

-- ============================================================
-- 6. CERTIFICATE TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS "Certificate" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "conferenceId" TEXT NOT NULL REFERENCES "Conference"("id") ON DELETE CASCADE,
    "userId" TEXT REFERENCES "User"("id"),
    "submissionId" TEXT REFERENCES "Submission"("id") ON DELETE SET NULL,
    "certificateNumber" TEXT NOT NULL,
    "type" TEXT NOT NULL CHECK ("type" IN ('PARTICIPATION', 'PRESENTATION', 'PUBLICATION', 'BEST_PAPER', 'REVIEWER', 'COMMITTEE', 'ORGANIZER', 'SPONSOR', 'OTHER')),
    "recipientName" TEXT NOT NULL,
    "recipientEmail" TEXT,
    "recipientAffiliation" TEXT,
    "title" TEXT,
    "paperTitle" TEXT,
    "description" TEXT,
    "templateId" TEXT,
    "templateData" JSONB DEFAULT '{}',
    "fileUrl" TEXT,
    "fileName" TEXT,
    "status" TEXT DEFAULT 'GENERATED' CHECK ("status" IN ('PENDING', 'GENERATED', 'SENT', 'DOWNLOADED', 'REVOKED')),
    "generatedAt" TIMESTAMP,
    "sentAt" TIMESTAMP,
    "downloadedAt" TIMESTAMP,
    "downloadCount" INTEGER DEFAULT 0,
    "revokedAt" TIMESTAMP,
    "revokeReason" TEXT,
    "verificationCode" TEXT,
    "verificationUrl" TEXT,
    "expiresAt" TIMESTAMP,
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE("organizationId", "certificateNumber")
);

CREATE INDEX IF NOT EXISTS "idx_certificate_org" ON "Certificate"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_certificate_conference" ON "Certificate"("conferenceId");
CREATE INDEX IF NOT EXISTS "idx_certificate_user" ON "Certificate"("userId");
CREATE INDEX IF NOT EXISTS "idx_certificate_submission" ON "Certificate"("submissionId");
CREATE INDEX IF NOT EXISTS "idx_certificate_type" ON "Certificate"("type");
CREATE INDEX IF NOT EXISTS "idx_certificate_verification" ON "Certificate"("verificationCode");

-- ============================================================
-- 7. SESSION TABLE (Conference Sessions/Tracks)
-- ============================================================
CREATE TABLE IF NOT EXISTS "Session" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "conferenceId" TEXT NOT NULL REFERENCES "Conference"("id") ON DELETE CASCADE,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "track" TEXT,
    "type" TEXT DEFAULT 'PRESENTATION' CHECK ("type" IN ('PRESENTATION', 'WORKSHOP', 'TUTORIAL', 'PANEL', 'KEYNOTE', 'POSTER', 'DEMO', 'NETWORKING', 'BREAK', 'OTHER')),
    "date" DATE NOT NULL,
    "startTime" TIME NOT NULL,
    "endTime" TIME NOT NULL,
    "timezone" TEXT DEFAULT 'UTC',
    "room" TEXT,
    "building" TEXT,
    "virtualLink" TEXT,
    "isVirtual" BOOLEAN DEFAULT FALSE,
    "maxCapacity" INTEGER,
    "currentAttendees" INTEGER DEFAULT 0,
    "chairId" TEXT REFERENCES "User"("id"),
    "chairName" TEXT,
    "coChairId" TEXT REFERENCES "User"("id"),
    "coChairName" TEXT,
    "status" TEXT DEFAULT 'SCHEDULED' CHECK ("status" IN ('DRAFT', 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    "isPublished" BOOLEAN DEFAULT FALSE,
    "recordingUrl" TEXT,
    "slidesUrl" TEXT,
    "sortOrder" INTEGER DEFAULT 0,
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "idx_session_org" ON "Session"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_session_conference" ON "Session"("conferenceId");
CREATE INDEX IF NOT EXISTS "idx_session_date" ON "Session"("date");
CREATE INDEX IF NOT EXISTS "idx_session_type" ON "Session"("type");

-- ============================================================
-- 8. SESSION_SLOT TABLE (Individual presentation slots within sessions)
-- ============================================================
CREATE TABLE IF NOT EXISTS "SessionSlot" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "sessionId" TEXT NOT NULL REFERENCES "Session"("id") ON DELETE CASCADE,
    "submissionId" TEXT REFERENCES "Submission"("id") ON DELETE SET NULL,
    "slotNumber" INTEGER NOT NULL,
    "startTime" TIME NOT NULL,
    "endTime" TIME NOT NULL,
    "duration" INTEGER DEFAULT 15,
    "presenterName" TEXT,
    "presenterEmail" TEXT,
    "presenterAffiliation" TEXT,
    "title" TEXT,
    "abstract" TEXT,
    "type" TEXT DEFAULT 'PRESENTATION' CHECK ("type" IN ('PRESENTATION', 'KEYNOTE', 'INVITED', 'PANEL_DISCUSSION', 'QA', 'BREAK', 'OTHER')),
    "status" TEXT DEFAULT 'SCHEDULED' CHECK ("status" IN ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW')),
    "isPresented" BOOLEAN DEFAULT FALSE,
    "presentedAt" TIMESTAMP,
    "attendeeCount" INTEGER,
    "slidesUrl" TEXT,
    "recordingUrl" TEXT,
    "notes" TEXT,
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE("sessionId", "slotNumber")
);

CREATE INDEX IF NOT EXISTS "idx_slot_org" ON "SessionSlot"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_slot_session" ON "SessionSlot"("sessionId");
CREATE INDEX IF NOT EXISTS "idx_slot_submission" ON "SessionSlot"("submissionId");

-- ============================================================
-- 9. REGISTRATION TABLE (Conference Registrations)
-- ============================================================
CREATE TABLE IF NOT EXISTS "Registration" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "conferenceId" TEXT NOT NULL REFERENCES "Conference"("id") ON DELETE CASCADE,
    "userId" TEXT REFERENCES "User"("id"),
    "registrationNumber" TEXT NOT NULL,
    "type" TEXT DEFAULT 'ATTENDEE' CHECK ("type" IN ('ATTENDEE', 'PRESENTER', 'AUTHOR', 'REVIEWER', 'COMMITTEE', 'SPEAKER', 'SPONSOR', 'EXHIBITOR', 'STUDENT', 'VIRTUAL')),
    "status" TEXT DEFAULT 'PENDING' CHECK ("status" IN ('PENDING', 'CONFIRMED', 'CANCELLED', 'WAITLISTED', 'CHECKED_IN', 'NO_SHOW')),
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "affiliation" TEXT,
    "title" TEXT,
    "country" TEXT,
    "dietaryRequirements" TEXT,
    "accessibilityNeeds" TEXT,
    "paymentId" TEXT REFERENCES "Payment"("id"),
    "amount" DECIMAL(10,2),
    "currency" TEXT DEFAULT 'USD',
    "isPaid" BOOLEAN DEFAULT FALSE,
    "paidAt" TIMESTAMP,
    "badgePrinted" BOOLEAN DEFAULT FALSE,
    "badgePrintedAt" TIMESTAMP,
    "checkedInAt" TIMESTAMP,
    "checkedInBy" TEXT,
    "qrCode" TEXT,
    "sessionsRegistered" JSONB DEFAULT '[]',
    "certificateId" TEXT REFERENCES "Certificate"("id"),
    "notes" TEXT,
    "metadata" JSONB DEFAULT '{}',
    "registeredAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE("organizationId", "registrationNumber"),
    UNIQUE("conferenceId", "email")
);

CREATE INDEX IF NOT EXISTS "idx_registration_org" ON "Registration"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_registration_conference" ON "Registration"("conferenceId");
CREATE INDEX IF NOT EXISTS "idx_registration_user" ON "Registration"("userId");
CREATE INDEX IF NOT EXISTS "idx_registration_email" ON "Registration"("email");
CREATE INDEX IF NOT EXISTS "idx_registration_status" ON "Registration"("status");

-- ============================================================
-- 10. Enable RLS on all tables
-- ============================================================
ALTER TABLE "Conference" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Reviewer" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Submission" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Review" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Payment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Certificate" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SessionSlot" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Registration" ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 11. Create RLS Policies for Organization Isolation
-- ============================================================

-- Conference Policies
CREATE POLICY "conference_org_isolation" ON "Conference" FOR ALL USING ("organizationId" = current_setting('app.organization_id', true));

-- Reviewer Policies
CREATE POLICY "reviewer_org_isolation" ON "Reviewer" FOR ALL USING ("organizationId" = current_setting('app.organization_id', true));

-- Submission Policies
CREATE POLICY "submission_org_isolation" ON "Submission" FOR ALL USING ("organizationId" = current_setting('app.organization_id', true));

-- Review Policies
CREATE POLICY "review_org_isolation" ON "Review" FOR ALL USING ("organizationId" = current_setting('app.organization_id', true));

-- Payment Policies
CREATE POLICY "payment_org_isolation" ON "Payment" FOR ALL USING ("organizationId" = current_setting('app.organization_id', true));

-- Certificate Policies
CREATE POLICY "certificate_org_isolation" ON "Certificate" FOR ALL USING ("organizationId" = current_setting('app.organization_id', true));

-- Session Policies
CREATE POLICY "session_org_isolation" ON "Session" FOR ALL USING ("organizationId" = current_setting('app.organization_id', true));

-- SessionSlot Policies
CREATE POLICY "sessionslot_org_isolation" ON "SessionSlot" FOR ALL USING ("organizationId" = current_setting('app.organization_id', true));

-- Registration Policies
CREATE POLICY "registration_org_isolation" ON "Registration" FOR ALL USING ("organizationId" = current_setting('app.organization_id', true));

-- ============================================================
-- 12. Create sequence numbers for auto-incrementing numbers
-- ============================================================
CREATE SEQUENCE IF NOT EXISTS submission_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS payment_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS certificate_number_seq START 1000;
CREATE SEQUENCE IF NOT EXISTS registration_number_seq START 1000;
