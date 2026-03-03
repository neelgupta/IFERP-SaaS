# Multi-Tenant SaaS Migration Guide

## Phase 1: Foundation (COMPLETED)

### What Changed

1. **Database Schema**
   - Added `Organization` model with subscription management
   - Added `SubscriptionPlan` and `OrgStatus` enums
   - No changes to existing models (backward compatible)

2. **New Utilities**
   - `lib/tenant-context.ts` - Tenant resolution and context management
   - `lib/tenant-utils.ts` - Domain validation and helper functions
   - `lib/subscription-limits.ts` - Resource limit enforcement

3. **Scripts**
   - `scripts/create-default-organization.ts` - Creates default IFERP organization

### Migration Steps

#### Step 1: Generate Prisma Client
\`\`\`bash
npm run db:generate
\`\`\`

#### Step 2: Push Schema Changes
\`\`\`bash
# For development (no migration files)
npm run db:push

# OR for production (creates migration)
npm run db:migrate
\`\`\`

#### Step 3: Create Default Organization
\`\`\`bash
npm run tenant:create-default
\`\`\`

This creates an "IFERP" organization with:
- Slug: `iferp-default`
- Subdomain: `iferp.localhost`
- Plan: `ENTERPRISE` (unlimited)
- Status: `ACTIVE`
- All features enabled

### Verification

Run this query in Prisma Studio or your database client:

\`\`\`sql
SELECT id, slug, brandName, plan, status 
FROM "Organization" 
WHERE slug = 'iferp-default';
\`\`\`

You should see one organization with ENTERPRISE plan and ACTIVE status.

### What Still Works

- All existing functionality remains unchanged
- All API routes work as before
- All user authentication works
- All submissions, reviews, payments work normally

### What's New (Not Used Yet)

- Organization model exists but isn't connected to other models
- Tenant context functions exist but aren't called
- No middleware yet (Phase 3)
- No multi-tenancy enforcement yet (Phase 4)

### Next Phase Preview

**Phase 2** will add `organizationId` to all models:
- User, Conference, Submission, Payment, etc.
- Existing data will be migrated to the default organization
- Email uniqueness will change to per-organization

## Testing Phase 1

### 1. Run the Application
\`\`\`bash
npm run dev
\`\`\`

### 2. Verify Database
\`\`\`bash
npm run db:studio
\`\`\`

Browse to the `Organization` table and verify the default org exists.

### 3. Check Logs
The application should start normally with no errors. You can add temporary logging:

\`\`\`typescript
// In any API route, add this to test:
import { getTenantByDomain } from "@/lib/tenant-utils"

// This will return null until middleware is added (Phase 3)
const tenant = await getTenantByDomain("iferp.localhost")
console.log("Tenant:", tenant)
\`\`\`

## Rollback Plan

If you need to rollback Phase 1:

1. **Remove Organization Model**
\`\`\`bash
# Edit prisma/schema.prisma
# Delete the Organization model and related enums
npm run db:push
\`\`\`

2. **Delete New Files**
\`\`\`bash
rm lib/tenant-context.ts
rm lib/tenant-utils.ts
rm lib/subscription-limits.ts
rm scripts/create-default-organization.ts
\`\`\`

3. **Restore package.json**
Remove the `tenant:create-default` script.

## Phase 1 Success Criteria

- ✓ Organization model exists in database
- ✓ Default organization created
- ✓ Tenant utility functions available
- ✓ Subscription limit checking functions ready
- ✓ Application runs without errors
- ✓ All existing features work normally

## Environment Variables (Optional)

No new environment variables required for Phase 1.

For Phase 3 (Domain Routing), you'll need:
\`\`\`env
# Vercel API (for automatic domain provisioning)
VERCEL_TOKEN=your_vercel_token
VERCEL_PROJECT_ID=your_project_id

# Platform domain
PLATFORM_DOMAIN=yourplatform.com
\`\`\`

## Support

If you encounter issues:
1. Check database connection
2. Verify Prisma client is generated
3. Ensure default organization was created
4. Check for any TypeScript errors

## What's Next

Proceed to **Phase 2: Add organizationId to All Models** when ready.
