#!/bin/bash

set -e

echo "🚀 Setting up IFERP Platform - Local Development"
echo "=================================================="

# Check dependencies
echo "📋 Checking dependencies..."
command -v docker &> /dev/null || { echo "❌ Docker not found. Please install Docker."; exit 1; }
command -v docker-compose &> /dev/null || { echo "❌ Docker Compose not found. Please install Docker Compose."; exit 1; }
command -v node &> /dev/null || { echo "❌ Node.js not found. Please install Node.js."; exit 1; }
command -v npm &> /dev/null || { echo "❌ npm not found. Please install npm."; exit 1; }

echo "✅ All dependencies found"

# Create .env.local if it doesn't exist
if [ ! -f .env.local ]; then
  echo "📝 Creating .env.local from template..."
  cp .env.local .env.local 2>/dev/null || echo "Note: .env.local template not found, using defaults"
fi

# Install Node dependencies
echo "📦 Installing Node dependencies..."
npm ci

# Start Docker services
echo "🐳 Starting Docker containers..."
docker-compose up -d postgres redis pgadmin

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
for i in {1..30}; do
  if docker-compose exec -T postgres pg_isready -U postgres &> /dev/null; then
    echo "✅ PostgreSQL is ready"
    break
  fi
  echo "  Attempt $i/30..."
  sleep 2
done

# Generate Prisma Client
echo "🔧 Generating Prisma Client..."
npm run db:generate

# Run migrations
echo "🗄️  Running database migrations..."
npm run db:migrate:prod

# Seed database (optional)
if [ "$1" = "--seed" ]; then
  echo "🌱 Seeding database..."
  npm run db:seed
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "📍 Access your services:"
echo "   • App:     http://localhost:3000"
echo "   • pgAdmin: http://localhost:5050"
echo "   • Redis:   localhost:6379"
echo ""
echo "🎯 Next steps:"
echo "   1. Run 'npm run dev' to start the development server"
echo "   2. Login with your credentials"
echo "   3. Check http://localhost:5050 to manage the database"
echo ""
echo "To stop services: docker-compose down"
echo "To view logs: docker-compose logs -f"
