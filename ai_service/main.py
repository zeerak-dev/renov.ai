"""FastAPI AI Service — Main application."""

import uuid

import sentry_sdk
import structlog
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse

from ai_client import generate_chat_response, generate_quote
from config import settings
from kb import reindex_knowledge_base
from schemas import (
    ChatRequest,
    ChatResponse,
    QuoteRequest,
    ReindexRequest,
    ReindexResponse,
)

# ── Sentry ───────────────────────────────────────────────────────────────
if settings.sentry_dsn:
    sentry_sdk.init(dsn=settings.sentry_dsn, traces_sample_rate=0.1)

# ── Structured Logging ──────────────────────────────────────────────────
structlog.configure(
    processors=[
        structlog.contextvars.merge_contextvars,
        structlog.stdlib.add_log_level,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.JSONRenderer(),
    ],
)

logger = structlog.get_logger(__name__)

# ── App ──────────────────────────────────────────────────────────────────
app = FastAPI(title="RenovAI AI Service", docs_url=None, redoc_url=None)


# ── Auth Dependency ──────────────────────────────────────────────────────
async def verify_service_token(request: Request):
    """Verify the shared service token header."""
    token = request.headers.get("X-SERVICE-TOKEN", "")
    if token != settings.service_token:
        logger.warning("unauthorized_request", path=request.url.path)
        raise HTTPException(status_code=403, detail="Invalid service token")


# ── Middleware ───────────────────────────────────────────────────────────
@app.middleware("http")
async def add_request_id(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    structlog.contextvars.bind_contextvars(request_id=request_id)
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    structlog.contextvars.unbind_contextvars("request_id")
    return response


# ── Health ───────────────────────────────────────────────────────────────
@app.get("/health/")
async def health():
    return {"status": "healthy", "service": "ai"}


# ── Quote Generation ────────────────────────────────────────────────────
@app.post("/ai/quote/generate", dependencies=[Depends(verify_service_token)])
async def api_generate_quote(request: QuoteRequest):
    """Generate an AI renovation quote from images and project details."""
    try:
        result = generate_quote(request)
        return JSONResponse(content=result)
    except Exception as e:
        logger.exception("quote_generation_error", lead_id=request.lead_id)
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")


# ── Chat ─────────────────────────────────────────────────────────────────
@app.post("/ai/chat", response_model=ChatResponse, dependencies=[Depends(verify_service_token)])
async def api_chat(request: ChatRequest):
    """Generate an AI chat response with RAG knowledge base."""
    try:
        result = generate_chat_response(request)
        return result
    except Exception as e:
        logger.exception("chat_error", session_id=request.session_id)
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")


# ── Knowledge Base Reindex ───────────────────────────────────────────────
@app.post("/ai/kb/reindex", response_model=ReindexResponse, dependencies=[Depends(verify_service_token)])
async def api_reindex(request: ReindexRequest):
    """Reindex the knowledge base documents."""
    try:
        result = reindex_knowledge_base(request)
        return result
    except Exception as e:
        logger.exception("reindex_error")
        raise HTTPException(status_code=500, detail=f"Reindex failed: {str(e)}")
