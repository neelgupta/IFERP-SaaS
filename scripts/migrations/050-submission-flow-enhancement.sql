-- Migration: Enhanced Submission Flow
-- Description: Adds tables and columns for enhanced submission flow including
--              drafts, add-ons, conference passes, invoices, and enhanced author details
-- Date: 2026-01-24

-- ============================================================
-- 1. ENHANCE SUBMISSION TABLE - Add new columns
-- ============================================================

-- Add participantMode column (physical/virtual)
ALTER TABLE "Submission" ADD COLUMN IF NOT EXISTS "participantMode" TEXT CHECK ("participantMode" IN ('physical', 'virtual'));

-- Add paperType column for specific paper categorization
ALTER TABLE "Submission" ADD COLUMN IF NOT EXISTS "paperType" TEXT;

-- Add enhanced co-authors structure (will store detailed author info)
-- Note: coAuthors JSONB already exists, but we're documenting the new structure
-- Structure: [{
--   id, firstName, lastName, email, organization, country,
--   mobileCountryCode, mobile, whatsappCountryCode, whatsapp,
--   orcid, scopusId, department, designation, userType,
--   isPrimary, isCorresponding
-- }]

-- Add registration category for payment
ALTER TABLE "Submission" ADD COLUMN IF NOT EXISTS "registrationCategory" TEXT CHECK ("registrationCategory" IN ('student', 'group_student', 'delegate', 'group_delegate'));
ALTER TABLE "Submission" ADD COLUMN IF NOT EXISTS "groupMemberCount" INTEGER DEFAULT 1;

-- Add acceptance letter tracking
ALTER TABLE "Submission" ADD COLUMN IF NOT EXISTS "acceptanceLetterSentAt" TIMESTAMP;
ALTER TABLE "Submission" ADD COLUMN IF NOT EXISTS "acceptanceLetterUrl" TEXT;

-- ============================================================
-- 2. SUBMISSION DRAFT TABLE - Auto-save and draft management
-- ============================================================
CREATE TABLE IF NOT EXISTS "SubmissionDraft" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "conferenceId" TEXT REFERENCES "Conference"("id") ON DELETE CASCADE,
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    
    -- Draft content (stores entire form state)
    "formData" JSONB NOT NULL DEFAULT '{}',
    
    -- File references (before final submission)
    "manuscriptUrl" TEXT,
    "manuscriptFileName" TEXT,
    "manuscriptFileSize" INTEGER,
    "supplementaryFiles" JSONB DEFAULT '[]',
    
    -- Draft metadata
    "currentStep" INTEGER DEFAULT 1,
    "completedSteps" JSONB DEFAULT '[]',
    "lastSavedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    
    -- Lead capture tracking
    "leadCapturedAt" TIMESTAMP,
    "leadSentToEditorialAt" TIMESTAMP,
    
    -- Status
    "status" TEXT DEFAULT 'draft' CHECK ("status" IN ('draft', 'abandoned', 'converted')),
    "convertedToSubmissionId" TEXT REFERENCES "Submission"("id") ON DELETE SET NULL,
    "convertedAt" TIMESTAMP,
    
    -- Standard timestamps
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "idx_draft_user" ON "SubmissionDraft"("userId");
CREATE INDEX IF NOT EXISTS "idx_draft_conference" ON "SubmissionDraft"("conferenceId");
CREATE INDEX IF NOT EXISTS "idx_draft_status" ON "SubmissionDraft"("status");
CREATE INDEX IF NOT EXISTS "idx_draft_last_saved" ON "SubmissionDraft"("lastSavedAt");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_draft_user_conference" ON "SubmissionDraft"("userId", "conferenceId") WHERE "status" = 'draft';

