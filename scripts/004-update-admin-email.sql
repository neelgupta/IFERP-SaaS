-- Update the super admin email address
UPDATE users 
SET email = 'johnson.t@technoarete.org',
    updated_at = NOW()
WHERE email = 'admin@demo.com';

-- Verify the update
SELECT id, email, name, role, organization_id FROM users WHERE email = 'johnson.t@technoarete.org';
