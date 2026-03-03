-- Migration: Enable RLS on Submission-related tables
-- Description: Adds Row-Level Security policies to Submission, Review, Payment, Certificate, and ConferencePass tables
-- These tables previously had no RLS, which is a security concern for multi-tenant setups

-- =====================================================
-- STEP 1: Enable RLS on tables (if not already enabled)
-- =====================================================

DO $$ 
BEGIN
  -- Submission table
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'Submission') THEN
    ALTER TABLE "Submission" ENABLE ROW LEVEL SECURITY;
  END IF;

  -- Review table
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'Review') THEN
    ALTER TABLE "Review" ENABLE ROW LEVEL SECURITY;
  END IF;

  -- Payment table
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'Payment') THEN
    ALTER TABLE "Payment" ENABLE ROW LEVEL SECURITY;
  END IF;

  -- Certificate table
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'Certificate') THEN
    ALTER TABLE "Certificate" ENABLE ROW LEVEL SECURITY;
  END IF;

  -- ConferencePass table
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ConferencePass') THEN
    ALTER TABLE "ConferencePass" ENABLE ROW LEVEL SECURITY;
  END IF;

  -- Invoice table
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'Invoice') THEN
    ALTER TABLE "Invoice" ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

-- =====================================================
-- STEP 2: RLS Policies for Submission table
-- =====================================================

DROP POLICY IF EXISTS "submission_org_isolation" ON "Submission";
DROP POLICY IF EXISTS "submission_select" ON "Submission";
DROP POLICY IF EXISTS "submission_insert" ON "Submission";
DROP POLICY IF EXISTS "submission_update" ON "Submission";
DROP POLICY IF EXISTS "submission_delete" ON "Submission";

