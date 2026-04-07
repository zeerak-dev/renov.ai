# RenovAI — Testing & Hostinger VPS Deployment Guide

---

## Part 1: Local Testing

### Prerequisites
- Docker Desktop installed and running
- Git
- An OpenAI API key (for AI features)

### Step 1 — Create your `.env` file

```bash
cd d:\projects\renov_AI
copy .env.example .env
```

Edit `.env` and set at minimum:
```
DJANGO_SECRET_KEY=some-random-string-at-least-50-chars
PROVIDER_API_KEY=sk-your-openai-api-key-here
```

### Step 2 — Build and start all services

```bash
docker compose up --build -d
```

This starts: Nginx (port 80), Next.js, Django, FastAPI, Celery, PostgreSQL, Redis, MinIO.

Wait ~60 seconds for all services to initialize. Check status:

```bash
docker compose ps
```

All services should show `Up` or `healthy`.

### Step 3 — Run database migrations & create admin user

```bash
docker compose exec django python manage.py migrate
docker compose exec django python manage.py createsuperuser
docker compose exec django python manage.py seed_knowledge
```

### Step 4 — Verify each service

| Test | Command / URL | Expected |
|------|--------------|----------|
| **Frontend** | Open `http://localhost` | RenovAI home page loads |
| **API health** | Open `http://localhost/api/health/` | `{"status": "ok"}` |
| **Django Admin** | Open `http://localhost/admin/` | Django admin login page |
| **MinIO Console** | Open `http://localhost:9001` | MinIO login (minioadmin/minioadmin) |

### Step 5 — Run backend tests

```bash
docker compose exec django pytest --tb=short -q
```

### Step 6 — Test the full quote flow

1. Open `http://localhost` → Click **"Get AI Quote"**
2. Select a project type (e.g., Kitchen)
3. Upload 2-3 room photos (JPEG/PNG)
4. Fill in details (city, budget, style)
5. Click **Generate** → Watch the progress bar
6. View your AI-generated renovation plan with estimates
7. Download the PDF report
8. Fill in the lead capture form

### Step 7 — Stop services

```bash
docker compose down
```

To also remove data volumes:
```bash
docker compose down -v
```

---

## Part 2: Deploy to Hostinger VPS

### Requirements

- **Hostinger VPS** plan (minimum KVM 2 recommended: 2 vCPU, 8 GB RAM, 100 GB SSD)
- Ubuntu 22.04 or 24.04
- A domain name pointed to your VPS IP (e.g., `app.renovai.ca` and `api.renovai.ca`)

---

### Step 1 — Initial Server Setup

SSH into your VPS:

```bash
ssh root@YOUR_VPS_IP
```

Update and install Docker:

```bash
apt update && apt upgrade -y
apt install -y curl git ufw

# Install Docker
curl -fsSL https://get.docker.com | sh
systemctl enable docker
systemctl start docker

# Install Docker Compose v2 (if not bundled)
apt install -y docker-compose-plugin

# Verify
docker --version
docker compose version
```

### Step 2 — Configure Firewall

```bash
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
```

### Step 3 — Create deploy user (recommended)

```bash
adduser renovai
usermod -aG docker renovai
su - renovai
```

### Step 4 — Clone the repository

```bash
cd /opt
sudo mkdir renovai && sudo chown renovai:renovai renovai
cd renovai
git clone https://github.com/YOUR_ORG/renov_AI.git .
```

### Step 5 — Configure environment

```bash
cp .env.example .env
nano .env
```

**Critical production values to set:**

```env
# Django
DJANGO_SECRET_KEY=<generate: python3 -c "import secrets; print(secrets.token_urlsafe(64))">
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=api.renovai.ca,YOUR_VPS_IP
DJANGO_CORS_ALLOWED_ORIGINS=https://app.renovai.ca

# Database (keep internal Docker network addresses)
DATABASE_URL=postgres://renovai:STRONG_DB_PASSWORD@postgres:5432/renovai

# S3 Storage — use Hostinger/external S3 or keep MinIO
# Option A: Keep MinIO on VPS (simple)
S3_ENDPOINT=http://minio:9000
# Option B: Use AWS S3 / DigitalOcean Spaces
# S3_ENDPOINT=https://your-s3-endpoint
# S3_ACCESS_KEY=your-key
# S3_SECRET_KEY=your-secret

# AI Provider
PROVIDER_API_KEY=sk-your-openai-key

# Shared service token
SERVICE_TOKEN=<generate: python3 -c "import secrets; print(secrets.token_urlsafe(32))">

# Frontend
NEXT_PUBLIC_API_BASE_URL=https://api.renovai.ca
NEXT_PUBLIC_APP_BASE_URL=https://app.renovai.ca

# Postgres
POSTGRES_USER=renovai
POSTGRES_PASSWORD=STRONG_DB_PASSWORD
POSTGRES_DB=renovai

# Sentry (optional but recommended)
SENTRY_DSN_DJANGO=https://your-sentry-dsn
```

