#!/usr/bin/env bash
# ──────────────────────────────────────────────────
# RenovAI — Daily PostgreSQL Backup Script
# Schedule via cron:
#   0 3 * * * /opt/renovai/infra/scripts/backup.sh >> /var/log/renovai-backup.log 2>&1
# ──────────────────────────────────────────────────

set -euo pipefail

# Config
BACKUP_DIR="${BACKUP_DIR:-/opt/renovai/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
COMPOSE_FILE="${COMPOSE_FILE:-/opt/renovai/docker-compose.yml}"
COMPOSE_PROD_FILE="${COMPOSE_PROD_FILE:-/opt/renovai/infra/docker-compose.prod.yml}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_FILE="${BACKUP_DIR}/renovai_${TIMESTAMP}.sql.gz"

echo "────────────────────────────────────────"
echo "[$(date)] Starting PostgreSQL backup..."
echo "────────────────────────────────────────"

# Ensure backup directory exists
mkdir -p "${BACKUP_DIR}"

# Dump database from running container
docker compose \
  -f "${COMPOSE_FILE}" \
  -f "${COMPOSE_PROD_FILE}" \
  exec -T postgres \
  pg_dump -U renovai -d renovai --no-owner --no-privileges \
  | gzip > "${BACKUP_FILE}"

# Verify backup is not empty
FILESIZE=$(stat -f%z "${BACKUP_FILE}" 2>/dev/null || stat -c%s "${BACKUP_FILE}")
if [ "${FILESIZE}" -lt 100 ]; then
  echo "[ERROR] Backup file is suspiciously small (${FILESIZE} bytes). Aborting."
  rm -f "${BACKUP_FILE}"
  exit 1
fi

echo "[OK] Backup created: ${BACKUP_FILE} (${FILESIZE} bytes)"

# Rotate old backups
echo "[INFO] Removing backups older than ${RETENTION_DAYS} days..."
DELETED=$(find "${BACKUP_DIR}" -name "renovai_*.sql.gz" -mtime +"${RETENTION_DAYS}" -print -delete | wc -l)
echo "[OK] Deleted ${DELETED} old backup(s)"

# Optional: upload to S3
if [ -n "${S3_BACKUP_BUCKET:-}" ]; then
  echo "[INFO] Uploading to s3://${S3_BACKUP_BUCKET}/db-backups/..."
  aws s3 cp "${BACKUP_FILE}" "s3://${S3_BACKUP_BUCKET}/db-backups/" --quiet
  echo "[OK] Uploaded to S3"
fi

echo "[$(date)] Backup complete ✅"
