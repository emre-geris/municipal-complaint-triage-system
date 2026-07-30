"""OllamaProvider — chat with schema-constrained decoding, vision and embeddings."""

import base64
import json
import logging
import re
from typing import Any

import httpx

from app.ai import prompts
from app.ai.provider import (
    VERDICT_CONFIRMED,
    VERDICT_SUSPECT,
    AnalysisVerification,
    ComplaintAnalysis,
    ComplaintPreview,
    PhotoFinding,
)
from app.core.settings import settings
from app.core.taxonomy import load_taxonomy

logger = logging.getLogger(__name__)

_THINK_TAG_RE = re.compile(r"<think>.*?</think>", re.S)


class AIProviderError(RuntimeError):
    """Raised when the LLM call or its output validation fails."""


def _schema_with_enums(model_cls) -> dict[str, Any]:
    """JSON schema for the Ollama `format` field, with taxonomy slugs as enums."""
    schema = model_cls.model_json_schema()
    taxonomy = load_taxonomy()
    properties = schema.get("properties", {})
    category_enum = [c.slug for c in taxonomy.categories]
    if "category_slug" in properties:
        properties["category_slug"]["enum"] = category_enum
    if "priority_slug" in properties:
        properties["priority_slug"]["enum"] = [p.slug for p in taxonomy.priorities]
    if "secondary_categories" in properties:
        # Constrain each related-category item to a real taxonomy slug
        properties["secondary_categories"].setdefault("items", {})["enum"] = (
            category_enum
        )
    if "verdict" in properties:
        properties["verdict"]["enum"] = [VERDICT_CONFIRMED, VERDICT_SUSPECT]
    if "detected_language" in properties:
        properties["detected_language"]["enum"] = ["tr", "en"]
    return schema


