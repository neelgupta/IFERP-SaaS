# End-to-End Sales Team Workflow Test

## Overview
This document outlines the complete workflow for adding sales team members and granting them access to the messaging and newsletter apps.

## Prerequisites
- Organization admin account with database access
- Org admin has been set up in the system
- User management API endpoints are deployed
- Email service is configured

## Workflow Steps

### Step 1: Org Admin Creates Sales Team Member
**Endpoint:** `POST /api/admin/users/invite`

**Request:**
\`\`\`json
{
  "email": "john.doe@salesteam.com",
  "firstName": "John",
  "lastName": "Doe",
  "role": "SALES_EXECUTIVE",
  "messagingAccess": true,
  "newsletterAccess": true,
  "organizationId": "org_123456"
}
\`\`\`

**Expected Response:**
\`\`\`json
{
  "success": true,
  "user": {
    "id": "user_789",
    "email": "john.doe@salesteam.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "SALES_EXECUTIVE",
    "hasMessagingAccess": true,
    "hasNewsletterAccess": true,
    "organizationId": "org_123456",
    "invitationToken": "inv_abc123xyz",
    "invitationExpiresAt": "2024-01-30T12:00:00Z"
  },
  "invitationUrl": "https://app.example.com/auth/activate-invitation?token=inv_abc123xyz"
}
\`\`\`

**Database State After:**
- New `User` record created with `SALES_EXECUTIVE` role
- `hasMessagingAccess` = true
- `hasNewsletterAccess` = true
- `invitationToken` generated
- `invitationExpiresAt` set to 7 days from now
- Audit log created

---

### Step 2: Onboarding Email Sent
**Endpoint:** `POST /api/admin/messaging/sales-team/send-onboarding-email`

**Request:**
\`\`\`json
{
  "name": "John Doe",
  "email": "john.doe@salesteam.com",
  "role": "SALES_EXECUTIVE",
  "messagingAccess": true,
  "newsletterAccess": true
}
\`\`\`

**Email Content:**
- Subject: "Welcome to IFERP - Sales Team Onboarding"
- Includes assigned features (Messaging App, Newsletter Management)
- Contains login link: `https://app.example.com/login`
- Getting started instructions

