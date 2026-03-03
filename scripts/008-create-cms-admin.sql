-- Script to create CMS admin user with subdomain 'cms'
-- Access URL: https://cms.iferp.ai/login

-- First check what organizations exist
SELECT id, name, subdomain, slug FROM "Organization" LIMIT 5;

-- Check if user already exists
SELECT id, email, role, "organizationId" FROM "User" WHERE email = 'johnson.t@technoarete.org';

-- Create organization with subdomain 'cms' for cms.iferp.ai access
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
  'org_cms_001',
  'CMS Platform Admin',
  'cms',
  'cms',
  'ACTIVE',
  'ENTERPRISE',
  ARRAY['cms', 'conference', 'newsletter', 'messaging', 'knowledge_base'],
  100,
  50,
  NOW(),
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  subdomain = 'cms',
  slug = 'cms',
  "updatedAt" = NOW();

-- Insert the admin user linked to cms organization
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
  'user_admin_cms_001',
  'johnson.t@technoarete.org',
  'Johnson',
  'T',
  'SUPERADMIN',
  true,
  true,
  'org_cms_001',
  true,
  true,
  NOW(),
  NOW()
)
ON CONFLICT (email) DO UPDATE SET
  role = 'SUPERADMIN',
  "isActive" = true,
  "isEmailVerified" = true,
  "organizationId" = 'org_cms_001',
  "hasMessagingAccess" = true,
  "hasNewsletterAccess" = true,
  "updatedAt" = NOW();

-- Verify the organization
SELECT id, name, subdomain, slug, status FROM "Organization" WHERE id = 'org_cms_001';

-- Verify the user
SELECT id, email, "firstName", "lastName", role, "isActive", "organizationId" 
FROM "User" 
WHERE email = 'johnson.t@technoarete.org';
