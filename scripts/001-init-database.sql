-- IFERP Conference Management System
-- Database Initialization Script
-- Run this script to create all necessary tables

-- Note: If using Prisma, run `npx prisma migrate dev` instead
-- This script is for reference or direct PostgreSQL setup

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum types
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('AUTHOR', 'REVIEWER', 'ADMIN', 'CONFERENCE_STAFF');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE submission_status AS ENUM (
        'DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'REVISION_REQUIRED',
        'RESUBMITTED', 'ACCEPTED', 'REJECTED', 'CAMERA_READY', 'PUBLISHED'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE submission_type AS ENUM ('FULL_PAPER', 'SHORT_PAPER', 'POSTER', 'DEMO');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE review_status AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'DECLINED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE invitation_status AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_status AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REFUNDED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE certificate_type AS ENUM ('PARTICIPATION', 'PRESENTATION', 'BEST_PAPER', 'REVIEWER');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE notification_type AS ENUM ('SUBMISSION', 'REVIEW', 'PAYMENT', 'CERTIFICATE', 'DEADLINE', 'SYSTEM');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Tables will be created by Prisma migrations
-- Run: npx prisma migrate dev --name init

SELECT 'Database initialized successfully. Run Prisma migrations to create tables.' as message;
