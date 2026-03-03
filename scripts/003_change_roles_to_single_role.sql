-- Migration script to change from roles array to single role
-- This preserves existing user data by selecting their first role

-- Step 1: Add new role column
ALTER TABLE "User" ADD COLUMN "role" "UserRole";

-- Step 2: Migrate data - set role to first role in array
UPDATE "User" 
SET "role" = CASE 
  WHEN 'ADMIN' = ANY(roles) THEN 'ADMIN'::"UserRole"
  WHEN 'EVENT_MANAGER' = ANY(roles) THEN 'EVENT_MANAGER'::"UserRole"
  WHEN 'EDITORIAL' = ANY(roles) THEN 'EDITORIAL'::"UserRole"
  WHEN 'REVIEWER' = ANY(roles) THEN 'REVIEWER'::"UserRole"
  WHEN 'AUTHOR' = ANY(roles) THEN 'AUTHOR'::"UserRole"
  ELSE 'AUTHOR'::"UserRole"
END
WHERE "role" IS NULL;

-- Step 3: Make role column required with default
ALTER TABLE "User" ALTER COLUMN "role" SET NOT NULL;
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'AUTHOR'::"UserRole";

-- Step 4: Drop old roles array column
ALTER TABLE "User" DROP COLUMN IF EXISTS "roles";

-- Note: Users who had multiple roles will now have only one
-- Admin should review and create separate accounts if needed
