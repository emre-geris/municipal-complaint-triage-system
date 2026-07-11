from fastapi import APIRouter

from app.core import ollama_lifecycle
from app.core.settings import settings

router = APIRouter(tags=["health"])


@router.get("/health")
async def health() -> dict:
    ollama = ollama_lifecycle.current_status
    return {
        "status": "ok" if ollama.ok else "degraded",
        "ollama": {
            "ok": ollama.ok,
            "server_running": ollama.server_running,
            "message": ollama.message,
            "missing_models": ollama.missing_models,
            "models": {
                "text": settings.ollama_model,
                "vision": settings.ollama_vision_model,
                "embed": settings.ollama_embed_model,
            },
        },
    }