-- ============================================================
-- 3. ADD-ON TABLE - Conference add-on services
-- ============================================================
CREATE TABLE IF NOT EXISTS "AddOn" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "conferenceId" TEXT REFERENCES "Conference"("id") ON DELETE CASCADE,
    
    -- Add-on details
    "name" TEXT NOT NULL,
    "description" TEXT,
    "shortDescription" TEXT,
    
    -- Pricing
    "price" DECIMAL(10,2) NOT NULL,
    "currency" TEXT DEFAULT 'INR',
    "taxRate" DECIMAL(5,2) DEFAULT 0,
    
    -- Categorization
    "category" TEXT NOT NULL CHECK ("category" IN ('author_service', 'presentation', 'pass', 'publication', 'networking', 'other')),
    "subcategory" TEXT,
    
    -- Display settings
    "isActive" BOOLEAN DEFAULT TRUE,
    "isVisible" BOOLEAN DEFAULT TRUE,
    "sortOrder" INTEGER DEFAULT 0,
    "iconUrl" TEXT,
    
    -- Availability rules
    "availableFrom" TIMESTAMP,
    "availableUntil" TIMESTAMP,
    "maxQuantityPerUser" INTEGER DEFAULT 1,
    "totalQuantityAvailable" INTEGER,
    "quantitySold" INTEGER DEFAULT 0,
    
    -- Conditional display rules (JSON)
    -- Example: { "showAfterAcceptance": true, "requiresPaperSubmission": true }
    "displayRules" JSONB DEFAULT '{}',
    
    -- Metadata
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "idx_addon_org" ON "AddOn"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_addon_conference" ON "AddOn"("conferenceId");
CREATE INDEX IF NOT EXISTS "idx_addon_category" ON "AddOn"("category");
CREATE INDEX IF NOT EXISTS "idx_addon_active" ON "AddOn"("isActive");

-- ============================================================
-- 4. ADD-ON PURCHASE TABLE - Track add-on purchases
-- ============================================================
CREATE TABLE IF NOT EXISTS "AddOnPurchase" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "conferenceId" TEXT NOT NULL REFERENCES "Conference"("id") ON DELETE CASCADE,
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "submissionId" TEXT REFERENCES "Submission"("id") ON DELETE SET NULL,
    "addOnId" TEXT NOT NULL REFERENCES "AddOn"("id") ON DELETE RESTRICT,
    "paymentId" TEXT REFERENCES "Payment"("id") ON DELETE SET NULL,
    
    -- Purchase details
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unitPrice" DECIMAL(10,2) NOT NULL,
    "taxAmount" DECIMAL(10,2) DEFAULT 0,
    "totalPrice" DECIMAL(10,2) NOT NULL,
    "currency" TEXT DEFAULT 'INR',
    
    -- Status
    "status" TEXT DEFAULT 'pending' CHECK ("status" IN ('pending', 'paid', 'cancelled', 'refunded', 'delivered')),
    "paidAt" TIMESTAMP,
    "cancelledAt" TIMESTAMP,
    "deliveredAt" TIMESTAMP,
    
    -- Delivery tracking
    "deliveryNotes" TEXT,
    "deliveredBy" TEXT REFERENCES "User"("id"),
    
    -- Metadata
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "idx_addon_purchase_org" ON "AddOnPurchase"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_addon_purchase_user" ON "AddOnPurchase"("userId");
CREATE INDEX IF NOT EXISTS "idx_addon_purchase_submission" ON "AddOnPurchase"("submissionId");
CREATE INDEX IF NOT EXISTS "idx_addon_purchase_addon" ON "AddOnPurchase"("addOnId");
CREATE INDEX IF NOT EXISTS "idx_addon_purchase_status" ON "AddOnPurchase"("status");

