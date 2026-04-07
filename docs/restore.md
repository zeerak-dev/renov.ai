# Database Restore Guide

This document covers restoring RenovAI's PostgreSQL database from a backup.

## Backup Format

Backups are gzipped SQL dumps created by `infra/scripts/backup.sh`:

```
/opt/renovai/backups/renovai_20250115_030000.sql.gz
```

## Restore Steps

### 1. Stop Application Services

Stop Django, Celery, and FastAPI to prevent writes during restore:

```bash
cd /opt/renovai

docker compose stop django fastapi celery_worker celery_beat
```

### 2. Restore the Database

```bash
# Option A: Restore from local backup
BACKUP_FILE=/opt/renovai/backups/renovai_20250115_030000.sql.gz

# Drop and recreate the database
docker compose exec -T postgres psql -U renovai -d postgres -c "
  SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'renovai' AND pid <> pg_backend_pid();
"
docker compose exec -T postgres psql -U renovai -d postgres -c "DROP DATABASE IF EXISTS renovai;"
docker compose exec -T postgres psql -U renovai -d postgres -c "CREATE DATABASE renovai OWNER renovai;"

# Enable pgvector extension
docker compose exec -T postgres psql -U renovai -d renovai -c "CREATE EXTENSION IF NOT EXISTS vector;"

# Restore from backup
gunzip -c "${BACKUP_FILE}" | docker compose exec -T postgres psql -U renovai -d renovai
```

```bash
# Option B: Restore from S3
aws s3 cp s3://your-bucket/db-backups/renovai_20250115_030000.sql.gz /tmp/
gunzip -c /tmp/renovai_20250115_030000.sql.gz | docker compose exec -T postgres psql -U renovai -d renovai
```

### 3. Run Migrations

Apply any pending migrations that may have been added after the backup was taken:

```bash
docker compose exec django python manage.py migrate --noinput
```

### 4. Restart Services

```bash
docker compose start django fastapi celery_worker celery_beat
```

### 5. Verify

```bash
# Check API health
curl https://api.renovai.ca/api/health/

# Check recent data
docker compose exec django python manage.py shell -c "
from leads.models import Lead
print(f'Total leads: {Lead.objects.count()}')
print(f'Latest: {Lead.objects.first()}')
"

# Check logs for errors
docker compose logs --tail=50 django
```

## Point-in-Time Recovery

For more granular recovery, consider enabling PostgreSQL WAL archiving:

```yaml
# Add to postgres service in docker-compose.yml
environment:
  POSTGRES_INITDB_ARGS: "--wal-segsize=16"
command: >
  postgres
  -c archive_mode=on
  -c archive_command='gzip < %p > /backups/wal/%f.gz'
  -c wal_level=replica
```

## Emergency Contacts

If you need help with a database emergency:

1. Check Sentry for related errors
2. Review `docker compose logs postgres` for PostgreSQL errors
3. Ensure the backup file is not corrupted: `gunzip -t backup.sql.gz`
