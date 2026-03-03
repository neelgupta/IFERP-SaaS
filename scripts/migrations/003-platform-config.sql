-- ============================================================================
-- Migration: 003 - Platform Configuration Table
-- Description: Creates table for storing platform-wide configuration
-- Version: 1.0.0
-- Date: 2025-01-01
-- ============================================================================

-- Create PlatformConfig table for storing platform settings
CREATE TABLE IF NOT EXISTS "PlatformConfig" (
    "id" TEXT NOT NULL DEFAULT 'default',
    
    -- Domain configuration
    "platformDomain" TEXT NOT NULL DEFAULT 'icmahcph.com',
    "cnameTarget" TEXT NOT NULL DEFAULT 'proxy.icmahcph.com',
    "serverIp" TEXT, -- Deprecated, only for legacy A record support
    
    -- SSL Configuration
    "sslProvider" TEXT NOT NULL DEFAULT 'letsencrypt', -- letsencrypt, aws_acm, cloudflare
    "sslAutoRenew" BOOLEAN NOT NULL DEFAULT true,
    "sslRenewBeforeDays" INTEGER NOT NULL DEFAULT 30,
    
    -- Verification settings
    "verificationTtlSeconds" INTEGER NOT NULL DEFAULT 3600,
    "maxVerificationAttempts" INTEGER NOT NULL DEFAULT 10,
    "verificationCheckIntervalMinutes" INTEGER NOT NULL DEFAULT 5,
    
    -- DNS settings
    "recommendedTtl" INTEGER NOT NULL DEFAULT 3600,
    "allowApexDomains" BOOLEAN NOT NULL DEFAULT true,
    "allowLegacyARecords" BOOLEAN NOT NULL DEFAULT false,
    
    -- Metadata
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,

    CONSTRAINT "PlatformConfig_pkey" PRIMARY KEY ("id")
);

-- Insert default configuration
INSERT INTO "PlatformConfig" (
    "id",
    "platformDomain",
    "cnameTarget",
    "sslProvider",
    "sslAutoRenew"
) VALUES (
    'default',
    'icmahcph.com',
    'proxy.icmahcph.com',
    'letsencrypt',
    true
) ON CONFLICT ("id") DO NOTHING;

-- Comments
COMMENT ON TABLE "PlatformConfig" IS 'Platform-wide configuration settings';
COMMENT ON COLUMN "PlatformConfig"."cnameTarget" IS 'Stable CNAME target for all client domains';
COMMENT ON COLUMN "PlatformConfig"."serverIp" IS 'Deprecated: Only for legacy A record support';
COMMENT ON COLUMN "PlatformConfig"."allowLegacyARecords" IS 'Allow deprecated A record configurations';