-- ============================================================
-- 5. CONFERENCE PASS TABLE - QR Pass management
-- ============================================================
CREATE TABLE IF NOT EXISTS "ConferencePass" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "conferenceId" TEXT NOT NULL REFERENCES "Conference"("id") ON DELETE CASCADE,
    "userId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
    "submissionId" TEXT REFERENCES "Submission"("id") ON DELETE SET NULL,
    "paymentId" TEXT REFERENCES "Payment"("id") ON DELETE SET NULL,
    
    -- Pass number (unique identifier for the pass)
    "passNumber" TEXT NOT NULL,
    
    -- Recipient details
    "recipientType" TEXT NOT NULL CHECK ("recipientType" IN ('corresponding_author', 'coauthor', 'attendee', 'speaker', 'listener')),
    "recipientName" TEXT NOT NULL,
    "recipientEmail" TEXT NOT NULL,
    "recipientPhone" TEXT,
    "recipientPhoneCountryCode" TEXT,
    "recipientWhatsapp" TEXT,
    "recipientWhatsappCountryCode" TEXT,
    "recipientOrganization" TEXT,
    "recipientDesignation" TEXT,
    
    -- Pass details
    "passType" TEXT NOT NULL CHECK ("passType" IN ('author', 'coauthor', 'delegate', 'student', 'speaker', 'listener', 'vip', 'organizer')),
    "participantMode" TEXT CHECK ("participantMode" IN ('physical', 'virtual')),
    "category" TEXT CHECK ("category" IN ('student', 'group_student', 'delegate', 'group_delegate')),
    
    -- QR Code
    "qrCode" TEXT NOT NULL,
    "qrCodeUrl" TEXT,
    
    -- Pricing (for additional passes)
    "isComplimentary" BOOLEAN DEFAULT FALSE,
    "price" DECIMAL(10,2) DEFAULT 0,
    "currency" TEXT DEFAULT 'INR',
    
    -- Status
    "status" TEXT DEFAULT 'pending' CHECK ("status" IN ('pending', 'issued', 'sent', 'downloaded', 'checked_in', 'cancelled', 'expired')),
    "issuedAt" TIMESTAMP,
    "sentViaEmail" BOOLEAN DEFAULT FALSE,
    "sentViaEmailAt" TIMESTAMP,
    "sentViaWhatsapp" BOOLEAN DEFAULT FALSE,
    "sentViaWhatsappAt" TIMESTAMP,
    "downloadedAt" TIMESTAMP,
    "downloadCount" INTEGER DEFAULT 0,
    "checkedInAt" TIMESTAMP,
    "checkedInBy" TEXT REFERENCES "User"("id"),
    
    -- Validity
    "validFrom" TIMESTAMP,
    "validUntil" TIMESTAMP,
    
    -- Metadata
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    
    UNIQUE("organizationId", "passNumber")
);

CREATE INDEX IF NOT EXISTS "idx_pass_org" ON "ConferencePass"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_pass_conference" ON "ConferencePass"("conferenceId");
CREATE INDEX IF NOT EXISTS "idx_pass_user" ON "ConferencePass"("userId");
CREATE INDEX IF NOT EXISTS "idx_pass_submission" ON "ConferencePass"("submissionId");
CREATE INDEX IF NOT EXISTS "idx_pass_email" ON "ConferencePass"("recipientEmail");
CREATE INDEX IF NOT EXISTS "idx_pass_status" ON "ConferencePass"("status");
CREATE INDEX IF NOT EXISTS "idx_pass_qr" ON "ConferencePass"("qrCode");

