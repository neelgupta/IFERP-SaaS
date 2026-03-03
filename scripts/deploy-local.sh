#!/bin/bash

# ================================
# Local PostgreSQL Deployment Script
# ================================

set -e

echo "🚀 IFERP Platform - Local Deployment"
echo "======================================"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if docker-compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Create .env files if they don't exist
if [ ! -f ".env.local" ]; then
    echo "📝 Creating .env.local from .env.development..."
    cp .env.development .env.local
fi

# Build images
echo "🏗️  Building Docker images..."
docker-compose build

# Start services
echo "🚀 Starting services..."
docker-compose up -d

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
sleep 10

# Run database setup
echo "📊 Setting up database..."
docker-compose exec -T app npm run db:generate
docker-compose exec -T app npm run db:migrate:prod

# Create default organization
echo "🏢 Creating default organization..."
docker-compose exec -T app npm run tenant:create-default

echo ""
echo "✅ Deployment completed!"
echo ""
echo "📋 Services running:"
echo "   - App: http://localhost:3000"
echo "   - pgAdmin: http://localhost:5050"
echo "   - PostgreSQL: localhost:5432"
echo ""
echo "🔐 Database Credentials:"
echo "   - User: iferp_user"
echo "   - Password: (check .env.local)"
echo ""
echo "📖 Next steps:"
echo "   1. Access the app at http://localhost:3000"
echo "   2. pgAdmin: admin@example.com / admin (see .env.local)"
echo "   3. View logs: docker-compose logs -f app"
echo ""
