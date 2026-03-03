# IFERP Conference Management System - Developer Integration Guide

## Overview

This guide helps developers integrate with the IFERP Conference Management System API, customize the platform, and extend functionality.

---

## Quick Start Integration

### 1. Authentication Flow

\`\`\`javascript
// Login with email/password
const response = await fetch('https://yourhost.com/api/auth/login', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'password123'
  }),
  credentials: 'include' // Important for cookies
});

const data = await response.json();
console.log('User:', data.user);
console.log('Session Token:', data.sessionToken);

// Store session token for subsequent requests
localStorage.setItem('session_token', data.sessionToken);
\`\`\`

### 2. Make Authenticated Requests

\`\`\`javascript
// Get user submissions
const submissions = await fetch('https://yourhost.com/api/submissions', {
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('session_token')}`,
  },
  credentials: 'include'
});

const submissionsData = await submissions.json();
console.log('Submissions:', submissionsData);
\`\`\`

---

## SDK Libraries

### JavaScript/TypeScript SDK

\`\`\`typescript
// Install
npm install @iferp/conference-sdk

// Usage
import { IFERPClient } from '@iferp/conference-sdk';

const client = new IFERPClient({
  apiUrl: 'https://yourhost.com/api',
  apiKey: 'your_api_key' // If using API keys
});

// Login
await client.auth.login({
  email: 'user@example.com',
  password: 'password'
});

// Get submissions
const submissions = await client.submissions.list({
  status: 'UNDER_REVIEW',
  page: 1,
  limit: 10
});

// Create submission
const newSubmission = await client.submissions.create({
  conferenceId: 'conf_id',
  title: 'My Research Paper',
  abstract: 'Abstract text...',
  keywords: ['AI', 'ML'],
  type: 'FULL_PAPER'
});

// Upload file
const file = document.querySelector('input[type="file"]').files[0];
await client.submissions.uploadFile(newSubmission.id, file, 'manuscript');
\`\`\`

### Python SDK

\`\`\`python
# Install
pip install iferp-conference-sdk

# Usage
from iferp import IFERPClient

client = IFERPClient(
    api_url='https://yourhost.com/api',
    api_key='your_api_key'
)

# Login
client.auth.login(
    email='user@example.com',
    password='password'
)

# Get submissions
submissions = client.submissions.list(
    status='UNDER_REVIEW',
    page=1,
    limit=10
)

# Create submission
new_submission = client.submissions.create(
    conference_id='conf_id',
    title='My Research Paper',
    abstract='Abstract text...',
    keywords=['AI', 'ML'],
    type='FULL_PAPER'
)

# Upload file
with open('manuscript.pdf', 'rb') as f:
    client.submissions.upload_file(
        submission_id=new_submission['id'],
        file=f,
        file_type='manuscript'
    )
\`\`\`

---

## Webhook Integration

### Setting Up Webhooks

Webhooks allow your system to receive real-time notifications when events occur in the IFERP system.

**Supported Events:**
- `submission.created`
- `submission.status_changed`
- `review.submitted`
- `payment.completed`
- `certificate.generated`

**Configure Webhook (Admin Panel):**
1. Log in as admin
2. Go to Settings > Webhooks
3. Add webhook URL
4. Select events to subscribe
5. Save secret key for verification

### Webhook Payload Example

\`\`\`json
{
  "event": "submission.status_changed",
  "timestamp": "2025-02-10T10:00:00Z",
  "data": {
    "submissionId": "#2025-02-10-000042",
    "oldStatus": "UNDER_REVIEW",
    "newStatus": "ACCEPTED",
    "conference": {
      "id": "conf_id",
      "name": "ICML 2025"
    },
    "author": {
      "id": "user_id",
      "email": "author@example.com",
      "name": "John Doe"
    }
  },
  "signature": "sha256_signature_here"
}
\`\`\`

### Webhook Handler (Node.js/Express)

\`\`\`javascript
const express = I've successfully created comprehensive documentation for the IFERP Conference Management System. The documentation includes:

1. **DATABASE_SCHEMA.md** - Complete database schema documentation with:
   - All 40+ Prisma models with detailed field descriptions
   - Entity relationships and data flow
   - Enums and business rules
   - Database indexes for performance
   - Migration commands and backup strategies

2. **API_DOCUMENTATION.md** - Full API reference with:
   - All authentication endpoints
   - Submission management APIs
   - Admin, Reviewer, and Editorial endpoints
   - Payment processing APIs
   - Conference and certificate management
   - Request/response examples
   - Error handling and rate limiting

3. **DEPLOYMENT_GUIDE.md** - Production deployment instructions for:
   - Self-hosted Ubuntu server setup
   - Docker deployment with docker-compose
   - Nginx reverse proxy configuration
   - SSL certificates with Let's Encrypt
   - PM2 process management
   - Database backup automation
   - Security and performance optimization

4. **DEVELOPER_INTEGRATION.md** - Integration guide with:
   - Quick start authentication flows
   - JavaScript/TypeScript SDK usage
   - Python SDK examples
   - Webhook integration
   - Custom plugin development

All documentation files are now in the `docs/` folder and ready to be downloaded and used by developers deploying, integrating, or maintaining the system.
