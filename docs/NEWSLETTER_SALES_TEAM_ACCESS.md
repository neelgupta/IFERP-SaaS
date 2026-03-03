# Newsletter Access for Sales Team - Implementation Guide

## Overview
Sales team members (like sales@demo.iferp.com) can now access newsletter features with controlled permissions and audit logging.

## Features Enabled
✓ Create campaigns
✓ Send campaigns to contact groups
✓ View campaign analytics & reports
✓ Access email templates
✓ Manage contact groups
✓ View newsletter reports

## Restrictions Applied
✗ Cannot delete campaigns
✗ Cannot modify SendGrid API configuration
✗ Cannot view SendGrid API keys
✗ Contact phone numbers remain masked (data protection)
✗ Cannot export raw contact data

## Audit Logging
All newsletter actions by sales team are tracked:
- CAMPAIGN_CREATED - When a new campaign is created
- CAMPAIGN_SENT - When a campaign is sent
- CAMPAIGN_DELETED - Attempted deletion (blocked for sales team)
- CAMPAIGN_SCHEDULED - When campaign is scheduled
- TEMPLATE_CREATED - New template creation
- TEMPLATE_UPDATED - Template modifications
- GROUP_CREATED - New contact group created
- NEWSLETTER_SETTINGS_VIEWED - Access to settings page

View audit logs: `/admin/audit-logs` (admin only)

## Technical Implementation

### Permission Checks
- Newsletter menu appears automatically if `newsletterAccess: true`
- API routes validate user role before allowing operations
- DELETE and MODIFY_SETTINGS actions blocked for SALES_TEAM
- SendGrid API key input disabled with explanatory message

### Database Tracking
- SalesTeamMember.newsletterAccess boolean flag
- MessagingAuditLog captures all newsletter actions
- User role included in all audit entries for compliance

### UI/UX Changes
- Sales team sees "restricted" message on settings page
- Delete buttons hidden from SALES_TEAM in campaigns table
- API key fields disabled with lock icon and help text
- All actions logged with timestamp, user info, and action details

## Demo Account Setup
- Email: sales@demo.iferp.com
- Role: SALES_TEAM
- messagingAccess: true
- newsletterAccess: true (NEW)

## Admin Controls
Org admins can still:
- Enable/disable newsletter access per sales team member
- Delete any campaign
- Modify SendGrid settings
- View and export all audit logs
- Reset API keys and credentials
