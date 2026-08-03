"""AIProvider protocol — the only seam the app talks to; Ollama today,
swappable tomorrow. Every analysis goes through an LLM; there is no
keyword/heuristic path anywhere."""

from typing import Protocol

from pydantic import BaseModel, Field

# At most this many related (secondary) categories may accompany the primary.
MAX_SECONDARY_CATEGORIES = 2


class PIISpan(BaseModel):
    text: str
    kind: str  # ad_soyad | telefon | adres | tc_kimlik | eposta | diger


class ComplaintPreview(BaseModel):
    """Classification-only LLM output for the live form preview. Sharing the
    fields with ComplaintAnalysis keeps the two paths structurally in sync."""

    category_slug: str
    priority_slug: str
    confidence: int = Field(ge=0, le=100)
    reasoning: str
    signals: list[str]


class ComplaintAnalysis(ComplaintPreview):
    """Structured LLM output for the full analysis (schema-constrained):
    classification plus related categories, PII masking and moderation."""

    # Additional departments the complaint also touches (informational only —
    # never changes the primary routing or priority). Empty for single-subject
    # complaints. Kept off ComplaintPreview so the live preview stays lean.
    secondary_categories: list[str] = Field(
        default_factory=list, max_length=MAX_SECONDARY_CATEGORIES
    )
    # Language the complaint text is written in (schema-enum constrained to the
    # supported UI locales) — gates the on-demand "translate" affordance so a
    # same-language complaint doesn't offer a pointless translation.
    detected_language: str = "tr"
    masked_text: str
    pii_spans: list[PIISpan]
    moderation_flagged: bool
    moderation_reason: str | None = None


VERDICT_CONFIRMED = "onaylandi"
VERDICT_SUSPECT = "supheli"


class AnalysisVerification(BaseModel):
    """Second-pass judge output for a high-stakes analysis result."""

    verdict: str  # onaylandi | supheli (schema-enum constrained)
    reason: str


class PhotoFinding(BaseModel):
    """Structured vision-model output for one uploaded photo."""

    description: str
    observations: list[str]
    matches_text: bool
    # Image-level moderation: obscene, violent, hateful or otherwise
    # inappropriate imagery. Required (no default) so the schema forces the
    # vision model to assess it rather than silently omitting it. An
    # off-topic-but-harmless photo is matches_text=False, NOT inappropriate.
    inappropriate: bool
    flag_reason: str | None = None


class AIProvider(Protocol):
    async def analyze_complaint(
        self, text: str, photo_notes: list[str] | None = None
    ) -> ComplaintAnalysis: ...

    async def preview_complaint(self, text: str) -> ComplaintPreview: ...

    async def verify_analysis(
        self, text: str, analysis: ComplaintAnalysis
    ) -> AnalysisVerification: ...

    async def analyze_photo(
        self, image_bytes: bytes, complaint_text: str
    ) -> PhotoFinding: ...

    async def translate(self, text: str, target_lang: str) -> str: ...

    async def embed(self, texts: list[str]) -> list[list[float]]: ...
