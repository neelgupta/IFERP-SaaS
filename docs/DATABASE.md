# Database Schema Documentation

This document describes the PostgreSQL database schema for the Conference Management System.

---

## Entity Relationship Diagram

\`\`\`
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│    User     │────<│  Submission  │>────│ Conference  │
└─────────────┘     └──────────────┘     └─────────────┘
      │                    │                    │
      │                    │                    │
      ▼                    ▼                    ▼
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   Session   │     │    Review    │     │    Track    │
│   OTPCode   │     │   CoAuthor   │     │    Staff    │
│  Reviewer   │     │    Files     │     │   Session   │
│   Profile   │     │   Versions   │     │   Ticket    │
└─────────────┘     └──────────────┘     └─────────────┘
\`\`\`

---

## Tables Overview

### User Management

| Table | Description |
|-------|-------------|
| `User` | User accounts with roles and profile |
| `Session` | Active login sessions |
| `OTPCode` | One-time passwords for auth |
| `ReviewerProfile` | Reviewer expertise and workload |

### Conference Management

| Table | Description |
|-------|-------------|
| `Conference` | Conference details and deadlines |
| `Track` | Submission tracks per conference |
| `ConferenceStaff` | Staff assignments |
| `ConferenceSession` | Presentation sessions |
| `SessionSlot` | Individual presentation slots |

### Submissions

| Table | Description |
|-------|-------------|
| `Submission` | Paper submissions |
| `SubmissionVersion` | Version history |
| `SubmissionFile` | Uploaded files |
| `CoAuthor` | Co-author information |

### Review System

| Table | Description |
|-------|-------------|
| `Review` | Reviewer evaluations |
| `ReviewerInvitation` | Review invitations |
| `RevisionRequest` | Revision requests |

### Payments & Registration

| Table | Description |
|-------|-------------|
| `Payment` | Payment records |
| `ConferenceTicket` | Conference passes |
| `Certificate` | Certificates issued |

### System

| Table | Description |
|-------|-------------|
| `Notification` | User notifications |
| `PlagiarismReport` | Plagiarism check results |
| `SystemSetting` | System configuration |
| `EmailTemplate` | Email templates |
| `AuditLog` | Activity logging |

---

## Enums

### UserRole
\`\`\`
AUTHOR | REVIEWER | ADMIN | CONFERENCE_STAFF
\`\`\`

### SubmissionStatus
\`\`\`
DRAFT | SUBMITTED | UNDER_REVIEW | REVISION_REQUIRED | 
RESUBMITTED | ACCEPTED | REJECTED | CAMERA_READY | PUBLISHED
\`\`\`

### SubmissionType
\`\`\`
FULL_PAPER | SHORT_PAPER | POSTER | DEMO
\`\`\`

### ReviewStatus
\`\`\`
PENDING | IN_PROGRESS | COMPLETED | DECLINED
\`\`\`

### PaymentStatus
\`\`\`
PENDING | PROCESSING | COMPLETED | FAILED | REFUNDED
\`\`\`

---

## Key Relationships

### User Relationships
- User → Submission (one-to-many): Author's submissions
- User → Review (one-to-many): Reviewer's reviews
- User → Session (one-to-many): Active sessions
- User → ReviewerProfile (one-to-one): Reviewer details

### Submission Relationships
- Submission → Conference (many-to-one): Conference association
- Submission → Track (many-to-one): Track assignment
- Submission → Review (one-to-many): Reviews received
- Submission → CoAuthor (one-to-many): Co-authors
- Submission → SubmissionFile (one-to-many): Uploaded files

### Conference Relationships
- Conference → Track (one-to-many): Available tracks
- Conference → ConferenceSession (one-to-many): Sessions
- Conference → ConferenceStaff (one-to-many): Staff members

---

## Indexes

Performance-optimized indexes:

\`\`\`sql
-- User lookups
CREATE INDEX idx_user_email ON "User"(email);

-- Submission queries
CREATE INDEX idx_submission_conference ON "Submission"(conferenceId);
CREATE INDEX idx_submission_author ON "Submission"(authorId);
CREATE INDEX idx_submission_status ON "Submission"(status);

-- Review queries
CREATE INDEX idx_review_submission ON "Review"(submissionId);
CREATE INDEX idx_review_reviewer ON "Review"(reviewerId);

-- Session lookups
CREATE INDEX idx_session_token ON "Session"(token);
CREATE INDEX idx_session_user ON "Session"(userId);
\`\`\`

---

## Common Queries

### Get User with Submissions
\`\`\`sql
SELECT u.*, s.*
FROM "User" u
LEFT JOIN "Submission" s ON u.id = s."authorId"
WHERE u.email = 'author@example.com';
\`\`\`

### Get Submission with Reviews
\`\`\`sql
SELECT s.*, r.*, u."firstName", u."lastName"
FROM "Submission" s
LEFT JOIN "Review" r ON s.id = r."submissionId"
LEFT JOIN "User" u ON r."reviewerId" = u.id
WHERE s.id = 'submission-id';
\`\`\`

### Dashboard Statistics
\`\`\`sql
SELECT 
  COUNT(*) FILTER (WHERE status = 'SUBMITTED') as submitted,
  COUNT(*) FILTER (WHERE status = 'UNDER_REVIEW') as under_review,
  COUNT(*) FILTER (WHERE status = 'ACCEPTED') as accepted,
  COUNT(*) FILTER (WHERE status = 'REJECTED') as rejected
FROM "Submission";
\`\`\`

---

## Migrations

### Create Migration
\`\`\`bash
npx prisma migrate dev --name your_migration_name
\`\`\`

### Apply Migrations
\`\`\`bash
# Development
npx prisma migrate dev

# Production
npx prisma migrate deploy
\`\`\`

### Reset Database
\`\`\`bash
npx prisma migrate reset --force
\`\`\`

---

## Backup Strategy

### Daily Automated Backup
\`\`\`bash
#!/bin/bash
# backup.sh
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/postgres"
DATABASE_URL="postgresql://user:pass@localhost:5432/conference_db"

mkdir -p $BACKUP_DIR
pg_dump $DATABASE_URL | gzip > $BACKUP_DIR/backup_$TIMESTAMP.sql.gz

# Keep only last 30 days
find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +30 -delete
\`\`\`

### Restore from Backup
\`\`\`bash
gunzip -c backup_20240101_120000.sql.gz | psql $DATABASE_URL
