# RenovAI Tech Stack Explanation

I'll break down how this project works, from the **user's click** to the **AI generating an estimate**.

---

## 🏗️ Overall Architecture

The app has **3 independent services** talking to each other over a Docker network:

```
┌─────────────────────────────────────────────────────────┐
│                    BROWSER (User)                       │
└────────────────────┬────────────────────────────────────┘
                     │ HTTP Request
                     ▼
┌─────────────────────────────────────────────────────────┐
│         NGINX (Reverse Proxy) - Port 80/443             │
│  Routes requests to correct service based on URL path   │
└────────┬────────────────────────────────────────────────┘
         │
    ┌────┴──────────────────────────┐
    │                               │
    ▼                               ▼
┌──────────────────────┐   ┌──────────────────────┐
│  FRONTEND (Next.js)  │   │  BACKEND (Django)    │
│  Port 3000 → 80      │   │  Port 8000           │
│  - Quiz UI           │   │  - API endpoints     │
│  - Forms             │   │  - Database (CRUD)   │
│  - Chat Widget       │   │  - PDF generation    │
│  - Results Display   │   │  - Pricing engine    │
└──────────────────────┘   └──────┬───────────────┘
                                  │
                    ┌─────────────┼─────────────┐
                    │             │             │
                    ▼             ▼             ▼
              ┌──────────┐  ┌──────────┐  ┌──────────────┐
              │PostgreSQL│  │  Redis   │  │ Celery Tasks │
              │+ pgvector│  │(Caching) │  │  (Async)     │
              └──────────┘  └──────────┘  └──────┬───────┘
                                                  │
                                                  ▼
                                        ┌──────────────────┐
                                        │  AI SERVICE      │
                                        │  (FastAPI)       │
                                        │  Port 8000       │
                                        │  - LLM Calls     │
                                        │  - Vision/Image  │
                                        │  - RAG Chat      │
                                        └──────┬───────────┘
                                               │
                              ┌────────────────┼─────────────────┐
                              │                │                 │
                              ▼                ▼                 ▼
                        ┌───────────┐    ┌──────────┐      ┌──────────────┐
                        │ OpenAI    │    │Anthropic │      │Local LLM or  │
                        │ GPT-4V    │    │ Claude   │      │Other Provider│
                        └───────────┘    └──────────┘      └──────────────┘
```

---

## 🎯 The Quote Journey (Step by Step)

### **User's Flow:**

1. **User visits** `http://localhost/quote`
2. **User uploads photos** of their kitchen/bathroom
3. **User fills details** (budget, timeline, area type)
4. **User clicks "Generate Quote"**
5. **Backend shows** "AI is analyzing..." (loading)
6. **AI generates** plan + prices
7. **User sees results** with PDF download
8. **User enters email** → lead created in database

---

## 📋 How Each Service Works

### **1️⃣ FRONTEND (Next.js + React)**

**File:** `frontend/src/app/quote/page.tsx`

```
What it does:
├─ Displays UI for quote wizard
├─ Collects user input (photos, details)
├─ Calls backend API
├─ Shows loading state while AI works
├─ Displays results in tabs (Estimate, Plan, Timeline, Scope)
└─ Lets user download PDF or enter email
```

**Key files:**
- `src/app/quote/page.tsx` — Main quote wizard
- `src/components/quote/` — Step components (ProjectType, Upload, Details, etc.)
- `src/lib/api.ts` — Thin wrapper around `fetch()` to call Django API

**Tech Stack:**
- Next.js 15 (App Router)
- React 19
- Tailwind CSS v4
- TypeScript
- Runs on: Port 3000 (exposed via Nginx on port 80)

---

### **2️⃣ BACKEND (Django + DRF)**

**File:** `backend/leads/views.py`

**What it does:**

