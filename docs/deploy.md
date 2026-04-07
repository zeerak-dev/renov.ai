# Deployment Guide

## Prerequisites

- Docker & Docker Compose v2 installed
- Domain names configured (e.g., `app.renovai.ca`, `api.renovai.ca`)
- SSL certificates (Let's Encrypt via Certbot or similar)
- S3-compatible storage (AWS S3, DigitalOcean Spaces, etc.)
- LLM provider API key (OpenAI, Azure OpenAI, etc.)

## Environment Setup

### 1. Clone & Configure

```bash
git clone git@github.com:your-org/renovai.git /opt/renovai
cd /opt/renovai
cp .env.example .env
```

Edit `.env` with production values:

```bash
# Critical settings to change:
DJANGO_SECRET_KEY=<generate-a-strong-secret>
DJANGO_DEBUG=false
CORS_ALLOWED_ORIGINS=https://app.renovai.ca
DATABASE_URL=postgres://renovai:<password>@postgres:5432/renovai
AI_SERVICE_TOKEN=<generate-a-strong-token>
PROVIDER_API_KEY=<your-openai-key>
AWS_S3_ENDPOINT_URL=https://your-s3-endpoint
AWS_STORAGE_BUCKET_NAME=renovai-prod
SENTRY_DSN=<your-sentry-dsn>
NEXT_PUBLIC_API_URL=https://api.renovai.ca
```

### 2. SSL Certificates

Place certificates in the expected location:

```bash
mkdir -p /opt/renovai/infra/nginx/ssl
cp fullchain.pem /opt/renovai/infra/nginx/ssl/
cp privkey.pem /opt/renovai/infra/nginx/ssl/
```

### 3. Deploy

```bash
# Build and start all services
docker compose -f docker-compose.yml -f infra/docker-compose.prod.yml up -d --build

# Run initial migrations
docker compose exec django python manage.py migrate

# Collect static files
docker compose exec django python manage.py collectstatic --noinput

# Create superuser
docker compose exec django python manage.py createsuperuser

# Seed knowledge base (optional)
docker compose exec django python manage.py seed_knowledge
```

### 4. Verify

```bash
# Check all services are running
docker compose ps

# Check API health
curl https://api.renovai.ca/api/health/

# Check logs
docker compose logs -f django
docker compose logs -f fastapi
docker compose logs -f celery_worker
```

## Automated Backups

Set up the daily backup cron job:

```bash
chmod +x /opt/renovai/infra/scripts/backup.sh

# Add to crontab (runs daily at 3 AM)
crontab -e
# Add: 0 3 * * * /opt/renovai/infra/scripts/backup.sh >> /var/log/renovai-backup.log 2>&1
```

Optional: Configure S3 backup uploads by setting `S3_BACKUP_BUCKET` in your environment.

## CI/CD (GitHub Actions)

The repository includes three workflows:

| Workflow | Trigger | Action |
|----------|---------|--------|
| `ci.yml` | PR / push to `main` | Lint, test, build Docker images |
| `deploy-staging.yml` | Push to `main` | Build, push, deploy to staging |
| `deploy-prod.yml` | Tag `v*` | Build, push, deploy to production |

### Required GitHub Secrets

| Secret | Description |
|--------|-------------|
| `STAGING_HOST` | Staging server IP/hostname |
| `STAGING_USER` | SSH username for staging |
| `STAGING_SSH_KEY` | SSH private key for staging |
| `PROD_HOST` | Production server IP/hostname |
| `PROD_USER` | SSH username for production |
| `PROD_SSH_KEY` | SSH private key for production |

### Release Process

```bash
# 1. Merge feature branches to main (triggers staging deploy)
# 2. When ready for production:
git tag v1.0.0
git push origin v1.0.0
# → Triggers production deploy workflow
```

## Scaling

### Horizontal Scaling

```bash
# Scale Celery workers
docker compose up -d --scale celery_worker=4

# Scale Django (behind Nginx upstream)
docker compose up -d --scale django=3
```

### Monitoring

- **Sentry**: Error tracking and performance monitoring (set `SENTRY_DSN`)
- **Docker logs**: `docker compose logs -f <service>`
- **Health endpoints**: `/api/health/` (Django), `/health/` (FastAPI)

## Troubleshooting

| Issue | Check |
|-------|-------|
| 502 Bad Gateway | `docker compose logs nginx` — ensure upstream services are running |
| AI generation stuck | `docker compose logs celery_worker` — check for LLM provider errors |
| Missing images | Check S3 bucket permissions, verify `AWS_*` env vars |
| Database errors | `docker compose exec postgres psql -U renovai -c "SELECT 1"` |
| Redis connection | `docker compose exec redis redis-cli ping` |
