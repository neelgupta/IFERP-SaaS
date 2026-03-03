-- Migration 090: Conference Registration Schema
-- Phase 1 of Conference Registration Flow
-- Creates Registration table, RegistrationParticipant table,
-- and adds registrationId FK to ConferencePass, Payment, and Submission

-- ============================================================
-- 1.1: Create Registration table
-- ============================================================
CREATE TABLE IF NOT EXISTS "Registration" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,

    -- Core relationships
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "conferenceId" TEXT NOT NULL REFERENCES "Conference"("id") ON DELETE CASCADE,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "categoryId" TEXT REFERENCES "RegistrationCategory"("id") ON DELETE SET NULL,

    -- Registration identifiers
    "registrationNumber" TEXT UNIQUE,

    -- Registration details
    "registrationType" TEXT NOT NULL DEFAULT 'ATTENDEE'
        CHECK ("registrationType" IN ('ATTENDEE', 'PRESENTER', 'AUTHOR', 'SPEAKER', 'STUDENT', 'VIRTUAL', 'DELEGATE')),
    "participationMode" TEXT NOT NULL DEFAULT 'IN_PERSON'
        CHECK ("participationMode" IN ('IN_PERSON', 'VIRTUAL')),
    "presentationType" TEXT DEFAULT 'LISTENER'
        CHECK ("presentationType" IN ('LISTENER', 'PLENARY_SPEAKER', 'POSTER', 'ORAL')),

    -- Status tracking
    "status" TEXT NOT NULL DEFAULT 'PENDING'
        CHECK ("status" IN ('PENDING', 'CONFIRMED', 'CANCELLED', 'WAITLISTED', 'CHECKED_IN', 'NO_SHOW', 'REFUNDED')),
    "registrationStep" INTEGER NOT NULL DEFAULT 1,
    "isPaid" BOOLEAN NOT NULL DEFAULT false,

    -- Pricing
    "pricingTier" TEXT DEFAULT 'STANDARD'
        CHECK ("pricingTier" IN ('EARLY_BIRD', 'STANDARD', 'ON_SPOT', 'COMPLIMENTARY')),
    "unitPrice" NUMERIC(10,2) DEFAULT 0,
    "totalAmount" NUMERIC(10,2) DEFAULT 0,
    "currency" TEXT DEFAULT 'INR',
    "groupSize" INTEGER NOT NULL DEFAULT 1,

    -- Referral & UTM tracking
    "referralSource" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,

    -- Check-in
    "checkedInAt" TIMESTAMP,
    "checkedInBy" TEXT REFERENCES "User"("id") ON DELETE SET NULL,

    -- Logistics
    "dietaryRequirements" TEXT,
    "accessibilityNeeds" TEXT,
    "specialRequests" TEXT,

    -- Metadata
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes for Registration
CREATE INDEX IF NOT EXISTS "idx_registration_user" ON "Registration"("userId");
CREATE INDEX IF NOT EXISTS "idx_registration_conference" ON "Registration"("conferenceId");
CREATE INDEX IF NOT EXISTS "idx_registration_org" ON "Registration"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_registration_category" ON "Registration"("categoryId");
CREATE INDEX IF NOT EXISTS "idx_registration_status" ON "Registration"("status");
CREATE INDEX IF NOT EXISTS "idx_registration_is_paid" ON "Registration"("isPaid");
CREATE INDEX IF NOT EXISTS "idx_registration_number" ON "Registration"("registrationNumber");
CREATE INDEX IF NOT EXISTS "idx_registration_referral" ON "Registration"("referralSource");
CREATE INDEX IF NOT EXISTS "idx_registration_created" ON "Registration"("createdAt");

-- Composite index for common query: conference + status
CREATE INDEX IF NOT EXISTS "idx_registration_conf_status" ON "Registration"("conferenceId", "status");

-- Unique constraint: one registration per user per conference
CREATE UNIQUE INDEX IF NOT EXISTS "idx_registration_user_conference" ON "Registration"("userId", "conferenceId");

