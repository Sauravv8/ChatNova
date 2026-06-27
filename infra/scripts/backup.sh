#!/bin/bash
# backup.sh — Daily PostgreSQL backup to local storage
# Add to crontab: 0 2 * * * /opt/chatsphere/infra/scripts/backup.sh
set -e

BACKUP_DIR="/opt/backups/chatsphere"
DATE=$(date +%Y%m%d_%H%M%S)
FILENAME="chatsphere_${DATE}.sql.gz"
KEEP_DAYS=7

mkdir -p "$BACKUP_DIR"

echo "📦 Starting backup: $FILENAME"

# Dump from Supabase using DIRECT_URL (bypasses PgBouncer)
source /opt/chatsphere/.env
pg_dump "$DIRECT_URL" | gzip > "$BACKUP_DIR/$FILENAME"

echo "✅ Backup saved: $BACKUP_DIR/$FILENAME"

# Remove backups older than KEEP_DAYS
find "$BACKUP_DIR" -name "*.sql.gz" -mtime +$KEEP_DAYS -delete
echo "🗑️  Old backups cleaned (kept last $KEEP_DAYS days)"