1. **Receives user data** (photos, form data)
2. **Creates a Lead record** in database
3. **Sends async job to Celery** → "Go call AI Service"
4. **Returns immediately** with `lead_id` (don't wait for AI!)
5. **Frontend polls** for results
6. **When ready** → return results to frontend

**Key files:**
- `backend/leads/models.py` — Lead, Estimate, LineItem models
- `backend/leads/views.py` — API endpoints (POST `/api/quotes/`, GET `/api/quotes/{id}/`)
- `backend/leads/tasks.py` — Celery job that calls AI Service
- `backend/leads/pricing.py` — **Pricing engine** (post-processes AI output)
- `backend/leads/pdf.py` — Generates PDF
- `backend/common/enums.py` — Project types, budget ranges, statuses
- `backend/knowledge/models.py` — Knowledge base articles for RAG

**Tech Stack:**
- Django 5.1
- Django REST Framework (DRF)
- PostgreSQL + pgvector (vector database for RAG)
- Celery + Redis (async task queue)
- Gunicorn (WSGI server)
- Runs on: Port 8000

**Database Models:**
```
Lead
├─ email, first_name, phone, city, state
├─ project_type (KITCHEN, BATHROOM, etc)
├─ budget_range (LOW, MEDIUM, HIGH)
└─ Estimate (1:1)
    ├─ status (PENDING, READY, ERROR)
    ├─ total_low, total_high
    ├─ timeline_weeks, scope_summary
    └─ LineItem[] (1:many)
        ├─ category (LABOR, MATERIALS, etc)
        ├─ description, price_low, price_high
        └─ percentage_of_total
```

---

### **3️⃣ AI SERVICE (FastAPI)**

**File:** `ai_service/main.py`

**What it does:**

1. **Receives async request** from Celery
2. **Loads images** from S3/MinIO
3. **Calls OpenAI GPT-4 Vision** with the images
4. **Sends prompt** asking AI to analyze the project
5. **Parses AI response** into structured JSON
6. **Returns Pydantic schema** → validated output
7. **Never exposed** to frontend (internal only)

**Key files:**
- `ai_service/main.py` — FastAPI endpoints
- `ai_service/ai_client.py` — Calls OpenAI/Claude APIs
- `ai_service/schemas.py` — Pydantic models (QuoteResult, ChatResponse)
- `ai_service/prompts.py` — Prompts sent to LLM
- `ai_service/kb.py` — Knowledge base indexing (RAG/Vector search)
- `ai_service/config.py` — Settings (API keys, model names)

**API Endpoints (internal only - requires `X-SERVICE-TOKEN` header):**
```
POST /ai/quote/generate    — Generate renovation estimate
POST /ai/chat              — Chat with RAG knowledge base
POST /ai/kb/reindex        — Reindex knowledge documents
GET  /health/              — Health check
```

**Tech Stack:**
- FastAPI (lightweight async framework)
- Pydantic (data validation & serialization)
- httpx (async HTTP client)
- OpenAI SDK / Anthropic SDK
- pgvector (vector database queries)
- Runs on: Port 8000 (internal only, no host port exposed)

---

## 🔄 Data Flow Deep Dive

### **Scenario: User generates a quote**

```
┌─────────────────────────────────────────┐
│ 1. User clicks "Generate Quote"         │
│    Frontend sends: photos + form data   │
└────────────┬──────────────────────────┘
             │ POST /api/quotes/
             ▼
┌─────────────────────────────────────────┐
│ 2. Django Backend receives request      │
│    - Saves files to S3/MinIO            │
│    - Creates Lead model                 │
│    - Creates Estimate model             │
│    - Returns immediately with lead_id   │
└────────────┬──────────────────────────┘
             │ Returns: { lead_id: 123 }
             ▼
┌─────────────────────────────────────────┐
│ 3. Frontend gets lead_id = 123          │
│    Shows "Loading... AI is thinking"    │
│    Polls: GET /api/quotes/123/ (every 2s)
└────────────┬──────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────┐
│ 4. Celery Worker (background process)   │
│    Picks up async task from Redis       │
│    Calls AI Service: POST /ai/quote     │
│             ↓                           │
│    AI Service gets images from S3       │
│    Calls: OpenAI GPT-4 Vision API       │
│    (Wait 10-30 seconds)                 │
│    Gets JSON response                   │
│    Validates with Pydantic              │
│    Returns: QuoteResult                 │
└────────────┬──────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────┐
│ 5. Celery Worker processes response:    │
│    - Runs pricing.py (multiply prices)  │
│    - Applies city multipliers           │
│    - Enforces min spread                │
│    - Saves LineItem records             │
│    - Marks Estimate as READY            │
└────────────┬──────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────┐
│ 6. Frontend polling detects READY       │
│    Fetches results: GET /api/quotes/123/│
│    Displays tabs (Plan, Timeline, etc)  │
│    Shows PDF download button            │
└─────────────────────────────────────────┘
```

---

## 💰 Pricing Engine (`backend/leads/pricing.py`)

This is **critical**. The AI returns raw estimates, but the pricing engine applies **business rules**:

```python
def process_estimate(ai_output):
    # 1. Get city multiplier (DB-driven)
    #    Example: New York = 1.25x, LA = 1.15x
    estimate *= city_multiplier
    
    # 2. Category normalization
    #    Ensure categories are in ALLOWED list
    
    # 3. Min spread enforcement
    #    high_price >= low_price * 1.15  (15% minimum spread)
    
    # 4. Budget band clamping
    #    If user budget is LOW, cap estimate low
    #    If user budget is HIGH, scale estimate high
    
    # 5. Line item share cap
    #    No single item > 60% of total
    
    return adjusted_estimate
```

**Why?** AI estimates can be wild. The pricing engine ensures:
- Consistency across regions
- Realistic price ranges
- Business logic compliance
- Margins protection

---

## 🗂️ Folder Structure

```
renov_AI/
├── frontend/                 # Next.js React app
│   ├── src/
│   │   ├── app/              # App Router pages
│   │   ├── components/       # React components
│   │   └── lib/
│   │       └── api.ts        # API client wrapper
│   └── package.json
│
├── backend/                  # Django + Celery
│   ├── leads/                # Quote & lead management
│   │   ├── models.py
│   │   ├── views.py          # API endpoints
│   │   ├── tasks.py          # Celery jobs
│   │   ├── pricing.py        # Pricing engine
│   │   └── pdf.py            # PDF generation
│   ├── knowledge/            # Knowledge base for RAG
│   │   ├── models.py
│   │   └── tasks.py
│   ├── common/               # Utilities, enums, middleware
│   │   ├── enums.py
│   │   ├── s3.py
│   │   └── throttling.py
│   ├── config/               # Django config
│   │   ├── settings.py
│   │   ├── celery.py
│   │   └── urls.py
│   └── manage.py
│
├── ai_service/               # FastAPI AI microservice
│   ├── main.py               # FastAPI app + endpoints
│   ├── ai_client.py          # LLM API calls
│   ├── schemas.py            # Pydantic models
│   ├── prompts.py            # LLM prompts
│   ├── kb.py                 # Knowledge base/RAG
│   └── config.py             # Settings
│
├── infra/                    # Deployment & infrastructure
│   ├── nginx/
│   │   ├── dev.conf          # Dev reverse proxy config
│   │   └── prod.conf         # Production config
│   ├── docker-compose.prod.yml
│   └── scripts/
│
├── docs/                     # Documentation
│   ├── architecture.md
│   ├── api.md
│   ├── deploy.md
│   └── TECH_STACK.md         # (this file)
│
├── docker-compose.yml        # Local dev setup
├── .env                      # Environment variables
└── README.md
```

---

## 🔐 Authentication & Security

### **Frontend → Django**
- No special auth (public website)
- CSRF protection via Django
- Rate limiting on sensitive endpoints

### **Django → AI Service**
- `X-SERVICE-TOKEN` header (shared secret from `.env`)
- Both services must have same token
- FastAPI endpoint: `verify_service_token()` dependency

### **S3/MinIO**
- Presigned URLs (browser uploads directly)
- No files ever proxied through Django
- Signed URLs expire after 15 minutes

### **Django Admin**
- Django built-in auth
- Superuser login required
- Available at `/admin`

---

## 📡 API Endpoints

### **Quote Management**
```
POST   /api/quotes/              → Create quote (trigger AI)
GET    /api/quotes/{id}/         → Get quote status + results
POST   /api/quotes/{id}/capture/ → Save lead email/phone (optional)
GET    /api/quotes/{id}/pdf/     → Download PDF
```

### **Chat (RAG)**
```
POST   /api/chat/                → Send message to AI chat
GET    /api/knowledge/           → List KB documents
```

### **Admin**
```
GET    /admin/                   → Django admin panel
```

---

## 🚀 How to Deploy

### **Local Development (Docker)**
```bash
cd renov_AI
docker compose up --build -d
docker compose exec django python manage.py migrate
docker compose exec django python manage.py seed_knowledge
# Visit http://localhost
```

### **Production (Docker)**
```bash
docker compose -f docker-compose.prod.yml up -d
# Uses prod nginx config, proper Gunicorn settings
```

---

## 📊 Technology Stack Summary

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **UI/Frontend** | Next.js 15, React 19, TypeScript, Tailwind CSS | User interface & interactions |
| **Web Server** | Nginx 1.27 | Reverse proxy, routing, load balancing |
| **Backend** | Django 5.1, DRF | REST API, business logic, database ORM |
| **Task Queue** | Celery + Redis | Async jobs, background processing |
| **AI Engine** | FastAPI, Pydantic | LLM integration, image analysis |
| **LLM Provider** | OpenAI GPT-4V or Anthropic Claude | Vision & text generation |
| **Database** | PostgreSQL 16 + pgvector | Data storage, vector embeddings (RAG) |
| **Cache** | Redis 7 | Session cache, task queue backend |
| **File Storage** | S3 / MinIO | Images, PDFs, uploads |
| **Application Server** | Gunicorn | WSGI server for Django |
| **Containerization** | Docker + Docker Compose | Dev & production environments |
| **Error Tracking** | Sentry (optional) | Error monitoring & alerting |
| **Logging** | structlog | Structured JSON logging |

---

## 🔍 Key Concepts

### **RAG (Retrieval Augmented Generation)**
- Knowledge base documents stored in PostgreSQL + pgvector
- When user asks question, AI searches similar docs
- Docs provide context to AI for better answers
- Example: "When should I use marble vs granite?" → RAG finds docs about countertop materials

### **Pydantic**
- Data validation layer in AI Service
- LLM returns JSON → Pydantic validates structure
- Prevents malformed data from corrupting database
- Defines exact shape of AI responses before storage

### **Celery + Redis**
- User clicks "Generate Quote" → Django creates task in Redis
- Celery worker picks up task from queue
- Worker calls FastAPI → waits for AI response → updates database
- Frontend polls database to get results
- This prevents HTTP timeout for slow AI calls

### **Presigned URLs**
- User selects photos → Django generates presigned URL for S3
- Browser uploads directly to S3 (not through Django)
- Faster, more secure, reduces server load
- Django never handles the file bytes

### **Pricing Engine**
- AI returns raw estimates
- Business rules engine applies multipliers & caps
- Ensures consistency & profitability
- Editable via Django Admin (city multipliers, budget bands, etc.)

---

## ❓ Common Questions

**Q: Why async (Celery)?**  
A: AI calls take 10-30 seconds. Can't block HTTP request (client would timeout). Celery runs in background, frontend polls for results.

**Q: Why Pydantic in AI Service?**  
A: LLMs return JSON but it might be malformed, incomplete, or have unexpected fields. Pydantic validates structure before sending to Django.

**Q: Why pgvector?**  
A: Stores knowledge base docs as vector embeddings. RAG chat uses vector similarity search to find semantically similar docs in knowledge base.

**Q: Why separate AI Service?**  
A: Could be in Django, but FastAPI is lighter & faster. Also allows AI Service to scale independently + restart without affecting API.

**Q: How does pricing engine work?**  
A: Raw AI output `$50k-$80k` → City multiplier applied (`$50k * 1.25 = $62.5k`) → Budget bands checked → Min spread enforced → Line item shares capped → Final estimate saved.

**Q: Why are images uploaded to S3?**  
A: Don't want to store files on server disk (limited space). Don't want to proxy through Django (slow, wastes bandwidth). Clients upload directly to S3 with presigned URLs.

**Q: What if AI Service goes down?**  
A: Celery worker keeps retrying the task (with backoff). Frontend keeps polling. When AI Service comes back up, worker picks up work again.

**Q: How do frontend & backend talk?**  
A: REST API over HTTP/JSON. Base URL from `.env` (`NEXT_PUBLIC_API_BASE_URL`). All endpoints authenticated at rate-limit level for public endpoints.

---

## 📚 Related Docs

- [Architecture Overview](architecture.md)
- [API Documentation](api.md)
- [Deployment Guide](deploy.md)
- [Database Restore](restore.md)

---

**Last Updated:** March 10, 2026

For detailed code examples and API documentation, see the individual module files and `docs/api.md`.
