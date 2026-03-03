-- ==================== SEED DEMO ORGANIZATION ====================
-- Creates a demo organization with an admin user for testing

-- Create demo organization
INSERT INTO "Organization" (
    id,
    name,
    slug,
    description,
    status,
    "subscriptionPlan",
    "billingCycle",
    "trialStartDate",
    "trialEndDate",
    "maxUsers",
    "maxConferences",
    timezone,
    locale,
    "defaultCurrency"
) VALUES (
    'demo-org-001',
    'Demo Organization',
    'demo',
    'A demo organization for testing the platform',
    'ACTIVE',
    'ENTERPRISE',
    'ANNUAL',
    NOW(),
    NOW() + INTERVAL '1 year',
    100,
    50,
    'UTC',
    'en',
    'USD'
) ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    "updatedAt" = NOW();

-- Create admin user (password: Admin@123)
-- Password hash for "Admin@123" using bcrypt
INSERT INTO "User" (
    id,
    "organizationId",
    email,
    "passwordHash",
    "firstName",
    "lastName",
    role,
    "isActive",
    "emailVerified",
    "hasMessagingAccess",
    "hasNewsletterAccess"
) VALUES (
    'demo-admin-001',
    'demo-org-001',
    'admin@demo.com',
    '$2b$10$rQZ8K.NJ3OYHPb1qz5c6m.8LYj9OjJLlK7.yQR8H5qL0F.cD8Y.Ny',
    'Admin',
    'User',
    'ADMIN',
    true,
    NOW(),
    true,
    true
) ON CONFLICT ("organizationId", email) DO UPDATE SET
    "firstName" = EXCLUDED."firstName",
    "lastName" = EXCLUDED."lastName",
    role = EXCLUDED.role,
    "updatedAt" = NOW();

-- Create a sample conference
INSERT INTO "Conference" (
    id,
    "organizationId",
    name,
    description,
    acronym,
    "startDate",
    "endDate",
    "submissionDeadline",
    "reviewDeadline",
    "cameraReadyDeadline",
    location
) VALUES (
    'demo-conf-001',
    'demo-org-001',
    'International Conference on Technology 2025',
    'A premier conference for technology enthusiasts and researchers',
    'ICT2025',
    NOW() + INTERVAL '6 months',
    NOW() + INTERVAL '6 months' + INTERVAL '3 days',
    NOW() + INTERVAL '3 months',
    NOW() + INTERVAL '4 months',
    NOW() + INTERVAL '5 months',
    'Virtual Event'
) ON CONFLICT DO NOTHING;

SELECT 'Demo organization and admin user created!' as status;
SELECT 'Login credentials: admin@demo.com / Admin@123' as credentials;
