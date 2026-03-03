# IFERP Conference Management System - Database Schema

## Overview
PostgreSQL database with Prisma ORM for a complete conference management system handling submissions, peer reviews, payments, and event operations.

## Database Technology Stack
- **Database**: PostgreSQL 14+
- **ORM**: Prisma 5.x
- **Connection Pool**: Default Prisma connection pooling
- **Environment Variable**: `DATABASE_URL`

---

## Core Models & Relationships

### 1. USER & AUTHENTICATION

#### **User**
Main user entity with multi-role support.

\`\`\`prisma
model User {
  id                String     @id @default(cuid())
  email             String     @unique
  passwordHash      String?
  firstName         String?
  lastName          String?
  phone             String?
  affiliation       String?
  country           String?
  orcid             String?
  bio               String?    @db.Text
  avatarUrl         String?
  isEmailVerified   Boolean    @default(false)
  isProfileComplete Boolean    @default(false)
  roles             UserRole[] @default([AUTHOR])
  createdAt         DateTime   @default(now())
  updatedAt         DateTime   @updatedAt
  lastLoginAt       DateTime?
}

enum UserRole {
  AUTHOR
  REVIEWER
  ADMIN
  CONFERENCE_STAFF
}
\`\`\`

**Key Features:**
- Multi-role support (one user can have multiple roles)
- ORCID integration for academic identity
- Profile completion tracking
- Last login tracking

#### **Session**
User authentication sessions with expiration tracking.

\`\`\`prisma
model Session {
  id        String   @id @default(cuid())
  userId    String
  token     String   @unique
  expiresAt DateTime
  ipAddress String?
  userAgent String?
  createdAt DateTime @default(now())
}
\`\`\`

#### **OTPCode**
One-time password codes for authentication flows.

\`\`\`prisma
model OTPCode {
  id        String    @id @default(cuid())
  email     String
  code      String
  type      String    // login, signup, reset_password, verify_email
  expiresAt DateTime
  usedAt    DateTime?
}
\`\`\`

#### **ReviewerProfile**
Extended profile for reviewers with expertise tracking.

\`\`\`prisma
model ReviewerProfile {
  id              String   @id @default(cuid())
  userId          String   @unique
  expertise       String[] // Expertise areas
  keywords        String[] // Keywords for auto-assignment
  maxAssignments  Int      @default(5)
  currentWorkload Int      @default(0)
  totalReviews    Int      @default(0)
  avgRating       Float?
  isAvailable     Boolean  @default(true)
}
\`\`\`

---

### 2. CONFERENCE MANAGEMENT

#### **Conference**
Main conference entity with full lifecycle management.

\`\`\`prisma
model Conference {
  id                    String    @id @default(cuid())
  name                  String
  shortName             String
  description           String?   @db.Text
  venue                 String?
  city                  String?
  country               String?
  startDate             DateTime?
  endDate               DateTime?
  submissionDeadline    DateTime?
  reviewDeadline        DateTime?
  cameraReadyDeadline   DateTime?
  notificationDate      DateTime?
  registrationDeadline  DateTime?
  websiteUrl            String?
  logoUrl               String?
  bannerUrl             String?
  isActive              Boolean   @default(true)
  isPublished           Boolean   @default(false)
}
\`\`\`

#### **Track**
Conference tracks for organizing papers by topic.

\`\`\`prisma
model Track {
  id           String   @id @default(cuid())
  conferenceId String
  name         String
  description  String?  @db.Text
  sortOrder    Int      @default(0)
  isActive     Boolean  @default(true)
}
\`\`\`

#### **ConferenceStaff**
Staff role assignments for conferences.

\`\`\`prisma
model ConferenceStaff {
  id           String   @id @default(cuid())
  conferenceId String
  userId       String
  role         String   // chair, co-chair, track_chair, secretary
  
  @@unique([conferenceId, userId])
}
\`\`\`

---

### 3. SUBMISSIONS & VERSIONS

#### **Submission**
Paper submissions with full lifecycle tracking.

\`\`\`prisma
model Submission {
  id                  String           @id @default(cuid())
  dailySequenceNumber Int?             // 1-999999, unique per day
  conferenceId        String
  trackId             String?
  authorId            String
  title               String
  abstract            String           @db.Text
  keywords            String[]
  type                SubmissionType   @default(FULL_PAPER)
  status              SubmissionStatus @default(DRAFT)
  currentVersion      Int              @default(1)
  submittedAt         DateTime?
  
  // Plagiarism tracking
  plagiarismScore     Float?
  plagiarismReportUrl String?
  plagiarismCheckedAt DateTime?
  
  // Payment tracking
  paymentStatus       PaymentStatus?   @default(PENDING)
  paymentId           String?
  paymentDate         DateTime?
  
  // Camera-ready tracking
  cameraReadyStatus   CameraReadyStatus?
  cameraReadySubmittedAt DateTime?
  cameraReadyApprovedAt  DateTime?
}

enum SubmissionType {
  FULL_PAPER
  SHORT_PAPER
  POSTER
  DEMO
}

enum SubmissionStatus {
  DRAFT
  SUBMITTED
  UNDER_REVIEW
  REVISION_REQUIRED
  RESUBMITTED
  ACCEPTED
  REJECTED
  CAMERA_READY
  PUBLISHED
}
\`\`\`

**Submission ID Format**: `#YYYY-MM-DD-NNNNNN`
- Example: `#2025-02-10-000042`
- Daily sequence numbers reset each day

