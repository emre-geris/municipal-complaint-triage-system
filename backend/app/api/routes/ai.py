import hashlib

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, field_validator
from sqlalchemy import select

from app.api.deps import CurrentUser, DbSession
from app.ai.ollama_provider import AIProviderError, get_provider
from app.core import ollama_lifecycle
from app.core.i18n import SUPPORTED_LOCALES, t
from app.core.taxonomy import load_taxonomy
from app.models import Translation

router = APIRouter(prefix="/ai", tags=["ai"])


class PreviewRequest(BaseModel):
    text: str

    @field_validator("text")
    @classmethod
    def text_min_length(cls, v: str) -> str:
        if len(v.strip()) < 10:
            raise ValueError(t("ai.preview_text_too_short"))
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
            detail=t("ai.service_not_ready"),
        )
    try:
        analysis = await get_provider().preview_complaint(body.text)
    except AIProviderError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=t("ai.service_unavailable"),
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


class TranslateRequest(BaseModel):
    text: str
    target_lang: str  # 'tr' | 'en'


class TranslateOut(BaseModel):
    text: str


@router.post("/translate", response_model=TranslateOut)
async def translate(
    body: TranslateRequest, user: CurrentUser, db: DbSession
) -> TranslateOut:
    """On-demand LLM translation of free text (complaint body, AI reasoning)
    into the reader's language, cached by (content hash, target language)."""
    target = body.target_lang if body.target_lang in SUPPORTED_LOCALES else "en"
    text = body.text.strip()
    if not text:
        return TranslateOut(text=text)

    content_hash = hashlib.sha256(text.encode("utf-8")).hexdigest()
    cached = await db.scalar(
        select(Translation).where(
            Translation.content_hash == content_hash,
            Translation.target_lang == target,
        )
    )
    if cached is not None:
        return TranslateOut(text=cached.translated_text)

    if not ollama_lifecycle.current_status.ok:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=t("ai.service_not_ready"),
        )
    try:
        translated = await get_provider().translate(text, target)
    except AIProviderError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=t("ai.service_unavailable"),
        )
    db.add(
        Translation(
            content_hash=content_hash, target_lang=target, translated_text=translated
        )
    )
    await db.commit()
    return TranslateOut(text=translated)
