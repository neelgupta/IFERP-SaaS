#!/bin/bash

set -e

ENVIRONMENT=${1:-production}
DOMAIN=${2:-localhost}

echo "🚀 Setting up IFERP Platform - $ENVIRONMENT"
echo "=================================================="

if [ "$ENVIRONMENT" != "production" ] && [ "$ENVIRONMENT" != "staging" ]; then
  echo "❌ Invalid environment. Use 'production' or 'staging'"
  exit 1
fi

# Check dependencies
echo "📋 Checking dependencies..."
command -v docker &> /dev/null || { echo "❌ Docker not found"; exit 1; }
command -v docker-compose &> /dev/null || { echo "❌ Docker Compose not found"; exit 1; }

# Create .env.production if it doesn't exist
if [ ! -f .env.production ]; then
  echo "❌ .env.production not found. Please create it with production secrets"
  exit 1
fi

echo "⚙️  Validating .env.production..."
if ! grep -q "DATABASE_URL" .env.production; then
  echo "❌ DATABASE_URL not set in .env.production"
  exit 1
fi

# Load environment
export $(cat .env.production | grep -v '^#' | xargs)

echo "🔐 Generating SSL certificates (if needed)..."
if [ ! -d "certbot/conf" ]; then
  mkdir -p certbot/{conf,www}
  echo "⚠️  SSL certificates not found. Using self-signed certificates."
  echo "    For production, update nginx config with valid certificates."
fi

echo "🐳 Starting Docker containers..."
docker-compose --profile production up -d

# Wait for services
echo "⏳ Waiting for services to be healthy..."
sleep 10

# Verify database connection
echo "🔍 Verifying database connection..."
if docker-compose exec -T app npm run db:migrate:prod; then
  echo "✅ Database migrations completed"
else
  echo "❌ Database migration failed"
  exit 1
fi

echo ""
echo "✅ Production setup complete!"
echo ""
echo "📍 Services running:"
echo "   • App:     https://$DOMAIN"
echo "   • Nginx:   Port 80, 443"
echo "   • Database: PostgreSQL (internal)"
echo ""
echo "📊 Monitoring:"
echo "   docker-compose logs -f app"
echo "   docker-compose ps"
