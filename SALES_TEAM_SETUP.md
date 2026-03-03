# Sales Team Management Setup Guide

## Overview

The sales team management system allows organization admins to:
- Add sales team members to the organization
- Assign specific feature access (messaging and/or newsletter)
- Manage user status and permissions
- Resend invitations and manage team members

## Getting Started

### 1. Adding a Sales Team Member

1. Navigate to **Admin > Messaging > Sales Team**
2. Click **Add Member**
3. Fill in:
   - First Name
   - Last Name
   - Email
   - Role (Sales Executive or Sales Manager)
   - Feature Access (Messaging and/or Newsletter)
4. Click **Add Member**

An invitation email will be automatically sent to the new member.

### 2. Sales Team Member Accepting Invitation

1. Sales team member receives invitation email
2. Clicks "Accept Invitation & Set Password"
3. Sets their password (minimum 8 characters)
4. Logs in with their email and password
5. Gets automatic access to assigned features

### 3. Managing Sales Team Members

From the **Sales Team** page, admins can:

- **Edit Member**: Update name and feature access
- **Resend Invite**: Send the invitation link again (if not yet accepted)
- **Activate/Deactivate**: Toggle member status
- **Remove**: Delete the member from the organization

## Feature Access Control

### Messaging App
- Sales team members with messaging access can:
  - Compose and send messages
  - View their sent messages
  - Track violations
  - WARNING: Cannot see personal details (emails, phone numbers, social media)

### Newsletter
- Sales team members with newsletter access can:
  - Create campaigns
  - Send campaigns to contact groups
  - View campaign reports
  - Cannot modify settings or API keys
  - Cannot delete campaigns

### Feature Restrictions

Sales team members **cannot**:
- Modify organization settings
- Delete campaigns or messages
- View system analytics
- Access admin dashboard
- See personal contact information

## Security Features

### Contact Information Protection

The system automatically detects and blocks messages containing:
- Email addresses
- Phone numbers
- Social media profiles (LinkedIn, WhatsApp, Skype, Discord, Zoom, Google Meet)

If personal information is detected, the send button is disabled and the user must remove the information.

### Invitation Tokens

- Each invitation includes a unique token
- Tokens expire after 7 days
- Resend function generates a new token
- Accepted invitations cannot be reused

### Feature Access Enforcement

- Access is checked on every feature access
- Database flags determine which features each user can access
- 403 Forbidden response for unauthorized access

## Email Notifications

### Invitation Email

Sent when a sales team member is added with:
- Welcome message
- Assigned features
- Invitation acceptance link
- Quick start guide

### Resend Invitation

A new invitation email is sent with a fresh token if:
- Member hasn't accepted yet
- Member lost their original email
- Admin wants to remind them

## API Endpoints

### Create/Invite User
\`\`\`
POST /api/admin/users/invite
\`\`\`

### List Sales Team Users
\`\`\`
GET /api/admin/users
\`\`\`

### Update User
\`\`\`
PUT /api/admin/users/[id]
\`\`\`

### Delete User
\`\`\`
DELETE /api/admin/users/[id]
\`\`\`

### Toggle User Status
\`\`\`
POST /api/admin/users/[id]/toggle-status
\`\`\`

### Resend Invitation
\`\`\`
POST /api/admin/users/[id]/resend-invite
\`\`\`

### Accept Invitation
\`\`\`
POST /api/auth/accept-invitation?token=[token]
\`\`\`

## Troubleshooting

### User not receiving invitation email

1. Check email address is correct
2. Check spam folder
3. Resend invitation from admin panel
4. Verify email service is configured (RESEND_API_KEY set)

### User can't accept invitation

1. Check token hasn't expired (7 days)
2. Request admin to resend invitation
3. Verify database connection

### Feature access not working

1. Check user role is SALES_TEAM
2. Verify hasMessagingAccess or hasNewsletterAccess flags in database
3. Clear browser cache and refresh

## Database Schema

### User Table Extensions

\`\`\`sql
hasMessagingAccess BOOLEAN DEFAULT false
hasNewsletterAccess BOOLEAN DEFAULT false
invitationToken STRING UNIQUE
invitationExpiresAt DATETIME
invitationAcceptedAt DATETIME
passwordSetAt DATETIME
invitedBy STRING
invitedAt DATETIME
lastPasswordChangeAt DATETIME
\`\`\`

## Next Steps

1. Run database migrations: `npm run db:migrate`
2. Configure email service (Resend API key)
3. Test invitation flow with a test user
4. Train admins on sales team management
5. Communicate feature access to sales team
