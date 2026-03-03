# Complete API Reference

## Authentication
All requests require a valid JWT token in the Authorization header:
\`\`\`
Authorization: Bearer eyJhbGc...
\`\`\`

## Newsletter APIs

### Campaigns

#### POST /api/admin/newsletter/campaigns
Create a new campaign.

**Request:**
\`\`\`bash
curl -X POST https://api.example.com/api/admin/newsletter/campaigns \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Summer Sale",
    "subject": "Limited Time Offer",
    "previewText": "Up to 50% off",
    "htmlContent": "<html>...</html>",
    "textContent": "Text version",
    "fromEmail": "sales@example.com",
    "fromName": "Sales Team",
    "replyToEmail": "support@example.com",
    "groupIds": ["group_123", "group_456"],
    "scheduledAt": "2024-12-28T10:00:00Z"
  }'
\`\`\`

**Success Response (201):**
\`\`\`json
{
  "id": "camp_abc123",
  "title": "Summer Sale",
  "status": "DRAFT",
  "createdAt": "2024-12-27T15:30:00Z"
}
\`\`\`

#### GET /api/admin/newsletter/campaigns/{id}
Get campaign details with full analytics.

**Response (200):**
\`\`\`json
{
  "campaign": {
    "id": "camp_abc123",
    "title": "Summer Sale",
    "subject": "Limited Time Offer",
    "status": "SENT",
    "totalSent": 10000,
    "stats": { ... }
  },
  "analytics": { ... }
}
\`\`\`

#### PUT /api/admin/newsletter/campaigns/{id}
Update campaign (only for DRAFT status).

#### DELETE /api/admin/newsletter/campaigns/{id}
Delete campaign.

#### POST /api/admin/newsletter/campaigns/{id}/send
Send campaign immediately.

#### POST /api/admin/newsletter/campaigns/{id}/schedule
Schedule campaign for later.

### Reports

#### GET /api/admin/newsletter/reports/aggregate
Get aggregated metrics across all campaigns.

**Query Parameters:**
- `dateRange`: 7d, 30d, 90d, 1y, all (default: 30d)

**Response (200):**
\`\`\`json
{
  "dateRange": "30d",
  "metrics": {
    "campaignsSent": 24,
    "totalEmailsSent": 145820,
    "avgOpenRate": 32.4,
    "openRateTrend": 2.3,
    "avgClickRate": 7.8,
    "clickRateTrend": -0.5,
    "listHealth": 99.0,
    "deliveryRate": 99.4
  },
  "benchmarks": { ... },
  "timeline": [ ... ]
}
\`\`\`

#### GET /api/admin/newsletter/campaigns/{id}/export
Export campaign report as CSV/PDF.

**Query Parameters:**
- `format`: csv, pdf (default: csv)

**Response:** File download

## Messaging APIs

### Contacts

#### GET /api/messaging/contacts
List contacts with optional filtering.

**Query Parameters:**
- `search`: Search by name, company, or phone (if visible)
- `source`: Filter by data source
- `page`: Pagination
- `limit`: Results per page

**Response (200):**
\`\`\`json
{
  "data": [
    {
      "id": "contact_123",
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "(***) ***-4567", // Masked by default
      "company": "TechCorp Inc.",
      "source": "Salesforce",
      "lastSynced": "2024-12-27T10:30:00Z",
      "revealed": false
    }
  ],
  "pagination": { ... }
}
\`\`\`

#### GET /api/messaging/contacts/{id}
Get contact details.

#### POST /api/messaging/contacts/{id}/reveal-phone
Reveal phone number (admin only, logged).

**Response (200):**
\`\`\`json
{
  "id": "contact_123",
  "phone": "+1234567890",
  "revealedAt": "2024-12-27T10:30:00Z",
  "auditLogged": true
}
\`\`\`

### Sales Team

#### GET /api/admin/messaging/sales-team
List all sales team members.

#### POST /api/admin/messaging/sales-team/add-member
Add new sales team member.

**Request:**
\`\`\`json
{
  "fullName": "Alice Johnson",
  "email": "alice@example.com",
  "role": "Sales Manager",
  "features": ["messaging", "newsletter"],
  "sendEmail": true
}
\`\`\`

**Response (201):**
\`\`\`json
{
  "id": "user_xyz",
  "name": "Alice Johnson",
  "email": "alice@example.com",
  "features": ["messaging", "newsletter"],
  "isActive": true
}
\`\`\`

#### PUT /api/admin/messaging/sales-team/{id}
Update sales team member details and features.

#### POST /api/admin/messaging/sales-team/{id}/resend-email
Resend onboarding email.

#### DELETE /api/admin/messaging/sales-team/{id}
Remove member from sales team.

### Audit Logs

#### GET /api/messaging/audit-logs
Get audit trail of data accesses.

**Query Parameters:**
- `actionType`: PHONE_REVEALED, EMAIL_REVEALED, MESSAGE_SENT, CONTACT_EXPORTED
- `actorId`: Filter by user
- `days`: 7, 30, 90, 365
- `page`: Pagination

**Response (200):**
\`\`\`json
{
  "data": [
    {
      "id": "log_123",
      "actionType": "PHONE_REVEALED",
      "actor": {
        "id": "user_123",
        "name": "Admin User",
        "role": "ADMIN"
      },
      "target": {
        "contactId": "contact_456",
        "email": "contact@example.com"
      },
      "timestamp": "2024-12-27T10:30:00Z",
      "ipAddress": "192.168.1.1"
    }
  ],
  "pagination": { ... }
}
\`\`\`

## Error Responses

### 400 Bad Request
\`\`\`json
{
  "error": "Invalid request parameters",
  "details": {
    "field": "email",
    "message": "Invalid email format"
  }
}
\`\`\`

### 401 Unauthorized
\`\`\`json
{
  "error": "Missing or invalid authentication token"
}
\`\`\`

### 403 Forbidden
\`\`\`json
{
  "error": "You do not have permission to perform this action",
  "requiredRole": "ADMIN"
}
\`\`\`

### 404 Not Found
\`\`\`json
{
  "error": "Resource not found",
  "resourceId": "camp_123"
}
\`\`\`

### 429 Too Many Requests
\`\`\`json
{
  "error": "Rate limit exceeded",
  "retryAfter": 60
}
\`\`\`

### 500 Internal Server Error
\`\`\`json
{
  "error": "An unexpected error occurred",
  "requestId": "req_abc123"
}
\`\`\`

## Rate Limiting
- Standard: 1000 requests/hour
- Newsletter APIs: 100 requests/minute
- Bulk operations: 10 concurrent requests
