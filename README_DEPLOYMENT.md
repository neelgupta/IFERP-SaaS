# IFERP Platform - Quick Start Deployment Guide

## Prerequisites

- Node.js 20+ LTS
- PostgreSQL 15+
- Git

## Local Development (5 Minutes)

\`\`\`bash
# 1. Clone repository
git clone https://github.com/your-org/iferp-platform.git
cd iferp-platform

# 2. Install dependencies
npm install

# 3. Setup environment
cp .env.example .env.local
# Edit .env.local with your database credentials

# 4. Setup database
createdb iferp_platform
npx prisma migrate deploy
npx prisma generate

# 5. Create admin user
node scripts/create-admin.js

# 6. Start development server
npm run dev

# Access at http://localhost:3000
\`\`\`

## Docker Deployment (3 Minutes)

\`\`\`bash
# 1. Clone and configure
git clone https://github.com/your-org/iferp-platform.git
cd iferp-platform
cp .env.example .env.local

# 2. Generate secrets
echo "SESSION_SECRET=$(openssl rand -hex 32)" >> .env.local
echo "JWT_SECRET=$(openssl rand -hex 32)" >> .env.local
echo "DB_PASSWORD=$(openssl rand -hex 16)" >> .env.local

# 3. Start services
docker-compose up -d

# 4. Initialize database
docker-compose exec app npx prisma migrate deploy
docker-compose exec app node scripts/create-admin.js

# 5. Access
# Application: http://localhost:3000
# pgAdmin: http://localhost:5050
\`\`\`

## Production Deployment

See comprehensive guides:
- [Self-Hosted Deployment Guide](docs/SELF_HOSTED_DEPLOYMENT.md)
- [Developer Documentation](docs/DEVELOPER_DOCUMENTATION.md)
- [API Documentation](docs/API_DOCUMENTATION.md)

## Environment Variables

Key variables to configure:

\`\`\`bash
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/iferp_platform"

# Security (generate with: openssl rand -hex 32)
SESSION_SECRET="your-64-char-hex-string"
JWT_SECRET="your-64-char-hex-string"

# Multi-tenant
PLATFORM_DOMAIN="your-platform.com"

# Email
SMTP_HOST="smtp.gmail.com"
SMTP_USER="your-email@gmail.com"
SMTP_PASSWORD="your-app-password"

# Payment (optional)
STRIPE_SECRET_KEY="sk_live_xxx"
RAZORPAY_KEY_ID="rzp_live_xxx"
\`\`\`

## Database Commands

\`\`\`bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate deploy

# Create new migration
npx prisma migrate dev --name description

# Reset database (WARNING: deletes all data)
npx prisma migrate reset

# Open Prisma Studio (database GUI)
npx prisma studio
\`\`\`

## Application Commands

\`\`\`bash
# Development
npm run dev

# Build
npm run build

# Production
npm start

# Linting
npm run lint

# Type check
npm run type-check
\`\`\`

## Troubleshooting

### Database Connection Error

\`\`\`bash
# Check PostgreSQL is running
sudo systemctl status postgresql

# Test connection
psql -U iferp_user -h localhost -d iferp_platform

# Verify DATABASE_URL in .env.local
\`\`\`

### Port Already in Use

\`\`\`bash
# Find process using port 3000
lsof -i :3000

# Kill process
kill -9 <PID>

# Or use different port
PORT=3001 npm run dev
\`\`\`

### Prisma Client Not Generated

\`\`\`bash
# Regenerate client
npx prisma generate

# Clear cache
rm -rf node_modules/.prisma
npm install
\`\`\`

## Support

- Documentation: [docs/](docs/)
- Issues: https://github.com/your-org/iferp-platform/issues
- Email: support@your-platform.com