### Step 6 — Set up SSL with Let's Encrypt

```bash
# Install certbot
sudo apt install -y certbot

# Get certificates (stop nginx first if running)
sudo certbot certonly --standalone \
  -d app.renovai.ca \
  -d api.renovai.ca \
  --agree-tos \
  --email admin@renovai.ca

# Verify certs exist
ls /etc/letsencrypt/live/renovai.ca/
```

Update the SSL paths in `infra/docker-compose.prod.yml` if your cert directory name differs:

```yaml
# Change renovai.ca to match your actual cert directory name
- /etc/letsencrypt/live/YOUR_DOMAIN/fullchain.pem:/etc/nginx/ssl/fullchain.pem:ro
- /etc/letsencrypt/live/YOUR_DOMAIN/privkey.pem:/etc/nginx/ssl/privkey.pem:ro
```

Also update `infra/nginx/prod.conf` — replace `app.renovai.ca` and `api.renovai.ca` with your actual domain names.

### Step 7 — Auto-renew SSL

```bash
# Add auto-renewal cron
sudo crontab -e
# Add this line:
0 3 1 * * certbot renew --quiet && docker compose -f /opt/renovai/docker-compose.yml -f /opt/renovai/infra/docker-compose.prod.yml exec nginx nginx -s reload
```

### Step 8 — Build and deploy

```bash
cd /opt/renovai

# Build and start with production overlay
docker compose -f docker-compose.yml -f infra/docker-compose.prod.yml up --build -d

# Wait for services to start, then run migrations
docker compose exec django python manage.py migrate --noinput
docker compose exec django python manage.py collectstatic --noinput
docker compose exec django python manage.py createsuperuser
docker compose exec django python manage.py seed_knowledge
```

### Step 9 — Verify deployment

```bash
# Check all services
docker compose -f docker-compose.yml -f infra/docker-compose.prod.yml ps

# Test API
curl https://api.renovai.ca/api/health/

# Test frontend
curl -I https://app.renovai.ca

# Check logs
docker compose logs --tail=50 django
docker compose logs --tail=50 fastapi
docker compose logs --tail=50 celery_worker
docker compose logs --tail=50 nginx
```

### Step 10 — Set up daily backups

```bash
chmod +x /opt/renovai/infra/scripts/backup.sh
mkdir -p /opt/renovai/backups

# Add to crontab (daily at 3 AM)
crontab -e
# Add:
0 3 * * * /opt/renovai/infra/scripts/backup.sh >> /var/log/renovai-backup.log 2>&1
```

---

## Part 3: DNS Configuration (Hostinger Domains)

If your domain is managed by Hostinger:

1. Log in to **Hostinger hPanel** → **Domains** → your domain → **DNS / Nameservers**
2. Add these **A records**:

| Type | Name | Value | TTL |
|------|------|-------|-----|
| A | app | YOUR_VPS_IP | 3600 |
| A | api | YOUR_VPS_IP | 3600 |

3. Wait 5-30 minutes for DNS propagation
4. Verify: `nslookup app.renovai.ca` should return your VPS IP

---

## Part 4: Ongoing Maintenance

### Update deployment

```bash
cd /opt/renovai
git pull origin main
docker compose -f docker-compose.yml -f infra/docker-compose.prod.yml up --build -d
docker compose exec django python manage.py migrate --noinput
docker compose exec django python manage.py collectstatic --noinput
```

### View logs

```bash
docker compose logs -f django          # Django API
docker compose logs -f celery_worker   # Background tasks
docker compose logs -f fastapi         # AI service
docker compose logs -f nginx           # Web server
```

### Restart a service

```bash
docker compose restart celery_worker
```

### Scale workers (if AI jobs are slow)

```bash
docker compose -f docker-compose.yml -f infra/docker-compose.prod.yml up -d --scale celery_worker=3
```

### Database backup/restore

```bash
# Manual backup
/opt/renovai/infra/scripts/backup.sh

# Restore (see docs/restore.md)
```

### Monitor disk space

```bash
df -h
docker system df
docker system prune -f   # Clean unused images/containers
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| **502 Bad Gateway** | `docker compose logs nginx` — check if backend services are up |
| **AI generation stuck** | `docker compose logs celery_worker` — check OpenAI key |
| **SSL cert expired** | `sudo certbot renew && docker compose exec nginx nginx -s reload` |
| **Out of disk space** | `docker system prune -af` to reclaim space |
| **Database connection error** | `docker compose restart postgres` then check with `docker compose exec postgres psql -U renovai -c "SELECT 1"` |
| **Frontend not loading** | `docker compose logs frontend` — check for build errors |
| **MinIO uploads failing** | Check `S3_ENDPOINT` in `.env`, verify MinIO is running |
