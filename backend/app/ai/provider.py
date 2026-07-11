"""AIProvider protocol — the only seam the app talks to; Ollama today,
swappable tomorrow. Every analysis goes through an LLM; there is no
keyword/heuristic path anywhere."""

from typing import Protocol

from pydantic import BaseModel, Field


class PIISpan(BaseModel):
    text: str
    kind: str  # ad_soyad | telefon | adres | tc_kimlik | eposta | diger


class ComplaintAnalysis(BaseModel):
    """Structured LLM output for a complaint text (schema-constrained)."""

    category_slug: str
    priority_slug: str
    confidence: int = Field(ge=0, le=100)
    reasoning: str
    signals: list[str]
    masked_text: str
    pii_spans: list[PIISpan]
    moderation_flagged: bool
    moderation_reason: str | None = None


class PhotoFinding(BaseModel):
    """Structured vision-model output for one uploaded photo."""

    description: str
    observations: list[str]
    matches_text: bool


class AIProvider(Protocol):
    async def analyze_complaint(
        self, text: str, photo_notes: list[str] | None = None
    ) -> ComplaintAnalysis: ...

    async def analyze_photo(
        self, image_bytes: bytes, complaint_text: str
    ) -> PhotoFinding: ...

    async def embed(self, texts: list[str]) -> list[list[float]]: ...