**Expected Response:**
\`\`\`json
{
  "message": "Onboarding email sent successfully"
}
\`\`\`

---

### Step 3: Sales Team Member Activates Account
**Endpoint:** `POST /api/auth/activate-invitation`

**Request:**
\`\`\`json
{
  "token": "inv_abc123xyz",
  "password": "SecurePassword123!"
}
\`\`\`

**Expected Response:**
\`\`\`json
{
  "success": true,
  "user": {
    "id": "user_789",
    "email": "john.doe@salesteam.com",
    "role": "SALES_EXECUTIVE"
  },
  "session": {
    "accessToken": "token_xyz123abc",
    "refreshToken": "refresh_abc123xyz"
  }
}
\`\`\`

**Database State After:**
- `passwordSetAt` timestamp set
- `invitationAcceptedAt` timestamp set
- `invitationToken` cleared
- Session record created
- User now fully active

---

### Step 4: Sales Team Member Logs In
**Endpoint:** `POST /api/auth/login`

**Request:**
\`\`\`json
{
  "email": "john.doe@salesteam.com",
  "password": "SecurePassword123!"
}
\`\`\`

**Expected Response:**
\`\`\`json
{
  "success": true,
  "user": {
    "id": "user_789",
    "email": "john.doe@salesteam.com",
    "role": "SALES_EXECUTIVE",
    "hasMessagingAccess": true,
    "hasNewsletterAccess": true
  },
  "session": {
    "accessToken": "token_xyz123abc"
  }
}
\`\`\`

---

### Step 5: Sales Team Member Accesses Messaging App
**Endpoint:** `GET /api/messaging/conversations`

**Middleware Check:**
\`\`\`typescript
// Verify user has SALES_TEAM role AND messagingAccess enabled
if (user.role === "SALES_TEAM" && !user.hasMessagingAccess) {
  return 403 Forbidden
}
\`\`\`

**Expected Response:**
\`\`\`json
{
  "conversations": [
    {
      "id": "conv_123",
      "participants": ["john.doe@salesteam.com", "admin@example.com"],
      "lastMessage": "Let's discuss the Q1 campaign",
      "updatedAt": "2024-01-23T10:30:00Z"
    }
  ]
}
\`\`\`

**Permissions:**
- Can view assigned conversations
- Can send messages
- Cannot modify conversation participants
- Cannot delete conversations

---

### Step 6: Sales Team Member Accesses Newsletter App
**Endpoint:** `GET /api/admin/newsletter/campaigns`

**Middleware Check:**
\`\`\`typescript
// Verify user has SALES_TEAM role AND newsletterAccess enabled
if (user.role === "SALES_TEAM" && !user.hasNewsletterAccess) {
  return 403 Forbidden
}
\`\`\`

**Expected Response:**
\`\`\`json
{
  "campaigns": [
    {
      "id": "camp_456",
      "name": "Q1 Product Launch",
      "status": "draft",
      "createdBy": "admin@example.com",
      "createdAt": "2024-01-20T15:00:00Z"
    }
  ]
}
\`\`\`

**Permissions:**
- Can view campaigns
- Can view analytics
- Cannot delete campaigns
- Cannot modify SendGrid settings

---

### Step 7: Org Admin Manages Sales Team Member
**Endpoint:** `PUT /api/admin/users/user_789`

**Request to update permissions:**
\`\`\`json
{
  "hasMessagingAccess": true,
  "hasNewsletterAccess": false
}
\`\`\`

**Expected Response:**
\`\`\`json
{
  "success": true,
  "user": {
    "id": "user_789",
    "email": "john.doe@salesteam.com",
    "role": "SALES_EXECUTIVE",
    "hasMessagingAccess": true,
    "hasNewsletterAccess": false
  }
}
\`\`\`

**Database State After:**
- `hasNewsletterAccess` updated to false
- User can no longer access newsletter endpoints
- Audit log created

---

### Step 8: Remove Sales Team Member
**Endpoint:** `DELETE /api/admin/users/user_789`

**Expected Response:**
\`\`\`json
{
  "success": true,
  "message": "User removed from organization"
}
\`\`\`

**Database State After:**
- User marked as inactive or deleted
- All active sessions revoked
- Audit log created
- Cannot re-login without re-invitation

---

## Test Scenarios

### Scenario 1: Happy Path - Full Access
1. Admin creates sales executive with messaging + newsletter access
2. Email sent and verified
3. User activates account
4. User logs in
5. User accesses both messaging and newsletter
6. **Expected:** All operations succeed

### Scenario 2: Restricted Access
1. Admin creates sales executive with messaging access only
2. User activates and logs in
3. User accesses messaging - **Expected:** Success
4. User accesses newsletter - **Expected:** 403 Forbidden

### Scenario 3: Invitation Expiration
1. Admin creates sales executive
2. 8 days pass without activation
3. User tries to activate with expired token - **Expected:** 401 Unauthorized
4. Admin must resend invitation

### Scenario 4: Permission Revocation
1. User has full access to messaging + newsletter
2. Admin revokes newsletter access
3. User tries to access newsletter - **Expected:** 403 Forbidden
4. User can still access messaging

### Scenario 5: User Deletion
1. Admin deletes sales team member
2. User tries to log in - **Expected:** 401 Unauthorized
3. User's sessions are invalidated

---

## Verification Checklist

- [ ] API /api/admin/users/invite returns valid invitation token
- [ ] Email is sent with correct template and content
- [ ] Onboarding email includes login link
- [ ] User can activate account with valid token
- [ ] User cannot activate with expired token
- [ ] User can log in after activation
- [ ] User has correct feature access flags
- [ ] Messaging endpoint checks hasMessagingAccess
- [ ] Newsletter endpoint checks hasNewsletterAccess
- [ ] Admin can update user permissions
- [ ] Permission changes take effect immediately
- [ ] Admin can delete user and revoke access
- [ ] Audit logs created for all operations
- [ ] Database transactions are consistent

---

## API Response Codes Reference

| Status | Meaning | Example |
|--------|---------|---------|
| 200 | Success | User created, email sent, access granted |
| 201 | Created | New user invitation created |
| 400 | Bad Request | Missing email, invalid role |
| 401 | Unauthorized | Invalid token, expired invitation |
| 403 | Forbidden | No messaging access, no newsletter access |
| 404 | Not Found | User not found, organization not found |
| 409 | Conflict | Email already exists |
| 500 | Server Error | Database error, email service error |

---

## Database Schema Changes

All necessary fields added to `User` model:
- `hasMessagingAccess: Boolean @default(false)`
- `hasNewsletterAccess: Boolean @default(false)`
- `invitationToken: String? @unique`
- `invitationExpiresAt: DateTime?`
- `invitationAcceptedAt: DateTime?`
- `passwordSetAt: DateTime?`

---

## Security Considerations

1. **Invitation Tokens:** 32-character random strings, single-use only
2. **Token Expiration:** 7 days default, configurable
3. **Password Requirements:** Minimum 8 characters, must include numbers
4. **Session Management:** JWT tokens with 24-hour expiration
5. **Access Control:** Role-based + feature-flag based
6. **Audit Trail:** All user management actions logged
7. **Data Masking:** Passwords never stored in plain text
