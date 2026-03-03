-- Add invitation and feature access fields to users table
ALTER TABLE "User" 
ADD COLUMN "invitationToken" VARCHAR(255) UNIQUE,
ADD COLUMN "invitationExpiresAt" TIMESTAMP,
ADD COLUMN "invitationAcceptedAt" TIMESTAMP,
ADD COLUMN "passwordSetAt" TIMESTAMP,
ADD COLUMN "hasMessagingAccess" BOOLEAN DEFAULT false,
ADD COLUMN "hasNewsletterAccess" BOOLEAN DEFAULT false,
ADD COLUMN "invitedBy" VARCHAR(255),
ADD COLUMN "invitedAt" TIMESTAMP,
ADD COLUMN "lastPasswordChangeAt" TIMESTAMP;

-- Create index for invitation token lookup
CREATE INDEX "idx_user_invitation_token" ON "User"("invitationToken");
CREATE INDEX "idx_user_invited_at" ON "User"("invitedAt");

-- Update existing SALES_TEAM users to have feature access
UPDATE "User" 
SET "hasMessagingAccess" = true, "hasNewsletterAccess" = true 
WHERE role = 'SALES_TEAM';
