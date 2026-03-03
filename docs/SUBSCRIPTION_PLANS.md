# Subscription Plans & Resource Limits

## Plan Tiers

### BASIC (Starter)
**Target:** Small academic groups, student organizations

**Limits:**
- Conferences: 5
- Users: 100
- Submissions: 500
- Storage: 10 GB

**Features:**
- Submissions ✓
- Reviews ✓
- Payments ✓
- Plagiarism ✗
- Certificates ✗
- Sessions ✗
- Analytics (Basic) ✓
- API Access ✗

**Price:** $29/month or $290/year

---

### PRO (Professional)
**Target:** Medium-sized organizations, multiple conferences

**Limits:**
- Conferences: 25
- Users: 500
- Submissions: 5,000
- Storage: 50 GB

**Features:**
- Submissions ✓
- Reviews ✓
- Payments ✓
- Plagiarism ✓
- Certificates ✓
- Sessions ✓
- Analytics (Advanced) ✓
- API Access ✓

**Price:** $99/month or $990/year

---

### ENTERPRISE (Unlimited)
**Target:** Large institutions, conference series

**Limits:**
- Conferences: Unlimited
- Users: Unlimited
- Submissions: Unlimited
- Storage: Unlimited

**Features:**
- All PRO features ✓
- Custom branding ✓
- Custom domain ✓
- Priority support ✓
- Dedicated account manager ✓
- SLA guarantees ✓
- Custom integrations ✓
- White-label options ✓

**Price:** Custom (starting at $499/month)

---

## Feature Flags

Each organization has an `enabledFeatures` array:

\`\`\`typescript
enabledFeatures: [
  "submissions",      // Paper submission system
  "reviews",          // Peer review system
  "payments",         // Payment processing
  "plagiarism",       // Plagiarism detection (PRO+)
  "certificates",     // Certificate generation (PRO+)
  "sessions",         // Session scheduling (PRO+)
  "analytics",        // Analytics dashboard
  "api_access"        // REST API access (PRO+)
]
\`\`\`

### Checking Features in Code

\`\`\`typescript
import { hasFeature } from "@/lib/tenant-context"

// In API route or Server Component
if (await hasFeature("plagiarism")) {
  // Run plagiarism check
}

// Or check plan level
import { hasPlanAccess } from "@/lib/tenant-context"

if (await hasPlanAccess("PRO")) {
  // Enable advanced analytics
}
\`\`\`

## Resource Limit Enforcement

### Before Creating Resource

\`\`\`typescript
import { enforceLimit } from "@/lib/subscription-limits"

// This throws an error if limit exceeded
await enforceLimit("conferences")

// Then create the conference
const conference = await prisma.conference.create({...})
\`\`\`

### Checking Current Usage

\`\`\`typescript
import { checkLimit } from "@/lib/subscription-limits"

const conferenceLimit = await checkLimit("conferences")

console.log(`Conferences: ${conferenceLimit.current}/${conferenceLimit.limit}`)
console.log(`Remaining: ${conferenceLimit.remaining}`)
console.log(`Can create more: ${conferenceLimit.allowed}`)
\`\`\`

### Getting All Limits

\`\`\`typescript
import { getAllLimits } from "@/lib/subscription-limits"

const limits = await getAllLimits()

// Returns:
// {
//   conferences: { allowed: true, limit: 5, current: 2, remaining: 3 },
//   users: { allowed: true, limit: 100, current: 15, remaining: 85 },
//   submissions: { allowed: false, limit: 500, current: 500, remaining: 0 }
// }
\`\`\`

## Trial Period

New organizations start with:
- Plan: `BASIC`
- Status: `TRIAL`
- Duration: 30 days
- All BASIC features enabled

After trial:
- Status changes to `EXPIRED` if no payment
- Organization access suspended
- Data retained for 30 days
- Can reactivate by adding payment

## Plan Upgrades

Users can upgrade plans:
- BASIC → PRO (immediate)
- PRO → ENTERPRISE (requires sales contact)

Downgrade restrictions:
- Can only downgrade if within new plan limits
- Must reduce resources before downgrade
- Example: Can't downgrade from PRO to BASIC if you have 10 conferences

## Subscription Status Flow

\`\`\`
TRIAL (30 days)
  ↓
ACTIVE (paid subscription)
  ↓ (payment fails)
SUSPENDED (grace period: 7 days)
  ↓ (no payment)
EXPIRED (data retention: 30 days)
  ↓
CANCELLED (data purge after 30 days)
\`\`\`

## Implementation Timeline

### Phase 1 (Current)
- Models and infrastructure ready
- Limits can be checked but not enforced yet

### Phase 2
- Resource counting works with organizationId

### Phase 6
- Full limit enforcement
- Subscription management UI
- Billing integration
- Plan upgrade/downgrade flows

## API Usage Limits

For organizations with `api_access` feature:

**BASIC:** Not available
**PRO:** 10,000 requests/month
**ENTERPRISE:** Unlimited

Rate limits:
- 100 requests/minute (PRO)
- 1000 requests/minute (ENTERPRISE)
