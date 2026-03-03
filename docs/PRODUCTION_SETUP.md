# Production Database Setup Guide

## Overview
This guide covers setting up the IFERP Conference Management System with PostgreSQL for production environments.

## Prerequisites
- PostgreSQL 14+ installed and running
- Node.js 18+ and npm/yarn
- Git and GitHub CLI (optional)
- Vercel CLI (for deployments)

## Database Setup

### 1. Create PostgreSQL Database
\`\`\`bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE conference_management_prod;
CREATE USER cms_user WITH ENCRYPTED PASSWORD 'your-secure-password';
GRANT ALL PRIVILEGES ON DATABASE conference_management_prod TO cms_user;

# Exit
\q
\`\`\`

### 2. Environment Configuration
Create a `.env.local` file:
\`\`\`bash
# Database
DATABASE_URL="postgresql://cms_user:your-secure-password@localhost:5432/conference_management_prod"

# SendGrid
SENDGRID_API_KEY="your-sendgrid-api-key"

# Tenant Configuration
NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="https://yourdomain.com"

# Email
MAIL_TESTER_API_KEY="your-mail-tester-key"
\`\`\`

### 3. Run Migrations
\`\`\`bash
# Generate Prisma client
npm run db:generate

# Apply all migrations
npm run db:migrate:prod

# Or manually apply SQL scripts
psql -U cms_user -d conference_management_prod -f scripts/migrations/001-custom-domains-init.sql
psql -U cms_user -d conference_management_prod -f scripts/migrations/002-domain-verification-logs.sql
psql -U cms_user -d conference_management_prod -f scripts/migrations/004-audit-and-messaging-enhancements.sql
# ... continue with remaining migrations
\`\`\`

### 4. Seed Database
\`\`\`bash
npm run db:seed
\`\`\`

## API Endpoints Documentation

### Newsletter Module

#### GET /api/admin/newsletter/campaigns
Retrieve all campaigns for organization.

**Headers:**
\`\`\`
Authorization: Bearer {token}
X-Org-ID: {organizationId}
\`\`\`

**Query Parameters:**
- `status`: DRAFT, SCHEDULED, SENDING, SENT, PAUSED, CANCELLED
- `sort`: -sent_at, -created_at (default: -created_at)
- `page`: 1 (default: 1)
- `limit`: 20 (default: 20)

**Response:** `200 OK`
\`\`\`json
{
  "data": [
    {
      "id": "camp_xxx",
      "title": "Conference 2024 Early Bird",
      "subject": "Don't Miss Out",
      "status": "SENT",
      "totalSent": 5420,
      "sentAt": "2024-12-15T09:00:00Z",
      "stats": {
        "delivered": 5389,
        "opened": 1852,
        "clicked": 471,
        "bounced": 31,
        "unsubscribed": 16,
        "spamReports": 2
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45
  }
}
\`\`\`

#### POST /api/admin/newsletter/campaigns
Create new campaign.

**Request Body:**
\`\`\`json
{
  "title": "Campaign Title",
  "subject": "Email Subject",
  "htmlContent": "<html>...</html>",
  "fromEmail": "sender@example.com",
  "fromName": "Sender Name",
  "groupIds": ["group_xxx", "group_yyy"]
}
\`\`\`

#### GET /api/admin/newsletter/campaigns/{id}/analytics
Get detailed campaign analytics.

**Response:** `200 OK`
\`\`\`json
{
  "campaign": {
    "id": "camp_xxx",
    "title": "Conference Early Bird"
  },
  "metrics": {
    "delivered": { "count": 5389, "percent": 99.4 },
    "opened": { "count": 1852, "percent": 34.2, "trend": 2.3 },
    "clicked": { "count": 471, "percent": 8.7, "trend": -0.5 },
    "bounced": { "count": 31, "percent": 0.6 },
    "unsubscribed": { "count": 16, "percent": 0.3 },
    "spamReports": { "count": 2, "percent": 0.04 }
  },
  "performanceBenchmarks": {
    "openRate": { "value": 34.2, "industry": 21, "status": "above" },
    "clickRate": { "value": 8.7, "industry": 2.5, "status": "above" },
    "bounceRate": { "value": 0.6, "industry": 2, "status": "above" },
    "unsubscribeRate": { "value": 0.3, "industry": 0.5, "status": "below" }
  },
  "deviceBreakdown": [
    { "device": "DESKTOP", "opens": 1200, "clicks": 350, "percent": 64 },
    { "device": "MOBILE", "opens": 652, "clicks": 121, "percent": 35 },
    { "device": "TABLET", "opens": 0, "clicks": 0, "percent": 1 }
  ],
  "linkPerformance": [
    { "url": "https://register.example.com", "clicks": 250, "percent": 53 },
    { "url": "https://pricing.example.com", "clicks": 180, "percent": 38 },
    { "url": "https://faq.example.com", "clicks": 41, "percent": 9 }
  ],
  "timelineData": [
    { "hour": 0, "opens": 45, "clicks": 12 },
    { "hour": 1, "opens": 38, "clicks": 9 }
    // ... 24 hours
  ],
  "geographicData": [
    { "country": "United States", "opens": 892, "clicks": 215, "percent": 48 },
    { "country": "United Kingdom", "opens": 345, "clicks": 78, "percent": 19 }
  ],
  "engagementSegments": {
    "veryEngaged": 250,
    "engaged": 450,
    "disengaged": 200,
    "atRisk": 50
  }
}
\`\`\`

#### POST /api/admin/newsletter/campaigns/{id}/send-onboarding-email
Send onboarding email to sales team member.

**Request Body:**
\`\`\`json
{
  "email": "sales@example.com",
  "name": "John Smith",
  "role": "Sales Manager",
  "features": ["messaging", "newsletter"]
}
\`\`\`

### Messaging Module

#### GET /api/messaging/audit-logs
Retrieve audit logs.

**Query Parameters:**
- `action_type`: PHONE_REVEALED, EMAIL_REVEALED, MESSAGE_SENT, CONTACT_EXPORTED
- `actor_id`: Filter by actor user ID
- `days`: 7, 30, 90 (default: 30)

#### POST /api/messaging/audit-logs
Log a data access event.

**Request Body:**
\`\`\`json
{
  "actionType": "PHONE_REVEALED",
  "targetContactId": "contact_xxx",
  "targetEmail": "contact@example.com",
  "targetPhone": "+1234567890"
}
\`\`\`

#### GET /api/admin/messaging/sales-team
Get sales team members.

**Response:** `200 OK`
\`\`\`json
{
  "data": [
    {
      "id": "user_xxx",
      "name": "John Smith",
      "email": "john@example.com",
      "role": "Sales Executive",
      "features": ["messaging", "newsletter"],
      "isActive": true,
      "lastActive": "2024-12-27T10:30:00Z"
    }
  ]
}
\`\`\`

#### POST /api/admin/messaging/users/send-onboarding-email
Send onboarding email automatically on member addition.

## Database Schema Highlights

### Newsletter Tables
- `newsletter_campaigns` - Main campaign records
- `newsletter_groups` - Contact lists/segments
- `newsletter_events` - SendGrid webhook events
- `newsletter_campaign_stats` - Aggregated statistics
- `newsletter_link_stats` - Per-link click tracking
- `newsletter_subscriber_engagement` - Engagement scoring
- `newsletter_link_clicks` - Detailed click tracking
- `newsletter_device_stats` - Device/client breakdown

### Messaging Tables
- `messaging_threads` - Email conversations
- `messaging_messages` - Individual messages
- `messaging_audit_logs` - Access audit trail
- `messaging_sales_team` - Sales team configuration

## Monitoring & Maintenance

### Database Backups
\`\`\`bash
# Automated daily backup
pg_dump -U cms_user conference_management_prod > backup_$(date +%Y%m%d).sql

# Restore from backup
psql -U cms_user conference_management_prod < backup_20241227.sql
\`\`\`

### Performance Optimization
\`\`\`sql
-- Analyze query performance
EXPLAIN ANALYZE SELECT * FROM newsletter_campaigns WHERE organization_id = 'org_xxx';

-- Reindex tables (maintenance)
REINDEX INDEX idx_campaigns_org;
VACUUM ANALYZE newsletter_campaigns;
\`\`\`

### Monitoring Queries
\`\`\`sql
-- Active connections
SELECT count(*) FROM pg_stat_activity;

-- Slow queries (requires log_min_duration_statement)
SELECT query, mean_time, calls FROM pg_stat_statements ORDER BY mean_time DESC;
\`\`\`

## Production Deployment Checklist

- [ ] Database backed up before migration
- [ ] Prisma migrations applied successfully
- [ ] Seed data loaded (if needed)
- [ ] Environment variables configured
- [ ] SendGrid API key configured and verified
- [ ] Email templates set up in SendGrid
- [ ] Webhooks configured for SendGrid events
- [ ] Database performance tested under load
- [ ] Error monitoring configured (Sentry)
- [ ] Analytics tracking enabled (Vercel Analytics)
- [ ] Security audit completed
- [ ] SSL certificates configured
- [ ] Rate limiting enabled
- [ ] Cache warming completed