-- Select: Users can see submissions in their org, or their own submissions
CREATE POLICY "submission_select" ON "Submission"
  FOR SELECT USING (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR "authorId" = current_setting('app.user_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Insert: Users can create submissions in their org
CREATE POLICY "submission_insert" ON "Submission"
  FOR INSERT WITH CHECK (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Update: Users can update their own submissions or admins can update any in their org
CREATE POLICY "submission_update" ON "Submission"
  FOR UPDATE USING (
    ("organizationId" = current_setting('app.organization_id', true)::text
      AND ("authorId" = current_setting('app.user_id', true)::text
           OR current_setting('app.user_role', true) IN ('ADMIN', 'ORG_ADMIN', 'EDITOR')))
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Delete: Only admins can delete submissions
CREATE POLICY "submission_delete" ON "Submission"
  FOR DELETE USING (
    ("organizationId" = current_setting('app.organization_id', true)::text
      AND current_setting('app.user_role', true) IN ('ADMIN', 'ORG_ADMIN'))
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- =====================================================
-- STEP 3: RLS Policies for Review table
-- =====================================================

DROP POLICY IF EXISTS "review_org_isolation" ON "Review";
DROP POLICY IF EXISTS "review_select" ON "Review";
DROP POLICY IF EXISTS "review_insert" ON "Review";
DROP POLICY IF EXISTS "review_update" ON "Review";
DROP POLICY IF EXISTS "review_delete" ON "Review";

-- Select: Reviewers can see their own reviews, admins can see all in their org
CREATE POLICY "review_select" ON "Review"
  FOR SELECT USING (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR "reviewerId" = current_setting('app.user_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Insert: Reviewers can create reviews for assigned submissions
CREATE POLICY "review_insert" ON "Review"
  FOR INSERT WITH CHECK (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN', 'ADMIN', 'ORG_ADMIN')
  );

-- Update: Reviewers can update their own reviews
CREATE POLICY "review_update" ON "Review"
  FOR UPDATE USING (
    ("organizationId" = current_setting('app.organization_id', true)::text
      AND ("reviewerId" = current_setting('app.user_id', true)::text
           OR current_setting('app.user_role', true) IN ('ADMIN', 'ORG_ADMIN')))
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Delete: Only admins can delete reviews
CREATE POLICY "review_delete" ON "Review"
  FOR DELETE USING (
    ("organizationId" = current_setting('app.organization_id', true)::text
      AND current_setting('app.user_role', true) IN ('ADMIN', 'ORG_ADMIN'))
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- =====================================================
-- STEP 4: RLS Policies for Payment table
-- =====================================================

DROP POLICY IF EXISTS "payment_org_isolation" ON "Payment";
DROP POLICY IF EXISTS "payment_select" ON "Payment";
DROP POLICY IF EXISTS "payment_insert" ON "Payment";
DROP POLICY IF EXISTS "payment_update" ON "Payment";
DROP POLICY IF EXISTS "payment_delete" ON "Payment";

-- Select: Users can see their own payments, admins can see all in their org
CREATE POLICY "payment_select" ON "Payment"
  FOR SELECT USING (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR "userId" = current_setting('app.user_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Insert: Users can create payments in their org
CREATE POLICY "payment_insert" ON "Payment"
  FOR INSERT WITH CHECK (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Update: Only admins can update payments (for status updates, etc.)
CREATE POLICY "payment_update" ON "Payment"
  FOR UPDATE USING (
    ("organizationId" = current_setting('app.organization_id', true)::text
      AND current_setting('app.user_role', true) IN ('ADMIN', 'ORG_ADMIN', 'FINANCE'))
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Delete: Only super admins can delete payments (audit trail purposes)
CREATE POLICY "payment_delete" ON "Payment"
  FOR DELETE USING (
    current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- =====================================================
-- STEP 5: RLS Policies for Certificate table
-- =====================================================

DROP POLICY IF EXISTS "certificate_org_isolation" ON "Certificate";
DROP POLICY IF EXISTS "certificate_select" ON "Certificate";
DROP POLICY IF EXISTS "certificate_insert" ON "Certificate";
DROP POLICY IF EXISTS "certificate_update" ON "Certificate";
DROP POLICY IF EXISTS "certificate_delete" ON "Certificate";

-- Select: Users can see their own certificates, admins can see all in their org
CREATE POLICY "certificate_select" ON "Certificate"
  FOR SELECT USING (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR "userId" = current_setting('app.user_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Insert: Only admins can create certificates
CREATE POLICY "certificate_insert" ON "Certificate"
  FOR INSERT WITH CHECK (
    ("organizationId" = current_setting('app.organization_id', true)::text
      AND current_setting('app.user_role', true) IN ('ADMIN', 'ORG_ADMIN'))
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Update: Only admins can update certificates
CREATE POLICY "certificate_update" ON "Certificate"
  FOR UPDATE USING (
    ("organizationId" = current_setting('app.organization_id', true)::text
      AND current_setting('app.user_role', true) IN ('ADMIN', 'ORG_ADMIN'))
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Delete: Only super admins can delete certificates
CREATE POLICY "certificate_delete" ON "Certificate"
  FOR DELETE USING (
    current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- =====================================================
-- STEP 6: RLS Policies for ConferencePass table
-- =====================================================

DROP POLICY IF EXISTS "conference_pass_org_isolation" ON "ConferencePass";
DROP POLICY IF EXISTS "conference_pass_select" ON "ConferencePass";
DROP POLICY IF EXISTS "conference_pass_insert" ON "ConferencePass";
DROP POLICY IF EXISTS "conference_pass_update" ON "ConferencePass";
DROP POLICY IF EXISTS "conference_pass_delete" ON "ConferencePass";

-- Select: Users can see their own passes, admins can see all in their org
CREATE POLICY "conference_pass_select" ON "ConferencePass"
  FOR SELECT USING (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR "userId" = current_setting('app.user_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Insert: Only admins can create passes (automated on payment confirmation)
CREATE POLICY "conference_pass_insert" ON "ConferencePass"
  FOR INSERT WITH CHECK (
    ("organizationId" = current_setting('app.organization_id', true)::text
      AND current_setting('app.user_role', true) IN ('ADMIN', 'ORG_ADMIN'))
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Update: Only admins can update passes
CREATE POLICY "conference_pass_update" ON "ConferencePass"
  FOR UPDATE USING (
    ("organizationId" = current_setting('app.organization_id', true)::text
      AND current_setting('app.user_role', true) IN ('ADMIN', 'ORG_ADMIN'))
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Delete: Only super admins can delete passes
CREATE POLICY "conference_pass_delete" ON "ConferencePass"
  FOR DELETE USING (
    current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- =====================================================
-- STEP 7: RLS Policies for Invoice table
-- =====================================================

DROP POLICY IF EXISTS "invoice_org_isolation" ON "Invoice";
DROP POLICY IF EXISTS "invoice_select" ON "Invoice";
DROP POLICY IF EXISTS "invoice_insert" ON "Invoice";
DROP POLICY IF EXISTS "invoice_update" ON "Invoice";
DROP POLICY IF EXISTS "invoice_delete" ON "Invoice";

-- Select: Users can see their own invoices, admins can see all in their org
CREATE POLICY "invoice_select" ON "Invoice"
  FOR SELECT USING (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR "userId" = current_setting('app.user_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Insert: System can create invoices on payment
CREATE POLICY "invoice_insert" ON "Invoice"
  FOR INSERT WITH CHECK (
    "organizationId" = current_setting('app.organization_id', true)::text
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Update: Only admins can update invoices
CREATE POLICY "invoice_update" ON "Invoice"
  FOR UPDATE USING (
    ("organizationId" = current_setting('app.organization_id', true)::text
      AND current_setting('app.user_role', true) IN ('ADMIN', 'ORG_ADMIN', 'FINANCE'))
    OR current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- Delete: Only super admins can delete invoices
CREATE POLICY "invoice_delete" ON "Invoice"
  FOR DELETE USING (
    current_setting('app.user_role', true) IN ('SUPERADMIN', 'SUPER_ADMIN')
  );

-- =====================================================
-- STEP 8: Create indexes for better RLS performance
-- =====================================================

CREATE INDEX IF NOT EXISTS "idx_submission_org_id" ON "Submission" ("organizationId");
CREATE INDEX IF NOT EXISTS "idx_submission_author_id" ON "Submission" ("authorId");
CREATE INDEX IF NOT EXISTS "idx_review_org_id" ON "Review" ("organizationId");
CREATE INDEX IF NOT EXISTS "idx_review_reviewer_id" ON "Review" ("reviewerId");
CREATE INDEX IF NOT EXISTS "idx_payment_org_id" ON "Payment" ("organizationId");
CREATE INDEX IF NOT EXISTS "idx_payment_user_id" ON "Payment" ("userId");
CREATE INDEX IF NOT EXISTS "idx_certificate_org_id" ON "Certificate" ("organizationId");
CREATE INDEX IF NOT EXISTS "idx_certificate_user_id" ON "Certificate" ("userId");
CREATE INDEX IF NOT EXISTS "idx_conference_pass_org_id" ON "ConferencePass" ("organizationId");
CREATE INDEX IF NOT EXISTS "idx_conference_pass_user_id" ON "ConferencePass" ("userId");
CREATE INDEX IF NOT EXISTS "idx_invoice_org_id" ON "Invoice" ("organizationId");
CREATE INDEX IF NOT EXISTS "idx_invoice_user_id" ON "Invoice" ("userId");

-- =====================================================
-- STEP 9: Comments for documentation
-- =====================================================

COMMENT ON POLICY "submission_select" ON "Submission" IS 'Users can view submissions in their org or their own submissions';
COMMENT ON POLICY "review_select" ON "Review" IS 'Reviewers can view their assigned reviews, admins can view all';
COMMENT ON POLICY "payment_select" ON "Payment" IS 'Users can view their own payments, admins can view all in org';
COMMENT ON POLICY "certificate_select" ON "Certificate" IS 'Users can view their own certificates, admins can view all';
COMMENT ON POLICY "conference_pass_select" ON "ConferencePass" IS 'Users can view their own passes, admins can view all';
COMMENT ON POLICY "invoice_select" ON "Invoice" IS 'Users can view their own invoices, admins can view all';
