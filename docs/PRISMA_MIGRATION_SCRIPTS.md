# IFERP Platform - Prisma Migration Scripts

This document contains the PostgreSQL migration scripts for the IFERP multi-tenant SaaS platform.

## Overview

These scripts are designed to be run with Prisma ORM or directly against a PostgreSQL database.

## Prerequisites

- PostgreSQL 14+
- Node.js 18+
- Prisma CLI (`npm install -g prisma`)

## Quick Start

1. Copy the schema to `prisma/schema.prisma`
2. Run `npx prisma migrate dev --name init`
3. Run `npx prisma generate`

---

## Migration Script: Initial Setup

### Step 1: Create Enums

\`\`\`sql
-- User and Role Enums
CREATE TYPE "UserRole" AS ENUM ('AUTHOR', 'REVIEWER', 'EDITORIAL', 'ADMIN', 'EVENT_MANAGER', 'FACULTY', 'STUDENT', 'CAMPUS_ADMIN');

CREATE TYPE "SubscriptionPlan" AS ENUM ('BASIC', 'PRO', 'ENTERPRISE');

CREATE TYPE "BillingCycle" AS ENUM ('MONTHLY', 'ANNUAL');

CREATE TYPE "OrgStatus" AS ENUM ('TRIAL', 'ACTIVE', 'SUSPENDED', 'CANCELLED');

CREATE TYPE "SubmissionStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'REVISION_REQUIRED', 'RESUBMITTED', 'ACCEPTED', 'REJECTED', 'CAMERA_READY', 'PUBLISHED');

CREATE TYPE "SubmissionType" AS ENUM ('FULL_PAPER', 'SHORT_PAPER', 'POSTER', 'ABSTRACT', 'WORKSHOP');

CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'DECLINED');

CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED');

CREATE TYPE "PaymentStatus" AS ENUM ('UNPAID', 'PENDING', 'PAID', 'REFUNDED', 'FAILED');

CREATE TYPE "CertificateType" AS ENUM ('PARTICIPATION', 'PRESENTATION', 'BEST_PAPER', 'REVIEWER', 'ORGANIZER');

CREATE TYPE "NotificationType" AS ENUM ('SUBMISSION', 'REVIEW', 'PAYMENT', 'DEADLINE', 'SYSTEM');

CREATE TYPE "CameraReadyStatus" AS ENUM ('PENDING', 'SUBMITTED', 'APPROVED', 'REJECTED');

CREATE TYPE "ConferenceStatus" AS ENUM ('DRAFT', 'ACTIVE', 'COMPLETED', 'CANCELLED');

CREATE TYPE "SessionType" AS ENUM ('KEYNOTE', 'PAPER_PRESENTATION', 'WORKSHOP', 'PANEL', 'BREAK', 'NETWORKING');

CREATE TYPE "AttendanceStatus" AS ENUM ('REGISTERED', 'CHECKED_IN', 'NO_SHOW');

CREATE TYPE "MembershipTier" AS ENUM ('FREE', 'BASIC', 'PRIME', 'INSTITUTIONAL');

CREATE TYPE "ActivityType" AS ENUM ('LOGIN', 'SUBMISSION', 'REVIEW', 'PAYMENT', 'PROFILE_UPDATE', 'CONFERENCE_REGISTRATION');
\`\`\`

### Step 2: Create Core Tables

\`\`\`sql
-- Organizations (Tenants)
CREATE TABLE "organizations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "domain" TEXT,
    "logo" TEXT,
    "favicon" TEXT,
    "primary_color" TEXT DEFAULT '#2563eb',
    "secondary_color" TEXT DEFAULT '#1e40af',
    "subscription_plan" "SubscriptionPlan" NOT NULL DEFAULT 'BASIC',
    "billing_cycle" "BillingCycle" NOT NULL DEFAULT 'MONTHLY',
    "status" "OrgStatus" NOT NULL DEFAULT 'TRIAL',
    "trial_ends_at" TIMESTAMP(3),
    "settings" JSONB DEFAULT '{}',
    "metadata" JSONB DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "organizations_slug_key" ON "organizations"("slug");
CREATE UNIQUE INDEX "organizations_domain_key" ON "organizations"("domain");

-- Users
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT,
    "name" TEXT NOT NULL,
    "avatar" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'AUTHOR',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "is_super_admin" BOOLEAN NOT NULL DEFAULT false,
    "last_login_at" TIMESTAMP(3),
    "profile" JSONB DEFAULT '{}',
    "preferences" JSONB DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_org_email_key" ON "users"("organization_id", "email");
CREATE INDEX "users_organization_id_idx" ON "users"("organization_id");
CREATE INDEX "users_role_idx" ON "users"("role");

-- Sessions
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "sessions_token_key" ON "sessions"("token");
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");
\`\`\`

### Step 3: Conference Management Tables

\`\`\`sql
-- Conferences
CREATE TABLE "conferences" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "venue" TEXT,
    "city" TEXT,
    "country" TEXT,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,
    "submission_deadline" TIMESTAMP(3),
    "review_deadline" TIMESTAMP(3),
    "camera_ready_deadline" TIMESTAMP(3),
    "registration_deadline" TIMESTAMP(3),
    "status" "ConferenceStatus" NOT NULL DEFAULT 'DRAFT',
    "banner_image" TEXT,
    "settings" JSONB DEFAULT '{}',
    "pricing" JSONB DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "conferences_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "conferences_org_slug_key" ON "conferences"("organization_id", "slug");
CREATE INDEX "conferences_organization_id_idx" ON "conferences"("organization_id");
CREATE INDEX "conferences_status_idx" ON "conferences"("status");

-- Conference Tracks
CREATE TABLE "conference_tracks" (
    "id" TEXT NOT NULL,
    "conference_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "color" TEXT DEFAULT '#2563eb',
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT "conference_tracks_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "conference_tracks_conference_id_idx" ON "conference_tracks"("conference_id");

-- Submissions
CREATE TABLE "submissions" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "conference_id" TEXT NOT NULL,
    "track_id" TEXT,
    "author_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "abstract" TEXT NOT NULL,
    "keywords" TEXT[],
    "submission_type" "SubmissionType" NOT NULL DEFAULT 'FULL_PAPER',
    "status" "SubmissionStatus" NOT NULL DEFAULT 'DRAFT',
    "file_url" TEXT,
    "file_name" TEXT,
    "file_size" INTEGER,
    "version" INTEGER NOT NULL DEFAULT 1,
    "plagiarism_score" DECIMAL(5,2),
    "plagiarism_report_url" TEXT,
    "metadata" JSONB DEFAULT '{}',
    "submitted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "submissions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "submissions_organization_id_idx" ON "submissions"("organization_id");
CREATE INDEX "submissions_conference_id_idx" ON "submissions"("conference_id");
CREATE INDEX "submissions_author_id_idx" ON "submissions"("author_id");
CREATE INDEX "submissions_status_idx" ON "submissions"("status");

-- Co-Authors
CREATE TABLE "co_authors" (
    "id" TEXT NOT NULL,
    "submission_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "affiliation" TEXT,
    "is_corresponding" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT "co_authors_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "co_authors_submission_id_idx" ON "co_authors"("submission_id");

-- Reviewers
CREATE TABLE "reviewers" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "expertise" TEXT[],
    "max_assignments" INTEGER NOT NULL DEFAULT 5,
    "current_assignments" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "stats" JSONB DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "reviewers_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "reviewers_org_user_key" ON "reviewers"("organization_id", "user_id");
CREATE INDEX "reviewers_organization_id_idx" ON "reviewers"("organization_id");

-- Review Assignments
CREATE TABLE "review_assignments" (
    "id" TEXT NOT NULL,
    "submission_id" TEXT NOT NULL,
    "reviewer_id" TEXT NOT NULL,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "due_date" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    
    CONSTRAINT "review_assignments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "review_assignments_sub_rev_key" ON "review_assignments"("submission_id", "reviewer_id");
CREATE INDEX "review_assignments_submission_id_idx" ON "review_assignments"("submission_id");
CREATE INDEX "review_assignments_reviewer_id_idx" ON "review_assignments"("reviewer_id");

-- Reviews
CREATE TABLE "reviews" (
    "id" TEXT NOT NULL,
    "assignment_id" TEXT NOT NULL,
    "overall_score" INTEGER,
    "originality_score" INTEGER,
    "quality_score" INTEGER,
    "clarity_score" INTEGER,
    "relevance_score" INTEGER,
    "recommendation" TEXT,
    "comments_to_author" TEXT,
    "comments_to_editor" TEXT,
    "is_submitted" BOOLEAN NOT NULL DEFAULT false,
    "submitted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "reviews_assignment_id_key" ON "reviews"("assignment_id");

-- Sessions (Conference Sessions)
CREATE TABLE "conference_sessions" (
    "id" TEXT NOT NULL,
    "conference_id" TEXT NOT NULL,
    "track_id" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "session_type" "SessionType" NOT NULL DEFAULT 'PAPER_PRESENTATION',
    "room" TEXT,
    "start_time" TIMESTAMP(3) NOT NULL,
    "end_time" TIMESTAMP(3) NOT NULL,
    "chair_id" TEXT,
    "capacity" INTEGER,
    "is_virtual" BOOLEAN NOT NULL DEFAULT false,
    "virtual_link" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "conference_sessions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "conference_sessions_conference_id_idx" ON "conference_sessions"("conference_id");

-- Session Presentations
CREATE TABLE "session_presentations" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "submission_id" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "start_time" TIMESTAMP(3),
    "duration_minutes" INTEGER NOT NULL DEFAULT 15,
    
    CONSTRAINT "session_presentations_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "session_presentations_session_id_idx" ON "session_presentations"("session_id");

-- Registrations
CREATE TABLE "registrations" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "conference_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "registration_type" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "payment_status" "PaymentStatus" NOT NULL DEFAULT 'UNPAID',
    "payment_id" TEXT,
    "qr_code" TEXT,
    "dietary_requirements" TEXT,
    "special_needs" TEXT,
    "registered_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "checked_in_at" TIMESTAMP(3),
    
    CONSTRAINT "registrations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "registrations_conf_user_key" ON "registrations"("conference_id", "user_id");
CREATE INDEX "registrations_organization_id_idx" ON "registrations"("organization_id");
CREATE INDEX "registrations_conference_id_idx" ON "registrations"("conference_id");

-- Certificates
CREATE TABLE "certificates" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "conference_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "certificate_type" "CertificateType" NOT NULL,
    "certificate_number" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "recipient_name" TEXT NOT NULL,
    "issue_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "file_url" TEXT,
    "metadata" JSONB DEFAULT '{}',
    
    CONSTRAINT "certificates_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "certificates_number_key" ON "certificates"("certificate_number");
CREATE INDEX "certificates_organization_id_idx" ON "certificates"("organization_id");
CREATE INDEX "certificates_user_id_idx" ON "certificates"("user_id");
\`\`\`

### Step 4: Campus Partner Tables

\`\`\`sql
-- Campus Partners
CREATE TABLE "campus_partners" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "institution_name" TEXT NOT NULL,
    "institution_type" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "country" TEXT,
    "website" TEXT,
    "logo" TEXT,
    "membership_tier" "MembershipTier" NOT NULL DEFAULT 'BASIC',
    "membership_start" TIMESTAMP(3),
    "membership_end" TIMESTAMP(3),
    "contact_person" TEXT,
    "contact_email" TEXT,
    "contact_phone" TEXT,
    "benefits" JSONB DEFAULT '{}',
    "stats" JSONB DEFAULT '{}',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "campus_partners_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "campus_partners_organization_id_idx" ON "campus_partners"("organization_id");

-- Faculty Members
CREATE TABLE "faculty_members" (
    "id" TEXT NOT NULL,
    "campus_partner_id" TEXT NOT NULL,
    "user_id" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "department" TEXT,
    "designation" TEXT,
    "specialization" TEXT[],
    "is_prime_member" BOOLEAN NOT NULL DEFAULT false,
    "is_activated" BOOLEAN NOT NULL DEFAULT false,
    "publications_count" INTEGER NOT NULL DEFAULT 0,
    "conferences_count" INTEGER NOT NULL DEFAULT 0,
    "last_active_at" TIMESTAMP(3),
    "profile" JSONB DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "faculty_members_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "faculty_members_cp_email_key" ON "faculty_members"("campus_partner_id", "email");
CREATE INDEX "faculty_members_campus_partner_id_idx" ON "faculty_members"("campus_partner_id");

-- Students
CREATE TABLE "students" (
    "id" TEXT NOT NULL,
    "campus_partner_id" TEXT NOT NULL,
    "user_id" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "program" TEXT,
    "year" INTEGER,
    "enrollment_number" TEXT,
    "is_activated" BOOLEAN NOT NULL DEFAULT false,
    "achievements" JSONB DEFAULT '[]',
    "last_active_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "students_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "students_cp_email_key" ON "students"("campus_partner_id", "email");
CREATE INDEX "students_campus_partner_id_idx" ON "students"("campus_partner_id");

-- Publications
CREATE TABLE "publications" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "campus_partner_id" TEXT,
    "faculty_id" TEXT,
    "title" TEXT NOT NULL,
    "abstract" TEXT,
    "authors" TEXT[],
    "journal_name" TEXT,
    "conference_name" TEXT,
    "publication_date" TIMESTAMP(3),
    "doi" TEXT,
    "issn" TEXT,
    "volume" TEXT,
    "issue" TEXT,
    "pages" TEXT,
    "citations_count" INTEGER NOT NULL DEFAULT 0,
    "url" TEXT,
    "pdf_url" TEXT,
    "metadata" JSONB DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "publications_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "publications_organization_id_idx" ON "publications"("organization_id");
CREATE INDEX "publications_campus_partner_id_idx" ON "publications"("campus_partner_id");
CREATE INDEX "publications_faculty_id_idx" ON "publications"("faculty_id");

-- Invitations
CREATE TABLE "invitations" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "campus_partner_id" TEXT,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "role" "UserRole" NOT NULL,
    "invitation_type" TEXT NOT NULL,
    "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
    "token" TEXT NOT NULL,
    "message" TEXT,
    "invited_by_id" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "accepted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT "invitations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "invitations_token_key" ON "invitations"("token");
CREATE INDEX "invitations_organization_id_idx" ON "invitations"("organization_id");
CREATE INDEX "invitations_email_idx" ON "invitations"("email");
\`\`\`

### Step 5: Common Tables

\`\`\`sql
-- Payments
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "payment_method" TEXT,
    "gateway" TEXT NOT NULL,
    "gateway_payment_id" TEXT,
    "gateway_response" JSONB,
    "description" TEXT,
    "metadata" JSONB DEFAULT '{}',
    "paid_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "payments_organization_id_idx" ON "payments"("organization_id");
CREATE INDEX "payments_user_id_idx" ON "payments"("user_id");
CREATE INDEX "payments_status_idx" ON "payments"("status");

-- Notifications
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "link" TEXT,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "read_at" TIMESTAMP(3),
    "metadata" JSONB DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "notifications_user_id_idx" ON "notifications"("user_id");
CREATE INDEX "notifications_is_read_idx" ON "notifications"("is_read");

-- Activity Logs
CREATE TABLE "activity_logs" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "user_id" TEXT,
    "activity_type" "ActivityType" NOT NULL,
    "entity_type" TEXT,
    "entity_id" TEXT,
    "description" TEXT NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "metadata" JSONB DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "activity_logs_organization_id_idx" ON "activity_logs"("organization_id");
CREATE INDEX "activity_logs_user_id_idx" ON "activity_logs"("user_id");
CREATE INDEX "activity_logs_created_at_idx" ON "activity_logs"("created_at");

-- Email Templates
CREATE TABLE "email_templates" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "variables" TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "email_templates_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "email_templates_org_name_key" ON "email_templates"("organization_id", "name");

-- File Uploads
CREATE TABLE "file_uploads" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "file_type" TEXT NOT NULL,
    "file_size" INTEGER NOT NULL,
    "file_url" TEXT NOT NULL,
    "entity_type" TEXT,
    "entity_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT "file_uploads_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "file_uploads_organization_id_idx" ON "file_uploads"("organization_id");
CREATE INDEX "file_uploads_user_id_idx" ON "file_uploads"("user_id");
\`\`\`

### Step 6: Add Foreign Keys

\`\`\`sql
-- User Foreign Keys
ALTER TABLE "users" ADD CONSTRAINT "users_organization_id_fkey" 
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;

-- Session Foreign Keys
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" 
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;

-- Conference Foreign Keys
ALTER TABLE "conferences" ADD CONSTRAINT "conferences_organization_id_fkey" 
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;

ALTER TABLE "conference_tracks" ADD CONSTRAINT "conference_tracks_conference_id_fkey" 
    FOREIGN KEY ("conference_id") REFERENCES "conferences"("id") ON DELETE CASCADE;

-- Submission Foreign Keys
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_organization_id_fkey" 
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;

ALTER TABLE "submissions" ADD CONSTRAINT "submissions_conference_id_fkey" 
    FOREIGN KEY ("conference_id") REFERENCES "conferences"("id") ON DELETE CASCADE;

ALTER TABLE "submissions" ADD CONSTRAINT "submissions_track_id_fkey" 
    FOREIGN KEY ("track_id") REFERENCES "conference_tracks"("id") ON DELETE SET NULL;

ALTER TABLE "submissions" ADD CONSTRAINT "submissions_author_id_fkey" 
    FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE;

-- Co-Author Foreign Keys
ALTER TABLE "co_authors" ADD CONSTRAINT "co_authors_submission_id_fkey" 
    FOREIGN KEY ("submission_id") REFERENCES "submissions"("id") ON DELETE CASCADE;

-- Reviewer Foreign Keys
ALTER TABLE "reviewers" ADD CONSTRAINT "reviewers_organization_id_fkey" 
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;

ALTER TABLE "reviewers" ADD CONSTRAINT "reviewers_user_id_fkey" 
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;

-- Review Assignment Foreign Keys
ALTER TABLE "review_assignments" ADD CONSTRAINT "review_assignments_submission_id_fkey" 
    FOREIGN KEY ("submission_id") REFERENCES "submissions"("id") ON DELETE CASCADE;

ALTER TABLE "review_assignments" ADD CONSTRAINT "review_assignments_reviewer_id_fkey" 
    FOREIGN KEY ("reviewer_id") REFERENCES "reviewers"("id") ON DELETE CASCADE;

-- Review Foreign Keys
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_assignment_id_fkey" 
    FOREIGN KEY ("assignment_id") REFERENCES "review_assignments"("id") ON DELETE CASCADE;

-- Conference Session Foreign Keys
ALTER TABLE "conference_sessions" ADD CONSTRAINT "conference_sessions_conference_id_fkey" 
    FOREIGN KEY ("conference_id") REFERENCES "conferences"("id") ON DELETE CASCADE;

ALTER TABLE "conference_sessions" ADD CONSTRAINT "conference_sessions_track_id_fkey" 
    FOREIGN KEY ("track_id") REFERENCES "conference_tracks"("id") ON DELETE SET NULL;

ALTER TABLE "conference_sessions" ADD CONSTRAINT "conference_sessions_chair_id_fkey" 
    FOREIGN KEY ("chair_id") REFERENCES "users"("id") ON DELETE SET NULL;

-- Session Presentation Foreign Keys
ALTER TABLE "session_presentations" ADD CONSTRAINT "session_presentations_session_id_fkey" 
    FOREIGN KEY ("session_id") REFERENCES "conference_sessions"("id") ON DELETE CASCADE;

ALTER TABLE "session_presentations" ADD CONSTRAINT "session_presentations_submission_id_fkey" 
    FOREIGN KEY ("submission_id") REFERENCES "submissions"("id") ON DELETE CASCADE;

-- Registration Foreign Keys
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_organization_id_fkey" 
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;

ALTER TABLE "registrations" ADD CONSTRAINT "registrations_conference_id_fkey" 
    FOREIGN KEY ("conference_id") REFERENCES "conferences"("id") ON DELETE CASCADE;

ALTER TABLE "registrations" ADD CONSTRAINT "registrations_user_id_fkey" 
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;

-- Certificate Foreign Keys
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_organization_id_fkey" 
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;

ALTER TABLE "certificates" ADD CONSTRAINT "certificates_conference_id_fkey" 
    FOREIGN KEY ("conference_id") REFERENCES "conferences"("id") ON DELETE CASCADE;

ALTER TABLE "certificates" ADD CONSTRAINT "certificates_user_id_fkey" 
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;

-- Campus Partner Foreign Keys
ALTER TABLE "campus_partners" ADD CONSTRAINT "campus_partners_organization_id_fkey" 
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;

ALTER TABLE "faculty_members" ADD CONSTRAINT "faculty_members_campus_partner_id_fkey" 
    FOREIGN KEY ("campus_partner_id") REFERENCES "campus_partners"("id") ON DELETE CASCADE;

ALTER TABLE "faculty_members" ADD CONSTRAINT "faculty_members_user_id_fkey" 
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL;

ALTER TABLE "students" ADD CONSTRAINT "students_campus_partner_id_fkey" 
    FOREIGN KEY ("campus_partner_id") REFERENCES "campus_partners"("id") ON DELETE CASCADE;

ALTER TABLE "students" ADD CONSTRAINT "students_user_id_fkey" 
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL;

-- Publication Foreign Keys
ALTER TABLE "publications" ADD CONSTRAINT "publications_organization_id_fkey" 
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;

ALTER TABLE "publications" ADD CONSTRAINT "publications_campus_partner_id_fkey" 
    FOREIGN KEY ("campus_partner_id") REFERENCES "campus_partners"("id") ON DELETE SET NULL;

ALTER TABLE "publications" ADD CONSTRAINT "publications_faculty_id_fkey" 
    FOREIGN KEY ("faculty_id") REFERENCES "faculty_members"("id") ON DELETE SET NULL;

-- Invitation Foreign Keys
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_organization_id_fkey" 
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;

ALTER TABLE "invitations" ADD CONSTRAINT "invitations_campus_partner_id_fkey" 
    FOREIGN KEY ("campus_partner_id") REFERENCES "campus_partners"("id") ON DELETE SET NULL;

ALTER TABLE "invitations" ADD CONSTRAINT "invitations_invited_by_id_fkey" 
    FOREIGN KEY ("invited_by_id") REFERENCES "users"("id") ON DELETE CASCADE;

-- Payment Foreign Keys
ALTER TABLE "payments" ADD CONSTRAINT "payments_organization_id_fkey" 
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;

ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_fkey" 
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;

-- Notification Foreign Keys
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_organization_id_fkey" 
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;

ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" 
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;

-- Activity Log Foreign Keys
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_organization_id_fkey" 
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;

ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_user_id_fkey" 
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL;

-- Email Template Foreign Keys
ALTER TABLE "email_templates" ADD CONSTRAINT "email_templates_organization_id_fkey" 
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;

-- File Upload Foreign Keys
ALTER TABLE "file_uploads" ADD CONSTRAINT "file_uploads_organization_id_fkey" 
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;

ALTER TABLE "file_uploads" ADD CONSTRAINT "file_uploads_user_id_fkey" 
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;
\`\`\`

### Step 7: Create Indexes for Performance

\`\`\`sql
-- Full-text search indexes
CREATE INDEX "submissions_title_search_idx" ON "submissions" USING GIN (to_tsvector('english', "title"));
CREATE INDEX "publications_title_search_idx" ON "publications" USING GIN (to_tsvector('english', "title"));
CREATE INDEX "conferences_title_search_idx" ON "conferences" USING GIN (to_tsvector('english', "title"));

-- Composite indexes for common queries
CREATE INDEX "submissions_org_status_idx" ON "submissions"("organization_id", "status");
CREATE INDEX "submissions_conf_status_idx" ON "submissions"("conference_id", "status");
CREATE INDEX "reviews_submitted_idx" ON "reviews"("is_submitted", "submitted_at");
CREATE INDEX "registrations_conf_payment_idx" ON "registrations"("conference_id", "payment_status");
CREATE INDEX "notifications_user_unread_idx" ON "notifications"("user_id", "is_read") WHERE "is_read" = false;

-- Date-based indexes
CREATE INDEX "conferences_dates_idx" ON "conferences"("start_date", "end_date");
CREATE INDEX "submissions_submitted_at_idx" ON "submissions"("submitted_at");
CREATE INDEX "activity_logs_date_idx" ON "activity_logs"("created_at" DESC);
\`\`\`

### Step 8: Create Utility Functions

\`\`\`sql
-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to all tables with updated_at
CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON "organizations" 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON "users" 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_conferences_updated_at BEFORE UPDATE ON "conferences" 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_submissions_updated_at BEFORE UPDATE ON "submissions" 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reviews_updated_at BEFORE UPDATE ON "reviews" 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reviewers_updated_at BEFORE UPDATE ON "reviewers" 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_conference_sessions_updated_at BEFORE UPDATE ON "conference_sessions" 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_campus_partners_updated_at BEFORE UPDATE ON "campus_partners" 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_faculty_members_updated_at BEFORE UPDATE ON "faculty_members" 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON "students" 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_publications_updated_at BEFORE UPDATE ON "publications" 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON "payments" 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_email_templates_updated_at BEFORE UPDATE ON "email_templates" 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to generate unique certificate number
CREATE OR REPLACE FUNCTION generate_certificate_number()
RETURNS TEXT AS $$
DECLARE
    cert_number TEXT;
BEGIN
    cert_number := 'CERT-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYYMMDD') || '-' || 
                   UPPER(SUBSTRING(MD5(RANDOM()::TEXT) FROM 1 FOR 6));
    RETURN cert_number;
END;
$$ LANGUAGE plpgsql;
\`\`\`

---

## Running Migrations

### Option 1: Using Prisma

\`\`\`bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init

# Or for production
npx prisma migrate deploy
\`\`\`

### Option 2: Direct SQL

\`\`\`bash
# Connect to PostgreSQL and run scripts
psql -U postgres -d iferp_db -f migration.sql
\`\`\`

---

## Rollback Script

\`\`\`sql
-- WARNING: This will delete all data!
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;
\`\`\`

---

## Seed Data

See `scripts/seed-database.sql` for sample data to populate the database.
