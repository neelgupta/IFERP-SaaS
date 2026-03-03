#!/bin/bash

set -e

echo "🔄 Running database migrations..."

# Load environment
if [ ! -f ".env.local" ]; then
  echo "❌ .env.local not found"
  exit 1
fi

export $(cat .env.local | grep -v '^#' | xargs)

# Run Prisma migrations
npx prisma migrate deploy

echo "✅ Migrations complete!"
echo ""
echo "Pending migrations:"
npx prisma migrate status
