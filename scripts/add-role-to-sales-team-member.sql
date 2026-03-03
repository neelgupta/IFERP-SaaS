-- Migration: Add 'role' column to SalesTeamMember table
-- This column stores the sales team member's role (SALES_EXECUTIVE, SALES_MANAGER)

ALTER TABLE "SalesTeamMember" 
ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'SALES_EXECUTIVE';

-- Add comment to document the column
COMMENT ON COLUMN "SalesTeamMember".role IS 'Role of the sales team member: SALES_EXECUTIVE or SALES_MANAGER';
