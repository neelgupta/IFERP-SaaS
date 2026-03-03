#!/bin/bash

# IFERP Platform - Database Restore Script
# Restores PostgreSQL database from backup

set -e

if [ -z "$1" ]; then
    echo "Usage: ./restore-database.sh <backup-file>"
    echo "Example: ./restore-database.sh ./backups/iferp_backup_20240130_120000.sql.gz"
    exit 1
fi

BACKUP_FILE="$1"

if [ ! -f "$BACKUP_FILE" ]; then
    echo "Error: Backup file not found: $BACKUP_FILE"
    exit 1
fi

echo "Restoring database from: $BACKUP_FILE"
read -p "This will overwrite the current database. Continue? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    exit 1
fi

# Restore PostgreSQL database
gunzip < "$BACKUP_FILE" | docker-compose exec -T postgres psql -U iferp_user -d iferp_platform

echo "✓ Database restore complete"
