#!/bin/bash

# Database migration script for PostgreSQL
# Usage: ./scripts/migrate-database.sh [prod|dev|reset]

set -e

# Default to dev environment
ENVIRONMENT=${1:-dev}

echo "=== IFERP Database Migration ==="
echo "Environment: $ENVIRONMENT"

# Load environment variables
if [ -f .env.local ]; then
  export $(cat .env.local | grep -v '#' | xargs)
else
  echo "Error: .env.local not found"
  exit 1
fi

# Verify database connection
echo "Verifying database connection..."
npx prisma db execute --stdin < /dev/null 2>/dev/null || {
  echo "Error: Cannot connect to database"
  echo "DATABASE_URL: $DATABASE_URL"
  exit 1
}

case $ENVIRONMENT in
  prod)
    echo "Running production migrations..."
    npx prisma migrate deploy
    echo "Production migrations completed"
    ;;
  dev)
    echo "Running development migrations..."
    npx prisma migrate dev --skip-generate
    echo "Development migrations completed"
    ;;
  reset)
    echo "WARNING: This will reset your database!"
    read -p "Are you sure? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
      npx prisma migrate reset --force
      echo "Database reset completed"
    else
      echo "Migration reset cancelled"
    fi
    ;;
  *)
    echo "Usage: $0 [prod|dev|reset]"
    exit 1
    ;;
esac

echo ""
echo "Next steps:"
echo "1. Run: npm run db:seed (to populate initial data)"
echo "2. Run: npm run dev (to start development server)"
