from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, field_validator

from app.api.deps import CurrentUser
from app.ai.ollama_provider import AIProviderError, get_provider
from app.core import ollama_lifecycle
from app.core.taxonomy import load_taxonomy

router = APIRouter(prefix="/ai", tags=["ai"])


class PreviewRequest(BaseModel):
    text: str

    @field_validator("text")
    @classmethod
    def text_min_length(cls, v: str) -> str:
        if len(v.strip()) < 10:
            raise ValueError("Önizleme için metin en az 10 karakter olmalıdır.")
        return v.strip()


class PreviewOut(BaseModel):
    category_slug: str
    priority_slug: str
    department_slug: str | None
    confidence: int
    reasoning: str
    signals: list[str]


@router.post("/preview", response_model=PreviewOut)
async def preview(body: PreviewRequest, user: CurrentUser) -> PreviewOut:
    """Live form preview — same LLM path as the real analysis, nothing saved.

    The frontend debounces and cancels in-flight requests; preview failures
    never block submission.
    """
    if not ollama_lifecycle.current_status.ok:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Yapay zekâ servisi şu anda hazır değil.",
        )
    try:
        analysis = await get_provider().preview_complaint(body.text)
    except AIProviderError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Yapay zekâ analizi şu anda yanıt veremiyor.",
        )
    department = next(
        (
            c.department
            for c in load_taxonomy().categories
            if c.slug == analysis.category_slug
        ),
        None,
    )
    return PreviewOut(
        category_slug=analysis.category_slug,
        priority_slug=analysis.priority_slug,
        department_slug=department,
        confidence=analysis.confidence,
        reasoning=analysis.reasoning,
        signals=analysis.signals,
    )
