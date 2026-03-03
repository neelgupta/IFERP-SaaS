# IFERP Platform - Developer Documentation

## Overview

This documentation provides developers with the technical details needed to understand, extend, and maintain the IFERP Conference Management and Campus Partner platform.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Database Schema](#database-schema)
5. [API Reference](#api-reference)
6. [Authentication & Authorization](#authentication--authorization)
7. [Multi-Tenancy](#multi-tenancy)
8. [Module System](#module-system)
9. [Extending the Platform](#extending-the-platform)
10. [Testing](#testing)
11. [Contributing](#contributing)

---

## Architecture Overview

\`\`\`
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │   Next.js   │  │   React     │  │   Tailwind CSS      │  │
│  │   App Router│  │   Components│  │   + shadcn/ui       │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      Application Layer                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │   API       │  │   Server    │  │   Middleware        │  │
│  │   Routes    │  │   Actions   │  │   (Auth, Tenant)    │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                        Data Layer                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │   Prisma    │  │   PostgreSQL│  │   Redis (optional)  │  │
│  │   ORM       │  │   Database  │  │   Cache             │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
\`\`\`

### Key Architectural Principles

1. **Multi-Tenant Architecture**: All data is isolated by `organizationId`
2. **Module-Based Design**: Functionality is organized into independent modules
3. **Role-Based Access Control**: Fine-grained permissions per module and role
4. **API-First Design**: All functionality exposed via REST API
5. **Server-Side Rendering**: SEO-optimized pages with Next.js App Router

---

## Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Frontend** | Next.js 14+ | React framework with App Router |
| **UI Components** | shadcn/ui | Accessible component library |
| **Styling** | Tailwind CSS v4 | Utility-first CSS |
| **Database** | PostgreSQL 15+ | Primary data store |
| **ORM** | Prisma 5+ | Type-safe database access |
| **Authentication** | Custom + Cookies | Session-based auth |
| **File Storage** | Vercel Blob / S3 | File uploads |
| **Payments** | Stripe / Razorpay | Payment processing |

---

## Project Structure

\`\`\`
iferp-platform/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Authentication pages
│   │   ├── login/
│   │   ├── signup/
│   │   └── reviewer/invite/
│   ├── (dashboard)/              # Protected dashboard pages
│   │   ├── admin/                # Conference admin
│   │   ├── author/               # Author portal
│   │   ├── reviewer/             # Reviewer portal
│   │   ├── editorial/            # Editorial team
│   │   ├── event-manager/        # Event management
│   │   ├── campus-partner/       # Campus partner admin
│   │   ├── faculty/              # Faculty portal
│   │   └── student/              # Student portal
│   ├── (platform)/               # Super admin pages
│   │   └── super-admin/
│   ├── (public)/                 # Public pages
│   ├── api/                      # API routes
│   │   ├── auth/
│   │   ├── admin/
│   │   ├── submissions/
│   │   ├── reviewer/
│   │   ├── campus-partner/
│   │   └── payments/
│   ├── layout.tsx
│   └── globals.css
├── components/                   # React components
│   ├── ui/                       # Base UI components
│   ├── auth/                     # Auth components
│   ├── dashboard/                # Dashboard components
│   ├── submissions/              # Submission components
│   └── modules/                  # Module-specific
├── lib/                          # Utilities and helpers
│   ├── db.ts                     # Prisma client
│   ├── auth.ts                   # Auth utilities
│   ├── tenant.ts                 # Multi-tenant helpers
│   ├── api-helpers.ts            # API utilities
│   └── utils.ts                  # General utilities
├── prisma/                       # Database
│   ├── schema.prisma             # Database schema
│   ├── migrations/               # Migration history
│   └── seed.ts                   # Seed data
├── scripts/                      # CLI scripts
│   ├── create-admin.ts
│   ├── seed-demo-data.ts
│   └── migrate-data.ts
├── public/                       # Static assets
├── docs/                         # Documentation
├── .env.example                  # Environment template
├── docker-compose.yml            # Docker setup
├── package.json
└── tsconfig.json
\`\`\`

---

## Database Schema

### Core Entities

#### Organization (Multi-Tenant Root)

\`\`\`prisma
model Organization {
  id                String   @id @default(cuid())
  name              String
  slug              String   @unique
  subdomain         String   @unique
  primaryDomain     String?  @unique
  
  // Branding
  brandName         String
  logoUrl           String?
  primaryColor      String   @default("#3B82F6")
  
  // Subscription
  plan              SubscriptionPlan @default(BASIC)
  status            OrgStatus        @default(TRIAL)
  
  // Limits
  maxConferences    Int       @default(5)
  maxUsers          Int       @default(100)
  maxSubmissions    Int       @default(500)
  
  // Module subscriptions
  subscribedModules String[]  @default([])
}
\`\`\`

#### User

\`\`\`prisma
model User {
  id                String    @id @default(cuid())
  organizationId    String
  email             String
  passwordHash      String?
  firstName         String?
  lastName          String?
  role              UserRole  @default(AUTHOR)
  
  // Profile extensions
  reviewerProfile   ReviewerProfile?
  authorProfile     AuthorProfile?
  facultyProfile    FacultyProfile?
  studentProfile    StudentProfile?
  
  @@unique([organizationId, email])
}
\`\`\`

### Entity Relationships

\`\`\`
Organization (1) ─────────────── (*) User
     │                               │
     │                               ├── ReviewerProfile (0..1)
     │                               ├── AuthorProfile (0..1)
     │                               ├── FacultyProfile (0..1)
     │                               └── StudentProfile (0..1)
     │
     ├──────────────────────── (*) Conference
     │                               │
     │                               ├── (*) Track
     │                               ├── (*) Submission
     │                               ├── (*) ConferenceSession
     │                               └── (*) ConferencePricing
     │
     ├──────────────────────── (*) CampusPartner
     │                               │
     │                               ├── (*) FacultyProfile
     │                               ├── (*) StudentProfile
     │                               └── (*) ConferenceRegistration
     │
     └──────────────────────── (*) Payment
\`\`\`

### Key Indexes

\`\`\`sql
-- Multi-tenant isolation
CREATE INDEX idx_user_org ON "User"(organizationId);
CREATE INDEX idx_submission_org ON "Submission"(organizationId);
CREATE INDEX idx_conference_org ON "Conference"(organizationId);

-- Query performance
CREATE INDEX idx_submission_status ON "Submission"(status);
CREATE INDEX idx_review_reviewer ON "Review"(reviewerId);
CREATE INDEX idx_notification_user ON "Notification"(userId, isRead);
\`\`\`

---

## API Reference

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | User login |
| POST | `/api/auth/signup` | User registration |
| POST | `/api/auth/logout` | User logout |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/send-otp` | Send OTP code |
| POST | `/api/auth/verify-otp` | Verify OTP |
| POST | `/api/auth/reset-password` | Reset password |
| POST | `/api/auth/demo-login` | Demo mode login |

### Submission Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/submissions` | List user submissions |
| POST | `/api/submissions` | Create submission |
| GET | `/api/submissions/[id]` | Get submission details |
| PATCH | `/api/submissions/[id]` | Update submission |
| POST | `/api/submissions/upload` | Upload files |
| POST | `/api/submissions/draft` | Save draft |

### Admin Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/dashboard` | Dashboard stats |
| GET | `/api/admin/submissions` | All submissions |
| PATCH | `/api/admin/submissions/[id]/status` | Update status |
| POST | `/api/admin/submissions/[id]/reviewers` | Assign reviewers |
| GET | `/api/admin/reviewers` | List reviewers |
| POST | `/api/admin/reviewers/invite` | Invite reviewer |
| GET | `/api/admin/conferences` | List conferences |
| POST | `/api/admin/conferences` | Create conference |

### Reviewer Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reviewer/dashboard` | Reviewer dashboard |
| GET | `/api/reviewer/assignments` | List assignments |
| GET | `/api/reviewer/assignments/[id]` | Assignment details |
| PATCH | `/api/reviewer/assignments/[id]` | Submit review |
| POST | `/api/reviewer/assignments/[id]/decline` | Decline assignment |

### Campus Partner Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/campus-partner/stats` | Partner statistics |
| GET | `/api/campus-partner/faculty` | Faculty list |
| GET | `/api/campus-partner/students` | Student list |
| POST | `/api/campus-partner/invitations/send` | Send invitations |
| GET | `/api/campus-partner/conferences/discover` | Available conferences |
| GET | `/api/campus-partner/benefits/usage` | Benefit usage |

### Request/Response Format

**Request Headers:**
\`\`\`
Content-Type: application/json
Cookie: session_token=xxx
X-Tenant-ID: org_xxx (set by middleware)
\`\`\`

**Success Response:**
\`\`\`json
{
  "data": { ... },
  "message": "Success"
}
\`\`\`

**Error Response:**
\`\`\`json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": { ... }
}
\`\`\`

---

## Authentication & Authorization

### Session Management

\`\`\`typescript
// lib/auth.ts
export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get("session_token")?.value
  
  if (!sessionToken) return null
  
  // Verify and return session
  const session = await verifySession(sessionToken)
  return session
}

export async function requireAuth(): Promise<SessionUser> {
  const session = await getSession()
  if (!session) {
    redirect("/login")
  }
  return session
}
\`\`\`

### Role-Based Access Control

\`\`\`typescript
// lib/rbac.ts
export const ROLE_PERMISSIONS = {
  ADMIN: ["*"],
  EDITORIAL: ["submissions.read", "submissions.review", "submissions.decide"],
  EVENT_MANAGER: ["conferences.manage", "sessions.manage", "qr.scan"],
  REVIEWER: ["assignments.read", "assignments.submit"],
  AUTHOR: ["submissions.create", "submissions.read.own"]
}

export function hasPermission(role: UserRole, permission: string): boolean {
  const permissions = ROLE_PERMISSIONS[role]
  return permissions.includes("*") || permissions.includes(permission)
}
\`\`\`

### Middleware Authentication

\`\`\`typescript
// middleware.ts
export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  
  // Resolve tenant from subdomain
  const tenant = await resolveTenant(request)
  
  // Check authentication for protected routes
  if (isProtectedRoute(pathname)) {
    const session = await getSessionFromRequest(request)
    if (!session) {
      return NextResponse.redirect(new URL("/login", request.url))
    }
  }
  
  // Set tenant context header
  const response = NextResponse.next()
  response.headers.set("x-tenant-id", tenant.id)
  return response
}
\`\`\`

---

## Multi-Tenancy

### Tenant Resolution

\`\`\`typescript
// lib/tenant.ts
export async function getTenantContext(): Promise<TenantContext | null> {
  const headersList = await headers()
  const tenantId = headersList.get("x-tenant-id")
  
  if (!tenantId) return null
  
  // Cache tenant data
  const tenant = await getCachedTenant(tenantId)
  return tenant
}

export async function resolveTenantFromHost(host: string): Promise<Organization> {
  // Check custom domain first
  let org = await prisma.organization.findUnique({
    where: { primaryDomain: host }
  })
  
  if (!org) {
    // Check subdomain
    const subdomain = host.split(".")[0]
    org = await prisma.organization.findUnique({
      where: { subdomain }
    })
  }
  
  if (!org) throw new Error("Tenant not found")
  return org
}
\`\`\`

### Data Isolation

All database queries MUST include `organizationId`:

\`\`\`typescript
// CORRECT
const submissions = await prisma.submission.findMany({
  where: {
    organizationId: tenant.id,
    status: "SUBMITTED"
  }
})

// WRONG - Security vulnerability!
const submissions = await prisma.submission.findMany({
  where: { status: "SUBMITTED" }
})
\`\`\`

### Tenant-Aware API Helper

\`\`\`typescript
// lib/api-helpers.ts
export async function getRequestContext(request?: Request) {
  const session = await getSession()
  const tenant = await getTenantContext()
  
  if (!session) throw new Error("Unauthorized")
  if (!tenant) throw new Error("Tenant context not found")
  
  return { session, tenant }
}
\`\`\`

---

## Module System

### Available Modules

| Module ID | Name | Features |
|-----------|------|----------|
| `module-cms` | Conference Management | Submissions, Reviews, Sessions |
| `module-campus-partner` | Campus Partner | Faculty, Students, Benefits |
| `module-journals` | Journal Management | (Planned) |
| `module-events` | Event Management | (Planned) |

### Module Configuration

\`\`\`typescript
// lib/modules/config.ts
export const MODULES = {
  "module-cms": {
    id: "module-cms",
    name: "Conference Management",
    description: "Complete conference management system",
    icon: "calendar",
    basePath: "/admin",
    roles: ["ADMIN", "EDITORIAL", "EVENT_MANAGER", "REVIEWER", "AUTHOR"],
    features: ["submissions", "reviews", "sessions", "certificates"]
  },
  "module-campus-partner": {
    id: "module-campus-partner",
    name: "Campus Partner",
    description: "Educational institution partnership",
    icon: "building",
    basePath: "/campus-partner",
    roles: ["CAMPUS_PARTNER_ADMIN", "FACULTY", "STUDENT"],
    features: ["faculty", "students", "benefits", "publications"]
  }
}
\`\`\`

### Module Navigation

\`\`\`typescript
// lib/modules/navigation.ts
export function getModuleNavigation(moduleId: string, role: string) {
  const module = MODULES[moduleId]
  const navigation = MODULE_NAVIGATION[moduleId]
  
  // Filter by role permissions
  return navigation.filter(item => 
    item.roles.includes(role) || item.roles.includes("*")
  )
}
\`\`\`

---

## Extending the Platform

### Adding a New API Route

\`\`\`typescript
// app/api/custom/route.ts
import { NextResponse } from "next/server"
import { getRequestContext } from "@/lib/api-helpers"
import { prisma } from "@/lib/db"

export async function GET() {
  try {
    const { session, tenant } = await getRequestContext()
    
    // Always filter by organizationId
    const data = await prisma.customModel.findMany({
      where: { organizationId: tenant.id }
    })
    
    return NextResponse.json({ data })
  } catch (error) {
    return NextResponse.json(
      { error: error.message },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    )
  }
}
\`\`\`

### Adding a New Database Model

1. Update `prisma/schema.prisma`:

\`\`\`prisma
model CustomEntity {
  id              String   @id @default(cuid())
  organizationId  String
  organization    Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  
  name            String
  // ... other fields
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  @@index([organizationId])
}
\`\`\`

2. Run migration:

\`\`\`bash
npx prisma migrate dev --name add_custom_entity
npx prisma generate
\`\`\`

### Adding a New Dashboard Page

\`\`\`typescript
// app/(dashboard)/custom/page.tsx
import { requireAuth } from "@/lib/auth"
import { getTenantContext } from "@/lib/tenant"
import { CustomComponent } from "@/components/custom/custom-component"

export default async function CustomPage() {
  const session = await requireAuth()
  const tenant = await getTenantContext()
  
  // Server-side data fetching
  const data = await fetchCustomData(tenant.id)
  
  return (
    <div className="container py-6">
      <h1 className="text-2xl font-bold">Custom Page</h1>
      <CustomComponent data={data} />
    </div>
  )
}
\`\`\`

---

## Testing

### Unit Tests

\`\`\`bash
# Run all tests
npm test

# Run specific test file
npm test -- --testPathPattern=auth

# Run with coverage
npm test -- --coverage
\`\`\`

### Integration Tests

\`\`\`bash
# Start test database
docker-compose -f docker-compose.test.yml up -d

# Run integration tests
npm run test:integration
\`\`\`

### E2E Tests

\`\`\`bash
# Install Playwright
npx playwright install

# Run E2E tests
npm run test:e2e
\`\`\`

---

## Contributing

### Development Workflow

1. Fork the repository
2. Create feature branch: `git checkout -b feature/my-feature`
3. Make changes
4. Run tests: `npm test`
5. Run linting: `npm run lint`
6. Commit: `git commit -m "feat: add my feature"`
7. Push: `git push origin feature/my-feature`
8. Open Pull Request

### Commit Convention

\`\`\`
feat: add new feature
fix: bug fix
docs: documentation changes
style: formatting changes
refactor: code refactoring
test: add tests
chore: maintenance tasks
\`\`\`

### Code Style

- Use TypeScript for all new code
- Follow ESLint configuration
- Use Prettier for formatting
- Write meaningful comments
- Add JSDoc for public functions

---

## Support

- **Documentation**: https://docs.your-domain.com
- **GitHub Issues**: https://github.com/your-org/iferp-platform/issues
- **Email**: developers@your-domain.com
