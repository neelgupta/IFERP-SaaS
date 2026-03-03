# IFERP Conference Management System - API Documentation

## Overview

This document provides comprehensive API documentation for the IFERP Conference Management System. All APIs follow RESTful conventions and return JSON responses.

## Base URL

\`\`\`
Production: https://your-domain.com/api
Development: http://localhost:3000/api
\`\`\`

## Authentication

### Session-Based Authentication

Most endpoints require authentication via session cookies.

\`\`\`bash
# Login
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}

# Response
{
  "success": true,
  "user": {
    "id": "user_123",
    "email": "user@example.com",
    "role": "ADMIN"
  }
}
\`\`\`

### OTP Authentication

\`\`\`bash
# Request OTP
POST /api/auth/send-otp
{
  "email": "user@example.com",
  "type": "login"
}

# Verify OTP
POST /api/auth/verify-otp
{
  "email": "user@example.com",
  "code": "123456"
}
\`\`\`

---

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Email/password login |
| POST | `/api/auth/signup` | User registration |
| POST | `/api/auth/logout` | Logout user |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/send-otp` | Send OTP code |
| POST | `/api/auth/verify-otp` | Verify OTP code |
| POST | `/api/auth/reset-password` | Reset password |

### Conferences

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/conferences` | List all conferences |
| POST | `/api/admin/conferences` | Create conference |
| GET | `/api/admin/conferences/[id]` | Get conference details |
| PUT | `/api/admin/conferences/[id]` | Update conference |
| DELETE | `/api/admin/conferences/[id]` | Delete conference |
| GET | `/api/conferences/public` | List public conferences |

### Submissions

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/submissions` | List user's submissions |
| POST | `/api/submissions` | Create submission |
| GET | `/api/submissions/[id]` | Get submission details |
| PUT | `/api/submissions/[id]` | Update submission |
| POST | `/api/submissions/upload` | Upload submission file |
| POST | `/api/submissions/draft` | Save as draft |
| GET | `/api/admin/submissions` | List all submissions (admin) |
| POST | `/api/admin/submissions/bulk` | Bulk operations |
| GET | `/api/admin/submissions/export` | Export submissions |

### Reviews

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reviewer/assignments` | Get reviewer assignments |
| GET | `/api/reviewer/assignments/[id]` | Get assignment details |
| PUT | `/api/reviewer/assignments/[id]` | Submit review |
| POST | `/api/reviewer/assignments/[id]/decline` | Decline assignment |
| GET | `/api/reviewer/dashboard` | Reviewer dashboard |

### Reviewer Invitations

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/reviewers` | List reviewers |
| POST | `/api/admin/reviewers/invite` | Invite reviewer |
| GET | `/api/reviewer/invite/[token]/check` | Check invitation |
| POST | `/api/reviewer/invite/[token]/accept` | Accept invitation |
| POST | `/api/reviewer/invite/[token]/decline` | Decline invitation |
| POST | `/api/reviewer/invite/[token]/register` | Register via invitation |

### Payments

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/payments/create-session` | Create payment session |
| POST | `/api/payments/ccavenue/initiate` | Initiate CCAvenue payment |
| POST | `/api/payments/ccavenue/callback` | CCAvenue callback |
| GET | `/api/admin/payment-gateways` | List payment gateways |
| POST | `/api/admin/payment-gateways` | Configure gateway |

### Certificates

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/admin/certificates/generate` | Generate certificate |
| GET | `/api/certificates/[id]/download` | Download certificate |

### Newsletters

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/newsletter/campaigns` | List campaigns |
| POST | `/api/admin/newsletter/campaigns` | Create campaign |
| GET | `/api/admin/newsletter/campaigns/[id]/analytics` | Campaign analytics |
| POST | `/api/admin/newsletter/send` | Send newsletter |
| POST | `/api/admin/newsletter/spam-check` | Check spam score |
| GET | `/api/admin/newsletter/groups` | List contact groups |
| POST | `/api/admin/newsletter/groups` | Create group |
| GET | `/api/admin/newsletter/settings` | Get settings |
| PUT | `/api/admin/newsletter/settings` | Update settings |

### Messaging

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/messaging/threads` | List threads |
| POST | `/api/messaging/threads` | Create thread |
| GET | `/api/messaging/threads/[id]` | Get thread |
| PUT | `/api/messaging/threads/[id]` | Update thread |
| GET | `/api/messaging/threads/[id]/messages` | Get messages |
| POST | `/api/messaging/threads/[id]/messages` | Send message |
| GET | `/api/messaging/analytics` | Messaging analytics |
| GET | `/api/messaging/audit-logs` | Audit logs |
| GET | `/api/messaging/search` | Search messages |

### Data Sources

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/data-sources` | List data sources |
| POST | `/api/data-sources` | Create data source |
| GET | `/api/data-sources/segments` | List segments |
| POST | `/api/data-sources/segments` | Create segment |

### Campus Partner

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/campus-partner/analytics` | Partner analytics |
| GET | `/api/campus-partner/benefits` | List benefits |
| POST | `/api/campus-partner/benefits/consume` | Consume benefit |
| GET | `/api/campus-partner/faculty` | List faculty |
| POST | `/api/campus-partner/faculty` | Add faculty |
| GET | `/api/campus-partner/students` | List students |
| POST | `/api/campus-partner/submissions/create` | Submit paper |

