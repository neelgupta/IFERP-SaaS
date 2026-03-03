#!/bin/bash

# ================================
# Production PostgreSQL Deployment Script
# ================================

set -e

echo "🚀 IFERP Platform - Production Deployment"
echo "=========================================="

# Check environment
if [ ! -f ".env.production" ]; then
    echo "❌ .env.production not found!"
    echo "📝 Please create .env.production with your configuration"
    exit 1
fi

# Validate required environment variables
required_vars=("DATABASE_URL" "JWT_SECRET" "SESSION_SECRET" "APP_URL")
for var in "${required_vars[@]}"; do
    if ! grep -q "^$var=" .env.production; then
        echo "❌ Missing required variable: $var in .env.production"
        exit 1
    fi
done

echo "✅ Environment validation passed"

# Build production image
echo "🏗️  Building production Docker image..."
docker build -t iferp-app:latest .

# Stop existing container
echo "⏹️  Stopping existing deployment..."
docker-compose -f docker-compose.yml down 2>/dev/null || true

# Start production services
echo "🚀 Starting production services..."
docker-compose --profile production up -d

# Wait for services
echo "⏳ Waiting for services to be ready..."
sleep 15

# Run migrations
echo "📊 Running database migrations..."
docker exec iferp_app npx prisma migrate deploy

echo ""
echo "✅ Production deployment completed!"
echo ""
echo "📋 Services running:"
echo "   - App: https://your-domain.com (via Nginx)"
echo "   - pgAdmin: http://localhost:5050"
echo ""
echo "📖 Commands:"
echo "   - View logs: docker-compose logs -f app"
echo "   - Database backup: docker exec iferp_postgres pg_dump -U iferp_user -d iferp_platform > backup.sql"
echo ""
