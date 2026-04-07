# RenovAI — Copilot Instructions

## Architecture

Monorepo with three services communicating over a Docker network:

- **`frontend/`** — Next.js 15 / React 19 / Tailwind v4. Multi-step quote wizard at `/quote`, result display at `/quote/result/[leadId]`, site-wide chat widget.
- **`backend/`** — Django 5.1 + DRF. System of record: leads CRUD, pricing engine, PDF generation, Celery tasks. Three Django apps: `leads`, `knowledge`, `common`.
- **`ai_service/`** — FastAPI (internal only, no host port). Handles LLM/vision calls and RAG chat. Authenticated via `X-SERVICE-TOKEN` header.

Data flow: Frontend → Django API → Celery task → FastAPI → LLM provider. The AI returns raw JSON validated against Pydantic schemas (`ai_service/schemas.py`), then the Celery worker runs the **pricing engine** (`backend/leads/pricing.py`) to apply city multipliers, budget band clamping, min spread, and max line share before storing the final result.

File uploads go directly from the browser to S3/MinIO via presigned URLs — never through the Django API.

## Development

```bash
docker compose up --build -d
docker compose exec django python manage.py migrate
docker compose exec django python manage.py seed_knowledge   # optional KB data
docker compose exec django pytest --tb=short -q               # run backend tests
```

Frontend: `http://localhost:3000` · API: `http://localhost:8000` · MinIO: `http://localhost:9001`

## Key Conventions

- **Enums as plain classes with CHOICES tuples** — see `backend/common/enums.py`. Add new values there and reference via the class (e.g., `ProjectType.KITCHEN`). Do NOT use Django's `TextChoices`/`IntegerChoices`.
- **Function-based DRF views** with `@api_view` decorators — not ViewSets. All API views are in `backend/leads/views.py`.
- **URL patterns** use `path()` with `<int:lead_id>` — routes defined in `backend/leads/urls.py`, included under `/api/`.
- **Structured logging** via `structlog` everywhere (Django, Celery, FastAPI). Use `logger = structlog.get_logger(__name__)` and log with keyword args: `logger.info("event_name", lead_id=lead.pk)`.
- **Settings** loaded via `django-environ` from the root `.env` file. AI service uses `pydantic-settings` from the same `.env`.
- **Linting**: Ruff (`line-length=120`, `target-version="py312"`). First-party packages: `config`, `leads`, `knowledge`, `common`.
- **Tests**: pytest + `django.test.TestCase`. Test files in `backend/tests/`. Run via `pytest` inside the `django` container.

## Service Communication

- Django → FastAPI: `httpx.post()` in Celery tasks with `X-SERVICE-TOKEN` header and 180s timeout. Base URL from `settings.FASTAPI_INTERNAL_URL`.
- FastAPI auth: every AI endpoint requires `Depends(verify_service_token)`.
- AI output contract: `QuoteResult` Pydantic model in `ai_service/schemas.py` — always validate LLM JSON against it with `model_validate()`.

## Pricing Engine (`backend/leads/pricing.py`)

Post-processes raw AI estimates in this order:
1. City multiplier (from `CityMultiplier` model)
2. Category normalization (must be in `EstimateCategory.ALLOWED`)
3. Min spread enforcement (`high >= low × 1.15`)
4. Budget band clamping (from `BudgetBandConfig` model)
5. Max line share cap (no line > 60% of `total_high`)

Pricing params are DB-driven and editable via Django Admin. Always test changes against `backend/tests/test_pricing.py`.

## Frontend Patterns

- App Router (`src/app/`), `"use client"` components in `src/components/`.
- API client in `src/lib/api.ts` — thin `fetch` wrapper, all endpoints typed. Base URL from `NEXT_PUBLIC_API_BASE_URL`.
- Quote wizard state managed in `src/app/quote/page.tsx` via `QuoteFormData`, passed down as props to step components.
- CSS: Tailwind utility classes with CSS custom properties for brand colors (e.g., `text-[var(--color-primary)]`).

## Adding a New Feature Checklist

1. **New enum value** → add to `backend/common/enums.py` class + CHOICES tuple
2. **New model field** → add to model, create migration, update serializer
3. **New API endpoint** → add function-based view in `views.py`, wire in `leads/urls.py`
4. **New AI output field** → update Pydantic schema in `ai_service/schemas.py`, update prompt in `ai_service/prompts.py`, update task parsing in `backend/leads/tasks.py`
5. **New pricing rule** → add step in `pricing.py`, add test in `test_pricing.py`
