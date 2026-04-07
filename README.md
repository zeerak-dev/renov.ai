# RenovAI — AI Renovation Planner

An app that uses **Artificial Intelligence** to help customers plan home renovations and get price estimates instantly.

## What Does This Do?

- **Customers upload photos** of their home or room
- **AI analyzes the photos** and asks questions
- **AI creates a renovation plan** and price estimate
- **Customer gets a PDF** with the plan and prices
- **Chat support** answers customer questions 24/7

## How to Run

### Step 1: Prepare
```bash
cp .env.example .env
# Edit .env file with your settings
```

### Step 2: Start Everything
```bash
docker compose up --build -d
```

### Step 3: Set Up Database
```bash
docker compose exec django python manage.py migrate
docker compose exec django python manage.py seed_knowledge
```

### Step 4: Open in Browser

- **Main App:** `http://localhost`
- **Admin Panel:** `http://localhost/admin`
- **API:** `http://localhost:8000`

That's it! The app is running.

## Main Features

1. **Quote Wizard** — Upload photos, answer questions, get estimate
2. **AI Chat** — Talk to AI for help with questions
3. **Admin Dashboard** — Manage customer leads and orders

## Folder Structure

- `frontend/` — Website code (what users see)
- `backend/` — Server & database code
- `ai_service/` — AI & LLM code
- `infra/` — Setup & configuration files

## For Developers

- **Frontend:** Next.js + React (Website)
- **Backend:** Django (Server)
- **AI:** FastAPI (Handles AI calls)
- **Database:** PostgreSQL + Vector Search
- **Jobs:** Celery (Background tasks)