-- ============================================================
-- 6. INVOICE TABLE - Detailed invoice management
-- ============================================================
CREATE TABLE IF NOT EXISTS "Invoice" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "conferenceId" TEXT REFERENCES "Conference"("id") ON DELETE SET NULL,
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "paymentId" TEXT REFERENCES "Payment"("id") ON DELETE SET NULL,
    "submissionId" TEXT REFERENCES "Submission"("id") ON DELETE SET NULL,
    
    -- Invoice number
    "invoiceNumber" TEXT NOT NULL,
    "invoiceDate" TIMESTAMP NOT NULL DEFAULT NOW(),
    "dueDate" TIMESTAMP,
    
    -- Billing details
    "billingName" TEXT NOT NULL,
    "billingEmail" TEXT NOT NULL,
    "billingPhone" TEXT,
    "billingAddress" TEXT,
    "billingCity" TEXT,
    "billingState" TEXT,
    "billingCountry" TEXT,
    "billingPostalCode" TEXT,
    "billingGstNumber" TEXT,
    
    -- Organization details (for invoice header)
    "sellerName" TEXT NOT NULL,
    "sellerAddress" TEXT,
    "sellerGstNumber" TEXT,
    "sellerPanNumber" TEXT,
    
    -- Line items (JSON array)
    -- Structure: [{ description, quantity, unitPrice, taxRate, taxAmount, totalAmount }]
    "lineItems" JSONB NOT NULL DEFAULT '[]',
    
    -- Amounts
    "subtotal" DECIMAL(10,2) NOT NULL,
    "taxAmount" DECIMAL(10,2) DEFAULT 0,
    "discountAmount" DECIMAL(10,2) DEFAULT 0,
    "totalAmount" DECIMAL(10,2) NOT NULL,
    "currency" TEXT DEFAULT 'INR',
    
    -- Tax details
    "taxBreakdown" JSONB DEFAULT '{}',
    -- Example: { "cgst": 9, "sgst": 9, "igst": 0 }
    
    -- Status
    "status" TEXT DEFAULT 'draft' CHECK ("status" IN ('draft', 'issued', 'paid', 'partially_paid', 'overdue', 'cancelled', 'refunded')),
    "paidAt" TIMESTAMP,
    "paidAmount" DECIMAL(10,2) DEFAULT 0,
    
    -- PDF storage
    "pdfUrl" TEXT,
    "pdfGeneratedAt" TIMESTAMP,
    
    -- Delivery tracking
    "sentViaEmail" BOOLEAN DEFAULT FALSE,
    "sentViaEmailAt" TIMESTAMP,
    "sentViaWhatsapp" BOOLEAN DEFAULT FALSE,
    "sentViaWhatsappAt" TIMESTAMP,
    "downloadCount" INTEGER DEFAULT 0,
    "lastDownloadedAt" TIMESTAMP,
    
    -- Notes
    "notes" TEXT,
    "termsAndConditions" TEXT,
    
    -- Metadata
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    
    UNIQUE("organizationId", "invoiceNumber")
);

CREATE INDEX IF NOT EXISTS "idx_invoice_org" ON "Invoice"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_invoice_user" ON "Invoice"("userId");
CREATE INDEX IF NOT EXISTS "idx_invoice_payment" ON "Invoice"("paymentId");
CREATE INDEX IF NOT EXISTS "idx_invoice_conference" ON "Invoice"("conferenceId");
CREATE INDEX IF NOT EXISTS "idx_invoice_status" ON "Invoice"("status");
CREATE INDEX IF NOT EXISTS "idx_invoice_number" ON "Invoice"("invoiceNumber");

-- ============================================================
-- 7. REGISTRATION CATEGORY TABLE - Dynamic pricing categories
-- ============================================================
CREATE TABLE IF NOT EXISTS "RegistrationCategory" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "conferenceId" TEXT NOT NULL REFERENCES "Conference"("id") ON DELETE CASCADE,
    
    -- Category details
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    
    -- Pricing
    "price" DECIMAL(10,2) NOT NULL,
    "earlyBirdPrice" DECIMAL(10,2),
    "currency" TEXT DEFAULT 'INR',
    
    -- Category type
    "categoryType" TEXT NOT NULL CHECK ("categoryType" IN ('student', 'delegate', 'listener', 'speaker', 'group_student', 'group_delegate')),
    "isGroupCategory" BOOLEAN DEFAULT FALSE,
    "minGroupSize" INTEGER DEFAULT 5,
    "maxGroupSize" INTEGER DEFAULT 50,
    
    -- Rules
    "allowedForPaperPresentation" BOOLEAN DEFAULT TRUE,
    "includesQrPasses" INTEGER DEFAULT 2,
    "includesAccommodation" BOOLEAN DEFAULT FALSE,
    "includesMeals" BOOLEAN DEFAULT FALSE,
    
    -- Display settings
    "isActive" BOOLEAN DEFAULT TRUE,
    "sortOrder" INTEGER DEFAULT 0,
    
    -- Validity
    "earlyBirdDeadline" TIMESTAMP,
    "availableFrom" TIMESTAMP,
    "availableUntil" TIMESTAMP,
    
    -- Metadata
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    
    UNIQUE("conferenceId", "slug")
);

