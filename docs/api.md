# API Reference

Base URL: `https://api.renovai.ca` (prod) | `http://localhost/api` (dev)

All endpoints return JSON. Errors follow the format:

```json
{
  "error": "short_code",
  "detail": "Human-readable message",
  "request_id": "uuid"
}
```

---

## Health Check

### `GET /api/health/`

Returns service health status.

**Response** `200 OK`
```json
{ "status": "ok" }
```

---

## Leads

### `POST /api/leads/`

Create a new lead (beginning of the quote wizard).

**Request Body**
```json
{
  "project_type": "kitchen"   // kitchen | bathroom | bedroom | living_room | office
}
```

**Response** `201 Created`
```json
{
  "id": "uuid",
  "project_type": "kitchen",
  "created_at": "2025-01-15T10:30:00Z"
}
```

---

### `POST /api/leads/{id}/uploads/presign/`

Get a presigned S3 URL for direct browser upload.

**Request Body**
```json
{
  "filename": "kitchen-photo.jpg",
  "content_type": "image/jpeg"
}
```

**Response** `200 OK`
```json
{
  "upload_url": "https://s3.amazonaws.com/...",
  "s3_key": "uploads/uuid/kitchen-photo.jpg",
  "fields": { ... }
}
```

---

### `POST /api/leads/{id}/uploads/confirm/`

Confirm that a file was successfully uploaded to S3.

**Request Body**
```json
{
  "s3_key": "uploads/uuid/kitchen-photo.jpg",
  "original_filename": "kitchen-photo.jpg",
  "content_type": "image/jpeg",
  "size_bytes": 2048576
}
```

**Response** `201 Created`
```json
{
  "id": "upload-uuid",
  "s3_key": "uploads/uuid/kitchen-photo.jpg",
  "created_at": "2025-01-15T10:31:00Z"
}
```

**Validation**: Max 10 uploads per lead.

---

### `POST /api/leads/{id}/generate/`

Trigger AI quote generation. Requires at least 2 uploaded images.

**Request Body**
```json
{
  "city": "Toronto",
  "budget_band": "standard",
  "style": "modern",
  "condition": "average",
  "length_ft": 12.0,
  "width_ft": 10.0,
  "height_ft": 9.0,
  "sqft": 120.0
}
```

**Response** `202 Accepted`
```json
{
  "job_id": "uuid",
  "status": "queued"
}
```

**Rate Limit**: 2/hour, 5/day per IP.

---

### `GET /api/leads/{id}/job-status/`

Poll for AI job completion. Frontend polls every 3 seconds.

**Response** `200 OK`
```json
{
  "job_id": "uuid",
  "status": "queued",      // queued | running | succeeded | failed
  "created_at": "2025-01-15T10:32:00Z"
}
```

---

### `GET /api/leads/{id}/result/`

Fetch the completed AI result with pricing-adjusted estimates.

**Response** `200 OK`
```json
{
  "lead_id": "uuid",
  "status": "succeeded",
  "result": {
    "summary": { "total_low_cad": 15000, "total_high_cad": 22000, ... },
    "plan": [ { "title": "...", "description": "...", "priority": "must" } ],
    "scope_of_work": [ { "item": "...", "priority": "must" } ],
    "materials": [ { "name": "...", "spec": "...", "est_cost_cad": 500 } ],
    "estimate": {
      "lines": [ { "category": "labor", "low_cad": 5000, "high_cad": 7500 } ],
      "total_low_cad": 15000,
      "total_high_cad": 22000
    },
    "timeline": [ { "phase": "...", "weeks": 2 } ],
    "confidence": { "score": 0.82, "reason": "..." },
    "assumptions": ["..."],
    "warnings": ["..."],
    "disclaimer": "..."
  },
  "pdf_ready": true,
  "pdf_url": "https://presigned-s3-url..."
}
```

---

### `POST /api/leads/{id}/submit/`

Submit contact information (lead capture form).

**Request Body**
```json
{
  "name": "John Smith",
  "email": "john@example.com",
  "phone": "+1-416-555-1234",
  "address": "123 Main St, Toronto ON",
  "consent": true
}
```

**Validation**: `consent` must be `true`.

**Response** `200 OK`
```json
{
  "id": "uuid",
  "status": "qualified"
}
```

---

### `POST /api/leads/{id}/track-booking/`

Record a booking CTA click.

**Response** `200 OK`
```json
{
  "booking_clicked": true,
  "booking_clicked_at": "2025-01-15T10:45:00Z"
}
```

---

## Chat

### `POST /api/chat/`

Send a chat message. Rate limited to 50/day per IP.

**Request Body**
```json
{
  "message": "What is the typical cost of a kitchen renovation?",
  "session_id": "uuid"
}
```

**Response** `200 OK`
```json
{
  "reply": "Based on our data, a typical kitchen renovation in Canada ranges from...",
  "intent": "pricing_question",
  "cta": {
    "text": "Get Your Free AI Quote",
    "url": "/quote"
  }
}
```

---

## Internal API (FastAPI — not externally accessible)

These endpoints are only reachable within the Docker network.
Protected by `X-SERVICE-TOKEN` header.

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/ai/quote/generate` | Generate AI renovation quote |
| `POST` | `/ai/chat` | Generate chat response |
| `POST` | `/ai/kb/reindex` | Reindex knowledge base chunks |
| `GET`  | `/health/` | Health check |
