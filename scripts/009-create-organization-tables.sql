-- Migration: Create tables for organization provisioning
-- These tables support the Create Organization functionality in Super Admin

-- 1. CustomDomain table - for custom domain management
CREATE TABLE IF NOT EXISTS "CustomDomain" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    domain TEXT NOT NULL UNIQUE,
    "baseDomain" TEXT NOT NULL,
    "verificationToken" TEXT NOT NULL,
    verified BOOLEAN DEFAULT false,
    "verifiedAt" TIMESTAMP,
    status TEXT DEFAULT 'PENDING', -- PENDING, VERIFIED, FAILED, EXPIRED
    "isPrimary" BOOLEAN DEFAULT false,
    "sslStatus" TEXT DEFAULT 'PENDING', -- PENDING, ACTIVE, EXPIRED, FAILED
    "sslExpiresAt" TIMESTAMP,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW()
);

-- 2. ModuleSubscription table - tracks which modules an org subscribes to
CREATE TABLE IF NOT EXISTS "ModuleSubscription" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    "moduleId" TEXT NOT NULL,
    status TEXT DEFAULT 'ACTIVE', -- ACTIVE, SUSPENDED, CANCELLED
    "activatedAt" TIMESTAMP DEFAULT NOW(),
    "expiresAt" TIMESTAMP,
    "monthlyPrice" DECIMAL(10, 2) DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW(),
    UNIQUE("organizationId", "moduleId")
);

-- 3. EmailTemplate table - organization email templates
CREATE TABLE IF NOT EXISTS "EmailTemplate" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    variables TEXT[] DEFAULT '{}',
    "isActive" BOOLEAN DEFAULT true,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW(),
    UNIQUE("organizationId", name)
);

-- 4. PaymentGatewayConfig table - payment gateway settings per org
CREATE TABLE IF NOT EXISTS "PaymentGatewayConfig" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    name TEXT NOT NULL, -- stripe, razorpay, paypal
    "displayName" TEXT NOT NULL,
    "apiKeyEncrypted" TEXT,
    "secretKeyEncrypted" TEXT,
    "webhookSecret" TEXT,
    "supportedCurrencies" TEXT[] DEFAULT '{}',
    "isEnabled" BOOLEAN DEFAULT false,
    "isTestMode" BOOLEAN DEFAULT true,
    priority INTEGER DEFAULT 1,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW(),
    UNIQUE("organizationId", name)
);

-- 5. TaxConfig table - tax configuration per org
CREATE TABLE IF NOT EXISTS "TaxConfig" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
    country TEXT NOT NULL,
    state TEXT,
    "taxRate" DECIMAL(5, 4) DEFAULT 0, -- e.g., 0.0825 for 8.25%
    "taxName" TEXT DEFAULT 'Tax',
    "taxNumber" TEXT, -- GST, VAT number etc.
    "isEnabled" BOOLEAN DEFAULT false,
    "isInclusive" BOOLEAN DEFAULT false, -- tax included in price or added
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW()
);

-- Add missing columns to Organization table if they don't exist
DO $$ 
BEGIN
    -- Add supportTier column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Organization' AND column_name = 'supportTier') THEN
        ALTER TABLE "Organization" ADD COLUMN "supportTier" TEXT DEFAULT 'TIER_2_BASIC';
    END IF;
    
    -- Add trialEndsAt column (alternative to trialEndDate)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Organization' AND column_name = 'trialEndsAt') THEN
        ALTER TABLE "Organization" ADD COLUMN "trialEndsAt" TIMESTAMP;
    END IF;
    
    -- Add subscriptionStartedAt column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Organization' AND column_name = 'subscriptionStartedAt') THEN
        ALTER TABLE "Organization" ADD COLUMN "subscriptionStartedAt" TIMESTAMP;
    END IF;
    
    -- Add contactEmail column if not exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Organization' AND column_name = 'contactEmail') THEN
        ALTER TABLE "Organization" ADD COLUMN "contactEmail" TEXT;
    END IF;
    
    -- Add enabledFeatures column (JSONB array)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Organization' AND column_name = 'enabledFeatures') THEN
        ALTER TABLE "Organization" ADD COLUMN "enabledFeatures" TEXT[] DEFAULT '{}';
    END IF;
END $$;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_custom_domain_org ON "CustomDomain"("organizationId");
CREATE INDEX IF NOT EXISTS idx_custom_domain_domain ON "CustomDomain"(domain);
CREATE INDEX IF NOT EXISTS idx_module_subscription_org ON "ModuleSubscription"("organizationId");
CREATE INDEX IF NOT EXISTS idx_email_template_org ON "EmailTemplate"("organizationId");
CREATE INDEX IF NOT EXISTS idx_payment_gateway_org ON "PaymentGatewayConfig"("organizationId");
CREATE INDEX IF NOT EXISTS idx_tax_config_org ON "TaxConfig"("organizationId");

-- Enable RLS on new tables
ALTER TABLE "CustomDomain" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ModuleSubscription" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EmailTemplate" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PaymentGatewayConfig" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TaxConfig" ENABLE ROW LEVEL SECURITY;

-- RLS Policies for CustomDomain
CREATE POLICY custom_domain_org_isolation ON "CustomDomain" 
    FOR ALL USING ("organizationId" IN (
        SELECT id FROM "Organization" WHERE id = current_setting('app.organization_id', true)
    ));

-- RLS Policies for ModuleSubscription
CREATE POLICY module_subscription_org_isolation ON "ModuleSubscription" 
    FOR ALL USING ("organizationId" IN (
        SELECT id FROM "Organization" WHERE id = current_setting('app.organization_id', true)
    ));

-- RLS Policies for EmailTemplate
CREATE POLICY email_template_org_isolation ON "EmailTemplate" 
    FOR ALL USING ("organizationId" IN (
        SELECT id FROM "Organization" WHERE id = current_setting('app.organization_id', true)
    ));

-- RLS Policies for PaymentGatewayConfig
CREATE POLICY payment_gateway_org_isolation ON "PaymentGatewayConfig" 
    FOR ALL USING ("organizationId" IN (
        SELECT id FROM "Organization" WHERE id = current_setting('app.organization_id', true)
    ));

-- RLS Policies for TaxConfig
CREATE POLICY tax_config_org_isolation ON "TaxConfig" 
    FOR ALL USING ("organizationId" IN (
        SELECT id FROM "Organization" WHERE id = current_setting('app.organization_id', true)
    ));