-- ============================================================
-- 1.2: Create RegistrationParticipant table (for group registrations)
-- ============================================================
CREATE TABLE IF NOT EXISTS "RegistrationParticipant" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "registrationId" TEXT NOT NULL REFERENCES "Registration"("id") ON DELETE CASCADE,
    "conferenceId" TEXT NOT NULL REFERENCES "Conference"("id") ON DELETE CASCADE,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,

    -- Participant details
    "fullName" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "phoneCountryCode" TEXT DEFAULT '+91',
    "whatsappNumber" TEXT,
    "whatsappCountryCode" TEXT DEFAULT '+91',
    "sameWhatsappAsPhone" BOOLEAN DEFAULT true,

    -- Participant order (1 = primary registrant)
    "participantOrder" INTEGER NOT NULL DEFAULT 1,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,

    -- Pass linkage
    "conferencePassId" TEXT REFERENCES "ConferencePass"("id") ON DELETE SET NULL,

    -- Check-in
    "checkedInAt" TIMESTAMP,
    "checkedInBy" TEXT REFERENCES "User"("id") ON DELETE SET NULL,

    -- Metadata
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes for RegistrationParticipant
CREATE INDEX IF NOT EXISTS "idx_reg_participant_registration" ON "RegistrationParticipant"("registrationId");
CREATE INDEX IF NOT EXISTS "idx_reg_participant_conference" ON "RegistrationParticipant"("conferenceId");
CREATE INDEX IF NOT EXISTS "idx_reg_participant_org" ON "RegistrationParticipant"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_reg_participant_email" ON "RegistrationParticipant"("email");
CREATE INDEX IF NOT EXISTS "idx_reg_participant_pass" ON "RegistrationParticipant"("conferencePassId");

-- ============================================================
-- 1.3: Add registrationId FK to ConferencePass
-- ============================================================
ALTER TABLE "ConferencePass"
    ADD COLUMN IF NOT EXISTS "registrationId" TEXT REFERENCES "Registration"("id") ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS "idx_conference_pass_registration" ON "ConferencePass"("registrationId");

-- ============================================================
-- 1.4: Add registrationId FK to Payment
-- ============================================================
ALTER TABLE "Payment"
    ADD COLUMN IF NOT EXISTS "registrationId" TEXT REFERENCES "Registration"("id") ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS "idx_payment_registration" ON "Payment"("registrationId");

-- ============================================================
-- 1.5: Add registrationId FK to Submission
-- ============================================================
ALTER TABLE "Submission"
    ADD COLUMN IF NOT EXISTS "registrationId" TEXT REFERENCES "Registration"("id") ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS "idx_submission_registration" ON "Submission"("registrationId");

-- ============================================================
-- Add onSpotPrice column to RegistrationCategory if missing
-- ============================================================
ALTER TABLE "RegistrationCategory"
    ADD COLUMN IF NOT EXISTS "onSpotPrice" NUMERIC(10,2);

ALTER TABLE "RegistrationCategory"
    ADD COLUMN IF NOT EXISTS "standardPrice" NUMERIC(10,2);

-- ============================================================
-- RLS Policies for Registration
-- ============================================================
ALTER TABLE "Registration" ENABLE ROW LEVEL SECURITY;

-- Org isolation: users can only see registrations in their organization
CREATE POLICY "registration_org_isolation" ON "Registration"
    FOR ALL
    USING ("organizationId" = current_setting('app.current_organization_id', true));

-- Users can see their own registrations
CREATE POLICY "registration_select_own" ON "Registration"
    FOR SELECT
    USING ("userId" = current_setting('app.current_user_id', true));

-- ============================================================
-- RLS Policies for RegistrationParticipant
-- ============================================================
ALTER TABLE "RegistrationParticipant" ENABLE ROW LEVEL SECURITY;

-- Org isolation
CREATE POLICY "reg_participant_org_isolation" ON "RegistrationParticipant"
    FOR ALL
    USING ("organizationId" = current_setting('app.current_organization_id', true));
