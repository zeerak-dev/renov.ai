# Architecture Overview

## System Diagram

```
┌──────────────────────────────────────────────────────────────┐
│                         NGINX                                │
│  app.renovai.ca  → frontend:3000   (Next.js)                │
│  api.renovai.ca  → django:8000     (Django + DRF)            │
└────────────┬─────────────────────────────┬───────────────────┘
             │                             │
     ┌───────▼───────┐          ┌──────────▼──────────┐
     │   Next.js 15  │          │   Django 5.1 + DRF  │
     │  (React 19)   │          │   System of Record  │
     │  Tailwind v4  │          │                     │
     └───────────────┘          │  • Leads CRUD       │
                                │  • Pricing Engine   │
                                │  • PDF Generation   │
                                │  • Celery Tasks     │
                                └──────────┬──────────┘
                                           │ internal (no host port)
                                ┌──────────▼──────────┐
                                │   FastAPI (AI Svc)   │
                                │                     │
                                │  • /ai/quote/gen    │
                                │  • /ai/chat         │
                                │  • /ai/kb/reindex   │
                                └──────────┬──────────┘
                                           │
                                    ┌──────▼──────┐
                                    │ LLM / Vision│
                                    │  Provider   │
                                    │ (OpenAI etc)│
                                    └─────────────┘
     ┌─────────────┐   ┌─────────┐   ┌──────────────┐
     │ PostgreSQL   │   │  Redis  │   │  S3 / MinIO  │
     │ + pgvector   │   │         │   │              │
     └─────────────┘   └─────────┘   └──────────────┘
```

## Services

| Service | Tech | Port (dev) | Purpose |
|---------|------|-----------|---------|
| **nginx** | Nginx 1.25 | 80 | Reverse proxy, static files |
| **frontend** | Next.js 15 / React 19 | 3000 | UI, quote wizard, results |
| **django** | Django 5.1 + DRF | 8000 | API, business logic, admin |
| **fastapi** | FastAPI | *internal only* | AI orchestration |
| **postgres** | PostgreSQL 16 + pgvector | 5432 | Primary data store |
| **redis** | Redis 7 | 6379 | Cache, Celery broker |
| **celery_worker** | Celery 5 | — | Async task execution |
| **celery_beat** | Celery Beat | — | Scheduled tasks |
| **minio** | MinIO (dev only) | 9000/9001 | S3-compatible storage |

## Data Flow — Quote Generation

1. **User** fills out multi-step wizard (project type → upload photos → details)
2. **Frontend** creates a `Lead` via `POST /api/leads/`
3. **Frontend** requests presigned upload URLs, uploads files directly to S3
4. **Frontend** confirms uploads via `POST /api/leads/{id}/uploads/confirm/`
5. **Frontend** triggers generation via `POST /api/leads/{id}/generate/`
6. **Django** creates an `AIJob` (status=queued) and enqueues a Celery task
7. **Celery Worker** calls FastAPI `POST /ai/quote/generate` with lead data + image URLs
8. **FastAPI** builds a vision prompt, calls the LLM provider, validates the JSON response
9. **Celery Worker** receives the raw result, runs it through the **Pricing Engine**
10. **Pricing Engine** applies city multipliers, budget band clamping, min spread, max line share
11. **Celery Worker** stores `AIResult` (raw + final JSON), creates `EstimateLine` rows
12. **Celery Worker** enqueues a PDF generation task
13. **PDF task** uses ReportLab to generate a branded PDF, uploads to S3
14. **Frontend** polls `GET /api/leads/{id}/job-status/` until status=succeeded
15. **Frontend** fetches `GET /api/leads/{id}/result/` with the full result JSON + presigned PDF URL

## Key Design Decisions

### Why Django + FastAPI (two services)?

- **Separation of concerns**: Django is the system of record (data, auth, admin). FastAPI handles the AI-specific logic (prompt construction, LLM calls, embeddings).
- **Independent scaling**: AI workloads can be scaled horizontally without affecting the API.
- **Security**: FastAPI has no external exposure; it is only reachable from the Docker network via `X-SERVICE-TOKEN`.

### Why Celery for AI jobs?

- LLM calls take 15-60 seconds. Synchronous request handling would block the API.
- Celery provides retry logic, dead-letter handling, and visibility into job status.

### Why presigned uploads?

- Files go directly from the browser to S3/MinIO, never through the Django API.
- Reduces server bandwidth and memory usage.
- Supports large files without proxy timeout issues.

### Pricing Engine

The AI returns raw cost estimates. The pricing engine post-processes them:

1. **City multiplier** — e.g., Toronto 1.15×, Calgary 1.00×
2. **Category normalization** — maps AI-generated categories to allowed set
3. **Min spread** — ensures `high >= low * 1.15`
4. **Budget band clamping** — adjusts totals to fit the user's selected band
5. **Max line share** — no single line item exceeds 60% of total

All pricing parameters are configurable via Django Admin.

## Security

- CORS restricted to allowed origins
- Rate limiting: 2 quotes/hour per IP, 50 chats/day per IP
- PIPEDA consent tracking (timestamp + IP)
- No PII stored until explicit consent
- Service-to-service auth via `X-SERVICE-TOKEN`
- HTTPS enforced in production
- Security headers (HSTS, X-Frame-Options, etc.)
