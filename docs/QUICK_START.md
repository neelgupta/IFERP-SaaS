# Quick Start Guide - IFERP SaaS Platform

Get the IFERP platform running in 5 minutes with Docker.

## Prerequisites

- Docker Desktop (https://www.docker.com/products/docker-desktop)
- Git

## One-Command Setup

\`\`\`bash
# 1. Clone and navigate
git clone https://github.com/yourusername/iferp-saas.git
cd iferp-saas

# 2. Copy and configure environment
cp .env.example .env.local

# 3. Start everything
docker-compose up -d

# 4. Run migrations
docker-compose exec app npx prisma migrate deploy

# Done! Access http://localhost:3000
\`\`\`

## Default Access

| Service | URL | Credentials |
|---------|-----|-------------|
| Application | http://localhost:3000 | See demo users below |
| pgAdmin | http://localhost:5050 | admin@example.com / admin |
| API | http://localhost:3000/api | Token-based auth |
| Database | localhost:5432 | iferp_user / password |

## Default Demo Users

\`\`\`
Admin:
  Email: admin@iferp.org
  Password: admin123

Sales Team:
  Email: sales@iferp.org
  Password: sales123

Reviewer:
  Email: reviewer@iferp.org
  Password: reviewer123
\`\`\`

## Common Commands

\`\`\`bash
# View logs
docker-compose logs -f app

# Stop everything
docker-compose down

# Reset database (⚠️ loses data)
docker-compose down -v
docker-compose up -d
docker-compose exec app npx prisma migrate deploy

# Access database shell
docker-compose exec postgres psql -U iferp_user -d iferp_platform

# Prisma Studio (web UI for database)
docker-compose exec app npx prisma studio
\`\`\`

## Troubleshooting

**Port 3000 already in use?**
\`\`\`bash
# Change in docker-compose.yml ports: "3000:3000" → "3001:3000"
\`\`\`

**Database won't connect?**
\`\`\`bash
docker-compose logs postgres
docker-compose restart postgres
\`\`\`

**Need to add more time for first startup?**
\`\`\`bash
docker-compose up  # Don't use -d, watch the logs
# Wait for "ready to accept connections"
\`\`\`

## Next Steps

- Read [DEPLOYMENT_GUIDE.md](../DEPLOYMENT_GUIDE.md) for production setup
- See [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) for database structure
- Check [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for API reference