### Admin

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/dashboard` | Admin dashboard |
| GET | `/api/admin/analytics` | Analytics data |
| GET | `/api/admin/analytics/export` | Export analytics |
| GET | `/api/admin/sessions` | Session management |
| POST | `/api/admin/sessions/assign` | Assign to session |

### Super Admin

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/super-admin/organizations/[id]` | Get organization |
| POST | `/api/super-admin/organizations/create` | Create organization |
| POST | `/api/super-admin/organizations/[id]/activate` | Activate org |
| POST | `/api/super-admin/organizations/[id]/suspend` | Suspend org |
| GET | `/api/super-admin/domains/status` | Domain status |
| POST | `/api/super-admin/domains/verify` | Verify domain |

### Support

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/support/tickets` | List tickets |
| POST | `/api/support/tickets` | Create ticket |
| GET | `/api/support/tickets/[id]` | Get ticket |
| PUT | `/api/support/tickets/[id]` | Update ticket |
| POST | `/api/support/tickets/[id]/messages` | Add message |

---

## Request/Response Examples

### Create Submission

\`\`\`bash
POST /api/submissions
Content-Type: application/json
Authorization: Bearer <token>

{
  "conferenceId": "conf_123",
  "trackId": "track_456",
  "title": "Machine Learning in Healthcare",
  "abstract": "This paper presents...",
  "keywords": ["ML", "Healthcare", "AI"],
  "type": "FULL_PAPER",
  "coAuthors": [
    {
      "email": "coauthor@example.com",
      "firstName": "Jane",
      "lastName": "Doe",
      "affiliation": "MIT"
    }
  ]
}
\`\`\`

**Response (201 Created):**

\`\`\`json
{
  "success": true,
  "submission": {
    "id": "sub_789",
    "conferenceId": "conf_123",
    "title": "Machine Learning in Healthcare",
    "status": "DRAFT",
    "createdAt": "2025-01-15T10:00:00Z"
  }
}
\`\`\`

### Submit Review

\`\`\`bash
PUT /api/reviewer/assignments/rev_123
Content-Type: application/json

{
  "originality": 4,
  "contribution": 3,
  "technicalQuality": 4,
  "clarity": 3,
  "depthOfResearch": 4,
  "strengths": "Novel approach to...",
  "weaknesses": "Limited dataset...",
  "suggestions": "Consider expanding...",
  "recommendation": "minor_revision",
  "confidenceLevel": 4
}
\`\`\`

### Create Newsletter Campaign

\`\`\`bash
POST /api/admin/newsletter/campaigns
Content-Type: application/json

{
  "title": "January Newsletter",
  "subject": "Conference Updates - January 2025",
  "htmlContent": "<html>...</html>",
  "fromEmail": "newsletter@conference.com",
  "fromName": "Conference Team",
  "groupIds": ["group_1", "group_2"]
}
\`\`\`

---

## Error Responses

### Standard Error Format

\`\`\`json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": {}
}
\`\`\`

### HTTP Status Codes

| Code | Description |
|------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 422 | Validation Error |
| 429 | Rate Limited |
| 500 | Server Error |

### Common Error Codes

| Code | Description |
|------|-------------|
| `AUTH_REQUIRED` | Authentication required |
| `INVALID_TOKEN` | Invalid or expired token |
| `FORBIDDEN` | Insufficient permissions |
| `NOT_FOUND` | Resource not found |
| `VALIDATION_ERROR` | Input validation failed |
| `RATE_LIMIT` | Rate limit exceeded |
| `ORG_SUSPENDED` | Organization suspended |

---

## Rate Limiting

- **Default**: 100 requests per minute
- **Authentication**: 10 requests per minute
- **File Upload**: 20 requests per minute

Rate limit headers:
\`\`\`
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1705312800
\`\`\`

---

## Webhooks

### SendGrid Webhook

\`\`\`
POST /api/webhooks/sendgrid
\`\`\`

Handles email events: delivered, opened, clicked, bounced, etc.

### Turnitin Webhook

\`\`\`
POST /api/webhooks/turnitin
\`\`\`

Receives plagiarism check results.

---

## Pagination

List endpoints support pagination:

\`\`\`bash
GET /api/admin/submissions?page=1&limit=20&sortBy=createdAt&sortOrder=desc
\`\`\`

**Response:**

\`\`\`json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8,
    "hasMore": true
  }
}
\`\`\`

---

## Filtering

List endpoints support filtering:

\`\`\`bash
GET /api/admin/submissions?status=SUBMITTED&conferenceId=conf_123&fromDate=2025-01-01
\`\`\`

---

## Related Documentation

- [Database Documentation](./DATABASE.md)
- [Developer Changelog](./CHANGELOG.md)
- [Deployment Guide](./DEPLOYMENT.md)
