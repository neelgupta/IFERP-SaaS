-- First, check if demo organization exists
SELECT id, subdomain, brand_name FROM organizations WHERE subdomain = 'demo';

-- Check if user exists with the new email
SELECT id, email, role, organization_id FROM users WHERE email = 'johnson.t@technoarete.org';

-- Check if user exists with the old email
SELECT id, email, role, organization_id FROM users WHERE email = 'admin@demo.com';

-- If neither user exists, create the organization and user
-- First, insert organization if not exists
INSERT INTO organizations (
  id, subdomain, brand_name, plan, status, created_at, updated_at
)
SELECT 
  gen_random_uuid(), 
  'demo', 
  'Demo Organization', 
  'ENTERPRISE', 
  'active', 
  NOW(), 
  NOW()
WHERE NOT EXISTS (SELECT 1 FROM organizations WHERE subdomain = 'demo');

-- Get the organization ID
DO $$
DECLARE
  org_id UUID;
BEGIN
  SELECT id INTO org_id FROM organizations WHERE subdomain = 'demo' LIMIT 1;
  
  -- Create admin user if not exists
  INSERT INTO users (
    id,
    email,
    first_name,
    last_name,
    role,
    organization_id,
    email_verified,
    is_active,
    created_at,
    updated_at
  )
  SELECT 
    gen_random_uuid(),
    'johnson.t@technoarete.org',
    'Johnson',
    'T',
    'SUPERADMIN',
    org_id,
    true,
    true,
    NOW(),
    NOW()
  WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE email = 'johnson.t@technoarete.org'
  );
  
  -- If admin@demo.com exists, update to new email
  UPDATE users 
  SET email = 'johnson.t@technoarete.org',
      first_name = 'Johnson',
      last_name = 'T',
      updated_at = NOW()
  WHERE email = 'admin@demo.com'
  AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'johnson.t@technoarete.org');
  
  RAISE NOTICE 'Organization ID: %', org_id;
END $$;

-- Final verification
SELECT 
  u.id,
  u.email,
  u.first_name,
  u.last_name,
  u.role,
  u.email_verified,
  u.is_active,
  o.subdomain,
  o.brand_name
FROM users u
LEFT JOIN organizations o ON u.organization_id = o.id
WHERE u.email = 'johnson.t@technoarete.org';
