# Database Schema Documentation

## Overview

The IFERP platform uses PostgreSQL with Prisma ORM. The schema includes 50+ tables for managing:
- Organizations & Users
- Conferences & Submissions
- Reviews & Certificates
- Newsletters & Email Campaigns
- Data Sources & Segments
- Monitoring & Analytics

## Entity Relationship Diagram

\`\`\`
Organization (1) ──→ (Many) User
             ├──→ (Many) Conference
             ├──→ (Many) Submission
             ├──→ (Many) NewsletterCampaign
             └──→ (Many) ExternalDataSource

Conference (1) ──→ (Many) Submission
            ├──→ (Many) Review
            ├──→ (Many) Session
            └──→ (Many) Certificate

User (1) ──→ (Many) Submission (as Author)
        └──→ (Many) Review (as Reviewer)

ExternalDataSource (1) ──→ (Many) DataSourceSegment
                      ├──→ (Many) SyncJob
                      └──→ (Many) SyncedContact
\`\`\`

## Core Tables

### Organization
- Stores multi-tenant organization data
- Manages subscriptions and billing
- Indexes: slug (unique), status

### User
- Application users across all roles
- Linked to Organization
- Indexes: organizationId, email, role

### Conference
- Conference management
- Tracks deadlines
- Indexes: organizationId, startDate

### Submission
- Paper submissions
- Tracks status and plagiarism
- Indexes: conferenceId, status

### Review
- Peer reviews
- Reviewer assignments
- Indexes: submissionId, status

### NewsletterCampaign
- Email campaigns
- Tracks metrics (opens, clicks, bounces)
- Indexes: organizationId, status

## Data Source Tables

### ExternalDataSource
- Third-party integrations (Salesforce, HubSpot, etc.)
- API credentials (encrypted)
- Indexes: organizationId, type

### DataSourceSegment
- Audience segments with filter conditions
- Contact count caching
- Indexes: dataSourceId, organizationId

### SyncedContact
- Synced contacts from external sources
- Custom field mapping
- Indexes: organizationId, sourceId, email

### SyncJob
- Sync job tracking and logging
- Error handling
- Indexes: organizationId, status, createdAt

## Queries by Use Case

### Get Organization's Newsletters

\`\`\`sql
SELECT nc.*, COUNT(nr.id) as recipients
FROM NewsletterCampaign nc
LEFT JOIN NewsletterRecipient nr ON nc.id = nr.campaignId
WHERE nc.organizationId = 'org-123'
GROUP BY nc.id
ORDER BY nc.createdAt DESC;
\`\`\`

### Get Active Segments with Contact Count

\`\`\`sql
SELECT ds.id, ds.name, dss.contactCount
FROM DataSourceSegment ds
JOIN ExternalDataSource dss ON ds.dataSourceId = dss.id
WHERE dss.organizationId = 'org-123' AND dss.isActive = true
ORDER BY dss.contactCount DESC;
\`\`\`

### Recent Sync Jobs

\`\`\`sql
SELECT * FROM SyncJob
WHERE organizationId = 'org-123'
ORDER BY createdAt DESC
LIMIT 10;
\`\`\`

## Performance Recommendations

1. **Indexes** - All foreign keys and frequently filtered fields are indexed
2. **Partitioning** - Consider partitioning large tables (WebhookEvent, NewsletterLinkClick) by date for year+ data
3. **Archiving** - Archive old submissions and newsletters monthly
4. **Connection Pooling** - Use PgBouncer or pgpool for connection management

\`\`\`
