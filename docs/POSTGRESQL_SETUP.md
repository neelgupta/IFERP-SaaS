# PostgreSQL + Prisma Setup Guide for Self-Hosted Deployment

## Prerequisites

- PostgreSQL 13+ (local or self-hosted)
- Node.js 16+ 
- npm or yarn
- Git

## Step 1: Install PostgreSQL

### macOS (Homebrew)
\`\`\`bash
brew install postgresql
brew services start postgresql
\`\`\`

### Ubuntu/Debian
\`\`\`bash
sudo apt-get update
sudo apt-get install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
\`\`\`

### Windows
Download from https://www.postgresql.org/download/windows/

### Docker
\`\`\`bash
docker run --name iferp-db \
  -e POSTGRES_DB=iferp \
  -e POSTGRES_USER=iferp_user \
  -e POSTGRES_PASSWORD=secure_password_here \
  -p 5432:5432 \
  -d postgres:15-alpine
\`\`\`

## Step 2: Create Database and User

\`\`\`bash
# Login to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE iferp;

# Create dedicated user
CREATE USER iferp_user WITH PASSWORD 'secure_password_here';

# Grant privileges
GRANT ALL PRIVILEGES ON DATABASE iferp TO iferp_user;
ALTER DATABASE iferp OWNER TO iferp_user;
\`\`\`

## Step 3: Environment Configuration

Create `.env.local` in project root:

\`\`\`env
# Database
DATABASE_URL="postgresql://iferp_user:secure_password_here@localhost:5432/iferp"

# Application
NODE_ENV=production
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Disable demo mode - CRITICAL for production
DEMO_MODE=false

# Optional: Integrations
SENDGRID_API_KEY=your_sendgrid_key
STRIPE_SECRET_KEY=your_stripe_key
VERCEL_AI_GATEWAY_KEY=your_ai_key
\`\`\`

## Step 4: Install Dependencies

\`\`\`bash
npm install
# or
yarn install
\`\`\`

## Step 5: Generate Prisma Client

\`\`\`bash
npx prisma generate
\`\`\`

## Step 6: Run Database Migrations

\`\`\`bash
# This creates all tables based on schema.prisma
npx prisma migrate deploy

# Or run manually:
psql -U iferp_user -d iferp -f prisma/migrations/001_init.sql
\`\`\`

## Step 7: Verify Database Connection

\`\`\`bash
npx prisma db pull  # Verifies connection
npx prisma studio  # Opens Prisma Studio UI
\`\`\`

## Step 8: Seed Initial Data (Optional)

\`\`\`bash
npm run seed
\`\`\`

## Step 9: Update lib/db.ts Configuration

Make sure `DEMO_MODE` is set to `false` in production:

\`\`\`typescript
// lib/environment.ts
export const DEMO_MODE = process.env.DEMO_MODE === 'true' ? true : false
\`\`\`

## Step 10: Start Application

\`\`\`bash
# Development
npm run dev

# Production build
npm run build
npm start
\`\`\`

## Troubleshooting

### Connection Refused
- Check PostgreSQL is running: `pg_isready -h localhost`
- Verify DATABASE_URL is correct
- Check firewall isn't blocking port 5432

### Permission Denied
\`\`\`bash
# Fix permissions
psql -U postgres -d iferp
ALTER DATABASE iferp OWNER TO iferp_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO iferp_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO iferp_user;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO iferp_user;
\`\`\`

### Missing Tables
\`\`\`bash
# Regenerate migrations
npx prisma migrate resolve --rolled-back
npx prisma migrate deploy
\`\`\`

## Backup and Restore

### Backup Database
\`\`\`bash
pg_dump -U iferp_user -h localhost iferp > backup.sql
\`\`\`

### Restore Database
\`\`\`bash
psql -U iferp_user -h localhost iferp < backup.sql
\`\`\`

## Performance Tuning

### PostgreSQL Configuration (postgresql.conf)

\`\`\`ini
# For ~100 concurrent users
max_connections = 200
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 64MB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100
random_page_cost = 1.1
effective_io_concurrency = 200
work_mem = 2621kB
\`\`\`

### Create Indexes
\`\`\`sql
-- Already created by migrations, but verify:
SELECT * FROM pg_indexes WHERE schemaname = 'public';
\`\`\`

## Next Steps

1. See `DEPLOYMENT.md` for Docker/Kubernetes deployment
2. See `API_DOCUMENTATION.md` for API route setup
3. Configure backups with `pg_basebackup` or cloud solutions
\`\`\`

\`\`\`env file="" isHidden
