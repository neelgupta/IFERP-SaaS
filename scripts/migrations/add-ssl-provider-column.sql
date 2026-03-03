-- Migration: Add sslProvider column to CustomDomain table
-- This column tracks which SSL provider is used for each custom domain (vercel, cloudflare, manual)

ALTER TABLE "CustomDomain" ADD COLUMN IF NOT EXISTS "sslProvider" TEXT DEFAULT 'vercel';

-- Update any existing records to use 'vercel' as the default provider
UPDATE "CustomDomain" SET "sslProvider" = 'vercel' WHERE "sslProvider" IS NULL;
