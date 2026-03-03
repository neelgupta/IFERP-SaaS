#!/bin/bash

# IFERP Platform - Production Deployment Script
# This script deploys the application to a self-hosted environment

set -e

echo "======================================"
echo "IFERP Platform - Production Deployment"
echo "======================================"

# Check required environment variables
REQUIRED_VARS=("DATABASE_URL" "JWT_SECRET" "SESSION_SECRET" "APP_URL")
for var in "${REQUIRED_VARS[@]}"; do
    if [ -z "${!var}" ]; then
        echo "Error: Required environment variable $var is not set"
        exit 1
    fi
done

# Pull latest changes
echo "Pulling latest changes from repository..."
git pull origin main

# Install dependencies
echo "Installing dependencies..."
npm ci --only=production

# Generate Prisma Client
echo "Generating Prisma Client..."
npm run prisma:generate

# Run migrations
echo "Running database migrations..."
npm run prisma:migrate:prod

# Build application
echo "Building application..."
npm run build

# Build Docker image
echo "Building Docker image..."
docker build -t iferp_platform:latest .

# Stop old container
echo "Stopping old container..."
docker stop iferp_app || true
docker rm iferp_app || true

# Start new container
echo "Starting new container..."
docker run -d \
  --name iferp_app \
  --restart unless-stopped \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e DATABASE_URL="$DATABASE_URL" \
  -e JWT_SECRET="$JWT_SECRET" \
  -e SESSION_SECRET="$SESSION_SECRET" \
  -e APP_URL="$APP_URL" \
  --network iferp_network \
  iferp_platform:latest

echo "======================================"
echo "✓ Production deployment complete!"
echo "======================================"
echo ""
echo "Application is running at: $APP_URL"
echo ""
