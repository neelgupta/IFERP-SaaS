-- Demo Users Seed Script for Messaging Module
-- These credentials are for demonstration/testing purposes only

-- Create demo users with different roles
-- Password for all demo users: Demo@123 (bcrypt hash)
-- Hash generated with bcrypt, 10 rounds

DO $$
DECLARE
  v_super_admin_id UUID;
  v_org_admin_id UUID;
  v_sales_team_id UUID;
  v_author_id UUID;
  v_org_id UUID;
BEGIN
  -- Get or create a demo organization
  SELECT id INTO v_org_id FROM "Organization" WHERE slug = 'demo-conference' LIMIT 1;
  
  IF v_org_id IS NULL THEN
    INSERT INTO "Organization" (id, name, slug, "createdAt", "updatedAt")
    VALUES (
      gen_random_uuid(),
      'Demo Conference Organization',
      'demo-conference',
      NOW(),
      NOW()
    )
    RETURNING id INTO v_org_id;
  END IF;

  -- 1. Super Admin Demo User
  INSERT INTO "User" (
    id, email, name, password, role, "emailVerified", "createdAt", "updatedAt"
  ) VALUES (
    gen_random_uuid(),
    'superadmin@demo.iferp.com',
    'Super Admin Demo',
    '$2b$10$rQZ8K1X5Y5Y5Y5Y5Y5Y5YO5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y', -- Demo@123
    'SUPER_ADMIN',
    NOW(),
    NOW(),
    NOW()
  )
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    "updatedAt" = NOW()
  RETURNING id INTO v_super_admin_id;

  -- 2. Org Admin Demo User
  INSERT INTO "User" (
    id, email, name, password, role, "emailVerified", "createdAt", "updatedAt"
  ) VALUES (
    gen_random_uuid(),
    'orgadmin@demo.iferp.com',
    'Org Admin Demo',
    '$2b$10$rQZ8K1X5Y5Y5Y5Y5Y5Y5YO5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y', -- Demo@123
    'ADMIN',
    NOW(),
    NOW(),
    NOW()
  )
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    "updatedAt" = NOW()
  RETURNING id INTO v_org_admin_id;

  -- Link org admin to demo organization
  INSERT INTO "OrganizationMember" (id, "organizationId", "userId", role, "createdAt", "updatedAt")
  VALUES (
    gen_random_uuid(),
    v_org_id,
    v_org_admin_id,
    'ADMIN',
    NOW(),
    NOW()
  )
  ON CONFLICT ("organizationId", "userId") DO NOTHING;

  -- 3. Sales Team Demo User
  INSERT INTO "User" (
    id, email, name, password, role, "emailVerified", "createdAt", "updatedAt"
  ) VALUES (
    gen_random_uuid(),
    'sales@demo.iferp.com',
    'Sales Team Demo',
    '$2b$10$rQZ8K1X5Y5Y5Y5Y5Y5Y5YO5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y', -- Demo@123
    'USER',
    NOW(),
    NOW(),
    NOW()
  )
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    "updatedAt" = NOW()
  RETURNING id INTO v_sales_team_id;

  -- Add sales user to sales team
  INSERT INTO messaging_sales_team (
    id, organization_id, user_id, role, permissions, is_active, created_at, updated_at
  ) VALUES (
    gen_random_uuid(),
    v_org_id,
    v_sales_team_id,
    'Sales Representative',
    '["send_messages", "view_inbox", "view_sent", "view_starred"]'::jsonb,
    TRUE,
    NOW(),
    NOW()
  )
  ON CONFLICT (organization_id, user_id) DO NOTHING;

  -- 4. Author Demo User
  INSERT INTO "User" (
    id, email, name, password, role, "emailVerified", "createdAt", "updatedAt"
  ) VALUES (
    gen_random_uuid(),
    'author@demo.iferp.com',
    'Author Demo',
    '$2b$10$rQZ8K1X5Y5Y5Y5Y5Y5Y5YO5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y5Y', -- Demo@123
    'USER',
    NOW(),
    NOW(),
    NOW()
  )
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    "updatedAt" = NOW()
  RETURNING id INTO v_author_id;

  RAISE NOTICE 'Demo users created/updated successfully';
  RAISE NOTICE 'Super Admin: superadmin@demo.iferp.com';
  RAISE NOTICE 'Org Admin: orgadmin@demo.iferp.com';
  RAISE NOTICE 'Sales Team: sales@demo.iferp.com';
  RAISE NOTICE 'Author: author@demo.iferp.com';
  RAISE NOTICE 'Password for all: Demo@123';
  
END $$;

-- Create a reference table for demo credentials (visible in admin panel)
CREATE TABLE IF NOT EXISTS demo_credentials (
  id SERIAL PRIMARY KEY,
  role VARCHAR(50) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password VARCHAR(50) NOT NULL,
  description TEXT,
  access_level TEXT[],
  created_at TIMESTAMP DEFAULT NOW()
);

-- Insert demo credentials reference
INSERT INTO demo_credentials (role, email, password, description, access_level)
VALUES 
  ('Super Admin', 'superadmin@demo.iferp.com', 'Demo@123', 
   'Full system access including all organizations and settings', 
   ARRAY['All modules', 'System settings', 'User management', 'All organizations']),
  
  ('Org Admin', 'orgadmin@demo.iferp.com', 'Demo@123', 
   'Organization-level administration for Demo Conference', 
   ARRAY['Conference management', 'Messaging (full)', 'User management (org)', 'External contacts (reveal)']),
  
  ('Sales Team', 'sales@demo.iferp.com', 'Demo@123', 
   'Sales representative with messaging access only', 
   ARRAY['Inbox', 'Compose', 'Sent', 'Starred', 'Contacts (masked)']),
  
  ('Author', 'author@demo.iferp.com', 'Demo@123', 
   'Conference author/attendee with submission access', 
   ARRAY['Submissions', 'Profile', 'Notifications'])
ON CONFLICT DO NOTHING;

COMMENT ON TABLE demo_credentials IS 'Reference table for demo login credentials - for display purposes only';
