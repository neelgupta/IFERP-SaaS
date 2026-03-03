-- Migration: Create tables needed for organization creation flow
-- This creates CustomDomain, ModuleSubscription, EmailTemplate, PaymentGatewayConfig, and TaxConfig tables

-- Create CustomDomain table
CREATE TABLE IF NOT EXISTS "CustomDomain" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "domain" TEXT NOT NULL UNIQUE,
    "baseDomain" TEXT NOT NULL,
    "verificationToken" TEXT NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT FALSE,
    "verifiedAt" TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'PENDING', -- PENDING, VERIFIED, FAILED, ACTIVE
    "isPrimary" BOOLEAN NOT NULL DEFAULT FALSE,
    "sslStatus" TEXT NOT NULL DEFAULT 'PENDING', -- PENDING, PROVISIONING, ACTIVE, FAILED
    "sslExpiresAt" TIMESTAMP,
    "dnsRecords" JSONB,
    "lastCheckedAt" TIMESTAMP,
    "failureReason" TEXT,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create ModuleSubscription table
CREATE TABLE IF NOT EXISTS "ModuleSubscription" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "moduleId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, SUSPENDED, CANCELLED
    "activatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "deactivatedAt" TIMESTAMP,
    "monthlyPrice" DECIMAL(10, 2) NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE("organizationId", "moduleId")
);

-- Create EmailTemplate table
CREATE TABLE IF NOT EXISTS "EmailTemplate" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "name" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "variables" TEXT[] DEFAULT '{}',
    "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE("organizationId", "name")
);

-- Create PaymentGatewayConfig table
CREATE TABLE IF NOT EXISTS "PaymentGatewayConfig" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "name" TEXT NOT NULL, -- stripe, razorpay, paypal
    "displayName" TEXT NOT NULL,
    "supportedCurrencies" TEXT[] DEFAULT '{}',
    "isEnabled" BOOLEAN NOT NULL DEFAULT FALSE,
    "priority" INTEGER NOT NULL DEFAULT 1,
    "credentials" JSONB, -- encrypted credentials storage
    "webhookSecret" TEXT,
    "testMode" BOOLEAN NOT NULL DEFAULT TRUE,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE("organizationId", "name")
);

-- Create TaxConfig table
CREATE TABLE IF NOT EXISTS "TaxConfig" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    "country" TEXT NOT NULL,
    "state" TEXT,
    "taxRate" DECIMAL(5, 2) NOT NULL DEFAULT 0,
    "taxName" TEXT NOT NULL DEFAULT 'Tax',
    "taxNumber" TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT FALSE,
    "isDefault" BOOLEAN NOT NULL DEFAULT FALSE,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS "idx_custom_domain_org" ON "CustomDomain"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_custom_domain_status" ON "CustomDomain"("status");
CREATE INDEX IF NOT EXISTS "idx_module_subscription_org" ON "ModuleSubscription"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_module_subscription_status" ON "ModuleSubscription"("status");
CREATE INDEX IF NOT EXISTS "idx_email_template_org" ON "EmailTemplate"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_payment_gateway_org" ON "PaymentGatewayConfig"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_tax_config_org" ON "TaxConfig"("organizationId");

-- Enable RLS on all tables
ALTER TABLE "CustomDomain" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ModuleSubscription" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EmailTemplate" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PaymentGatewayConfig" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TaxConfig" ENABLE ROW LEVEL SECURITY;

-- RLS Policies for CustomDomain
CREATE POLICY "custom_domain_org_isolation" ON "CustomDomain"
    FOR ALL USING ("organizationId" IN (
        SELECT "id" FROM "Organization" 
    ));

-- RLS Policies for ModuleSubscription
CREATE POLICY "module_subscription_org_isolation" ON "ModuleSubscription"
    FOR ALL USING ("organizationId" IN (
        SELECT "id" FROM "Organization"
    ));

-- RLS Policies for EmailTemplate
CREATE POLICY "email_template_org_isolation" ON "EmailTemplate"
    FOR ALL USING ("organizationId" IN (
        SELECT "id" FROM "Organization"
    ));

-- RLS Policies for PaymentGatewayConfig
CREATE POLICY "payment_gateway_org_isolation" ON "PaymentGatewayConfig"
    FOR ALL USING ("organizationId" IN (
        SELECT "id" FROM "Organization"
    ));

-- RLS Policies for TaxConfig
CREATE POLICY "tax_config_org_isolation" ON "TaxConfig"
    FOR ALL USING ("organizationId" IN (
        SELECT "id" FROM "Organization"
    ));