CREATE INDEX IF NOT EXISTS "idx_reg_category_org" ON "RegistrationCategory"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_reg_category_conference" ON "RegistrationCategory"("conferenceId");
CREATE INDEX IF NOT EXISTS "idx_reg_category_type" ON "RegistrationCategory"("categoryType");

-- ============================================================
-- 8. LEAD CAPTURE TABLE - Track submission leads
-- ============================================================
CREATE TABLE IF NOT EXISTS "SubmissionLead" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "conferenceId" TEXT NOT NULL REFERENCES "Conference"("id") ON DELETE CASCADE,
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "draftId" TEXT REFERENCES "SubmissionDraft"("id") ON DELETE SET NULL,
    "submissionId" TEXT REFERENCES "Submission"("id") ON DELETE SET NULL,
    
    -- Lead details (snapshot at capture time)
    "authorName" TEXT NOT NULL,
    "authorEmail" TEXT NOT NULL,
    "authorPhone" TEXT,
    "authorOrganization" TEXT,
    "authorCountry" TEXT,
    
    -- Paper details (partial)
    "paperTitle" TEXT,
    "track" TEXT,
    
    -- Status
    "status" TEXT DEFAULT 'new' CHECK ("status" IN ('new', 'contacted', 'converted', 'lost', 'unresponsive')),
    "convertedAt" TIMESTAMP,
    
    -- Editorial team tracking
    "assignedTo" TEXT REFERENCES "User"("id"),
    "assignedAt" TIMESTAMP,
    "lastContactedAt" TIMESTAMP,
    "contactNotes" TEXT,
    "followUpCount" INTEGER DEFAULT 0,
    
    -- Source tracking
    "source" TEXT DEFAULT 'draft',
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    
    -- Metadata
    "metadata" JSONB DEFAULT '{}',
    "capturedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "idx_lead_org" ON "SubmissionLead"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_lead_conference" ON "SubmissionLead"("conferenceId");
CREATE INDEX IF NOT EXISTS "idx_lead_user" ON "SubmissionLead"("userId");
CREATE INDEX IF NOT EXISTS "idx_lead_status" ON "SubmissionLead"("status");
CREATE INDEX IF NOT EXISTS "idx_lead_email" ON "SubmissionLead"("authorEmail");

-- ============================================================
-- 9. ENABLE RLS ON NEW TABLES
-- ============================================================
ALTER TABLE "SubmissionDraft" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AddOn" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AddOnPurchase" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ConferencePass" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Invoice" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RegistrationCategory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SubmissionLead" ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 10. CREATE RLS POLICIES
-- ============================================================

-- SubmissionDraft Policies
DROP POLICY IF EXISTS "draft_org_isolation" ON "SubmissionDraft";
CREATE POLICY "draft_org_isolation" ON "SubmissionDraft" FOR ALL 
    USING ("organizationId" = current_setting('app.organization_id', true));

DROP POLICY IF EXISTS "draft_user_access" ON "SubmissionDraft";
CREATE POLICY "draft_user_access" ON "SubmissionDraft" FOR ALL 
    USING ("userId" = current_setting('app.user_id', true));

-- AddOn Policies
DROP POLICY IF EXISTS "addon_org_isolation" ON "AddOn";
CREATE POLICY "addon_org_isolation" ON "AddOn" FOR ALL 
    USING ("organizationId" = current_setting('app.organization_id', true));

-- AddOnPurchase Policies
DROP POLICY IF EXISTS "addon_purchase_org_isolation" ON "AddOnPurchase";
CREATE POLICY "addon_purchase_org_isolation" ON "AddOnPurchase" FOR ALL 
    USING ("organizationId" = current_setting('app.organization_id', true));

-- ConferencePass Policies
DROP POLICY IF EXISTS "pass_org_isolation" ON "ConferencePass";
CREATE POLICY "pass_org_isolation" ON "ConferencePass" FOR ALL 
    USING ("organizationId" = current_setting('app.organization_id', true));

-- Invoice Policies
DROP POLICY IF EXISTS "invoice_org_isolation" ON "Invoice";
CREATE POLICY "invoice_org_isolation" ON "Invoice" FOR ALL 
    USING ("organizationId" = current_setting('app.organization_id', true));

