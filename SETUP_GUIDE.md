# IFERP SaaS Platform - Setup Guide

## Initial Setup Checklist

### 1. Development Environment Setup

- [ ] Clone repository: `git clone <repo-url>`
- [ ] Install Node.js 20+ from https://nodejs.org
- [ ] Install PostgreSQL 15 from https://www.postgresql.org
- [ ] Install Docker Desktop (optional, for containerized development)
- [ ] Run `npm install` to install dependencies
- [ ] Copy `.env.development` to `.env.local`
- [ ] Create PostgreSQL database: `createdb iferp_development`
- [ ] Update DATABASE_URL in `.env.local` with your local connection string
- [ ] Run `npm run db:migrate` to setup database schema
- [ ] Run `npm run db:seed` to populate sample data
- [ ] Start development server: `npm run dev`
- [ ] Access http://localhost:3000

### 2. Production Environment Setup

**Choose one:**

#### Option A: Self-Hosted VPS (Ubuntu 22.04)
- [ ] Provision VPS (2+ vCPU, 4+ GB RAM, 20+ GB SSD)
- [ ] SSH into server and run initial setup
- [ ] Install Node.js, PostgreSQL, and Nginx
- [ ] Create database and user
- [ ] Clone repository and setup environment files
- [ ] Run migrations and deploy
- [ ] Configure SSL certificates
- [ ] Setup monitoring and backups

#### Option B: Docker-based Deployment
- [ ] Install Docker and Docker Compose
- [ ] Create `.env.local` from `.env.example`
- [ ] Run `docker-compose up -d`
- [ ] Application starts automatically
- [ ] Runs on http://localhost:3000

#### Option C: Supabase Hosting
- [ ] Create Supabase project at https://supabase.com
- [ ] Get connection string from project settings
- [ ] Update DATABASE_URL in environment
- [ ] No manual PostgreSQL setup needed
- [ ] Deploy application code to Vercel, Railway, or similar

---

## Configuration Reference

### Environment Variables by Use Case