class OllamaProvider:
    def __init__(
        self,
        base_url: str | None = None,
        text_model: str | None = None,
        vision_model: str | None = None,
        embed_model: str | None = None,
    ) -> None:
        self.base_url = (base_url or settings.ollama_base_url).rstrip("/")
        self.text_model = text_model or settings.ollama_model
        self.vision_model = vision_model or settings.ollama_vision_model
        self.embed_model = embed_model or settings.ollama_embed_model
        self._thinking_capable: dict[str, bool] = {}

    def _client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(
            base_url=self.base_url,
            timeout=httpx.Timeout(settings.ollama_request_timeout, connect=10.0),
        )

    async def _supports_thinking(self, client: httpx.AsyncClient, model: str) -> bool:
        if model not in self._thinking_capable:
            try:
                response = await client.post("/api/show", json={"model": model})
                response.raise_for_status()
                capabilities = response.json().get("capabilities", []) or []
                self._thinking_capable[model] = "thinking" in capabilities
            except httpx.HTTPError:
                self._thinking_capable[model] = False
        return self._thinking_capable[model]

    async def _chat(
        self,
        model: str,
        system: str,
        user: str,
        schema: dict[str, Any],
        images: list[str] | None = None,
    ) -> dict[str, Any]:
        user_message: dict[str, Any] = {"role": "user", "content": user}
        if images:
            user_message["images"] = images
        async with self._client() as client:
            payload: dict[str, Any] = {
                "model": model,
                "messages": [
                    {"role": "system", "content": system},
                    user_message,
                ],
                "stream": False,
                "format": schema,
                "keep_alive": settings.ollama_keep_alive,
                # num_predict caps degenerate generation loops (they surface
                # as a clean validation failure instead of a huge response)
                "options": {"temperature": 0, "num_predict": 1500},
            }
            if await self._supports_thinking(client, model):
                # qwen3 and friends: disable thinking for fast structured output
                payload["think"] = False
            try:
                response = await client.post("/api/chat", json=payload)
                response.raise_for_status()
            except httpx.HTTPError as exc:
                raise AIProviderError(f"Ollama chat failed for {model}: {exc}") from exc
        content = response.json().get("message", {}).get("content", "")
        content = _THINK_TAG_RE.sub("", content).strip()
        try:
            return json.loads(content)
        except json.JSONDecodeError as exc:
            raise AIProviderError(
                f"Ollama returned non-JSON content from {model}: {content[:200]!r}"
            ) from exc

    async def _generate(self, model: str, system: str, user: str) -> str:
        """Plain-text chat (no structured `format`) — for free-text translation."""
        async with self._client() as client:
            payload: dict[str, Any] = {
                "model": model,
                "messages": [
                    {"role": "system", "content": system},
                    {"role": "user", "content": user},
                ],
                "stream": False,
                "keep_alive": settings.ollama_keep_alive,
                "options": {"temperature": 0, "num_predict": 1500},
            }
            if await self._supports_thinking(client, model):
                payload["think"] = False
            try:
                response = await client.post("/api/chat", json=payload)
                response.raise_for_status()
            except httpx.HTTPError as exc:
                raise AIProviderError(f"Ollama chat failed for {model}: {exc}") from exc
        content = response.json().get("message", {}).get("content", "")
        return _THINK_TAG_RE.sub("", content).strip()

    async def translate(self, text: str, target_lang: str) -> str:
        result = await self._generate(
            model=self.text_model,
            system=prompts.translate_system_prompt(target_lang),
            user=text,
        )
        if not result:
            raise AIProviderError("Ollama returned an empty translation")
        return result

    @staticmethod
    def _validate_slugs(category_slug: str, priority_slug: str) -> None:
        taxonomy = load_taxonomy()
        if category_slug not in {c.slug for c in taxonomy.categories}:
            raise AIProviderError(f"Unknown category: {category_slug!r}")
        if priority_slug not in {p.slug for p in taxonomy.priorities}:
            raise AIProviderError(f"Unknown priority: {priority_slug!r}")

    @staticmethod
    def _clean_secondary(primary: str, secondary: list[str]) -> list[str]:
        """Drop the primary, unknown slugs and duplicates; keep declared order."""
        known = {c.slug for c in load_taxonomy().categories}
        out: list[str] = []
        for slug in secondary:
            if slug in known and slug != primary and slug not in out:
                out.append(slug)
        return out

    async def analyze_complaint(
        self, text: str, photo_notes: list[str] | None = None
    ) -> ComplaintAnalysis:
        data = await self._chat(
            model=self.text_model,
            system=prompts.classify_system_prompt(),
            user=prompts.classify_user_prompt(text, photo_notes),
            schema=_schema_with_enums(ComplaintAnalysis),
        )
        try:
            analysis = ComplaintAnalysis.model_validate(data)
        except ValueError as exc:
            raise AIProviderError(f"Invalid analysis payload: {exc}") from exc
        self._validate_slugs(analysis.category_slug, analysis.priority_slug)
        analysis.secondary_categories = self._clean_secondary(
            analysis.category_slug, analysis.secondary_categories
        )
        return analysis

    async def preview_complaint(self, text: str) -> ComplaintPreview:
        """Classification-only call for the live form preview: same model and
        shared prompt rules, but no masking/moderation fields to generate."""
        data = await self._chat(
            model=self.text_model,
            system=prompts.preview_system_prompt(),
            user=prompts.classify_user_prompt(text),
            schema=_schema_with_enums(ComplaintPreview),
        )
        try:
            preview = ComplaintPreview.model_validate(data)
        except ValueError as exc:
            raise AIProviderError(f"Invalid preview payload: {exc}") from exc
        self._validate_slugs(preview.category_slug, preview.priority_slug)
        return preview

    async def verify_analysis(
        self, text: str, analysis: ComplaintAnalysis
    ) -> AnalysisVerification:
        """Second-pass judge: independently re-reads the complaint against the
        first decision. Only called for high-stakes results (see settings)."""
        data = await self._chat(
            model=self.text_model,
            system=prompts.verify_system_prompt(),
            user=prompts.verify_user_prompt(text, analysis),
            schema=_schema_with_enums(AnalysisVerification),
        )
        try:
            verification = AnalysisVerification.model_validate(data)
        except ValueError as exc:
            raise AIProviderError(f"Invalid verification payload: {exc}") from exc
        if verification.verdict not in (VERDICT_CONFIRMED, VERDICT_SUSPECT):
            raise AIProviderError(f"Unknown verdict: {verification.verdict!r}")
        return verification

    async def analyze_photo(
        self, image_bytes: bytes, complaint_text: str
    ) -> PhotoFinding:
        data = await self._chat(
            model=self.vision_model,
            system=prompts.photo_system_prompt(),
            user=prompts.photo_user_prompt(complaint_text),
            schema=_schema_with_enums(PhotoFinding),
            images=[base64.b64encode(image_bytes).decode("ascii")],
        )
        try:
            return PhotoFinding.model_validate(data)
        except ValueError as exc:
            raise AIProviderError(f"Invalid photo payload: {exc}") from exc

    async def embed(self, texts: list[str]) -> list[list[float]]:
        async with self._client() as client:
            try:
                response = await client.post(
                    "/api/embed",
                    json={
                        "model": self.embed_model,
                        "input": texts,
                        "keep_alive": settings.ollama_keep_alive,
                    },
                )
                response.raise_for_status()
            except httpx.HTTPError as exc:
                raise AIProviderError(
                    f"Ollama embed failed for {self.embed_model}: {exc}"
                ) from exc
        embeddings = response.json().get("embeddings")
        if not isinstance(embeddings, list) or len(embeddings) != len(texts):
            raise AIProviderError("Ollama embed returned an unexpected payload")
        return embeddings


_provider: OllamaProvider | None = None


def get_provider() -> OllamaProvider:
    global _provider
    if _provider is None:
        _provider = OllamaProvider()
    return _provider
