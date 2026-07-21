"""Ollama lifecycle: health-check, auto-start `ollama serve`, model verification.

Used from the FastAPI lifespan. Failures never crash the app — complaints
keep queuing as `pending` and the sweep retries once Ollama is back; the
current state is always visible at /health with a Turkish message.
"""

import asyncio
import logging
import subprocess
import sys
from dataclasses import dataclass, field

import httpx

from app.core.settings import settings

logger = logging.getLogger(__name__)


@dataclass
class OllamaStatus:
    ok: bool = False
    server_running: bool = False
    installed_models: list[str] = field(default_factory=list)
    missing_models: list[str] = field(default_factory=list)
    message: str = ""  # Turkish, surfaced at /health


# Module-level snapshot, refreshed by ensure_ollama_ready (lifespan + sweep)
current_status = OllamaStatus(message="Ollama durumu henüz denetlenmedi.")


async def _server_alive(client: httpx.AsyncClient) -> bool:
    try:
        response = await client.get(f"{settings.ollama_base_url}/api/version")
        return response.status_code == 200
    except httpx.HTTPError:
        return False


def _spawn_ollama_serve() -> None:
    kwargs: dict = {
        "stdout": subprocess.DEVNULL,
        "stderr": subprocess.DEVNULL,
        "stdin": subprocess.DEVNULL,
    }
    if sys.platform == "win32":
        DETACHED_PROCESS = 0x00000008
        CREATE_NO_WINDOW = 0x08000000
        kwargs["creationflags"] = DETACHED_PROCESS | CREATE_NO_WINDOW
    else:
        kwargs["start_new_session"] = True
    subprocess.Popen(["ollama", "serve"], **kwargs)


def _configured_models() -> dict[str, str]:
    return {
        "OLLAMA_MODEL": settings.ollama_model,
        "OLLAMA_VISION_MODEL": settings.ollama_vision_model,
        "OLLAMA_EMBED_MODEL": settings.ollama_embed_model,
    }


def _model_installed(name: str, installed: list[str]) -> bool:
    # `ollama list` reports tagged names; accept exact or default-tag matches
    return any(entry == name or entry == f"{name}:latest" for entry in installed)


async def ensure_ollama_ready() -> OllamaStatus:
    """Check server (spawning it if allowed), then verify configured models."""
    status = OllamaStatus()
    async with httpx.AsyncClient(timeout=5.0) as client:
        alive = await _server_alive(client)
        if not alive and settings.ollama_autostart:
            logger.info("Ollama is down; spawning `ollama serve`")
            try:
                _spawn_ollama_serve()
            except FileNotFoundError:
                status.message = (
                    "Ollama kurulu görünmüyor: `ollama` komutu bulunamadı. "
                    "Lütfen https://ollama.com adresinden kurun."
                )
                _publish(status)
                return status
            deadline = asyncio.get_event_loop().time() + settings.ollama_startup_timeout
            while asyncio.get_event_loop().time() < deadline:
                await asyncio.sleep(1.0)
                if await _server_alive(client):
                    alive = True
                    break
        if not alive:
            status.message = (
                "Ollama sunucusuna ulaşılamıyor. `ollama serve` komutuyla "
                "elle başlatmayı deneyin."
            )
            _publish(status)
            return status

        status.server_running = True

        configured = _configured_models()
        unset = [env for env, value in configured.items() if not value.strip()]
        if unset:
            status.message = (
                "Yapay zekâ modelleri seçilmemiş: "
                + ", ".join(unset)
                + " ortam değişkenlerini backend/.env dosyasında tanımlayın "
                "(model karşılaştırması için scripts/model_bench.py)."
            )
            _publish(status)
            return status

        try:
            response = await client.get(f"{settings.ollama_base_url}/api/tags")
            response.raise_for_status()
            status.installed_models = [
                m["name"] for m in response.json().get("models", [])
            ]
        except httpx.HTTPError:
            status.message = "Ollama model listesi alınamadı."
            _publish(status)
            return status

        status.missing_models = sorted(
            {
                value
                for value in configured.values()
                if not _model_installed(value, status.installed_models)
            }
        )
        if status.missing_models:
            pulls = "; ".join(f"ollama pull {m}" for m in status.missing_models)
            status.message = (
                "Seçili modeller kurulu değil: "
                + ", ".join(status.missing_models)
                + f". Kurmak için: {pulls}"
            )
            _publish(status)
            return status

    status.ok = True
    status.message = "Yapay zekâ servisi hazır."
    _publish(status)
    return status


def _publish(status: OllamaStatus) -> None:
    global current_status
    current_status = status
    if not status.ok:
        logger.warning("Ollama not ready: %s", status.message)


async def preload_models() -> None:
    """Load the text and embedding models into memory ahead of the first
    request, so citizens never pay the multi-second model load. Runs as a
    fire-and-forget startup task; failures are logged, never fatal."""
    if not current_status.ok:
        return
    async with httpx.AsyncClient(
        base_url=settings.ollama_base_url,
        timeout=float(settings.ollama_request_timeout),
    ) as client:
        try:
            # /api/generate with no prompt is Ollama's documented preload call
            await client.post(
                "/api/generate",
                json={
                    "model": settings.ollama_model,
                    "keep_alive": settings.ollama_keep_alive,
                },
            )
            await client.post(
                "/api/embed",
                json={
                    "model": settings.ollama_embed_model,
                    "input": [""],
                    "keep_alive": settings.ollama_keep_alive,
                },
            )
            logger.info("Ollama models preloaded (text + embed)")
        except httpx.HTTPError as exc:
            logger.warning("Ollama model preload failed: %s", exc)
