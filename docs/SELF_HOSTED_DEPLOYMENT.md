# IFERP Platform - Self-Hosted Deployment Guide

## Overview

This guide covers deploying the IFERP Conference Management and Campus Partner platform on your own infrastructure using PostgreSQL with Prisma ORM.

---

## Table of Contents

1. [System Requirements](#system-requirements)
2. [Quick Start (Docker)](#quick-start-docker)
3. [Manual Installation](#manual-installation)
4. [Database Setup](#database-setup)
5. [Environment Configuration](#environment-configuration)
6. [Running the Application](#running-the-application)
7. [Production Deployment](#production-deployment)
8. [SSL/TLS Configuration](#ssltls-configuration)
9. [Backup & Recovery](#backup--recovery)
10. [Monitoring & Logging](#monitoring--logging)
11. [Troubleshooting](#troubleshooting)

---

## System Requirements

### Minimum Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| CPU | 2 cores | 4+ cores |
| RAM | 4GB | 8GB+ |
| Storage | 50GB SSD | 200GB+ SSD |
| Node.js | v18.17+ | v20 LTS |
| PostgreSQL | 14+ | 15+ |

### Supported Operating Systems

- Ubuntu 20.04/22.04 LTS (recommended)
- Debian 11/12
- CentOS 8/9, Rocky Linux 8/9
- macOS 12+ (development)
- Windows Server 2019+ / Windows 11 (with WSL2)

---

## Quick Start (Docker)

The fastest way to get started is using Docker Compose.

### Prerequisites

\`\`\`bash
# Install Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo apt install docker-compose-plugin
\`\`\`

### 1. Clone and Configure

\`\`\`bash
# Clone the repository
git clone https://github.com/your-org/iferp-platform.git
cd iferp-platform

# Copy environment template
cp .env.example .env.local

# Generate secure secrets
echo "SESSION_SECRET=$(openssl rand -hex 32)" >> .env.local
echo "JWT_SECRET=$(openssl rand -hex 32)" >> .env.local
\`\`\`

### 2. Start Services

\`\`\`bash
# Start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f app
\`\`\`

### 3. Initialize Database

\`\`\`bash
# Run migrations
docker-compose exec app npx prisma migrate deploy

# Seed initial data (optional)
docker-compose exec app npx prisma db seed

# Create admin user
docker-compose exec app npm run create-admin
\`\`\`

### 4. Access the Platform

- **Application**: http://localhost:3000
- **Database Admin**: http://localhost:5050 (pgAdmin)

---

## Manual Installation

### Step 1: Install Dependencies

#### Ubuntu/Debian

\`\`\`bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL 15
sudo apt install -y postgresql-15 postgresql-contrib-15

# Install build tools
sudo apt install -y build-essential git curl

# Verify installations
node --version    # v20.x.x
npm --version     # 10.x.x
psql --version    # 15.x
\`\`\`

#### macOS

\`\`\`bash
# Install Homebrew (if not installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install dependencies
brew install node@20 postgresql@15

# Start PostgreSQL
brew services start postgresql@15
\`\`\`

#### Windows (WSL2)

\`\`\`powershell
# Enable WSL2
wsl --install -d Ubuntu-22.04

# Then follow Ubuntu instructions inside WSL2
\`\`\`

### Step 2: Clone Repository

\`\`\`bash
# Clone the repository
git clone https://github.com/your-org/iferp-platform.git
cd iferp-platform

# Install npm dependencies
npm install
\`\`\`

---

## Database Setup

### Create Database and User

\`\`\`bash
# Connect to PostgreSQL
sudo -u postgres psql
\`\`\`

\`\`\`sql
-- Create database
CREATE DATABASE iferp_platform;

-- Create user with strong password
CREATE USER iferp_user WITH ENCRYPTED PASSWORD 'your_secure_password_here';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE iferp_platform TO iferp_user;

-- Connect to database and grant schema privileges
\c iferp_platform
GRANT ALL ON SCHEMA public TO iferp_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO iferp_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO iferp_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO iferp_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO iferp_user;

-- Exit
\q
\`\`\`

### Configure PostgreSQL for Connections

\`\`\`bash
# Edit PostgreSQL configuration
sudo nano /etc/postgresql/15/main/postgresql.conf
\`\`\`

\`\`\`conf
# Add/modify these settings
listen_addresses = 'localhost'          # Or '*' for remote access
max_connections = 200
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 128MB
work_mem = 4MB
\`\`\`

\`\`\`bash
# Edit authentication config
sudo nano /etc/postgresql/15/main/pg_hba.conf
\`\`\`

\`\`\`conf
# Add this line for local connections
host    iferp_platform    iferp_user    127.0.0.1/32    scram-sha-256
\`\`\`

\`\`\`bash
# Restart PostgreSQL
sudo systemctl restart postgresql
\`\`\`

### Run Prisma Migrations

\`\`\`bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate deploy

# Verify tables created
npx prisma db pull
\`\`\`

---

## Environment Configuration

### Create Environment File

\`\`\`bash
cp .env.example .env.local
nano .env.local
\`\`\`

### Required Environment Variables

\`\`\`bash
# ===========================================
# APPLICATION
# ===========================================
NODE_ENV=production
APP_URL=https://your-domain.com
PORT=3000

# ===========================================
# DATABASE
# ===========================================
DATABASE_URL="postgresql://iferp_user:your_secure_password@localhost:5432/iferp_platform?schema=public"

# Connection pool settings (optional)
DATABASE_POOL_MIN=2
DATABASE_POOL_MAX=10

# ===========================================
# AUTHENTICATION
# ===========================================
# Generate with: openssl rand -hex 32
SESSION_SECRET="your-64-character-hex-string-here"
JWT_SECRET="another-64-character-hex-string-here"

# Session duration (in seconds)
SESSION_DURATION=86400          # 24 hours
REMEMBER_ME_DURATION=2592000    # 30 days

# ===========================================
# MULTI-TENANT CONFIGURATION
# ===========================================
PLATFORM_DOMAIN=your-platform.com
SUPER_ADMIN_ORG_ID=your-super-admin-org-id

# ===========================================
# EMAIL (SMTP)
# ===========================================
SMTP_HOST=smtp.your-provider.com
SMTP_PORT=587
SMTP_SECURE=false               # true for 465, false for 587
SMTP_USER=your-smtp-username
SMTP_PASSWORD=your-smtp-password
EMAIL_FROM="IFERP Platform <noreply@your-domain.com>"

# ===========================================
# FILE STORAGE
# ===========================================
# Option 1: Local storage
STORAGE_TYPE=local
STORAGE_PATH=/var/www/iferp/uploads

# Option 2: AWS S3
# STORAGE_TYPE=s3
# AWS_ACCESS_KEY_ID=your-access-key
# AWS_SECRET_ACCESS_KEY=your-secret-key
# AWS_REGION=us-east-1
# AWS_BUCKET=iferp-files

# Option 3: Vercel Blob
# BLOB_READ_WRITE_TOKEN=your-vercel-blob-token

# ===========================================
# PAYMENT GATEWAYS
# ===========================================
# Stripe (International)
STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_PUBLISHABLE_KEY=pk_live_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# Razorpay (India)
RAZORPAY_KEY_ID=rzp_live_xxx
RAZORPAY_KEY_SECRET=xxx

# CCAvenue (India)
CCAVENUE_MERCHANT_ID=xxx
CCAVENUE_ACCESS_CODE=xxx
CCAVENUE_WORKING_KEY=xxx

# ===========================================
# OPTIONAL SERVICES
# ===========================================
# Redis (caching & sessions)
REDIS_URL=redis://localhost:6379

# Plagiarism Check (Turnitin)
TURNITIN_API_KEY=your-turnitin-key
TURNITIN_API_URL=https://api.turnitin.com

# Google Analytics
GOOGLE_ANALYTICS_ID=G-XXXXXXXXXX

# Sentry (Error tracking)
SENTRY_DSN=https://xxx@sentry.io/xxx
\`\`\`

---

## Running the Application

### Development Mode

\`\`\`bash
# Start development server with hot reload
npm run dev

# Access at http://localhost:3000
\`\`\`

### Production Mode

\`\`\`bash
# Build the application
npm run build

# Start production server
npm start
\`\`\`

### Using PM2 (Recommended for Production)

\`\`\`bash
# Install PM2 globally
npm install -g pm2

# Create PM2 ecosystem file
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'iferp-platform',
    script: 'npm',
    args: 'start',
    cwd: '/var/www/iferp',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: '/var/log/iferp/error.log',
    out_file: '/var/log/iferp/out.log',
    merge_logs: true,
    autorestart: true,
    max_memory_restart: '1G'
  }]
}
EOF

# Create log directory
sudo mkdir -p /var/log/iferp
sudo chown $USER:$USER /var/log/iferp

# Start with PM2
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
\`\`\`

---

## Production Deployment

### Nginx Reverse Proxy

\`\`\`bash
# Install Nginx
sudo apt install nginx

# Create site configuration
sudo nano /etc/nginx/sites-available/iferp
\`\`\`

\`\`\`nginx
# Rate limiting
limit_req_zone $binary_remote_addr zone=api:10m rate=100r/m;
limit_req_zone $binary_remote_addr zone=general:10m rate=1000r/m;

upstream iferp_backend {
    server 127.0.0.1:3000;
    keepalive 64;
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name your-domain.com *.your-domain.com;
    return 301 https://$host$request_uri;
}

# HTTPS Server
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name your-domain.com *.your-domain.com;

    # SSL Certificates (Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    # SSL Configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;

    # Security Headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # File upload size
    client_max_body_size 100M;

    # Static files
    location /_next/static/ {
        alias /var/www/iferp/.next/static/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location /uploads/ {
        alias /var/www/iferp/uploads/;
        expires 1y;
    }

    # API rate limiting
    location /api/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://iferp_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Application
    location / {
        limit_req zone=general burst=50 nodelay;
        proxy_pass http://iferp_backend;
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

\`\`\`bash
# Enable site
sudo ln -s /etc/nginx/sites-available/iferp /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
\`\`\`

### SSL Certificate (Let's Encrypt)

\`\`\`bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d your-domain.com -d "*.your-domain.com"

# Test auto-renewal
sudo certbot renew --dry-run
\`\`\`

---

## SSL/TLS Configuration

### Wildcard Certificate for Multi-Tenant Subdomains

\`\`\`bash
# Install certbot with DNS plugin
sudo apt install certbot python3-certbot-dns-cloudflare

# Create Cloudflare credentials file
sudo mkdir -p /etc/letsencrypt
sudo nano /etc/letsencrypt/cloudflare.ini
\`\`\`

\`\`\`ini
dns_cloudflare_api_token = your-cloudflare-api-token
\`\`\`

\`\`\`bash
# Set permissions
sudo chmod 600 /etc/letsencrypt/cloudflare.ini

# Obtain wildcard certificate
sudo certbot certonly \
  --dns-cloudflare \
  --dns-cloudflare-credentials /etc/letsencrypt/cloudflare.ini \
  -d your-domain.com \
  -d "*.your-domain.com"
\`\`\`

---

## Backup & Recovery

### Automated Database Backup

\`\`\`bash
# Create backup script
sudo nano /opt/iferp/backup.sh
\`\`\`

\`\`\`bash
#!/bin/bash

# Configuration
DB_NAME="iferp_platform"
DB_USER="iferp_user"
BACKUP_DIR="/var/backups/iferp"
RETENTION_DAYS=30
DATE=$(date +%Y%m%d_%H%M%S)

# Create backup directory
mkdir -p $BACKUP_DIR

# Database backup
PGPASSWORD="your_db_password" pg_dump -U $DB_USER -h localhost $DB_NAME | gzip > "$BACKUP_DIR/db_$DATE.sql.gz"

# File uploads backup
tar -czf "$BACKUP_DIR/uploads_$DATE.tar.gz" /var/www/iferp/uploads

# Clean old backups
find $BACKUP_DIR -name "*.gz" -mtime +$RETENTION_DAYS -delete

# Log
echo "$(date): Backup completed - db_$DATE.sql.gz, uploads_$DATE.tar.gz" >> $BACKUP_DIR/backup.log
\`\`\`

\`\`\`bash
# Make executable
sudo chmod +x /opt/iferp/backup.sh

# Add to crontab (daily at 2 AM)
echo "0 2 * * * /opt/iferp/backup.sh" | sudo crontab -
\`\`\`

### Database Recovery

\`\`\`bash
# Stop application
pm2 stop iferp-platform

# Restore database
gunzip -c /var/backups/iferp/db_YYYYMMDD_HHMMSS.sql.gz | psql -U iferp_user -d iferp_platform

# Restore uploads
tar -xzf /var/backups/iferp/uploads_YYYYMMDD_HHMMSS.tar.gz -C /

# Start application
pm2 start iferp-platform
\`\`\`

---

## Monitoring & Logging

### Application Logs

\`\`\`bash
# View PM2 logs
pm2 logs iferp-platform

# Real-time logs
pm2 logs iferp-platform --lines 100

# Error logs only
tail -f /var/log/iferp/error.log
\`\`\`

### Database Monitoring

\`\`\`bash
# Check database size
psql -U iferp_user -d iferp_platform -c "SELECT pg_size_pretty(pg_database_size('iferp_platform'));"

# Check active connections
psql -U iferp_user -d iferp_platform -c "SELECT count(*) FROM pg_stat_activity WHERE datname = 'iferp_platform';"

# Check slow queries
psql -U iferp_user -d iferp_platform -c "SELECT query, calls, mean_time FROM pg_stat_statements ORDER BY mean_time DESC LIMIT 10;"
\`\`\`

### Health Check Endpoint

The application provides a health check endpoint at `/api/health`:

\`\`\`bash
curl -s http://localhost:3000/api/health | jq
\`\`\`

---

## Troubleshooting

### Common Issues

#### Database Connection Failed

\`\`\`bash
# Check PostgreSQL is running
sudo systemctl status postgresql

# Check connection
psql -U iferp_user -h localhost -d iferp_platform

# Check DATABASE_URL format
echo $DATABASE_URL
\`\`\`

#### Prisma Migration Errors

\`\`\`bash
# Reset database (WARNING: deletes all data)
npx prisma migrate reset

# Force migration
npx prisma migrate deploy --force

# Generate client
npx prisma generate
\`\`\`

#### Application Won't Start

\`\`\`bash
# Check Node.js version
node --version

# Clear npm cache
npm cache clean --force

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Rebuild
npm run build
\`\`\`

#### Memory Issues

\`\`\`bash
# Increase Node.js memory
export NODE_OPTIONS="--max-old-space-size=4096"

# Or in PM2 ecosystem.config.js
node_args: '--max-old-space-size=4096'
\`\`\`

---

## Security Checklist

- [ ] Strong database password
- [ ] SSL/TLS enabled for all connections
- [ ] Firewall configured (UFW)
- [ ] SSH key authentication (disable password)
- [ ] Regular security updates
- [ ] Database not exposed to internet
- [ ] Environment variables secured
- [ ] Rate limiting enabled
- [ ] CORS properly configured
- [ ] Regular backups tested

---

## Support

For issues and feature requests, contact:
- **Email**: support@your-domain.com
- **Documentation**: https://docs.your-domain.com
- **GitHub Issues**: https://github.com/your-org/iferp-platform/issues