-- RegistrationCategory Policies
DROP POLICY IF EXISTS "reg_category_org_isolation" ON "RegistrationCategory";
CREATE POLICY "reg_category_org_isolation" ON "RegistrationCategory" FOR ALL 
    USING ("organizationId" = current_setting('app.organization_id', true));

-- SubmissionLead Policies
DROP POLICY IF EXISTS "lead_org_isolation" ON "SubmissionLead";
CREATE POLICY "lead_org_isolation" ON "SubmissionLead" FOR ALL 
    USING ("organizationId" = current_setting('app.organization_id', true));

-- ============================================================
-- 11. CREATE HELPER FUNCTIONS
-- ============================================================

-- Function to generate unique pass number
CREATE OR REPLACE FUNCTION generate_pass_number(org_id TEXT, conf_id TEXT)
RETURNS TEXT AS $$
DECLARE
    pass_count INTEGER;
    conf_acronym TEXT;
    pass_num TEXT;
BEGIN
    -- Get conference acronym or use conf_id
    SELECT COALESCE(
        UPPER(REGEXP_REPLACE(name, '[^A-Za-z0-9]', '', 'g')),
        'CONF'
    ) INTO conf_acronym FROM "Conference" WHERE id = conf_id;
    
    -- Count existing passes
    SELECT COUNT(*) + 1 INTO pass_count 
    FROM "ConferencePass" 
    WHERE "conferenceId" = conf_id;
    
    -- Generate pass number: CONF-2026-PASS-00001
    pass_num := SUBSTRING(conf_acronym, 1, 8) || '-' || 
                EXTRACT(YEAR FROM NOW())::TEXT || '-PASS-' || 
                LPAD(pass_count::TEXT, 5, '0');
    
    RETURN pass_num;
END;
$$ LANGUAGE plpgsql;

-- Function to generate unique invoice number
CREATE OR REPLACE FUNCTION generate_invoice_number(org_id TEXT)
RETURNS TEXT AS $$
DECLARE
    invoice_count INTEGER;
    invoice_num TEXT;
BEGIN
    -- Count existing invoices for the organization this fiscal year
    SELECT COUNT(*) + 1 INTO invoice_count 
    FROM "Invoice" 
    WHERE "organizationId" = org_id
    AND EXTRACT(YEAR FROM "createdAt") = EXTRACT(YEAR FROM NOW());
    
    -- Generate invoice number: INV-2026-00001
    invoice_num := 'INV-' || EXTRACT(YEAR FROM NOW())::TEXT || '-' || 
                   LPAD(invoice_count::TEXT, 5, '0');
    
    RETURN invoice_num;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 12. SEED DEFAULT ADD-ONS (Example)
-- ============================================================
-- This is commented out - run manually or customize per organization
/*
INSERT INTO "AddOn" ("organizationId", "name", "description", "price", "category", "sortOrder")
VALUES 
    ('your-org-id', 'Manuscript Editing', 'Professional editing to improve clarity and language', 2500, 'author_service', 1),
    ('your-org-id', 'Plagiarism Check + Report', 'Comprehensive plagiarism analysis with detailed report', 1500, 'author_service', 2),
    ('your-org-id', 'Journal Scope Matching', 'Find the best journals for your research', 1000, 'author_service', 3),
    ('your-org-id', 'Proofreading + Formatting', 'Final proofreading and formatting as per guidelines', 2000, 'author_service', 4),
    ('your-org-id', 'Pre-submission Peer Review', 'Expert feedback before submission', 3500, 'author_service', 5),
    ('your-org-id', 'Submission Assistance', 'Help with the journal submission process', 1500, 'author_service', 6),
    ('your-org-id', 'Publication Pathway - Scopus/WoS', 'Guidance for Scopus/Web of Science indexing', 5000, 'publication', 7),
    ('your-org-id', 'Additional Attendee Pass', 'Extra conference pass for additional attendee', 1000, 'pass', 8);
*/

-- ============================================================
-- MIGRATION COMPLETE
-- ============================================================
