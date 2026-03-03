# Changelog - December 2024

## [v1.2.0] - 2024-12-27

### Major Features Added

#### Newsletter Analytics Enhancement
- **Delivery Rate Metrics**: Added delivery rate card showing actual email delivery performance
- **Performance Timeline Charts**: Line graphs showing open rates, click rates, and subscriber engagement over time
- **Device/Client Performance Breakdown**: Detailed breakdown by:
  - Device type (Desktop, Mobile, Tablet)
  - Email client (Gmail, Outlook, Apple Mail, etc.)
  - Operating system specifics
- **Link Performance Analytics**: 
  - Per-link click tracking and CTR
  - Visual heat map of most-clicked links
  - Geographic distribution of link clicks
- **Engagement Segmentation**:
  - Hot leads (opened + clicked)
  - Engaged subscribers (opened only)
  - Disengaged subscribers (no opens)
  - At-risk subscribers (high bounce/spam)
- **Geographic Distribution**: 
  - Opens and clicks by country
  - Top-performing regions
  - Regional engagement trends
- **A/B Test Results Display** (if applicable)
- **Bounce Type Classification**:
  - Hard bounces vs. soft bounces
  - Bounce reason codes
  - Removal recommendations
- **Unsubscribe/Complaint Tracking**:
  - Unsubscribe reasons collection
  - Spam complaint tracking
  - Feedback sentiment analysis
- **Subscriber Engagement Scoring**:
  - 0-100 engagement score
  - Churn prediction modeling
  - Engagement status classification
- **Comparative Analytics**:
  - Campaign vs. account average
  - Campaign vs. best performer
  - Industry benchmark comparison
- **Actionable Insights**:
  - AI-generated recommendations
  - Performance alerts and warnings
  - Optimization suggestions
- **CSV/PDF Export**: Download full reports in multiple formats

#### Sales Team Management Enhancements
- **Feature Access Control**:
  - Checkbox options for Messaging and Newsletter access
  - Per-role feature assignment
  - Automatic email on member addition
  - Manual email resend capability
- **Team Permissions System**:
  - Granular permission management
  - Newsletter: view, send, reports, templates, settings
  - Messaging: view contacts, reveal data, view analytics
  - Contacts: reveal data, delete, export
- **Enhanced Onboarding Email**:
  - Automatic sending upon member creation
  - Personalized with assigned features
  - Login instructions and feature descriptions
- **Edit Member Functionality**:
  - Update member name and email
  - Change assigned role
  - Modify feature permissions
  - Change password/reset credentials
- **Member Actions Menu**:
  - Edit Member
  - Send Email (auto-sent on add, manual resend)
  - Deactivate/Activate
  - Remove from team

#### Contact Data Protection
- **Per-Row Phone Reveal Toggle**:
  - Eye icon to reveal/hide phone numbers
  - Default hidden for all users
  - Admin-only reveal capability
  - Automatic audit logging on reveal
- **Access Control Enforcement**:
  - Non-admin roles cannot reveal data
  - Restricted access message displayed
  - Role-based visibility
- **Audit Logging Integration**:
  - Log all phone/email reveals
  - Track: Admin ID, Contact ID, Timestamp, Action
  - Exportable audit trail
  - 90-day retention policy

#### Table Structure Cleanup
- **Removed Columns**:
  - Tags column from contacts table
  - Actions dropdown menu
- **Simplified View**:
  - Phone, Company, Source, Last Synced columns remain
  - Pagination controls added
  - Cleaner interface

### Technical Improvements

#### Database Enhancements
- New migration: `004-audit-and-messaging-enhancements.sql`
- New tables:
  - `messaging_audit_logs` - Complete audit trail
  - `newsletter_subscriber_engagement` - Engagement tracking
  - `newsletter_unsubscribe_reasons` - Feedback collection
  - `newsletter_link_clicks` - Detailed click tracking
  - `newsletter_device_stats` - Device performance metrics
  - `newsletter_bounce_details` - Bounce classification
  - `newsletter_feedback` - Spam/complaint tracking
- 15+ new indexes for performance optimization
- Helper functions for engagement scoring

#### API Endpoints Added
- `GET /api/admin/newsletter/campaigns/{id}/analytics` - Full campaign analytics
- `GET /api/admin/newsletter/reports/aggregate` - Aggregated metrics
- `POST /api/admin/messaging/sales-team/send-onboarding-email` - Onboarding emails
- `PUT /api/admin/messaging/sales-team/{id}` - Edit member
- `POST /api/messaging/audit-logs` - Log data access events
- `GET /api/messaging/audit-logs` - Retrieve audit trail

#### SendGrid Integration
- Webhook processing for all event types:
  - Delivered, Opened, Clicked, Bounced, Unsubscribed, Spam, Deferred
- Event aggregation and statistics calculation
- Automatic trigger updates on new events
- Device/client detection from user agent
- Geographic IP lookup integration

#### Error Handling & Validation
- Graceful fallback to mock data when database unavailable
- Proper environment variable checking before database initialization
- Comprehensive error logging
- User-friendly error messages

### Bug Fixes
- Fixed missing `useRole` hook import (was importing from wrong path)
- Fixed Prisma import in client components (changed to API endpoint calls)
- Fixed database connection string validation in analytics route
- Fixed campaign table header/row count alignment
- Fixed pagination controls display on reports page

### Documentation Added
- **Production Setup Guide** (`docs/PRODUCTION_SETUP.md`)
  - PostgreSQL setup instructions
  - Environment configuration
  - Migration procedures
  - Backup and maintenance
  - Deployment checklist
- **API Reference** (`docs/API_REFERENCE.md`)
  - Complete endpoint documentation
  - Request/response examples
  - Error handling guide
  - Rate limiting info
  - Authentication details
- **Database Migration Scripts** (`scripts/migrations/004-*.sql`)
  - Prisma schema enhancements
  - Full schema documentation

### Breaking Changes
None

### Deprecations
None

### Dependencies
- @neondatabase/serverless: ^1.0.2
- @sendgrid/mail: ^8.1.6
- @tiptap/react: ^3.14.0 (for newsletter editor)

### Known Issues
- Newsletter device detection requires valid user-agent headers
- Geographic IP lookup accuracy depends on third-party service
- Real-time analytics updates have 5-10 minute delay (webhook processing)

### Migration Guide
To upgrade to v1.2.0:

1. **Backup your database**
   \`\`\`bash
   pg_dump -U cms_user conference_management_prod > backup_pre_v1.2.0.sql
   \`\`\`

2. **Apply new migration**
   \`\`\`bash
   npm run db:migrate:prod
   # or
   psql -U cms_user -d conference_management_prod -f scripts/migrations/004-audit-and-messaging-enhancements.sql
   \`\`\`

3. **Update environment variables**
   - Ensure `DATABASE_URL` is set
   - Ensure `SENDGRID_API_KEY` is configured
   - Set webhook secrets if using Neon

4. **Verify SendGrid webhooks**
   - Update webhook URL to `/api/webhooks/sendgrid`
   - Enable all event types

5. **Test new features**
   - Create test campaign and send
   - Verify analytics page loads
   - Test sales team member addition
   - Verify onboarding email sent

### Support
For issues or questions, please refer to:
- API Reference: `docs/API_REFERENCE.md`
- Production Setup: `docs/PRODUCTION_SETUP.md`
- GitHub Issues: [project-repo/issues](https://github.com/your-org/project/issues)
