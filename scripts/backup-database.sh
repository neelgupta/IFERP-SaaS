#!/bin/bash

# IFERP Platform - Database Backup Script
# Creates timestamped backups of the PostgreSQL database

set -e

BACKUP_DIR="./backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/iferp_backup_$TIMESTAMP.sql.gz"

# Create backups directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

echo "Starting database backup..."
echo "Backup file: $BACKUP_FILE"

# Backup PostgreSQL database
docker-compose exec -T postgres pg_dump -U iferp_user -d iferp_platform | gzip > "$BACKUP_FILE"

echo "✓ Backup complete: $BACKUP_FILE"

# Keep only last 7 backups
echo "Cleaning old backups (keeping last 7)..."
ls -t "$BACKUP_DIR"/iferp_backup_*.sql.gz | tail -n +8 | xargs -r rm

echo "✓ Done"
