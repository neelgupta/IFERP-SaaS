#!/bin/bash

# PostgreSQL Setup Script for Local Development
# This script sets up PostgreSQL, creates the database, and runs migrations

set -e

echo "=== IFERP PostgreSQL Setup ==="

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null; then
    echo "PostgreSQL is not installed. Please install it first:"
    echo "  macOS: brew install postgresql"
    echo "  Ubuntu: sudo apt-get install postgresql postgresql-contrib"
    echo "  Windows: https://www.postgresql.org/download/windows/"
    exit 1
fi

# Check if PostgreSQL service is running
if ! pg_isready -h localhost &> /dev/null; then
    echo "PostgreSQL is not running. Please start it:"
    echo "  macOS: brew services start postgresql"
    echo "  Ubuntu: sudo systemctl start postgresql"
    echo "  Windows: Use PostgreSQL services app"
    exit 1
fi

echo "PostgreSQL is running..."

# Database credentials
DB_USER="iferp_user"
DB_PASSWORD="iferp_password"
DB_NAME="iferp_db"
DB_HOST="localhost"
DB_PORT="5432"

echo "Creating database user and database..."

# Create user if not exists
psql -h $DB_HOST -U postgres -tc "SELECT 1 FROM pg_user WHERE usename = '$DB_USER'" | grep -q 1 || psql -h $DB_HOST -U postgres -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD'"

# Create database
psql -h $DB_HOST -U postgres -tc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1 || psql -h $DB_HOST -U postgres -c "CREATE DATABASE $DB_NAME OWNER $DB_USER"

# Grant privileges
psql -h $DB_HOST -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER"

echo "Database created successfully!"
echo ""
echo "=== Database Information ==="
echo "Host: $DB_HOST"
echo "Port: $DB_PORT"
echo "User: $DB_USER"
echo "Password: $DB_PASSWORD"
echo "Database: $DB_NAME"
echo ""
echo "Add this to your .env.local file:"
echo "DATABASE_URL=\"postgresql://$DB_USER:$DB_PASSWORD@$DB_HOST:$DB_PORT/$DB_NAME\""
echo ""
echo "Next steps:"
echo "1. Copy .env.local.example to .env.local"
echo "2. Update DATABASE_URL in .env.local with the connection string above"
echo "3. Run: npm run db:push (to sync schema)"
echo "4. Run: npm run db:seed (to seed initial data)"
