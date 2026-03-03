#!/bin/bash

# IFERP Platform - Local Development Setup Script
# This script initializes the local development environment with PostgreSQL

set -e

echo "======================================"
echo "IFERP Platform - Local Setup"
echo "======================================"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "Error: Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "Error: Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Create .env.local if it doesn't exist
if [ ! -f .env.local ]; then
    echo "Creating .env.local file..."
    cp .env.example .env.local
    
    # Generate secure secrets
    JWT_SECRET=$(openssl rand -base64 32)
    SESSION_SECRET=$(openssl rand -base64 32)
    DB_PASSWORD=$(openssl rand -base64 16)
    
    # Update .env.local with generated secrets
    sed -i "s/your-secret-key-min-32-chars-long-for-production/$JWT_SECRET/g" .env.local
    sed -i "s/your-session-secret-min-32-chars/$SESSION_SECRET/g" .env.local
    sed -i "s/iferp_secure_password/$DB_PASSWORD/g" .env.local
    
    echo "✓ .env.local created with secure secrets"
fi

# Start Docker containers
echo "Starting Docker containers..."
docker-compose up -d

# Wait for PostgreSQL to be ready
echo "Waiting for PostgreSQL to be ready..."
for i in {1..30}; do
    if docker-compose exec -T postgres pg_isready -U iferp_user -d iferp_platform > /dev/null 2>&1; then
        echo "✓ PostgreSQL is ready"
        break
    fi
    echo "Waiting... ($i/30)"
    sleep 1
done

# Run Prisma migrations
echo "Running Prisma migrations..."
npm run prisma:migrate

# Generate Prisma Client
echo "Generating Prisma Client..."
npm run prisma:generate

# Seed database (optional)
read -p "Do you want to seed the database with sample data? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    npm run prisma:seed
fi

echo "======================================"
echo "✓ Local setup complete!"
echo "======================================"
echo ""
echo "Available services:"
echo "  - Application:  http://localhost:3000"
echo "  - PostgreSQL:   localhost:5432"
echo "  - pgAdmin:      http://localhost:5050"
echo "  - Redis:        localhost:6379"
echo ""
echo "pgAdmin credentials:"
echo "  - Email: admin@example.com"
echo "  - Password: admin"
echo ""
echo "Next steps:"
echo "  1. Run: npm run dev"
echo "  2. Visit: http://localhost:3000"
echo ""
