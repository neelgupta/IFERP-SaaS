-- Script to create admin user for production
-- Run this script to create the super admin user

-- First, ensure demo organization exists
INSERT INTO "Organization" (
  id,
  name,
  slug,
  subdomain,
  status,
  "subscriptionPlan",
  "subscribedModules",
  "createdAt",
  "updatedAt"
)
SELECT
  'org_demo_001',
  'Demo Organization',
  'demo',
  'demo',
  'ACTIVE',
  'ENTERPRISE',
  ARRAY['cms', 'conference', 'newsletter', 'messaging', 'knowledge_base'],
  NOW(),
  NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM "Organization" WHERE subdomain = 'demo' OR slug = 'demo'
);

-- Get the organization id
DO $$
DECLARE
  org_id TEXT;
BEGIN
  SELECT id INTO org_id FROM "Organization" WHERE subdomain = 'demo' OR slug = 'demo' LIMIT 1;
  
  IF org_id IS NULL THEN
    RAISE NOTICE 'No organization found, creating one...';
    INSERT INTO "Organization" (
      id, name, slug, subdomain, status, "subscriptionPlan", "subscribedModules", "createdAt", "updatedAt"
    ) VALUES (
      'org_demo_001', 'Demo Organization', 'demo', 'demo', 'ACTIVE', 'ENTERPRISE',
      ARRAY['cms', 'conference', 'newsletter', 'messaging', 'knowledge_base'], NOW(), NOW()
    );
    org_id := 'org_demo_001';
  END IF;
  
  RAISE NOTICE 'Organization ID: %', org_id;
  
  -- Check if user already exists
  IF EXISTS (SELECT 1 FROM "User" WHERE email = 'johnson.t@technoarete.org') THEN
    RAISE NOTICE 'User already exists, updating...';
    UPDATE "User" SET
      role = 'SUPERADMIN',
      "isActive" = true,
      "isEmailVerified" = true,
      "organizationId" = org_id,
      "updatedAt" = NOW()
    WHERE email = 'johnson.t@technoarete.org';
  ELSE
    RAISE NOTICE 'Creating new user...';
    INSERT INTO "User" (
      id,
      email,
      "firstName",
      "lastName",
      role,
      "isActive",
      "isEmailVerified",
      "organizationId",
      "createdAt",
      "updatedAt"
    ) VALUES (
      gen_random_uuid()::text,
      'johnson.t@technoarete.org',
      'Johnson',
      'T',
      'SUPERADMIN',
      true,
      true,
      org_id,
      NOW(),
      NOW()
    );
  END IF;
END $$;

-- Verify the user was created
SELECT id, email, "firstName", "lastName", role, "isActive", "isEmailVerified", "organizationId"
FROM "User" 
WHERE email = 'johnson.t@technoarete.org';