#### Development (.env.development)
\`\`\`bash
NODE_ENV=development
DATABASE_URL=postgresql://postgres:password@localhost:5432/iferp_development
NEXT_PUBLIC_APP_URL=http://localhost:3000
JWT_SECRET=dev-secret-key-can-be-anything
SESSION_SECRET=dev-session-secret-can-be-anything
\`\`\`

#### Production (.env.production)
\`\`\`bash
NODE_ENV=production
DATABASE_URL=postgresql://iferp_user:SecurePassword@db.example.com:5432/iferp_production
NEXT_PUBLIC_APP_URL=https://yourdomain.com
NEXT_PUBLIC_API_URL=https://yourdomain.com/api
JWT_SECRET=<generate-with: openssl rand -base64 32>
SESSION_SECRET=<generate-with: openssl rand -base64 32>
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=<sendgrid-api-key>
\`\`\`

#### Docker (.env.docker)
\`\`\`bash
NODE_ENV=production
DATABASE_URL=postgresql://iferp_user:iferp_secure_password@postgres:5432/iferp_platform
REDIS_URL=redis://redis:6379
NEXT_PUBLIC_APP_URL=http://localhost:3000
JWT_SECRET=generate-secure-key
SESSION_SECRET=generate-secure-key
\`\`\`

---

## Step-by-Step Deployment

### Local Development Deployment

\`\`\`bash
# 1. Setup
git clone <repo>
cd iferp-saas
npm install

# 2. Database
cp .env.development .env.local
# Edit DATABASE_URL to match your local PostgreSQL
npm run db:generate
npm run db:migrate
npm run db:seed

# 3. Run
npm run dev

# 4. Access
# http://localhost:3000
\`\`\`

**Time: ~10 minutes**

### Self-Hosted VPS Deployment

\`\`\`bash
# 1. Connect to VPS
ssh ubuntu@your-vps-ip

# 2. Install system dependencies
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs postgresql-15 nginx

# 3. Create database
sudo -u postgres psql
# Inside psql:
CREATE DATABASE iferp_production;
CREATE USER iferp_user WITH PASSWORD 'StrongPassword123';
GRANT ALL PRIVILEGES ON DATABASE iferp_production TO iferp_user;
\q

# 4. Clone and setup app
git clone <repo> /opt/iferp
cd /opt/iferp
cp .env.production .env.local
# Edit .env.local with production values
nano .env.local

# 5. Install and build
npm install --production
npm run build
npm run db:migrate:prod

# 6. Start with PM2
sudo npm install -g pm2
pm2 start npm --name "iferp" -- start
pm2 startup
pm2 save

# 7. Configure Nginx (see DEPLOYMENT_GUIDE.md for config)

# 8. Setup SSL
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot certonly --nginx -d yourdomain.com
\`\`\`

**Time: ~30 minutes**

### Docker-Compose Deployment

\`\`\`bash
# 1. Clone
git clone <repo>
cd iferp-saas

# 2. Setup environment
cp .env.example .env.local
# Edit .env.local with your values
nano .env.local

# 3. Start
docker-compose up -d

# 4. Run migrations
docker-compose exec app npm run db:migrate:prod
docker-compose exec app npm run tenant:create-default

# 5. Access
# http://localhost:3000
# pgAdmin: http://localhost:5050 (admin@example.com / admin)
\`\`\`

**Time: ~5 minutes**

---

## File Structure Overview

\`\`\`
iferp-saas/
├── app/                    # Next.js app directory
│   ├── (dashboard)/       # Admin dashboard routes
│   ├── api/               # API routes
│   ├── login/             # Authentication pages
│   └── layout.tsx         # Root layout
├── components/            # React components
│   ├── ui/               # shadcn/ui components
│   └── admin/            # Admin-specific components
├── lib/                   # Utility functions
│   ├── db.ts             # Database connection
│   ├── prisma-client.ts  # Prisma client instance
│   └── auth.ts           # Authentication utilities
├── prisma/               # Database schema
│   ├── schema.prisma     # Main database schema
│   └── migrations/       # Migration history
├── public/               # Static assets
├── scripts/              # Utility scripts
│   ├── seed-database.ts  # Database seeding
│   ├── deploy-local.sh   # Local deployment
│   └── backup-database.sh # Database backup
├── .env.example          # Environment template
├── docker-compose.yml    # Docker services
├── Dockerfile            # Application container
├── next.config.mjs       # Next.js configuration
├── package.json          # Dependencies
└── README.md             # Project documentation
\`\`\`

---

## Post-Deployment Checklist

### Application Setup

- [ ] User registration working
- [ ] Email sending configured
- [ ] Admin dashboard accessible
- [ ] Database backups running
- [ ] SSL certificate valid
- [ ] Application logs monitored
- [ ] Error tracking (Sentry) configured
- [ ] Analytics enabled

### Security

- [ ] Strong passwords set for all users
- [ ] JWT_SECRET and SESSION_SECRET are secure
- [ ] Database user has minimal necessary privileges
- [ ] SSH key-based authentication for VPS
- [ ] Firewall rules configured
- [ ] Rate limiting enabled
- [ ] HTTPS enforced
- [ ] CORS properly configured

### Performance

- [ ] Database indexes verified
- [ ] Connection pooling configured
- [ ] Redis cache enabled (if applicable)
- [ ] CDN configured for static assets
- [ ] Application performance monitored
- [ ] Database query performance reviewed
- [ ] Memory usage monitored
- [ ] CPU usage monitored

### Operations

- [ ] Backup strategy documented
- [ ] Backup schedule configured
- [ ] Disaster recovery plan created
- [ ] Team trained on deployment process
- [ ] Documentation updated
- [ ] Monitoring alerts configured
- [ ] On-call rotation established
- [ ] Change management process defined

---

## Common Setup Issues

### Issue: "Database connection refused"
**Solution:**
\`\`\`bash
# Check PostgreSQL is running
psql -U postgres -d postgres -c "SELECT 1"

# Check DATABASE_URL format
echo $DATABASE_URL

# Verify user permissions
psql -U iferp_user -d iferp_production -c "SELECT 1"
\`\`\`

### Issue: "Prisma client not found"
**Solution:**
\`\`\`bash
npm run db:generate
npm install @prisma/client
\`\`\`

### Issue: "Migration failed"
**Solution:**
\`\`\`bash
# Check migration status
npx prisma migrate status

# Reset if needed (WARNING: deletes data)
npm run db:reset

# Or create new migration
npm run db:migrate -- --name fix_issue
\`\`\`

### Issue: "Port 3000 already in use"
**Solution:**
\`\`\`bash
# Find and kill process
lsof -i :3000
kill -9 <PID>

# Or use different port
PORT=3001 npm run dev
\`\`\`

---

## Next Steps After Setup

1. **Create Admin User**
   \`\`\`bash
   npm run tenant:create-default
   \`\`\`

2. **Configure Email** (for sending notifications)
   - Setup SendGrid, Gmail, or another SMTP provider
   - Add credentials to environment variables

3. **Setup Backup Strategy**
   - Configure daily database backups
   - Test restore procedures

4. **Configure Monitoring**
   - Setup application error tracking (Sentry, etc.)
   - Configure uptime monitoring
   - Setup alerts for critical issues

5. **Enable SSL/TLS**
   - For production, setup HTTPS
   - Obtain certificate (Let's Encrypt, AWS Certificate Manager, etc.)
   - Configure renewal automation

6. **Scale for Production**
   - Setup load balancer if multiple instances needed
   - Configure database backups and replication
   - Setup CDN for static assets
   - Implement caching layer (Redis)

---

## Documentation Links

- **Prisma**: https://www.prisma.io/docs
- **Next.js**: https://nextjs.org/docs
- **PostgreSQL**: https://www.postgresql.org/docs
- **Docker**: https://docs.docker.com
- **nginx**: https://nginx.org/en/docs

---

## Support & Resources

- GitHub Issues: https://github.com/your-org/iferp-saas/issues
- Documentation: See DEPLOYMENT_GUIDE.md
- Email: support@yourdomain.com
