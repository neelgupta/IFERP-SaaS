-- =====================================================
-- IFERP Platform - Database Initialization Script
-- PostgreSQL 14+
-- =====================================================

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- For text search
CREATE EXTENSION IF NOT EXISTS "btree_gin"; -- For multi-column indexes

-- Create custom types and functions
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW."updatedAt" = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Function to generate unique submission ID
CREATE OR REPLACE FUNCTION generate_submission_id()
RETURNS TEXT AS $$
DECLARE
    new_id TEXT;
    today DATE := CURRENT_DATE;
    seq_num INT;
BEGIN
    -- Get next sequence number for today
    SELECT COALESCE(MAX("dailySequenceNumber"), 0) + 1
    INTO seq_num
    FROM "Submission"
    WHERE DATE("createdAt") = today;
    
    -- Format: #YYYY-MM-DD-NNNNNN
    new_id := '#' || TO_CHAR(today, 'YYYY-MM-DD') || '-' || LPAD(seq_num::TEXT, 6, '0');
    
    RETURN new_id;
END;
$$ LANGUAGE plpgsql;

-- Performance optimization settings
ALTER DATABASE iferp_platform SET timezone TO 'UTC';

-- Maintenance settings
ALTER DATABASE iferp_platform SET maintenance_work_mem TO '512MB';
ALTER DATABASE iferp_platform SET work_mem TO '16MB';

-- Logging
ALTER DATABASE iferp_platform SET log_statement TO 'ddl';
ALTER DATABASE iferp_platform SET log_min_duration_statement TO 1000;

-- Connection settings
ALTER DATABASE iferp_platform SET max_connections TO 200;

-- Grant schema privileges
GRANT ALL ON SCHEMA public TO iferp_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO iferp_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO iferp_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO iferp_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO iferp_user;

-- Create backup user (optional)
-- CREATE USER backup_user WITH PASSWORD 'backup_password';
-- GRANT SELECT ON ALL TABLES IN SCHEMA public TO backup_user;
