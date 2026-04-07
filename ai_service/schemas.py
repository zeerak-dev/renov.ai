"""Pydantic schemas for AI service — versioned output contracts."""

from typing import Optional

from pydantic import BaseModel, Field


# ── Input Schemas ────────────────────────────────────────────────────────

class Dimensions(BaseModel):
    length_ft: Optional[float] = None
    width_ft: Optional[float] = None
    height_ft: Optional[float] = None
    sqft: Optional[float] = None


class QuoteRequest(BaseModel):
    lead_id: int
    project_type: str = ""
    image_urls: list[str] = Field(default_factory=list)
    dimensions: Dimensions = Field(default_factory=Dimensions)
    city: str = ""
    budget_band: str = ""
    style: str = ""
    condition: str = ""
    units: str = "ft"
    currency: str = "USD"


class ChatRequest(BaseModel):
    session_id: str = ""
    message: str
    context: dict = Field(default_factory=dict)


class ReindexDocument(BaseModel):
    id: int
    title: str
    content: str
    updated_at: str


class ReindexRequest(BaseModel):
    documents: list[ReindexDocument]


# ── Output Schemas ───────────────────────────────────────────────────────

class PlanItem(BaseModel):
    title: str
    details: str


class ScopeItem(BaseModel):
    title: str
    details: str
    priority: str = "should"  # must | should | could


class Material(BaseModel):
    name: str
    qty: str
    notes: str = ""


class EstimateLine(BaseModel):
    category: str  # labor|materials|fixtures|electrical|plumbing|painting|flooring|carpentry|other
    name: str
    low: float
    high: float
    notes: str = ""


class Estimate(BaseModel):
    currency: str = "USD"
    low: float
    high: float
    lines: list[EstimateLine] = Field(default_factory=list)


class TimelinePhase(BaseModel):
    phase: str
    days: int
    details: str = ""


class Summary(BaseModel):
    project_type: str
    style: str
    condition: str
    risk_level: str = "medium"  # low | medium | high


class Confidence(BaseModel):
    score: float = Field(ge=0, le=1)
    notes: str = ""


class QuoteResult(BaseModel):
    """Versioned AI quote output schema v1.0."""

    schema_version: str = "1.0"
    summary: Summary
    assumptions: list[str] = Field(default_factory=list)
    renovation_plan: list[PlanItem] = Field(default_factory=list)
    scope_items: list[ScopeItem] = Field(default_factory=list)
    materials: list[Material] = Field(default_factory=list)
    estimate: Estimate
    timeline: list[TimelinePhase] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    confidence: Confidence = Field(default_factory=lambda: Confidence(score=0.5))


class CTA(BaseModel):
    label: str
    url: str


class ChatResponse(BaseModel):
    answer: str
    intent: str = "faq"  # faq | lead_qualify | handoff
    suggested_questions: list[str] = Field(default_factory=list)
    ctas: list[CTA] = Field(default_factory=list)


class ReindexResponse(BaseModel):
    indexed_docs: int
    indexed_chunks: int
