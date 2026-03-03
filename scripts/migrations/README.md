# Database Migrations - Custom Domains

This directory contains PostgreSQL migrations for the Custom Domains feature.

## Quick Start

### Prerequisites

- PostgreSQL 14+
- Node.js 18+
- Prisma CLI (`npm install -g prisma`)

### Running Migrations

#### Option 1: Using psql (Recommended for Production)

\`\`\`bash
# Run all migrations
psql -h $DB_HOST -U $DB_USER -d $DB_NAME -f scripts/migrations/run-all-migrations.sql

# Or run individually
psql -f scripts/migrations/001-custom-domains-init.sql
psql -f scripts/migrations/002-domain-verification-logs.sql
psql -f scripts/migrations/003-platform-config.sql
\`\`\`

#### Option 2: Using Prisma

\`\`\`bash
# Generate client after schema changes
npx prisma generate

# Push schema to database
npx prisma db push

# Or create migration
npx prisma migrate dev --name custom-domains
\`\`\`

#### Option 3: Using npm scripts

\`\`\`bash
# Add to package.json scripts:
# "migrate:domains": "psql $DATABASE_URL -f scripts/migrations/run-all-migrations.sql"

npm run migrate:domains
\`\`\`

## Migration Files

| File | Description |
|------|-------------|
| `001-custom-domains-init.sql` | Creates CustomDomain table with all columns and indexes |
| `002-domain-verification-logs.sql` | Creates audit log table for verification attempts |
| `003-platform-config.sql` | Creates platform configuration table |
| `run-all-migrations.sql` | Runs all migrations in order |
| `seed-custom-domains.ts` | Seeds example data for development |

## Environment Setup

Before running migrations, ensure these environment variables are set:

\`\`\`env
# Required
DATABASE_URL=postgresql://user:password@host:5432/database
NEXT_PUBLIC_PLATFORM_DOMAIN=icmahcph.com
PLATFORM_CNAME_TARGET=proxy.icmahcph.com

# Optional (for legacy support)
PLATFORM_SERVER_IP=
\`\`\`

## Post-Migration Steps

1. **Generate Prisma Client**
   \`\`\`bash
   npx prisma generate
   \`\`\`

2. **Set up your CNAME target DNS record**
   \`\`\`
   proxy.icmahcph.com -> your-load-balancer.elb.amazonaws.com
   \`\`\`

3. **Test the setup**
   \`\`\`bash
   npx ts-node scripts/migrations/seed-custom-domains.ts
   \`\`\`

## Rollback

To rollback migrations:

\`\`\`sql
-- Remove all custom domain tables
DROP TABLE IF EXISTS "DomainVerificationLog" CASCADE;
DROP TABLE IF EXISTS "CustomDomain" CASCADE;
DROP TABLE IF EXISTS "PlatformConfig" CASCADE;
DROP TYPE IF EXISTS "SslStatus" CASCADE;
DROP TYPE IF EXISTS "DomainStatus" CASCADE;
\`\`\`

## Schema Reference

See `docs/DEVELOPER_DNS_CONFIGURATION.md` for complete documentation.
