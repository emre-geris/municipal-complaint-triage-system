import asyncio
import logging
from contextlib import asynccontextmanager, suppress
from typing import AsyncIterator

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

logger = logging.getLogger("app")

from app.api.routes import (
    ai,
    auth,
    complaints,
    health,
    media,
    meta,
    notifications,
    staff,
    stats,
    tracking,
)
from app.core.i18n import resolve_locale, set_request_locale, t
from app.core.ollama_lifecycle import ensure_ollama_ready, preload_models
from app.core.settings import settings
from app.core.taxonomy import load_taxonomy
from app.services.sweep import sweep_loop


DEV_SECRET_KEY = "dev-only-secret-change-me-0123456789abcdef"


class LocaleMiddleware:
    """Pure-ASGI middleware: resolve the request locale from Accept-Language
    into a ContextVar so services and validators can localize `detail` text.
    ASGI (not BaseHTTPMiddleware) so the ContextVar propagates to the endpoint."""

    def __init__(self, app: object) -> None:
        self.app = app

    async def __call__(self, scope: dict, receive: object, send: object) -> None:
        if scope.get("type") == "http":
            header = dict(scope.get("headers") or {}).get(b"accept-language")
            set_request_locale(resolve_locale(header.decode("latin-1") if header else None))
        await self.app(scope, receive, send)  # type: ignore[operator]


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    # Fail fast if shared/domain.json is missing or drifted
    load_taxonomy()
    # Production hardening reminders (safe defaults ship for local dev)
    if settings.secret_key == DEV_SECRET_KEY:
        logger.warning(
            "SECRET_KEY is the built-in dev value — set a strong SECRET_KEY in "
            ".env before any real deployment (sessions are forgeable otherwise)."
        )
    if not settings.cookie_secure:
        logger.warning(
            "COOKIE_SECURE is off — set it true when serving over HTTPS so the "
            "auth cookie is not sent over plain HTTP."
        )
    # Non-fatal: state lands in /health; analyses queue until Ollama is ready
    await ensure_ollama_ready()
    # Warm the models in the background so the first request is fast
    preload_task = asyncio.create_task(preload_models())
    sweep_task = (
        asyncio.create_task(sweep_loop()) if settings.sweep_enabled else None
    )
    try:
        yield
    finally:
        for task in (preload_task, sweep_task):
            if task is not None:
                task.cancel()
                with suppress(asyncio.CancelledError):
                    await task


app = FastAPI(title="Şehir Masası API", lifespan=lifespan)
app.add_middleware(LocaleMiddleware)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Turn any unhandled error into a localized 500 (HTTPException/validation
    errors keep their own handlers). The traceback is still logged."""
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": t("system.internal_error")},
    )


app.include_router(health.router)
app.include_router(meta.router, prefix="/api/v1")
app.include_router(auth.router, prefix="/api/v1")
app.include_router(complaints.router, prefix="/api/v1")
app.include_router(staff.router, prefix="/api/v1")
app.include_router(media.router, prefix="/api/v1")
app.include_router(tracking.router, prefix="/api/v1")
app.include_router(notifications.router, prefix="/api/v1")
app.include_router(ai.router, prefix="/api/v1")
app.include_router(stats.router, prefix="/api/v1")
