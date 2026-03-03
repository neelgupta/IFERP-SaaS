-- Create a default organization for users without organization assignment
-- This is used for individual authors who submit papers without belonging to any organization

INSERT INTO "Organization" (
  id,
  name,
  slug,
  status,
  "subscriptionPlan",
  "createdAt",
  "updatedAt"
) VALUES (
  'default',
  'Individual Authors',
  'individual-authors',
  'ACTIVE',
  'BASIC',
  NOW(),
  NOW()
) ON CONFLICT (id) DO NOTHING;
