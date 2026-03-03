# IFERP Conference Management System - Deployment Guide

## System Requirements

### Production Server Requirements
- **OS**: Ubuntu 22.04 LTS or Debian 11+ (recommended) or Windows Server 2019+
- **CPU**: 4+ cores (8+ recommended for production)
- **RAM**: 8GB minimum (16GB+ recommended)
- **Storage**: 100GB SSD minimum (500GB+ for production with file storage)
- **Node.js**: v18.17+ or v20+ (LTS versions)
- **PostgreSQL**: 14+ (15+ recommended)
- **Redis**: 6.2+ (optional but recommended for caching)

### Network Requirements
- **Ports**: 
  - 80 (HTTP)
  - 443 (HTTPS)
  - 5432 (PostgreSQL - internal only)
  - 6379 (Redis - internal only)
- **Domain**: Registered domain with SSL certificate
- **Firewall**: Configured to allow HTTP/HTTPS traffic

---

## Deployment Options

### Option 1: Self-Hosted on Ubuntu Server

#### Step 1: Server Preparation

\`\`\`bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install required packages
sudo apt install -y curl git build-essential

# Install Node.js 20.x LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node --version  # Should show v20.x.x
npm --version   # Should show 10.x.x

# Install PostgreSQL 15
sudo apt install -y postgresql-15 postgresql-contrib-15

# Install Redis (optional but recommended)
sudo apt install -y redis-server

# Install Nginx
sudo apt install -y nginx

# Install PM2 for process management
sudo npm install -g pm2
\`\`\`

#### Step 2: Database Setup

\`\`\`bash
# Switch to postgres user
sudo -i -u postgres

# Create database and user
psql
\`\`\`

\`\`\`sql
-- Create database
CREATE DATABASE iferp_conference;

-- Create user with password
CREATE USER iferp_user WITH ENCRYPTED PASSWORD 'your_secure_password_here';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE iferp_conference TO iferp_user;

-- Connect to database
\c iferp_conference

-- Grant schema privileges
GRANT ALL ON SCHEMA public TO iferp_user;

-- Exit psql
\q
\`\`\`

\`\`\`bash
# Exit postgres user
exit

# Configure PostgreSQL for remote connections (if needed)
sudo nano /etc/postgresql/15/main/postgresql.conf
# Set: listen_addresses = 'localhost'

sudo nano /etc/postgresql/15/main/pg_hba.conf
# Add: host    iferp_conference    iferp_user    127.0.0.1/32    md5

# Restart PostgreSQL
sudo systemctl restart postgresql
\`\`\`

#### Step 3: Application Deployment

\`\`\`bash
# Create application directory
sudo mkdir -p /var/www/iferp
sudo chown -R $USER:$USER /var/www/iferp

# Clone repository (or upload files)
cd /var/www/iferp
git clone https://github.com/yourorg/iferp-conference.git .

# Or upload files via SCP:
# scp -r ./local-project/* user@server:/var/www/iferp/

# Install dependencies
npm install --production

# Create .env.production file
nano .env.production
\`\`\`

**.env.production:**
\`\`\`bash
# Application
NODE_ENV=production
APP_URL=https://yourhost.com
PORT=3000

# Database
DATABASE_URL="postgresql://iferp_user:your_secure_password_here@localhost:5432/iferp_conference?schema=public"

# Security
SESSION_SECRET="generate-a-secure-random-string-here"
JWT_SECRET="generate-another-secure-random-string-here"

# Email (configure your SMTP provider)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
EMAIL_FROM=noreply@yourhost.com

# File Storage (configure your storage provider)
# Option 1: Local storage
STORAGE_TYPE=local
STORAGE_PATH=/var/www/iferp/uploads

# Option 2: AWS S3
# STORAGE_TYPE=s3
# AWS_ACCESS_KEY_ID=your_access_key
# AWS_SECRET_ACCESS_KEY=your_secret_key
# AWS_REGION=us-east-1
# AWS_BUCKET=iferp-files

# Payment Gateways (configure as needed)
# Razorpay (India)
RAZORPAY_KEY_ID=your_razorpay_key
RAZORPAY_KEY_SECRET=your_razorpay_secret

# Stripe (International)
STRIPE_PUBLIC_KEY=your_stripe_public_key
STRIPE_SECRET_KEY=your_stripe_secret_key

# CCAvenue (India alternative)
CCAVENUE_MERCHANT_ID=your_merchant_id
CCAVENUE_ACCESS_CODE=your_access_code
CCAVENUE_WORKING_KEY=your_working_key

# Redis (optional)
REDIS_URL=redis://localhost:6379

# Plagiarism Check (optional)
TURNITIN_API_KEY=your_turnitin_api_key
TURNITIN_API_URL=https://api.turnitin.com
\`\`\`

\`\`\`bash
# Generate Prisma Client
npx prisma generate

# Run database migrations
npx prisma migrate deploy

# Seed initial data (optional)
npx prisma db seed

# Build application
npm run build

# Test the build locally
npm start
# Visit http://localhost:3000 to verify

# Create uploads directory
mkdir -p /var/www/iferp/uploads
chmod 755 /var/www/iferp/uploads
\`\`\`

#### Step 4: PM2 Process Management

\`\`\`bash
# Create PM2 ecosystem file
nano ecosystem.config.js
\`\`\`

**ecosystem.config.js:**
\`\`\`javascript
module.exports = {
  apps: [{
    name: 'iferp-conference',
    script: 'npm',
    args: 'start',
    cwd: '/var/www/iferp',
    instances: 4, // Use 'max' for all CPU cores
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: '/var/www/iferp/logs/error.log',
    out_file: '/var/www/iferp/logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env_production: {
      NODE_ENV: 'production'
    }
  }]
}
\`\`\`

\`\`\`bash
# Create logs directory
mkdir -p /var/www/iferp/logs

# Start application with PM2
pm2 start ecosystem.config.js --env production

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
# Follow the command output instructions

# Monitor application
pm2 monit

# View logs
pm2 logs iferp-conference

# Other PM2 commands
pm2 status           # Check status
pm2 restart all      # Restart application
pm2 stop all         # Stop application
pm2 delete all       # Remove from PM2
\`\`\`

#### Step 5: Nginx Configuration

\`\`\`bash
# Create Nginx configuration
sudo nano /etc/nginx/sites-available/iferp
\`\`\`

**/etc/nginx/sites-available/iferp:**
\`\`\`nginx
# Rate limiting zone
limit_req_zone $binary_remote_addr zone=api_limit:10m rate=100r/m;
limit_req_zone $binary_remote_addr zone=general_limit:10m rate=1000r/h;

# Upstream Node.js application
upstream iferp_backend {
    least_conn;
    server 127.0.0.1:3000 max_fails=3 fail_timeout=30s;
    server 127.0.0.1:3001 max_fails=3 fail_timeout=30s backup;
    keepalive 64;
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name yourhost.com www.yourhost.com;
    
    # ACME challenge for Let's Encrypt
    location ^~ /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }
    
    location / {
        return 301 https://$server_name$request_uri;
    }
}

# HTTPS server
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name yourhost.com www.yourhost.com;
    
    # SSL certificates (Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/yourhost.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourhost.com/privkey.pem;
    
    # SSL configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;
    
    # Security headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    
    # Logging
    access_log /var/log/nginx/iferp_access.log;
    error_log /var/log/nginx/iferp_error.log;
    
    # File upload size limit
    client_max_body_size 50M;
    client_body_timeout 120s;
    
    # Serve static files
    location /_next/static/ {
        alias /var/www/iferp/.next/static/;
        expires 1y;
        access_log off;
        add_header Cache-Control "public, immutable";
    }
    
    location /uploads/ {
        alias /var/www/iferp/uploads/;
        expires 1y;
        access_log off;
        add_header Cache-Control "public";
    }
    
    # API rate limiting
    location /api/ {
        limit_req zone=api_limit burst=20 nodelay;
        limit_req_status 429;
        
        proxy_pass http://iferp_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 120s;
        proxy_read_timeout 120s;
    }
    
    # General application
    location / {
        limit_req zone=general_limit burst=50 nodelay;
        
        proxy_pass http://iferp_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
\`\`\`

\`\`\`bash
# Enable site
sudo ln -s /etc/nginx/sites-available/iferp /etc/nginx/sites-enabled/

# Remove default site
sudo rm /etc/nginx/sites-enabled/default

# Test Nginx configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx

# Enable Nginx to start on boot
sudo systemctl enable nginx
\`\`\`

#### Step 6: SSL Certificate (Let's Encrypt)

\`\`\`bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtain SSL certificate
sudo certbot --nginx -d yourhost.com -d www.yourhost.com

# Follow prompts:
# - Enter email address
# - Agree to terms
# - Choose redirect option (2)

# Test certificate renewal
sudo certbot renew --dry-run

# Certbot will auto-renew certificates
# Check cron job:
sudo systemctl status certbot.timer
\`\`\`

#### Step 7: Firewall Configuration

\`\`\`bash
# Install UFW (if not installed)
sudo apt install -y ufw

# Configure firewall
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Enable firewall
sudo ufw enable

# Check status
sudo ufw status verbose
\`\`\`

#### Step 8: Database Backup Setup

\`\`\`bash
# Create backup directory
sudo mkdir -p /var/backups/iferp
sudo chown -R $USER:$USER /var/backups/iferp

# Create backup script
nano /var/backups/iferp/backup.sh
\`\`\`

**/var/backups/iferp/backup.sh:**
\`\`\`bash
#!/bin/bash

# Configuration
DB_NAME="iferp_conference"
DB_USER="iferp_user"
BACKUP_DIR="/var/backups/iferp"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/backup_$DATE.sql.gz"
RETENTION_DAYS=30

# Create backup
PGPASSWORD="your_secure_password_here" pg_dump -U $DB_USER -h localhost $DB_NAME | gzip > $BACKUP_FILE

# Check if backup was successful
if [ $? -eq 0 ]; then
    echo "$(date): Backup successful - $BACKUP_FILE" >> $BACKUP_DIR/backup.log
    
    # Remove backups older than retention period
    find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +$RETENTION_DAYS -delete
    
    # Optional: Upload to S3
    # aws s3 cp $BACKUP_FILE s3://your-backup-bucket/iferp/
else
    echo "$(date): Backup FAILED" >> $BACKUP_DIR/backup.log
    exit 1
fi
\`\`\`

\`\`\`bash
# Make script executable
chmod +x /var/backups/iferp/backup.sh

# Test backup
/var/backups/iferp/backup.sh

# Add to crontab for daily backups at 2 AM
crontab -e
\`\`\`

Add this line to crontab:
\`\`\`bash
0 2 * * * /var/backups/iferp/backup.sh
\`\`\`

---

### Option 2: Docker Deployment

#### Step 1: Install Docker

\`\`\`bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo apt install -y docker-compose

# Add user to docker group
sudo usermod -aG docker $USER
newgrp docker

# Verify installation
docker --version
docker-compose --version
\`\`\`

#### Step 2: Create Docker Configuration

**Dockerfile:**
\`\`\`dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies
RUN npm ci

# Copy application code
COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Build application
RUN npm run build

# Production image
FROM node:20-alpine

WORKDIR /app

# Copy built application
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/public ./public

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001
RUN chown -R nextjs:nodejs /app

USER nextjs

EXPOSE 3000

CMD ["npm", "start"]
\`\`\`

**docker-compose.yml:**
\`\`\`yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: iferp_db
    restart: unless-stopped
    environment:
      POSTGRES_DB: iferp_conference
      POSTGRES_USER: iferp_user
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U iferp_user"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: iferp_redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    command: redis-server --appendonly yes
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 3s
      retries: 5

  app:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: iferp_app
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    environment:
      NODE_ENV: production
      DATABASE_URL: postgresql://iferp_user:${DB_PASSWORD}@postgres:5432/iferp_conference
      REDIS_URL: redis://redis:6379
      SESSION_SECRET: ${SESSION_SECRET}
      JWT_SECRET: ${JWT_SECRET}
    ports:
      - "3000:3000"
    volumes:
      - ./uploads:/app/uploads
    healthcheck:
      test: ["CMD", "wget", "--spider", "-q", "http://localhost:3000/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  nginx:
    image: nginx:alpine
    container_name: iferp_nginx
    restart: unless-stopped
    depends_on:
      - app
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./certbot/conf:/etc/letsencrypt:ro
      - ./certbot/www:/var/www/certbot:ro
    command: "/bin/sh -c 'while :; do sleep 6h & wait $${!}; nginx -s reload; done & nginx -g \"daemon off;\"'"

  certbot:
    image: certbot/certbot
    container_name: iferp_certbot
    volumes:
      - ./certbot/conf:/etc/letsencrypt
      - ./certbot/www:/var/www/certbot
    entrypoint: "/bin/sh -c 'trap exit TERM; while :; do certbot renew; sleep 12h & wait $${!}; done;'"

volumes:
  postgres_data:
  redis_data:
\`\`\`

**.env.docker:**
\`\`\`bash
DB_PASSWORD=your_secure_db_password
SESSION_SECRET=your_session_secret
JWT_SECRET=your_jwt_secret
\`\`\`

#### Step 3: Deploy with Docker

\`\`\`bash
# Create necessary directories
mkdir -p uploads certbot/conf certbot/www

# Start services
docker-compose up -d

# Run database migrations
docker-compose exec app npx prisma migrate deploy

# Seed database (optional)
docker-compose exec app npx prisma db seed

# View logs
docker-compose logs -f app

# Check status
docker-compose ps

# Stop services
docker-compose down

# Rebuild after code changes
docker-compose up -d --build
\`\`\`

---

## Post-Deployment Tasks

### 1. Create Admin Account

\`\`\`bash
# SSH into server or use docker exec
# Then run:
node scripts/create-admin.js

# Or manually via psql:
psql -U iferp_user -d iferp_conference
\`\`\`

\`\`\`sql
INSERT INTO "User" (id, email, "passwordHash", "firstName", "lastName", roles, "isEmailVerified", "createdAt", "updatedAt")
VALUES (
  gen_random_uuid(),
  'admin@yourhost.com',
  '$2a$12$encrypted_password_hash_here', -- Use bcrypt to generate
  'Admin',
  'User',
  ARRAY['ADMIN']::\"UserRole\"[],
  true,
  NOW(),
  NOW()
);
\`\`\`

### 2. Configure Email Templates

\`\`\`bash
# Create default email templates
node scripts/seed-email-templates.js
\`\`\`

### 3. Configure Payment Gateways

1. Log in as admin
2. Navigate to Settings > Payment Gateways
3. Configure Razorpay, Stripe, or CCAvenue
4. Test payment gateways

### 4. Set Up Monitoring

\`\`\`bash
# Install monitoring tools
sudo apt install -y htop nethogs iotop

# Set up log rotation
sudo nano /etc/logrotate.d/iferp
\`\`\`

**/etc/logrotate.d/iferp:**
\`\`\`
/var/www/iferp/logs/*.log {
    daily
    missingok
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 www-data www-data
    sharedscripts
    postrotate
        pm2 reloadLogs
    endscript
}
\`\`\`

### 5. Performance Optimization

\`\`\`bash
# Enable Redis caching (if using Redis)
# Update .env.production:
REDIS_ENABLED=true
REDIS_URL=redis://localhost:6379

# Configure Node.js memory limit
# Update ecosystem.config.js:
max_memory_restart: '2G'

# Enable compression in Nginx (already in config)
# Enable HTTP/2 (already in config)

# Optimize PostgreSQL
sudo nano /etc/postgresql/15/main/postgresql.conf
\`\`\`

**PostgreSQL optimizations:**
\`\`\`conf
# Connections
max_connections = 200

# Memory
shared_buffers = 2GB
effective_cache_size = 6GB
maintenance_work_mem = 512MB
work_mem = 10MB

# Checkpoints
checkpoint_completion_target = 0.9
wal_buffers = 16MB
\`\`\`

\`\`\`bash
# Restart PostgreSQL
sudo systemctl restart postgresql
\`\`\`

---

## Maintenance Tasks

### Application Updates

\`\`\`bash
# Pull latest code
cd /var/www/iferp
git pull origin main

# Install new dependencies
npm install --production

# Run migrations
npx prisma migrate deploy

# Rebuild application
npm run build

# Restart with PM2
pm2 restart all

# Or with Docker:
docker-compose pull
docker-compose up -d --build
\`\`\`

### Database Maintenance

\`\`\`bash
# Vacuum database (monthly)
psql -U iferp_user -d iferp_conference -c "VACUUM ANALYZE;"

# Reindex database (quarterly)
psql -U iferp_user -d iferp_conference -c "REINDEX DATABASE iferp_conference;"

# Check database size
psql -U iferp_user -d iferp_conference -c "SELECT pg_size_pretty(pg_database_size('iferp_conference'));"
\`\`\`

### Backup Restoration

\`\`\`bash
# Stop application
pm2 stop all

# Restore from backup
gunzip < /var/backups/iferp/backup_YYYYMMDD_HHMMSS.sql.gz | psql -U iferp_user -d iferp_conference

# Start application
pm2 start all
\`\`\`

---

## Troubleshooting

### Check Application Logs
\`\`\`bash
# PM2 logs
pm2 logs iferp-conference

# Nginx logs
sudo tail -f /var/log/nginx/iferp_error.log

# PostgreSQL logs
sudo tail -f /var/log/postgresql/postgresql-15-main.log

# Docker logs
docker-compose logs -f app
\`\`\`

### Common Issues

**Issue: Database connection error**
\`\`\`bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Test connection
psql -U iferp_user -h localhost -d iferp_conference

# Check DATABASE_URL in .env.production
\`\`\`

**Issue: Out of memory**
\`\`\`bash
# Check memory usage
free -h
pm2 list

# Increase memory limit in ecosystem.config.js
max_memory_restart: '2G'

# Restart
pm2 restart all
\`\`\`

**Issue: SSL certificate renewal failed**
\`\`\`bash
# Check Certbot status
sudo certbot certificates

# Manual renewal
sudo certbot renew --force-renewal

# Check Nginx configuration
sudo nginx -t
\`\`\`

---

## Security Checklist

- [ ] Firewall configured (UFW enabled)
- [ ] SSH key-based authentication
- [ ] Disable root login
- [ ] PostgreSQL not exposed to internet
- [ ] Strong database passwords
- [ ] SSL certificates installed and auto-renewing
- [ ] Security headers configured in Nginx
- [ ] Regular security updates applied
- [ ] Rate limiting configured
- [ ] File upload validation enabled
- [ ] CORS properly configured
- [ ] Environment variables secured
- [ ] Backup system tested
- [ ] Monitoring alerts configured

---

## Performance Checklist

- [ ] Nginx caching configured
- [ ] Redis caching enabled
- [ ] Database indexes created
- [ ] Image optimization enabled
- [ ] Gzip compression enabled
- [ ] HTTP/2 enabled
- [ ] CDN configured (if applicable)
- [ ] Database connection pooling configured
- [ ] PM2 cluster mode enabled
- [ ] Log rotation configured

---

## Support

For deployment issues:
- Check logs first
- Review this guide
- Contact: devops@iferp.org
