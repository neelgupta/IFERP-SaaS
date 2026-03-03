# IFERP SaaS Platform - Deployment Guide

Complete guide for deploying the IFERP SaaS platform with PostgreSQL + Prisma for local development or self-hosted production environments.

## Table of Contents

1. [Quick Start (Docker)](#quick-start-docker)
2. [Local Development Setup](#local-development-setup)
3. [Production Deployment](#production-deployment)
4. [Database Migrations](#database-migrations)
5. [API Configuration](#api-configuration)
6. [Troubleshooting](#troubleshooting)

---

## Quick Start (Docker)

The easiest way to get the platform running locally with a complete PostgreSQL database setup.

### Prerequisites

- Docker Desktop installed (https://www.docker.com/products/docker-desktop)
- Docker Compose installed (included with Docker Desktop)
- Git installed

### Setup (5 minutes)

\`\`\`bash
# Clone the repository
git clone https://github.com/yourusername/iferp-saas.git
cd iferp-saas

# Copy environment file
cp .env.example .env.local

# Generate secure secrets
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))" > /tmp/jwt_secret.txt
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))" > /tmp/session_secret.txt

# Update .env.local with secrets
# JWT_SECRET=<content of /tmp/jwt_secret.txt>
# SESSION_SECRET=<content of /tmp/session_secret.txt>
# DB_PASSWORD=your-secure-db-password

# Start the stack
docker-compose up -d

# Run migrations
docker-compose exec app npx prisma migrate deploy

# Seed initial data (optional)
docker-compose exec app npm run seed
\`\`\`

### Access the Application

- **Application**: http://localhost:3000
- **pgAdmin**: http://localhost:5050 (admin@example.com / admin)
- **API**: http://localhost:3000/api
- **Database**: postgres://iferp_user:password@localhost:5432/iferp_platform

### Stopping the Stack

\`\`\`bash
docker-compose down
\`\`\`

---

## Local Development Setup

For development without Docker, running directly on your machine.

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 15+ installed locally
- Git

### Step 1: Install Dependencies

\`\`\`bash
npm install
\`\`\`

### Step 2: Setup PostgreSQL

#### On macOS (with Homebrew)
\`\`\`bash
brew install postgresql@15
brew services start postgresql@15
createdb iferp_platform
createuser iferp_user
psql iferp_platform -c "ALTER USER iferp_user WITH PASSWORD 'secure_password';"
\`\`\`

#### On Ubuntu/Debian
\`\`\`bash
sudo apt-get install postgresql postgresql-contrib
sudo -u postgres createdb iferp_platform
sudo -u postgres createuser iferp_user
sudo -u postgres psql -c "ALTER USER iferp_user WITH PASSWORD 'secure_password';"
\`\`\`

#### On Windows
Use PostgreSQL installer: https://www.postgresql.org/download/windows/

### Step 3: Environment Configuration

\`\`\`bash
cp .env.example .env.local
\`\`\`

Edit `.env.local`:
\`\`\`env
DATABASE_URL="postgresql://iferp_user:secure_password@localhost:5432/iferp_platform?schema=public"
DEMO_MODE=false
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
JWT_SECRET=your-32-char-secret-key-here-min-32
SESSION_SECRET=your-32-char-session-secret-here
\`\`\`

### Step 4: Run Migrations

\`\`\`bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate deploy

# (Optional) Seed database with sample data
npm run seed
\`\`\`

### Step 5: Start Development Server

\`\`\`bash
npm run dev
\`\`\`

Access the application at http://localhost:3000

### Development Commands

\`\`\`bash
# Start dev server
npm run dev

# Build production bundle
npm run build

# Start production server
npm start

# Generate Prisma client
npx prisma generate

# Create new migration
npx prisma migrate dev --name description_of_change

# Reset database (⚠️ destructive)
npx prisma migrate reset

# View Prisma Studio (database GUI)
npx prisma studio
\`\`\`

---

## Production Deployment

### Deployment on VPS (Ubuntu/Debian)

#### 1. Server Setup

\`\`\`bash
# Update system
sudo apt-get update && sudo apt-get upgrade -y

# Install dependencies
sudo apt-get install -y curl wget git nodejs npm postgresql postgresql-contrib docker.io docker-compose

# Add user to docker group
sudo usermod -aG docker $USER
newgrp docker

# Clone repository
git clone https://github.com/yourusername/iferp-saas.git /opt/iferp-saas
cd /opt/iferp-saas
\`\`\`

#### 2. Environment Setup

\`\`\`bash
# Create .env file with production values
sudo nano .env.production

# Required environment variables:
DATABASE_URL=postgresql://iferp_user:STRONG_PASSWORD@postgres:5432/iferp_platform
REDIS_URL=redis://redis:6379
JWT_SECRET=<32-char-random-string>
SESSION_SECRET=<32-char-random-string>
NODE_ENV=production
APP_URL=https://yourdomain.com
NEXT_PUBLIC_APP_URL=https://yourdomain.com
\`\`\`

#### 3. SSL Configuration (Let's Encrypt)

\`\`\`bash
# Create SSL certificate directories
mkdir -p ./certbot/conf ./certbot/www

# Initialize certificate
docker-compose run --rm certbot certonly --webroot \
  -w /var/www/certbot \
  -d yourdomain.com \
  -d www.yourdomain.com \
  --agree-tos --register \
  --email your-email@example.com
\`\`\`

#### 4. Start Production Stack

\`\`\`bash
# Enable production profile (nginx + certbot)
docker-compose --profile production up -d

# Run migrations
docker-compose exec app npx prisma migrate deploy

# Seed if first deployment
docker-compose exec app npm run seed
\`\`\`

#### 5. Configure Domain

Add DNS records:
\`\`\`
A record: yourdomain.com → server-ip
A record: www.yourdomain.com → server-ip
CNAME record: api.yourdomain.com → yourdomain.com
\`\`\`

#### 6. Backup Strategy

\`\`\`bash
# Daily database backup
0 2 * * * docker-compose exec -T postgres pg_dump -U iferp_user iferp_platform | gzip > /backups/db-$(date +\%Y\%m\%d).sql.gz

# Weekly uploads backup
0 3 * * 0 tar -czf /backups/uploads-$(date +\%Y\%m\%d).tar.gz ./uploads

# Keep last 30 days
find /backups -name "*.gz" -mtime +30 -delete
\`\`\`

### Deployment on Vercel (SaaS Alternative)

\`\`\`bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod

# Set environment variables in Vercel dashboard
# Add all variables from .env.production
\`\`\`

---

## Database Migrations

### Creating a New Migration

After modifying `prisma/schema.prisma`:

\`\`\`bash
# Create migration
npx prisma migrate dev --name descriptive_name

# This will:
# 1. Create SQL migration file
# 2. Apply to development database
# 3. Generate updated Prisma client
\`\`\`

### Deploying Migrations to Production

\`\`\`bash
# On production server
docker-compose exec app npx prisma migrate deploy

# Or if not using Docker
npx prisma migrate deploy --skip-generate
\`\`\`

### Checking Migration Status

\`\`\`bash
# View all migrations
npx prisma migrate status

# View schema history
npx prisma migrate resolve
\`\`\`

### Rolling Back (Emergency Only)

\`\`\`bash
# List migrations
npx prisma migrate status

# Manually revert in database and update _prisma_migrations table
# NOT RECOMMENDED - plan carefully before deploying problematic migrations
\`\`\`

---

## API Configuration

### Authentication APIs

All APIs use token-based authentication. Acquire token via:

\`\`\`bash
# Login endpoint
POST /api/auth/send-otp
Body: { "email": "user@example.com" }

# Verify OTP
POST /api/auth/verify-otp
Body: { "email": "user@example.com", "code": "123456" }

# Response includes session token in cookie
\`\`\`

### Database Query APIs

\`\`\`bash
# Get conferences
GET /api/admin/conferences?organizationId=org-id

# Create submission
POST /api/submissions
Body: { "conferenceId": "conf-id", "title": "...", "abstract": "..." }

# Get user reviews
GET /api/reviews?userId=user-id
\`\`\`

### Newsletter/Messaging APIs

\`\`\`bash
# Get campaigns
GET /api/admin/newsletter/campaigns?organizationId=org-id

# Send campaign
POST /api/admin/newsletter/send
Body: { "campaignId": "camp-id", "groupIds": [...] }

# Get data sources
GET /api/data-sources?organizationId=org-id

# Trigger sync
POST /api/data-sources/{id}/sync
\`\`\`

### See Full API Documentation

API routes are located in `app/api/` directory. Each route includes:
- Request validation
- Authentication checks
- Database operations via Prisma
- Error handling

---

## Troubleshooting

### Database Connection Issues

\`\`\`bash
# Test PostgreSQL connection
psql -h localhost -U iferp_user -d iferp_platform -c "SELECT 1"

# Check DATABASE_URL format
echo $DATABASE_URL

# Verify Docker container is running
docker-compose ps postgres
\`\`\`

### Migration Failures

\`\`\`bash
# Check migration status
npx prisma migrate status

# View migration history
SELECT * FROM _prisma_migrations;

# Create manual migration if needed
npx prisma migrate dev --name fix_description
\`\`\`

### Application Won't Start

\`\`\`bash
# Check logs
docker-compose logs app

# Verify environment variables
docker-compose exec app env | grep DATABASE

# Regenerate Prisma client
docker-compose exec app npx prisma generate

# Check database is running
docker-compose exec postgres pg_isready
\`\`\`

### Performance Issues

\`\`\`bash
# Check database indexes
\d+ table_name  # in psql

# Monitor database connections
SELECT datname, count(*) FROM pg_stat_activity GROUP BY datname;

# View slow queries
SET log_min_duration_statement = 1000;  # Log queries > 1 second
\`\`\`

### Reset Everything (Development Only)

\`\`\`bash
# Stop containers
docker-compose down -v

# Remove volumes
docker volume prune

# Rebuild from scratch
docker-compose up -d
docker-compose exec app npx prisma migrate deploy
docker-compose exec app npm run seed
\`\`\`

---

## Support

For issues or questions:
- Check logs: `docker-compose logs -f app`
- Database studio: `npx prisma studio`
- Documentation: See README.md
