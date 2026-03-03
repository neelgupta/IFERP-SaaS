# Conference Management System - Deployment Guide

This guide covers deploying the Conference Management System to local, self-hosted, and cloud environments.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Local Development Setup](#local-development-setup)
3. [Database Setup](#database-setup)
4. [Self-Hosted Deployment](#self-hosted-deployment)
5. [Docker Deployment](#docker-deployment)
6. [Vercel Deployment](#vercel-deployment)
7. [Environment Variables](#environment-variables)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

| Software | Version | Purpose |
|----------|---------|---------|
| Node.js | 18.x or 20.x | JavaScript runtime |
| npm/yarn/pnpm | Latest | Package manager |
| PostgreSQL | 14+ | Database |
| Git | Latest | Version control |

### Optional Software

| Software | Purpose |
|----------|---------|
| Docker | Container deployment |
| Nginx | Reverse proxy |
| PM2 | Process manager |

---

## Local Development Setup

### Step 1: Clone the Repository

\`\`\`bash
git clone https://github.com/your-org/conference-management-system.git
cd conference-management-system
\`\`\`

### Step 2: Install Dependencies

\`\`\`bash
npm install
# or
yarn install
# or
pnpm install
\`\`\`

### Step 3: Configure Environment Variables

\`\`\`bash
# Copy the example environment file
cp .env.example .env

# Edit with your configuration
nano .env
\`\`\`

### Step 4: Setup Database

\`\`\`bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# Seed with demo data
npm run db:seed
\`\`\`

### Step 5: Start Development Server

\`\`\`bash
npm run dev
\`\`\`

The application will be available at `http://localhost:3000`

### Demo Mode (No Database)

To run without a database (demo mode), simply don't set the `DATABASE_URL` environment variable:

\`\`\`bash
# Remove or comment out DATABASE_URL in .env
# DATABASE_URL="..."

npm run dev
\`\`\`

Demo credentials:
- Admin: `admin@iferp.org` / `admin123`
- Reviewer: `reviewer@example.com` / `reviewer123`
- Author: `author@example.com` / `author123`

---

## Database Setup

### Option A: Local PostgreSQL

#### Install PostgreSQL

**macOS (Homebrew):**
\`\`\`bash
brew install postgresql@15
brew services start postgresql@15
\`\`\`

**Ubuntu/Debian:**
\`\`\`bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
\`\`\`

**Windows:**
Download from https://www.postgresql.org/download/windows/

#### Create Database

\`\`\`bash
# Connect to PostgreSQL
psql -U postgres

# Create database and user
CREATE DATABASE conference_db;
CREATE USER conference_user WITH ENCRYPTED PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE conference_db TO conference_user;

# Exit
\q
\`\`\`

#### Configure Connection

\`\`\`env
DATABASE_URL="postgresql://conference_user:your_password@localhost:5432/conference_db"
\`\`\`

### Option B: Docker PostgreSQL

\`\`\`bash
# Run PostgreSQL in Docker
docker run --name conference-postgres \
  -e POSTGRES_USER=conference_user \
  -e POSTGRES_PASSWORD=your_password \
  -e POSTGRES_DB=conference_db \
  -p 5432:5432 \
  -d postgres:15

# Connection string
DATABASE_URL="postgresql://conference_user:your_password@localhost:5432/conference_db"
\`\`\`

### Option C: Cloud PostgreSQL

**Neon (Recommended for Vercel):**
1. Sign up at https://neon.tech
2. Create a new project
3. Copy the connection string

**Supabase:**
1. Sign up at https://supabase.com
2. Create a new project
3. Go to Settings > Database > Connection string

**AWS RDS:**
\`\`\`bash
# Example connection string
DATABASE_URL="postgresql://user:password@your-instance.region.rds.amazonaws.com:5432/conference_db"
\`\`\`

### Run Migrations

\`\`\`bash
# Development (creates migration files)
npm run db:migrate

# Production (applies existing migrations)
npm run db:migrate:prod

# View database in browser
npm run db:studio
\`\`\`

---

## Self-Hosted Deployment

### Using PM2 (Recommended)

#### Step 1: Install PM2

\`\`\`bash
npm install -g pm2
\`\`\`

#### Step 2: Build Application

\`\`\`bash
npm run build
\`\`\`

#### Step 3: Create PM2 Configuration

\`\`\`js
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'conference-system',
    script: 'npm',
    args: 'start',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    instances: 'max',
    exec_mode: 'cluster',
    autorestart: true,
    watch: false,
    max_memory_restart: '1G'
  }]
}
\`\`\`

#### Step 4: Start with PM2

\`\`\`bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
\`\`\`

### Nginx Reverse Proxy

\`\`\`nginx
# /etc/nginx/sites-available/conference-system
server {
    listen 80;
    server_name conference.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
\`\`\`

Enable the site:
\`\`\`bash
sudo ln -s /etc/nginx/sites-available/conference-system /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
\`\`\`

### SSL with Let's Encrypt

\`\`\`bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d conference.yourdomain.com
\`\`\`

---

## Docker Deployment

### Dockerfile

\`\`\`dockerfile
# Dockerfile
FROM node:20-alpine AS base

# Install dependencies
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

# Build application
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

# Production image
FROM base AS runner
WORKDIR /app
ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma

USER nextjs
EXPOSE 3000
ENV PORT 3000

CMD ["node", "server.js"]
\`\`\`

### Docker Compose

\`\`\`yaml
# docker-compose.yml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://postgres:password@db:5432/conference_db
      - NODE_ENV=production
    depends_on:
      - db
    restart: unless-stopped

  db:
    image: postgres:15-alpine
    environment:
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
      - POSTGRES_DB=conference_db
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

volumes:
  postgres_data:
\`\`\`

### Run with Docker Compose

\`\`\`bash
# Build and start
docker-compose up -d --build

# Run migrations
docker-compose exec app npx prisma migrate deploy

# Seed database
docker-compose exec app npm run db:seed

# View logs
docker-compose logs -f app
\`\`\`

---

## Vercel Deployment

### Step 1: Push to GitHub

\`\`\`bash
git add .
git commit -m "Initial deployment"
git push origin main
\`\`\`

### Step 2: Connect to Vercel

1. Go to https://vercel.com
2. Click "Import Project"
3. Select your GitHub repository
4. Configure environment variables

### Step 3: Configure Environment Variables

In Vercel Dashboard > Settings > Environment Variables:

\`\`\`
DATABASE_URL=your_production_database_url
SESSION_SECRET=your_session_secret
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
\`\`\`

### Step 4: Configure Build Settings

\`\`\`json
// vercel.json
{
  "buildCommand": "prisma generate && next build",
  "installCommand": "npm install"
}
\`\`\`

### Step 5: Deploy

Vercel will automatically deploy on every push to main branch.

---

## Environment Variables

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@host:5432/db` |
| `SESSION_SECRET` | Secret for session encryption | `openssl rand -base64 32` |

### Optional Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `development` |
| `NEXT_PUBLIC_APP_URL` | Public app URL | `http://localhost:3000` |
| `SMTP_HOST` | SMTP server host | - |
| `SMTP_PORT` | SMTP server port | `587` |
| `SMTP_USER` | SMTP username | - |
| `SMTP_PASSWORD` | SMTP password | - |
| `STRIPE_SECRET_KEY` | Stripe secret key | - |
| `STRIPE_PUBLISHABLE_KEY` | Stripe public key | - |

### Generate Secrets

\`\`\`bash
# Generate session secret
openssl rand -base64 32

# Generate API keys
openssl rand -hex 32
\`\`\`

---

## Troubleshooting

### Database Connection Issues

\`\`\`bash
# Test connection
psql $DATABASE_URL -c "SELECT 1"

# Check if database exists
psql -U postgres -c "\l"

# Check Prisma connection
npx prisma db pull
\`\`\`

### Build Errors

\`\`\`bash
# Clear cache and rebuild
rm -rf .next node_modules
npm install
npm run build
\`\`\`

### Migration Errors

\`\`\`bash
# Reset database (WARNING: deletes all data)
npm run db:reset

# Force push schema
npx prisma db push --force-reset
\`\`\`

### Port Already in Use

\`\`\`bash
# Find process using port 3000
lsof -i :3000

# Kill process
kill -9 <PID>
\`\`\`

### Permission Errors

\`\`\`bash
# Fix npm permissions
sudo chown -R $(whoami) ~/.npm
sudo chown -R $(whoami) node_modules
\`\`\`

---

## Backup & Restore

### Backup Database

\`\`\`bash
# Create backup
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d).sql

# Automated daily backup
0 0 * * * pg_dump $DATABASE_URL > /backups/conference_$(date +\%Y\%m\%d).sql
\`\`\`

### Restore Database

\`\`\`bash
# Restore from backup
psql $DATABASE_URL < backup_20240101.sql
\`\`\`

---

## Support

For issues and questions:
- GitHub Issues: https://github.com/your-org/conference-management-system/issues
- Documentation: https://docs.conference-system.com
- Email: support@conference-system.com
