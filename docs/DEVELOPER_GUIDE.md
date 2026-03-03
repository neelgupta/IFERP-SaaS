# Multi-Tenant Developer Guide

## Architecture Overview

### Tenant Resolution Flow
\`\`\`
Request → Middleware → Extract Domain → Query Organization → Inject Tenant Context → Route Handler
\`\`\`

### Key Concepts

#### 1. Organization (Tenant)
Each customer organization has:
- Unique subdomain (e.g., `acme.yourplatform.com`)
- Optional custom domain (e.g., `conferences.acme.com`)
- Subscription plan and limits
- Isolated data and branding

#### 2. Data Isolation
Every model includes `organizationId`:
\`\`\`prisma
model Submission {
  id             String   @id @default(cuid())
  organizationId String
  organization   Organization @relation(fields: [organizationId], references: [id])
  // ... other fields
  
  @@index([organizationId])
}
\`\`\`

#### 3. Tenant Context
Available in all API routes:
\`\`\`typescript
import { getTenantFromRequest } from '@/lib/tenant-context'

export async function GET(request: Request) {
  const tenant = await getTenantFromRequest(request)
  // tenant.id is the organizationId
}
\`\`\`

## Development Patterns

### API Route Structure
\`\`\`typescript
import { getSessionAndTenant } from '@/lib/auth'
import { checkLimit } from '@/lib/subscription-limits'
import { prisma } from '@/lib/db'

export async function POST(request: Request) {
  // 1. Get session and tenant context
  const { session, tenant } = await getSessionAndTenant(request)
  
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }
  
  // 2. Check subscription limits (if creating resources)
  const canCreate = await checkLimit(tenant.id, 'conferences')
  if (!canCreate) {
    return Response.json(
      { error: 'Conference limit reached. Please upgrade your plan.' },
      { status: 403 }
    )
  }
  
  // 3. Parse and validate request
  const body = await request.json()
  
  // 4. Query with organizationId filter
  const conference = await prisma.conference.create({
    data: {
      ...body,
      organizationId: tenant.id, // CRITICAL: Always include
      createdById: session.userId,
    },
  })
  
  // 5. Return response
  return Response.json({ conference })
}
\`\`\`

### Query Patterns

#### ✅ CORRECT: Always filter by organizationId
\`\`\`typescript
// Single record
const user = await prisma.user.findUnique({
  where: {
    organizationId_email: {
      organizationId: tenant.id,
      email: 'user@example.com',
    },
  },
})

// Multiple records
const submissions = await prisma.submission.findMany({
  where: {
    organizationId: tenant.id,
    status: 'SUBMITTED',
  },
})

// With relations
const conference = await prisma.conference.findUnique({
  where: {
    id: conferenceId,
    organizationId: tenant.id, // Validates ownership
  },
  include: {
    submissions: {
      where: { organizationId: tenant.id }, // Filter relations too
    },
  },
})
\`\`\`

#### ❌ INCORRECT: Missing organizationId
\`\`\`typescript
// DANGER: Returns all users across all orgs!
const users = await prisma.user.findMany()

// DANGER: No ownership validation
const conference = await prisma.conference.findUnique({
  where: { id: conferenceId },
})
\`\`\`

### Component Patterns

#### Using Tenant Branding
\`\`\`typescript
'use client'

import { useTenant } from '@/components/providers/tenant-theme-provider'

export function BrandedHeader() {
  const tenant = useTenant()
  
  return (
    <header style={{ backgroundColor: tenant.primaryColor }}>
      <h1>{tenant.brandName}</h1>
      {tenant.logoUrl && (
        <img src={tenant.logoUrl || "/placeholder.svg"} alt={`${tenant.brandName} logo`} />
      )}
    </header>
  )
}
\`\`\`

#### Logo Component
\`\`\`typescript
import { Logo } from '@/components/ui/logo'

// Automatically uses tenant branding from context
<Logo size="lg" />

// Or pass tenant explicitly
<Logo size="sm" tenant={customTenant} />
\`\`\`

### Email Templates
\`\`\`typescript
import { generateEmail } from '@/lib/email-templates'

const html = generateEmail('submission-received', {
  userName: 'John Doe',
  submissionId: 'SUB-001',
  conferenceTitle: 'ICAI 2025',
}, tenant) // Pass tenant for branding

await sendEmail({
  to: user.email,
  subject: `Submission Received - ${tenant.brandName}`,
  html,
})
\`\`\`

## Testing

### Unit Tests
\`\`\`typescript
describe('Submission API', () => {
  it('should isolate data by organization', async () => {
    const org1 = await createTestOrg()
    const org2 = await createTestOrg()
    
    const sub1 = await createSubmission({ organizationId: org1.id })
    const sub2 = await createSubmission({ organizationId: org2.id })
    
    // Org1 should only see their submission
    const result = await prisma.submission.findMany({
      where: { organizationId: org1.id },
    })
    
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe(sub1.id)
  })
})
\`\`\`

### Integration Tests
\`\`\`typescript
describe('Multi-tenant isolation', () => {
  it('should prevent cross-tenant data access', async () => {
    const { token: token1, org: org1 } = await signupOrg()
    const { token: token2, org: org2 } = await signupOrg()
    
    const sub = await createSubmission(token1, org1.id)
    
    // Try to access org1's submission from org2
    const response = await fetch(`/api/submissions/${sub.id}`, {
      headers: { Authorization: `Bearer ${token2}` },
    })
    
    expect(response.status).toBe(404)
  })
})
\`\`\`

## Common Pitfalls

### 1. Forgetting organizationId Filter
\`\`\`typescript
// ❌ BAD: Returns all organizations' data
const count = await prisma.submission.count()

// ✅ GOOD: Scoped to current organization
const count = await prisma.submission.count({
  where: { organizationId: tenant.id },
})
\`\`\`

### 2. Not Validating Resource Ownership
\`\`\`typescript
// ❌ BAD: Anyone can update any conference
const conference = await prisma.conference.update({
  where: { id: conferenceId },
  data: updates,
})

// ✅ GOOD: Validate ownership first
const conference = await prisma.conference.findUnique({
  where: {
    id: conferenceId,
    organizationId: tenant.id, // Ensures it belongs to tenant
  },
})

if (!conference) {
  return Response.json({ error: 'Not found' }, { status: 404 })
}

// Now safe to update
const updated = await prisma.conference.update({
  where: { id: conferenceId },
  data: updates,
})
\`\`\`

### 3. Hardcoded Branding
\`\`\`typescript
// ❌ BAD: Hardcoded organization name
<h1>Welcome to IFERP</h1>

// ✅ GOOD: Use tenant context
<h1>Welcome to {tenant.brandName}</h1>
\`\`\`

### 4. Missing Limit Checks
\`\`\`typescript
// ❌ BAD: No limit enforcement
const user = await prisma.user.create({ data: userData })

// ✅ GOOD: Check limits first
const canCreate = await checkLimit(tenant.id, 'users')
if (!canCreate) {
  throw new Error('User limit reached')
}
const user = await prisma.user.create({ data: userData })
\`\`\`

## Debugging

### Enable Debug Logs
\`\`\`typescript
// In API route
console.log('[v0] Tenant context:', tenant)
console.log('[v0] Query:', { organizationId: tenant.id, ...filters })
\`\`\`

### Check Middleware
\`\`\`typescript
// middleware.ts
console.log('[v0] Request domain:', domain)
console.log('[v0] Resolved tenant:', organization?.name)
\`\`\`

### Verify Data Isolation
\`\`\`typescript
// Run security test
npm run script scripts/test-security.ts
\`\`\`

## Best Practices

1. **Always include organizationId** in where clauses
2. **Validate resource ownership** before operations
3. **Use tenant context** for branding
4. **Check subscription limits** before creation
5. **Test cross-tenant isolation** regularly
6. **Index organizationId** on all tables
7. **Never hardcode** organization names or logos
8. **Use composite unique keys** for email (organizationId + email)
9. **Filter relations** by organizationId too
10. **Log tenant context** for debugging

## Useful Scripts

\`\`\`bash
# Create new organization
npm run script scripts/provision-tenant.ts

# Test security
npm run script scripts/test-security.ts

# Migrate existing data
npm run script scripts/migrate-to-multi-tenant.ts

# Seed test data
npm run script scripts/seed-database.ts
\`\`\`

## Resources

- API Documentation: `/docs/API_DOCUMENTATION.md`
- Security Testing: `/docs/SECURITY_TESTING.md`
- Deployment Guide: `/docs/DEPLOYMENT_GUIDE.md`
