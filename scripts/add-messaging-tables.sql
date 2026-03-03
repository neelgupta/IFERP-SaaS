-- Create Message Status and Type enums
CREATE TYPE "MessageStatus" AS ENUM ('SENT', 'DELIVERED', 'READ', 'FAILED', 'ARCHIVED');
CREATE TYPE "MessageType" AS ENUM ('TEXT', 'EMAIL', 'ATTACHMENT', 'SYSTEM');

-- Create Message table
CREATE TABLE "Message" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "organizationId" TEXT NOT NULL,
  "conversationId" TEXT NOT NULL,
  "senderId" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "messageType" "MessageType" NOT NULL DEFAULT 'TEXT',
  "status" "MessageStatus" NOT NULL DEFAULT 'SENT',
  "isStarred" BOOLEAN NOT NULL DEFAULT false,
  "isArchived" BOOLEAN NOT NULL DEFAULT false,
  "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deliveredAt" TIMESTAMP(3),
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Message_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE CASCADE,
  CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "MessageConversation" ("id") ON DELETE CASCADE,
  CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User" ("id") ON DELETE CASCADE
);

-- Create Message indexes
CREATE INDEX "Message_organizationId_idx" ON "Message"("organizationId");
CREATE INDEX "Message_conversationId_idx" ON "Message"("conversationId");
CREATE INDEX "Message_senderId_idx" ON "Message"("senderId");
CREATE INDEX "Message_status_idx" ON "Message"("status");
CREATE INDEX "Message_sentAt_idx" ON "Message"("sentAt");
CREATE INDEX "Message_isStarred_idx" ON "Message"("isStarred");
CREATE INDEX "Message_isArchived_idx" ON "Message"("isArchived");

-- Create MessageConversation table
CREATE TABLE "MessageConversation" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "organizationId" TEXT NOT NULL,
  "title" TEXT,
  "description" TEXT,
  "createdBy" TEXT NOT NULL,
  "lastMessageAt" TIMESTAMP(3),
  "isArchived" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MessageConversation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE CASCADE,
  CONSTRAINT "MessageConversation_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User" ("id") ON DELETE CASCADE
);

-- Create MessageConversation indexes
CREATE INDEX "MessageConversation_organizationId_idx" ON "MessageConversation"("organizationId");
CREATE INDEX "MessageConversation_createdBy_idx" ON "MessageConversation"("createdBy");
CREATE INDEX "MessageConversation_lastMessageAt_idx" ON "MessageConversation"("lastMessageAt");
CREATE INDEX "MessageConversation_isArchived_idx" ON "MessageConversation"("isArchived");

-- Create MessageConversationParticipant table
CREATE TABLE "MessageConversationParticipant" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "organizationId" TEXT NOT NULL,
  "conversationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "leftAt" TIMESTAMP(3),
  CONSTRAINT "MessageConversationParticipant_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "MessageConversation" ("id") ON DELETE CASCADE,
  CONSTRAINT "MessageConversationParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE
);

-- Create unique constraint for participants
CREATE UNIQUE INDEX "MessageConversationParticipant_conversationId_userId_key" ON "MessageConversationParticipant"("conversationId", "userId");
CREATE INDEX "MessageConversationParticipant_organizationId_idx" ON "MessageConversationParticipant"("organizationId");
CREATE INDEX "MessageConversationParticipant_conversationId_idx" ON "MessageConversationParticipant"("conversationId");
CREATE INDEX "MessageConversationParticipant_userId_idx" ON "MessageConversationParticipant"("userId");

-- Create MessageAttachment table
CREATE TABLE "MessageAttachment" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "organizationId" TEXT NOT NULL,
  "messageId" TEXT NOT NULL,
  "fileName" TEXT NOT NULL,
  "fileUrl" TEXT NOT NULL,
  "fileSize" INTEGER NOT NULL,
  "fileType" TEXT NOT NULL,
  "uploadedBy" TEXT NOT NULL,
  "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MessageAttachment_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message" ("id") ON DELETE CASCADE
);

CREATE INDEX "MessageAttachment_organizationId_idx" ON "MessageAttachment"("organizationId");
CREATE INDEX "MessageAttachment_messageId_idx" ON "MessageAttachment"("messageId");

-- Create MessageRead table
CREATE TABLE "MessageRead" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "organizationId" TEXT NOT NULL,
  "messageId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MessageRead_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message" ("id") ON DELETE CASCADE,
  CONSTRAINT "MessageRead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX "MessageRead_messageId_userId_key" ON "MessageRead"("messageId", "userId");
CREATE INDEX "MessageRead_organizationId_idx" ON "MessageRead"("organizationId");
CREATE INDEX "MessageRead_messageId_idx" ON "MessageRead"("messageId");
CREATE INDEX "MessageRead_userId_idx" ON "MessageRead"("userId");

-- Create MessageAuditLog table
CREATE TABLE "MessageAuditLog" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "organizationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "messageId" TEXT,
  "conversationId" TEXT,
  "details" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "MessageAuditLog_organizationId_idx" ON "MessageAuditLog"("organizationId");
CREATE INDEX "MessageAuditLog_userId_idx" ON "MessageAuditLog"("userId");
CREATE INDEX "MessageAuditLog_action_idx" ON "MessageAuditLog"("action");
CREATE INDEX "MessageAuditLog_createdAt_idx" ON "MessageAuditLog"("createdAt");
