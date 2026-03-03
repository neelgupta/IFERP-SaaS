# IFERP Conference Management System - API Documentation

## Base URL
\`\`\`
Production: https://yourhost.com/api
Development: http://localhost:3000/api
\`\`\`

## Authentication
All authenticated endpoints require a valid session token in cookies.

\`\`\`bash
# Login to get session
POST /api/auth/login
Cookie: session_token=your_token_here
\`\`\`

---

## Authentication Endpoints

### POST /api/auth/login
User login with email and password or OTP.

**Request Body:**
\`\`\`json
{
  "email": "user@example.com",
  "password": "password123"
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "user": {
    "id": "cuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "roles": ["AUTHOR", "REVIEWER"]
  },
  "sessionToken": "session_token_here"
}
\`\`\`

---

### POST /api/auth/signup
Create new user account.

**Request Body:**
\`\`\`json
{
  "email": "newuser@example.com",
  "password": "securepassword",
  "firstName": "Jane",
  "lastName": "Smith",
  "affiliation": "University Name"
}
\`\`\`

**Response (201 Created):**
\`\`\`json
{
  "user": {
    "id": "cuid",
    "email": "newuser@example.com",
    "isEmailVerified": false
  },
  "message": "Account created. Please verify your email."
}
\`\`\`

---

### POST /api/auth/send-otp
Send OTP code to email for authentication.

**Request Body:**
\`\`\`json
{
  "email": "user@example.com",
  "type": "login"
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "message": "OTP sent to your email",
  "expiresIn": 600
}
\`\`\`

---

### POST /api/auth/verify-otp
Verify OTP code and login.

**Request Body:**
\`\`\`json
{
  "email": "user@example.com",
  "code": "123456"
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "user": {...},
  "sessionToken": "token"
}
\`\`\`

---

### POST /api/auth/reset-password
Reset user password with OTP verification.

**Request Body:**
\`\`\`json
{
  "email": "user@example.com",
  "code": "123456",
  "newPassword": "newsecurepassword"
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "message": "Password reset successfully"
}
\`\`\`

---

### GET /api/auth/me
Get current authenticated user.

**Response (200 OK):**
\`\`\`json
{
  "user": {
    "id": "cuid",
    "email": "user@example.com",
    "roles": ["AUTHOR"],
    "isProfileComplete": false
  }
}
\`\`\`

---

### POST /api/auth/logout
Logout and invalidate session.

**Response (200 OK):**
\`\`\`json
{
  "message": "Logged out successfully"
}
\`\`\`

---

## Submission Endpoints

### GET /api/submissions
Get user's submissions with filtering.

**Query Parameters:**
- `status` (optional): Filter by submission status
- `conferenceId` (optional): Filter by conference
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Response (200 OK):**
\`\`\`json
{
  "submissions": [
    {
      "id": "#2025-02-10-000042",
      "title": "Paper Title",
      "status": "UNDER_REVIEW",
      "conference": {
        "name": "ICML 2025"
      },
      "submittedAt": "2025-02-10T10:00:00Z"
    }
  ],
  "total": 5,
  "page": 1,
  "totalPages": 1
}
\`\`\`

---

### POST /api/submissions
Create new submission or save draft.

**Request Body:**
\`\`\`json
{
  "conferenceId": "conf_id",
  "trackId": "track_id",
  "title": "Research Paper Title",
  "abstract": "Paper abstract...",
  "keywords": ["AI", "Machine Learning"],
  "type": "FULL_PAPER",
  "isDraft": false,
  "coAuthors": [
    {
      "email": "coauthor@example.com",
      "firstName": "Co",
      "lastName": "Author",
      "affiliation": "Institution"
    }
  ]
}
\`\`\`

**Response (201 Created):**
\`\`\`json
{
  "submission": {
    "id": "#2025-02-10-000043",
    "status": "SUBMITTED",
    "submittedAt": "2025-02-10T11:00:00Z"
  }
}
\`\`\`

---

### GET /api/submissions/[id]
Get submission details.

**Response (200 OK):**
\`\`\`json
{
  "submission": {
    "id": "#2025-02-10-000042",
    "title": "Paper Title",
    "abstract": "Abstract text",
    "status": "UNDER_REVIEW",
    "author": {
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com"
    },
    "coAuthors": [...],
    "files": [...],
    "reviews": [...]
  }
}
\`\`\`

---

### POST /api/submissions/upload
Upload manuscript files.

**Request (multipart/form-data):**
\`\`\`
submissionId: submission_id
fileType: manuscript | supplementary | camera_ready
file: [binary file data]
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "file": {
    "id": "file_id",
    "fileName": "manuscript.pdf",
    "fileUrl": "https://storage.url/file.pdf",
    "fileSize": 1024000
  }
}
\`\`\`

---

## Admin Submission Endpoints

### GET /api/admin/submissions
List all submissions with advanced filtering (Admin only).

**Query Parameters:**
- `status`: Filter by status
- `conferenceId`: Filter by conference
- `search`: Search by ID, title, or author
- `fromDate`: Filter from date
- `toDate`: Filter to date
- `page`: Page number
- `limit`: Items per page

**Response (200 OK):**
\`\`\`json
{
  "submissions": [...],
  "stats": {
    "total": 150,
    "submitted": 20,
    "underReview": 50,
    "accepted": 40,
    "rejected": 30,
    "pending": 10
  },
  "page": 1,
  "totalPages": 15
}
\`\`\`

---

### PATCH /api/admin/submissions/[id]/status
Update submission status (Admin only).

**Request Body:**
\`\`\`json
{
  "status": "ACCEPTED",
  "message": "Congratulations! Your paper has been accepted.",
  "notifyAuthor": true
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "submission": {
    "id": "#2025-02-10-000042",
    "status": "ACCEPTED",
    "updatedAt": "2025-02-15T10:00:00Z"
  }
}
\`\`\`

---

### POST /api/admin/submissions/[id]/reviewers
Assign reviewers to submission (Admin only).

**Request Body:**
\`\`\`json
{
  "reviewerIds": ["reviewer1_id", "reviewer2_id", "reviewer3_id"],
  "deadline": "2025-03-01T23:59:59Z",
  "message": "Custom message to reviewers"
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "assigned": 3,
  "reviews": [
    {
      "id": "review_id",
      "reviewerId": "reviewer1_id",
      "status": "PENDING"
    }
  ]
}
\`\`\`

---

### POST /api/admin/submissions/[id]/auto-assign
Auto-assign reviewers based on expertise (Admin only).

**Request Body:**
\`\`\`json
{
  "count": 3,
  "deadline": "2025-03-01T23:59:59Z"
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "assigned": 3,
  "reviewers": [
    {
      "id": "reviewer_id",
      "name": "Dr. Smith",
      "matchScore": 0.85
    }
  ]
}
\`\`\`

---

### POST /api/admin/submissions/bulk
Bulk status update (Admin only).

**Request Body:**
\`\`\`json
{
  "submissionIds": ["id1", "id2", "id3"],
  "action": "accept",
  "message": "Bulk acceptance message"
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "updated": 3,
  "failed": 0
}
\`\`\`

---

### GET /api/admin/submissions/export
Export submissions to CSV (Admin only).

**Query Parameters:**
- `status`: Filter by status
- `conferenceId`: Filter by conference
- `format`: csv | excel

**Response (200 OK):**
\`\`\`
Content-Type: text/csv
Content-Disposition: attachment; filename=submissions.csv

[CSV data]
\`\`\`

---

## Reviewer Endpoints

### GET /api/reviewer/assignments
Get reviewer's assignments.

**Query Parameters:**
- `status`: Filter by review status
- `page`: Page number

**Response (200 OK):**
\`\`\`json
{
  "assignments": [
    {
      "id": "review_id",
      "submission": {
        "id": "#2025-02-10-000042",
        "title": "Paper Title",
        "abstract": "Abstract..."
      },
      "deadline": "2025-03-01T23:59:59Z",
      "status": "PENDING"
    }
  ],
  "stats": {
    "pending": 3,
    "inProgress": 2,
    "completed": 15,
    "overdue": 1
  }
}
\`\`\`

---

### GET /api/reviewer/assignments/[id]
Get review assignment details.

**Response (200 OK):**
\`\`\`json
{
  "review": {
    "id": "review_id",
    "submission": {
      "id": "#2025-02-10-000042",
      "title": "Paper Title",
      "abstract": "Abstract...",
      "keywords": ["AI", "ML"],
      "files": [...]
    },
    "deadline": "2025-03-01T23:59:59Z",
    "status": "IN_PROGRESS"
  }
}
\`\`\`

---

### PATCH /api/reviewer/assignments/[id]
Submit or update review.

**Request Body:**
\`\`\`json
{
  "originality": 4,
  "contribution": 3,
  "technicalQuality": 4,
  "clarity": 3,
  "depthOfResearch": 4,
  "confidenceLevel": 4,
  "recommendation": "accept",
  "strengths": "Strong technical contribution...",
  "weaknesses": "Minor presentation issues...",
  "suggestions": "Suggested improvements...",
  "confidentialComments": "Comments for editors only...",
  "status": "COMPLETED"
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "review": {
    "id": "review_id",
    "overallScore": 3.8,
    "status": "COMPLETED",
    "submittedAt": "2025-02-20T10:00:00Z"
  }
}
\`\`\`

---

### POST /api/reviewer/assignments/[id]/decline
Decline review assignment.

**Request Body:**
\`\`\`json
{
  "reason": "Conflict of interest"
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "message": "Review assignment declined"
}
\`\`\`

---

### GET /api/reviewer/dashboard
Get reviewer dashboard statistics.

**Response (200 OK):**
\`\`\`json
{
  "stats": {
    "totalReviews": 50,
    "pending": 3,
    "inProgress": 2,
    "completed": 45,
    "overdue": 0,
    "avgRating": 3.8,
    "completionRate": 0.95
  },
  "recentReviews": [...]
}
\`\`\`

---

### POST /api/reviewer/invite/[token]/accept
Accept reviewer invitation.

**Response (200 OK):**
\`\`\`json
{
  "message": "Invitation accepted",
  "review": {
    "id": "review_id",
    "deadline": "2025-03-01T23:59:59Z"
  }
}
\`\`\`

---

### POST /api/reviewer/invite/[token]/decline
Decline reviewer invitation.

**Request Body:**
\`\`\`json
{
  "reason": "Too busy"
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "message": "Invitation declined"
}
\`\`\`

---

## Payment Endpoints

### POST /api/payments/create-session
Create payment session for checkout.

**Request Body:**
\`\`\`json
{
  "items": [
    {
      "type": "conference_registration",
      "conferenceId": "conf_id",
      "pricingTierId": "pricing_id",
      "name": "ICML 2025 - Early Bird",
      "price": 500
    }
  ],
  "currency": "USD",
  "successUrl": "https://yourhost.com/payment/success",
  "cancelUrl": "https://yourhost.com/payment/cancel"
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "sessionId": "payment_session_id",
  "orderId": "order_123",
  "amount": 500,
  "currency": "USD",
  "checkoutUrl": "https://gateway.com/checkout/session_id"
}
\`\`\`

---

### POST /api/payments/ccavenue/initiate
Initiate CCAvenue payment (India).

**Request Body:**
\`\`\`json
{
  "orderId": "order_123",
  "amount": 41500,
  "currency": "INR",
  "billingInfo": {
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+91 9876543210",
    "address": "123 Street"
  }
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "encRequest": "encrypted_payment_data",
  "accessCode": "access_code",
  "redirectUrl": "https://secure.ccavenue.com/transaction/transaction.do"
}
\`\`\`

---

### POST /api/payments/ccavenue/callback
CCAvenue payment callback (handled by gateway).

---

### POST /api/payments/simulate-success
Simulate successful payment (development only).

**Request Body:**
\`\`\`json
{
  "orderId": "order_123"
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "message": "Payment simulated as successful",
  "payment": {
    "id": "payment_id",
    "status": "PAID"
  }
}
\`\`\`

---

## Conference Endpoints

### GET /api/conferences
List active conferences.

**Query Parameters:**
- `isActive`: Filter by active status
- `upcoming`: Show only upcoming conferences

**Response (200 OK):**
\`\`\`json
{
  "conferences": [
    {
      "id": "conf_id",
      "name": "ICML 2025",
      "shortName": "ICML",
      "startDate": "2025-07-20T00:00:00Z",
      "submissionDeadline": "2025-04-01T23:59:59Z",
      "venue": "Vienna, Austria"
    }
  ]
}
\`\`\`

---

### POST /api/admin/conferences
Create new conference (Admin only).

**Request Body:**
\`\`\`json
{
  "name": "International Conference on Machine Learning 2025",
  "shortName": "ICML 2025",
  "description": "Premier conference on machine learning",
  "venue": "Vienna, Austria",
  "startDate": "2025-07-20",
  "endDate": "2025-07-25",
  "submissionDeadline": "2025-04-01T23:59:59Z",
  "reviewDeadline": "2025-05-15T23:59:59Z",
  "notificationDate": "2025-06-01T00:00:00Z"
}
\`\`\`

**Response (201 Created):**
\`\`\`json
{
  "conference": {
    "id": "conf_id",
    "name": "ICML 2025",
    "isActive": true
  }
}
\`\`\`

---

### PATCH /api/admin/conferences/[id]
Update conference (Admin only).

**Request Body:**
\`\`\`json
{
  "submissionDeadline": "2025-04-15T23:59:59Z",
  "isPublished": true
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "conference": {
    "id": "conf_id",
    "updatedAt": "2025-02-10T10:00:00Z"
  }
}
\`\`\`

---

## Certificate Endpoints

### POST /api/admin/certificates/generate
Generate certificates (Admin only).

**Request Body:**
\`\`\`json
{
  "conferenceId": "conf_id",
  "type": "PARTICIPATION",
  "userIds": ["user1", "user2"]
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "generated": 2,
  "certificates": [
    {
      "id": "cert_id",
      "verificationCode": "CERT-2025-ABC123",
      "certificateUrl": "https://storage.url/cert.pdf"
    }
  ]
}
\`\`\`

---

### GET /api/certificates/[id]/download
Download certificate.

**Response (200 OK):**
\`\`\`
Content-Type: application/pdf
Content-Disposition: attachment; filename=certificate.pdf

[PDF binary data]
\`\`\`

---

## Analytics Endpoints

### GET /api/admin/dashboard
Get admin dashboard statistics.

**Response (200 OK):**
\`\`\`json
{
  "stats": {
    "totalSubmissions": 150,
    "pendingReviews": 45,
    "acceptanceRate": 0.35,
    "revenue": 125000,
    "activeConferences": 3
  },
  "trends": {
    "submissionsByMonth": [...],
    "revenueByMonth": [...]
  }
}
\`\`\`

---

### GET /api/admin/analytics
Get detailed analytics (Admin only).

**Query Parameters:**
- `conferenceId`: Filter by conference
- `fromDate`: Start date
- `toDate`: End date
- `groupBy`: day | week | month

**Response (200 OK):**
\`\`\`json
{
  "submissions": {
    "total": 150,
    "byStatus": {...},
    "byType": {...},
    "trend": [...]
  },
  "reviews": {
    "completed": 300,
    "avgCompletionTime": 7.5,
    "avgScore": 3.2
  },
  "revenue": {
    "total": 125000,
    "byMonth": [...]
  }
}
\`\`\`

---

### GET /api/admin/analytics/export
Export analytics data (Admin only).

**Response (200 OK):**
\`\`\`
Content-Type: text/csv
Content-Disposition: attachment; filename=analytics.csv

[CSV data]
\`\`\`

---

## Notification Endpoints

### PATCH /api/notifications/[id]/read
Mark notification as read.

**Response (200 OK):**
\`\`\`json
{
  "notification": {
    "id": "notif_id",
    "isRead": true,
    "readAt": "2025-02-10T10:00:00Z"
  }
}
\`\`\`

---

### POST /api/notifications/read-all
Mark all notifications as read.

**Response (200 OK):**
\`\`\`json
{
  "updated": 15
}
\`\`\`

---

## User Profile Endpoints

### GET /api/user/profile
Get user profile.

**Response (200 OK):**
\`\`\`json
{
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "affiliation": "University",
    "country": "US",
    "orcid": "0000-0001-2345-6789",
    "bio": "Research interests...",
    "isProfileComplete": true
  }
}
\`\`\`

---

### PATCH /api/user/profile
Update user profile.

**Request Body:**
\`\`\`json
{
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1 234 567 8900",
  "affiliation": "MIT",
  "country": "US",
  "orcid": "0000-0001-2345-6789",
  "bio": "Updated bio..."
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "user": {
    "id": "user_id",
    "isProfileComplete": true,
    "updatedAt": "2025-02-10T10:00:00Z"
  }
}
\`\`\`

---

## Error Responses

All endpoints return consistent error responses:

\`\`\`json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": {...}
}
\`\`\`

### Common Error Codes
- `400` - Bad Request (invalid input)
- `401` - Unauthorized (not logged in)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `409` - Conflict (duplicate resource)
- `422` - Validation Error
- `500` - Internal Server Error

---

## Rate Limiting

API endpoints are rate-limited:
- **Authenticated requests**: 1000 requests/hour
- **Anonymous requests**: 100 requests/hour
- **Payment endpoints**: 20 requests/minute

Rate limit headers:
\`\`\`
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 987
X-RateLimit-Reset: 1708502400
\`\`\`

---

## Webhooks

### Turnitin Plagiarism Webhook
\`\`\`
POST /api/webhooks/turnitin
\`\`\`

Receives plagiarism check results from Turnitin.

---

## API Versioning

Current version: `v1`

Future versions will be accessible via:
\`\`\`
/api/v2/endpoint
\`\`\`

Legacy versions supported for 12 months after new version release.
