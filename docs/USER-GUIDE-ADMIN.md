# Administrator User Guide

This guide explains how to use the Conference Management System as an Administrator.

---

## Table of Contents

1. [Getting Started](#getting-started)
2. [Dashboard Overview](#dashboard-overview)
3. [Managing Conferences](#managing-conferences)
4. [Managing Submissions](#managing-submissions)
5. [Reviewer Management](#reviewer-management)
6. [User Management](#user-management)
7. [System Configuration](#system-configuration)
8. [Reports & Analytics](#reports--analytics)

---

## Getting Started

### Admin Login

1. Go to `/login`
2. Enter admin email: `admin@iferp.org`
3. Enter OTP code (demo: `123456`)
4. You'll be redirected to `/admin`

### Admin Capabilities

| Area | Permissions |
|------|-------------|
| Conferences | Create, edit, delete |
| Submissions | View all, change status |
| Reviews | Assign reviewers, view all reviews |
| Users | Create, edit, manage roles |
| Settings | Configure system settings |
| Analytics | View all reports |

---

## Dashboard Overview

The admin dashboard (`/admin`) displays:

### Quick Stats
- Total Submissions
- Pending Reviews
- Active Conferences
- Registered Users

### Recent Activity
- New submissions
- Completed reviews
- User registrations
- Payment transactions

### Action Items
- Submissions needing assignment
- Overdue reviews
- Pending decisions

---

## Managing Conferences

### Creating a Conference

1. Go to `/admin/conferences`
2. Click "New Conference"
3. Fill in details:

| Field | Description |
|-------|-------------|
| Name | Full conference name |
| Short Name | Abbreviation (e.g., ICAI 2024) |
| Description | Conference overview |
| Venue | Physical location |
| Dates | Start and end dates |
| Deadlines | Submission, review, camera-ready |

4. Click "Create Conference"

### Configuring Tracks

For each conference:
1. Go to conference settings
2. Click "Manage Tracks"
3. Add tracks with:
   - Track name
   - Description
   - Sort order
4. Assign track chairs

### Setting Deadlines

| Deadline | Purpose |
|----------|---------|
| Submission | Last day to submit papers |
| Review | Deadline for reviewers |
| Notification | Decision announcement date |
| Camera-Ready | Final version deadline |
| Registration | Last day to register |

### Publishing a Conference

1. Review all settings
2. Toggle "Published" to make visible
3. Conference appears in public listing

---

## Managing Submissions

### Viewing All Submissions

Go to `/admin/submissions` to see:
- All submissions across conferences
- Filter by status, conference, track
- Search by title, author, ID

### Submission Workflow

\`\`\`
DRAFT → SUBMITTED → UNDER_REVIEW → DECISION → CAMERA_READY → REGISTERED
                         ↓
                 REVISION_REQUIRED → RESUBMITTED
                         ↓
                 ACCEPTED / REJECTED
\`\`\`

### Changing Status

1. Go to `/admin/submissions/[id]`
2. Click "Change Status"
3. Select new status
4. Add notes (optional)
5. Confirm change

### Editorial Screening

Before review assignment:
1. Check formatting compliance
2. Verify anonymization
3. Screen for plagiarism
4. Approve or return to author

### Assigning Reviewers

#### Manual Assignment
1. Go to `/admin/submissions/[id]/assign`
2. Search for reviewers by expertise
3. Select 2-3 reviewers
4. Click "Assign"

#### Auto-Assignment
1. Click "Auto-Assign"
2. System matches by:
   - Keywords
   - Expertise areas
   - Current workload
   - Past assignments
3. Review suggestions
4. Confirm assignments

### Making Decisions

After reviews are complete:
1. View all reviews
2. Consider:
   - Average scores
   - Reviewer recommendations
   - Rebuttal (if applicable)
3. Select decision:
   - Accept
   - Minor Revision
   - Major Revision
   - Reject
4. Write decision letter
5. Send notification

---

## Reviewer Management

### Inviting Reviewers

1. Go to `/admin/reviewers`
2. Click "Invite Reviewer"
3. Enter:
   - Email address
   - Expertise areas
   - Max assignments
4. Send invitation

### Bulk Import

1. Prepare CSV with columns:
   - email, firstName, lastName, affiliation, expertise
2. Upload CSV file
3. Review import preview
4. Confirm import

### Managing Reviewer Pool

| Action | Steps |
|--------|-------|
| Edit Profile | Update expertise, max workload |
| Deactivate | Remove from assignment pool |
| View History | See past reviews |
| Send Reminder | Email about pending reviews |

### Tracking Review Progress

Monitor at `/admin/reviewers`:
- Pending reviews per reviewer
- Overdue reviews
- Average completion time
- Review quality scores

### Sending Reminders

1. Select overdue reviewers
2. Click "Send Reminder"
3. Customize email message
4. Send to selected reviewers

---

## User Management

### Viewing Users

Go to `/admin/users` to see:
- All registered users
- Filter by role
- Search by name/email

### Creating Users

1. Click "Add User"
2. Enter details:
   - Email
   - Name
   - Affiliation
   - Roles
3. Set password or send invite

### Managing Roles

Assign multiple roles:
- **AUTHOR**: Submit papers
- **REVIEWER**: Review papers
- **ADMIN**: Full access
- **CONFERENCE_STAFF**: Limited admin

### Deactivating Users

1. Find user in list
2. Click "Deactivate"
3. User cannot login
4. Data preserved

---

## System Configuration

### General Settings

Go to `/admin/settings`:

| Setting | Description |
|---------|-------------|
| Site Name | System name |
| Timezone | Default timezone |
| File Size Limit | Max upload size |
| Allowed File Types | PDF, DOC, etc. |

### Email Templates

Configure at `/admin/email-templates`:

| Template | Purpose |
|----------|---------|
| submission_confirmation | Paper submitted |
| reviewer_invitation | Review request |
| decision_notification | Accept/Reject |
| reminder | Deadline reminders |

### Template Variables

Use in email templates:
\`\`\`
{{authorName}} - Author's name
{{paperTitle}} - Paper title
{{conferenceName}} - Conference name
{{deadline}} - Relevant deadline
{{link}} - Action link
\`\`\`

### Plagiarism Settings

Configure plagiarism checking:
- Enable/disable automatic checks
- Set similarity threshold
- Configure provider (Turnitin, etc.)

---

## Reports & Analytics

### Dashboard Analytics

Go to `/admin/analytics` for:

#### Submission Statistics
- Submissions by status
- Submissions by track
- Submissions over time
- Acceptance rate

#### Review Statistics
- Reviews completed
- Average review time
- Reviews by score distribution
- Reviewer performance

#### Financial Reports
- Registrations by type
- Revenue by date
- Outstanding payments
- Refunds processed

### Exporting Data

Export options:
- CSV download
- PDF report
- Excel spreadsheet

### Custom Reports

Build reports by:
1. Selecting data source
2. Choosing fields
3. Setting filters
4. Generating report

---

## Session Management

### Creating Sessions

Go to `/admin/sessions`:
1. Click "New Session"
2. Enter:
   - Session name
   - Date/time
   - Room
   - Chair name
3. Add presentation slots

### Assigning Papers

1. Go to session details
2. Click "Add Paper"
3. Search accepted papers
4. Assign to time slot
5. Notify authors

### Generating Schedule

1. Click "Generate Schedule"
2. Review auto-generated schedule
3. Make adjustments
4. Publish schedule

---

## Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| User can't login | Reset password, check verification |
| Missing submission | Check filters, search by ID |
| Email not sent | Check SMTP settings |
| Slow performance | Check database, clear cache |

### Audit Log

View all system actions at `/admin/audit-log`:
- User actions
- Status changes
- System events
- Error logs

### Support Escalation

For technical issues:
1. Check audit log
2. Document the issue
3. Contact system administrator
4. File support ticket

---

## FAQ

**Q: How do I bulk update submission statuses?**
A: Use the bulk actions feature on the submissions list page.

**Q: Can I restore a deleted conference?**
A: No, but you can contact support for database recovery.

**Q: How do I extend a deadline?**
A: Edit the conference settings and update the relevant deadline.

**Q: What happens when I deactivate a reviewer?**
A: Their pending reviews are unassigned and need reassignment.

---

## Support

For admin support:
- Technical: tech@conference-system.com
- Training: training@conference-system.com
- Emergency: +1-800-XXX-XXXX