#### **SubmissionVersion**
Version history for submissions.

\`\`\`prisma
model SubmissionVersion {
  id           String   @id @default(cuid())
  submissionId String
  version      Int
  title        String
  abstract     String   @db.Text
  keywords     String[]
  changelog    String?  @db.Text
  createdAt    DateTime @default(now())
  
  @@unique([submissionId, version])
}
\`\`\`

#### **SubmissionFile**
File attachments for submissions.

\`\`\`prisma
model SubmissionFile {
  id           String   @id @default(cuid())
  submissionId String
  versionId    String?
  fileName     String
  fileUrl      String
  fileType     String   // manuscript, supplementary, camera_ready
  fileSize     Int
  mimeType     String
  uploadedAt   DateTime @default(now())
}
\`\`\`

#### **CoAuthor**
Co-author information for submissions.

\`\`\`prisma
model CoAuthor {
  id              String   @id @default(cuid())
  submissionId    String
  userId          String?
  email           String
  firstName       String
  lastName        String
  affiliation     String?
  country         String?
  orcid           String?
  sortOrder       Int      @default(0)
  isCorresponding Boolean  @default(false)
}
\`\`\`

---

### 4. PEER REVIEW SYSTEM

#### **Review**
Peer review records with detailed scoring rubrics.

\`\`\`prisma
model Review {
  id            String       @id @default(cuid())
  submissionId  String
  reviewerId    String
  status        ReviewStatus @default(PENDING)
  
  // Scores (0-4 scale)
  originality       Int?
  contribution      Int?
  technicalQuality  Int?
  clarity           Int?
  depthOfResearch   Int?
  overallScore      Float?
  
  // Feedback
  strengths               String?  @db.Text
  weaknesses              String?  @db.Text
  suggestions             String?  @db.Text
  confidentialComments    String?  @db.Text // For editors only
  
  // Meta
  confidenceLevel   Int?       // 1-5
  recommendation    String?    // accept, minor_revision, major_revision, reject
  deadline          DateTime?
  submittedAt       DateTime?
  
  @@unique([submissionId, reviewerId])
}

enum ReviewStatus {
  PENDING
  IN_PROGRESS
  COMPLETED
  DECLINED
}
\`\`\`

**Scoring Rubric**:
- 0: Poor
- 1: Fair
- 2: Good
- 3: Very Good
- 4: Excellent

#### **ReviewerInvitation**
Reviewer invitation system with unique tokens.

\`\`\`prisma
model ReviewerInvitation {
  id           String           @id @default(cuid())
  submissionId String
  reviewerId   String?
  email        String
  token        String           @unique
  status       InvitationStatus @default(PENDING)
  message      String?          @db.Text
  expiresAt    DateTime
  respondedAt  DateTime?
}

enum InvitationStatus {
  PENDING
  ACCEPTED
  DECLINED
  EXPIRED
}
\`\`\`

#### **RevisionRequest**
Revision requests for authors.

\`\`\`prisma
model RevisionRequest {
  id           String    @id @default(cuid())
  submissionId String
  requestedBy  String
  message      String    @db.Text
  deadline     DateTime?
  isCompleted  Boolean   @default(false)
  completedAt  DateTime?
}
\`\`\`

---

### 5. PAYMENT SYSTEM

#### **Payment**
Complete payment tracking with multi-currency support.

\`\`\`prisma
model Payment {
  id               String        @id @default(cuid())
  userId           String
  conferenceId     String?
  orderId          String        @unique
  amount           Float
  currency         String        @default("USD")
  status           PaymentStatus @default(PENDING)
  paymentMethod    String?
  transactionId    String?
  
  // Items purchased
  items            Json          // Array of {type, name, price}
  
  // Multi-currency support
  currencyUsed     String?       // "INR" or "USD"
  exchangeRateUsed Float?        // Rate at payment time
  amountInINR      Float?        // Converted amount for reporting
  
  // Tax handling
  taxAmount        Float?
  taxRate          Float?
  taxType          String?       // "GST", "VAT", null
  billingCountry   String?
  
  // Gateway tracking
  gatewayId        String?
  attemptedGateways Json?        // Failover tracking
  gatewayResponse  Json?
  
  paidAt           DateTime?
}

enum PaymentStatus {
  UNPAID
  PENDING
  PAID
  REFUNDED
  EXEMPTED
}
\`\`\`

#### **PaymentAttempt**
Individual payment gateway attempts for failover tracking.

\`\`\`prisma
model PaymentAttempt {
  id              String   @id @default(cuid())
  paymentId       String
  gatewayId       String
  gatewayName     String   // "razorpay", "stripe", "ccavenue"
  attemptNumber   Int      // 1, 2, 3, etc
  amount          Float
  currency        String
  status          String   // "success", "failed", "pending"
  failureReason   String?
  gatewayResponse Json?
  attemptedAt     DateTime @default(now())
}
\`\`\`

#### **PaymentGatewayConfig**
Payment gateway configuration with priority-based failover.

\`\`\`prisma
model PaymentGatewayConfig {
  id                  String   @id @default(cuid())
  name                String   @unique // "razorpay", "stripe", "ccavenue"
  displayName         String   // "Razorpay", "Stripe"
  supportedCurrencies String[] // ["INR"], ["USD"], or both
  isEnabled           Boolean  @default(false)
  priority            Int      @default(0) // Lower = higher priority
  isTestMode          Boolean  @default(true)
  
  // Credentials (encrypt in production)
  merchantId        String?
  apiKey            String?
  apiSecret         String?
  webhookSecret     String?
  additionalConfig  Json?
  
  // Testing
  lastTestedAt      DateTime?
  lastTestStatus    String?  // "success", "failed"
}
\`\`\`

#### **CurrencyConfig**
Currency display and formatting configuration.

\`\`\`prisma
model CurrencyConfig {
  id                  String   @id @default(cuid())
  code                String   @unique // "INR", "USD"
  name                String   // "Indian Rupee"
  symbol              String   // "₹", "$"
  symbolPosition      String   @default("before")
  decimalPlaces       Int      @default(2)
  decimalSeparator    String   @default(".")
  thousandsSeparator  String   @default(",")
  isBaseCurrency      Boolean  @default(false) // INR for reporting
  isActive            Boolean  @default(true)
}
\`\`\`

#### **ExchangeRate**
Historical exchange rates for currency conversion.

\`\`\`prisma
model ExchangeRate {
  id           String   @id @default(cuid())
  fromCurrency String   // "USD"
  toCurrency   String   // "INR"
  rate         Float    // 83.00
  source       String   // "manual", "api"
  apiProvider  String?  // "exchangerate-api", "fixer"
  updatedBy    String?  // Admin user email
  notes        String?  @db.Text
  createdAt    DateTime @default(now())
}
\`\`\`

#### **ExchangeRateConfig**
Exchange rate management configuration.

\`\`\`prisma
model ExchangeRateConfig {
  id                    String   @id @default(cuid())
  managementMode        String   @default("manual") // "manual" or "api"
  
  // API settings
  apiProvider           String?
  apiKey                String?
  updateFrequency       String?  // "hourly", "daily", "weekly"
  updateTime            String?  // "10:00"
  markupPercentage      Float?   // 2.0 = 2% markup
  changeThreshold       Float?   // 0.5 = update if change > 0.5%
  requireApproval       Boolean  @default(true)
  
  // Pending approval
  pendingRate           Float?
  pendingRateSource     String?
  pendingRateFetchedAt  DateTime?
  
  lastApiSyncAt         DateTime?
  lastApiSyncStatus     String?
}
\`\`\`

#### **ConferencePricing**
Conference registration pricing tiers.

\`\`\`prisma
model ConferencePricing {
  id               String   @id @default(cuid())
  conferenceId     String
  registrationType String   // "early_bird", "regular", "student", "virtual"
  displayName      String   // "Early Bird Registration"
  priceINR         Float
  priceUSD         Float
  deadline         DateTime?
  availableSlots   Int?
  slotsUsed        Int      @default(0)
  isActive         Boolean  @default(true)
  sortOrder        Int      @default(0)
  
  @@unique([conferenceId, registrationType])
}
\`\`\`

#### **ServicePricing**
Additional service pricing (plagiarism checks, fast-track review).

\`\`\`prisma
model ServicePricing {
  id           String   @id @default(cuid())
  serviceKey   String   @unique // "plagiarism_check", "fast_track_review"
  serviceName  String   // "Plagiarism Check"
  description  String?  @db.Text
  priceINR     Float
  priceUSD     Float
  conferenceId String?  // null = applies to all conferences
  isActive     Boolean  @default(true)
}
\`\`\`

#### **TaxConfig**
Tax configuration per country (GST, VAT, etc).

\`\`\`prisma
model TaxConfig {
  id                      String   @id @default(cuid())
  country                 String   @unique // "IN", "US"
  taxName                 String   // "GST", "VAT"
  taxRate                 Float    // 18.00 for India GST
  isInclusive             Boolean  @default(false)
  isEnabled               Boolean  @default(false)
  
  // India GST specific
  gstin                   String?
  hsnCode                 String?  // HSN/SAC code
  stateOfSupply           String?
  
  // Organization details for invoices
  organizationName        String?
  organizationAddress     String?  @db.Text
  panNumber               String?
  
  // Exemptions
  studentExemption        Boolean  @default(false)
  eduInstitutionExemption Boolean  @default(false)
}
\`\`\`

---

### 6. CONFERENCE SESSIONS & SCHEDULING

#### **ConferenceSession**
Conference sessions for paper presentations.

\`\`\`prisma
model ConferenceSession {
  id           String    @id @default(cuid())
  conferenceId String
  name         String
  description  String?   @db.Text
  room         String?
  date         DateTime?
  startTime    DateTime?
  endTime      DateTime?
  chairName    String?
}
\`\`\`

#### **SessionSlot**
Individual paper presentation slots within sessions.

\`\`\`prisma
model SessionSlot {
  id           String    @id @default(cuid())
  sessionId    String
  submissionId String    @unique
  startTime    DateTime?
  endTime      DateTime?
  sortOrder    Int       @default(0)
  isPresented  Boolean   @default(false)
  presentedAt  DateTime?
}
\`\`\`

---

### 7. CERTIFICATES

#### **Certificate**
Generated certificates with verification codes.

\`\`\`prisma
model Certificate {
  id               String          @id @default(cuid())
  userId           String
  type             CertificateType
  title            String
  recipientName    String
  conferenceName   String?
  paperTitle       String?
  issueDate        DateTime        @default(now())
  certificateUrl   String?
  verificationCode String          @unique
  qrCodeUrl        String?
  downloadCount    Int             @default(0)
  lastDownloadedAt DateTime?
}

enum CertificateType {
  PARTICIPATION
  PRESENTATION
  BEST_PAPER
  REVIEWER
}
\`\`\`

---

### 8. NOTIFICATIONS & COMMUNICATION

#### **Notification**
In-app notifications for users.

\`\`\`prisma
model Notification {
  id        String           @id @default(cuid())
  userId    String
  type      NotificationType
  title     String
  message   String           @db.Text
  link      String?
  isRead    Boolean          @default(false)
  readAt    DateTime?
  createdAt DateTime         @default(now())
  
  @@index([userId, isRead])
}

enum NotificationType {
  SUBMISSION
  REVIEW
  PAYMENT
  CERTIFICATE
  DEADLINE
  SYSTEM
}
\`\`\`

#### **EmailTemplate**
Email templates with variable substitution.

\`\`\`prisma
model EmailTemplate {
  id        String   @id @default(cuid())
  name      String   @unique
  subject   String
  body      String   @db.Text
  variables String[] // Available template variables
  isActive  Boolean  @default(true)
}
\`\`\`

---

### 9. PLAGIARISM CHECKING

#### **PlagiarismReport**
Plagiarism check results from various providers.

\`\`\`prisma
model PlagiarismReport {
  id           String   @id @default(cuid())
  submissionId String
  provider     String   // "manual", "turnitin"
  score        Float
  reportUrl    String?
  reportData   Json?
  checkedBy    String?
  createdAt    DateTime @default(now())
}
\`\`\`

---

### 10. SYSTEM & AUDIT

#### **ConferenceTicket**
Conference attendance tickets with QR codes.

\`\`\`prisma
model ConferenceTicket {
  id           String   @id @default(cuid())
  userId       String
  conferenceId String
  ticketType   String
  qrCode       String   @unique
  isScanned    Boolean  @default(false)
  scannedAt    DateTime?
  createdAt    DateTime @default(now())
}
\`\`\`

#### **SystemSetting**
Key-value store for system-wide settings.

\`\`\`prisma
model SystemSetting {
  id        String   @id @default(cuid())
  key       String   @unique
  value     Json
  updatedAt DateTime @updatedAt
}
\`\`\`

#### **AuditLog**
Comprehensive audit trail for compliance.

\`\`\`prisma
model AuditLog {
  id         String   @id @default(cuid())
  userId     String?
  action     String
  entityType String
  entityId   String?
  oldData    Json?
  newData    Json?
  ipAddress  String?
  userAgent  String?
  createdAt  DateTime @default(now())
  
  @@index([userId])
  @@index([entityType, entityId])
}
\`\`\`

---

## Database Indexes

Key indexes for performance optimization:

\`\`\`sql
-- User lookup
CREATE INDEX idx_user_email ON "User"(email);

-- Submission queries
CREATE INDEX idx_submission_conference ON "Submission"(conferenceId);
CREATE INDEX idx_submission_author ON "Submission"(authorId);
CREATE INDEX idx_submission_status ON "Submission"(status);
CREATE INDEX idx_submission_created_sequence ON "Submission"(createdAt, dailySequenceNumber);

-- Review queries
CREATE INDEX idx_review_submission ON "Review"(submissionId);
CREATE INDEX idx_review_reviewer ON "Review"(reviewerId);

-- Payment queries
CREATE INDEX idx_payment_user ON "Payment"(userId);
CREATE INDEX idx_payment_order ON "Payment"(orderId);
CREATE INDEX idx_payment_currency_date ON "Payment"(currencyUsed, paidAt);
CREATE INDEX idx_payment_status_created ON "Payment"(status, createdAt);

-- Notification queries
CREATE INDEX idx_notification_user_read ON "Notification"(userId, isRead);

-- Audit log queries
CREATE INDEX idx_audit_user ON "AuditLog"(userId);
CREATE INDEX idx_audit_entity ON "AuditLog"(entityType, entityId);
\`\`\`

---

## Environment Variables Required

\`\`\`bash
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/iferp_conference?schema=public"

# Optional: Connection pooling
DATABASE_POOL_MIN=2
DATABASE_POOL_MAX=10
DATABASE_POOL_TIMEOUT=60000
\`\`\`

---

## Database Constraints & Business Rules

1. **Submission ID Generation**: Daily sequence numbers reset at midnight UTC
2. **Payment Currency**: Must match gateway's supported currencies
3. **Review Assignment**: Max assignments per reviewer enforced
4. **Email Uniqueness**: User emails must be unique across the system
5. **Session Slots**: One submission can only be in one session slot
6. **Reviewer Invitations**: Tokens are unique and expire after 7 days
7. **Certificate Verification**: Verification codes are unique and permanent
8. **Conference Pricing**: Only one active pricing tier per registration type
9. **Tax Configuration**: Only one tax config per country

---

## Migrations

\`\`\`bash
# Generate migration
npx prisma migrate dev --name migration_name

# Apply migrations in production
npx prisma migrate deploy

# Reset database (development only)
npx prisma migrate reset

# Generate Prisma Client
npx prisma generate
\`\`\`

---

## Database Backup Strategy

Recommended backup approach:

1. **Daily automated backups** at 2 AM UTC
2. **Retain backups** for 30 days
3. **Point-in-time recovery** enabled
4. **Test restore procedures** monthly
5. **Export audit logs** to separate storage quarterly

---

## Performance Considerations

1. **Connection Pooling**: Use PgBouncer for connection management
2. **Query Optimization**: All foreign keys have indexes
3. **Partitioning**: Consider partitioning `AuditLog` by date for large deployments
4. **Archiving**: Archive old submissions (>2 years) to separate schema
5. **Caching**: Use Redis for frequently accessed data (conference lists, pricing)

---

## Security Best Practices

1. **Passwords**: Use bcrypt with cost factor 12
2. **Sensitive Data**: Encrypt payment gateway credentials
3. **PII Protection**: Mask email addresses in audit logs
4. **Access Control**: Use row-level security for multi-tenant scenarios
5. **Data Retention**: Comply with GDPR/data protection regulations
