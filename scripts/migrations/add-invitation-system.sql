-- Add invitation token index if not exists
CREATE INDEX IF NOT EXISTS idx_users_invitation_token ON "User"("invitationToken");

-- Create invitations table for tracking
CREATE TABLE IF NOT EXISTS "UserInvitation" (
  id TEXT PRIMARY KEY,
  "organizationId" TEXT NOT NULL,
  email TEXT NOT NULL,
  "firstName" TEXT,
  "lastName" TEXT,
  role TEXT NOT NULL,
  "hasMessagingAccess" BOOLEAN NOT NULL DEFAULT false,
  "hasNewsletterAccess" BOOLEAN NOT NULL DEFAULT false,
  token TEXT NOT NULL UNIQUE,
  "tokenExpiresAt" TIMESTAMP NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  "invitedBy" TEXT NOT NULL,
  "invitedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "acceptedAt" TIMESTAMP,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("organizationId") REFERENCES "Organization"(id) ON DELETE CASCADE,
  UNIQUE("organizationId", email)
);

CREATE INDEX IF NOT EXISTS idx_invitations_token ON "UserInvitation"(token);
CREATE INDEX IF NOT EXISTS idx_invitations_email ON "UserInvitation"(email);
CREATE INDEX IF NOT EXISTS idx_invitations_org ON "UserInvitation"("organizationId");
