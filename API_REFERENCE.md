# API Reference

## Authentication

All API endpoints require authentication via JWT token (except login/signup).

### Headers
\`\`\`
Authorization: Bearer <jwt_token>
Content-Type: application/json
\`\`\`

## Endpoints

### Health Check
\`\`\`
GET /api/health

Response:
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2024-01-15T10:30:00Z"
}
\`\`\`

### Authentication

#### Sign Up
\`\`\`
POST /api/auth/signup

Body:
{
  "email": "user@example.com",
  "password": "secure_password",
  "name": "User Name"
}

Response:
{
  "user": {
    "id": "clp1...",
    "email": "user@example.com",
    "name": "User Name"
  },
  "token": "eyJhbGc..."
}
\`\`\`

#### Login
\`\`\`
POST /api/auth/login

Body:
{
  "email": "user@example.com",
  "password": "password"
}

Response:
{
  "user": { ... },
  "token": "..."
}
\`\`\`

#### Logout
\`\`\`
POST /api/auth/logout

Response:
{
  "success": true
}
\`\`\`

### Newsletters

#### List Newsletters
\`\`\`
GET /api/admin/newsletter/campaigns

Query Parameters:
- page: number (default: 1)
- limit: number (default: 20)
- status: DRAFT | PUBLISHED | PAUSED | ARCHIVED

Response:
{
  "data": [...],
  "total": 100,
  "page": 1,
  "limit": 20
}
\`\`\`

#### Create Newsletter
\`\`\`
POST /api/admin/newsletter/campaigns

Body:
{
  "name": "Weekly Update",
  "description": "Our weekly newsletter",
  "subject": "Newsletter - Week 1",
  "content": "HTML content here"
}

Response:
{
  "id": "clp1...",
  "name": "Weekly Update",
  ...
}
\`\`\`

#### Update Newsletter
\`\`\`
PUT /api/admin/newsletter/campaigns/:id

Body:
{
  "name": "Updated Name",
  "status": "PUBLISHED"
}

Response:
{
  "id": "clp1...",
  ...
}
\`\`\`

#### Delete Newsletter
\`\`\`
DELETE /api/admin/newsletter/campaigns/:id

Response:
{
  "success": true
}
\`\`\`

### Contacts

#### List Contacts
\`\`\`
GET /api/admin/messaging/contacts

Query Parameters:
- page: number
- limit: number
- search: string

Response:
{
  "data": [...],
  "total": 500,
  "page": 1
}
\`\`\`

#### Create Contact
\`\`\`
POST /api/admin/messaging/contacts

Body:
{
  "email": "contact@example.com",
  "name": "Contact Name",
  "phone": "+1234567890",
  "company": "Company Name"
}

Response:
{
  "id": "clp1...",
  ...
}
\`\`\`

#### Update Contact
\`\`\`
PUT /api/admin/messaging/contacts/:id

Body:
{
  "name": "Updated Name",
  "company": "New Company"
}

Response:
{
  "id": "clp1...",
  ...
}
\`\`\`

#### Delete Contact
\`\`\`
DELETE /api/admin/messaging/contacts/:id

Response:
{
  "success": true
}
\`\`\`

### Contact Groups

#### List Groups
\`\`\`
GET /api/admin/newsletter/groups

Response:
{
  "data": [...],
  "total": 25
}
\`\`\`

#### Create Group
\`\`\`
POST /api/admin/newsletter/groups

Body:
{
  "name": "VIP Customers",
  "description": "High-value customers"
}

Response:
{
  "id": "clp1...",
  ...
}
\`\`\`

### Data Segments

#### List Segments
\`\`\`
GET /api/data-sources/segments

Response:
{
  "data": [...],
  "total": 10
}
\`\`\`

#### Create Segment
\`\`\`
POST /api/data-sources/segments

Body:
{
  "name": "Active Users",
  "criteria": {
    "lastActive": { "gt": "2024-01-01" },
    "status": "active"
  }
}

Response:
{
  "id": "clp1...",
  ...
}
\`\`\`

### Send Campaign

\`\`\`
POST /api/admin/newsletter/send

Body:
{
  "campaignId": "clp1...",
  "recipientIds": ["clp2...", "clp3..."],
  "scheduledFor": "2024-01-20T10:00:00Z"
}

Response:
{
  "id": "clp1...",
  "status": "scheduled",
  "recipientCount": 150
}
\`\`\`

## Error Responses

All errors follow this format:

\`\`\`json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": {}
  }
}
\`\`\`

### Common Error Codes
- `UNAUTHORIZED` - Missing or invalid token
- `FORBIDDEN` - Insufficient permissions
- `NOT_FOUND` - Resource not found
- `VALIDATION_ERROR` - Invalid request data
- `INTERNAL_ERROR` - Server error

## Rate Limiting

Rate limits per user:
- Authenticated: 1000 requests/hour
- Unauthenticated: 100 requests/hour

Headers:
\`\`\`
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1705324800
\`\`\`

## Pagination

All list endpoints support pagination:

\`\`\`
GET /api/resource?page=1&limit=20

Response:
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 500,
    "pages": 25
  }
}
