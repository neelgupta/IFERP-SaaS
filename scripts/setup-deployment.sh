#!/bin/bash

# ================================
# Complete Deployment Setup Script
# ================================

set -e

echo "🚀 IFERP Platform - Complete Deployment Setup"
echo "=============================================="

# Detect environment
if [ "$1" == "production" ]; then
    ENVIRONMENT="production"
    ENV_FILE=".env.production"
elif [ "$1" == "docker" ]; then
    ENVIRONMENT="docker"
    ENV_FILE=".env.docker"
else
    ENVIRONMENT="development"
    ENV_FILE=".env.development"
fi

echo "📝 Environment: $ENVIRONMENT"
echo ""

# Step 1: Check prerequisites
echo "✓ Checking prerequisites..."
command -v node &> /dev/null || { echo "❌ Node.js is not installed"; exit 1; }
command -v npm &> /dev/null || { echo "❌ npm is not installed"; exit 1; }

if [ "$ENVIRONMENT" != "docker" ]; then
    command -v psql &> /dev/null || { echo "❌ PostgreSQL is not installed"; exit 1; }
fi

echo "  - Node.js: $(node --version)"
echo "  - npm: $(npm --version)"
echo ""

# Step 2: Setup environment file
echo "✓ Setting up environment variables..."
if [ ! -f ".env.local" ]; then
    cp "$ENV_FILE" .env.local
    echo "  - Created .env.local from $ENV_FILE"
    echo "  ⚠️  Please edit .env.local with your specific values"
else
    echo "  - .env.local already exists"
fi
echo ""

# Step 3: Install dependencies
echo "✓ Installing dependencies..."
npm install
echo ""

# Step 4: Generate Prisma client
echo "✓ Generating Prisma client..."
npm run db:generate
echo ""

# Step 5: Run migrations
if [ "$ENVIRONMENT" == "production" ]; then
    echo "✓ Running production migrations..."
    npm run db:migrate:prod
    npm run tenant:create-default
elif [ "$ENVIRONMENT" != "docker" ]; then
    echo "✓ Running development migrations..."
    npm run db:migrate
    echo "  - Running database seed..."
    npm run db:seed
fi
echo ""

# Step 6: Build application
echo "✓ Building application..."
npm run build
echo ""

# Step 7: Verify setup
echo "✓ Verifying setup..."
if npm run build &> /dev/null; then
    echo "  ✅ Build successful"
else
    echo "  ⚠️  Build check detected issues - see above for details"
fi
echo ""

echo "✅ Setup complete!"
echo ""
echo "📋 Next steps:"
if [ "$ENVIRONMENT" == "development" ]; then
    echo "   1. Start development server: npm run dev"
    echo "   2. Open http://localhost:3000"
elif [ "$ENVIRONMENT" == "production" ]; then
    echo "   1. Start production server: npm run start"
    echo "   2. Or use PM2: pm2 start npm --name 'iferp' -- start"
    echo "   3. Configure Nginx/reverse proxy"
    echo "   4. Setup SSL certificate"
elif [ "$ENVIRONMENT" == "docker" ]; then
    echo "   1. Start Docker containers: docker-compose up -d"
    echo "   2. Access app: http://localhost:3000"
    echo "   3. Access pgAdmin: http://localhost:5050"
fi
echo ""
