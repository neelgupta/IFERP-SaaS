-- Script to create admin user bypassing RLS
-- This script inserts directly with all required fields

-- First check what organizations exist
SELECT id, name, subdomain, slug FROM "Organization" LIMIT 5;

-- Check if user already exists
SELECT id, email, role, "organizationId" FROM "User" WHERE email = 'johnson.t@technoarete.org';

-- Insert organization if it doesn't exist (using simple INSERT)
INSERT INTO "Organization" (
  id,
  name,
  slug,
  subdomain,
  status,
  "subscriptionPlan",
  "subscribedModules",
  "maxUsers",
  "maxConferences",
  "createdAt",
  "updatedAt"
)
VALUES (
  'org_technoarete_001',
  'Technoarete',
  'technoarete',
  'technoarete',
  'ACTIVE',
  'ENTERPRISE',
  ARRAY['cms', 'conference', 'newsletter', 'messaging', 'knowledge_base'],
  100,
  50,
  NOW(),
  NOW()
)
ON CONFLICT (id) DO NOTHING;

-- Get the org id we just created or find existing
-- Insert the admin user
INSERT INTO "User" (
  id,
  email,
  "firstName",
  "lastName",
  role,
  "isActive",
  "isEmailVerified",
  "organizationId",
  "hasMessagingAccess",
  "hasNewsletterAccess",
  "createdAt",
  "updatedAt"
)
VALUES (
  'user_admin_' || gen_random_uuid()::text,
  'johnson.t@technoarete.org',
  'Johnson',
  'T',
  'SUPERADMIN',
  true,
  true,
  'org_technoarete_001',
  true,
  true,
  NOW(),
  NOW()
)
ON CONFLICT (email) DO UPDATE SET
  role = 'SUPERADMIN',
  "isActive" = true,
  "isEmailVerified" = true,
  "hasMessagingAccess" = true,
  "hasNewsletterAccess" = true,
  "updatedAt" = NOW();

-- Verify the results
SELECT id, email, "firstName", "lastName", role, "isActive", "organizationId" 
FROM "User" 
WHERE email = 'johnson.t@technoarete.org';
