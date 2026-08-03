import asyncio
import os
from pathlib import Path

# Test configuration must land before any app import reads settings
_TEST_DB = Path(__file__).resolve().parent / "test_app.db"
os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{_TEST_DB}"
os.environ["DAILY_COMPLAINT_CAP"] = "3"
os.environ["MEDIA_MAX_FILES"] = "2"
os.environ["MEDIA_MAX_SIZE_MB"] = "1"
os.environ["OBJECTION_WINDOW_DAYS"] = "7"
# No real Ollama in tests: models unset, autostart off, fake provider below
os.environ["OLLAMA_MODEL"] = ""
os.environ["OLLAMA_VISION_MODEL"] = ""
os.environ["OLLAMA_EMBED_MODEL"] = ""
os.environ["OLLAMA_AUTOSTART"] = "false"
os.environ["SWEEP_ENABLED"] = "false"  # sweeps are driven explicitly in tests

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import select  # noqa: E402

import app.models  # noqa: F401, E402
from app.ai.provider import (  # noqa: E402
    VERDICT_CONFIRMED,
    AnalysisVerification,
    ComplaintAnalysis,
    ComplaintPreview,
    PhotoFinding,
)
from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.core import ollama_lifecycle  # noqa: E402
from app.core.tckn import complete_tckn  # noqa: E402
from app.main import app  # noqa: E402
from app.models import User  # noqa: E402

_tckn_counter = 0


def next_tckn() -> str:
    """Deterministic, unique, checksum-valid TCKN for test registrations."""
    global _tckn_counter
    _tckn_counter += 1
    return complete_tckn(str(100000000 + _tckn_counter))


class FakeProvider:
    """Deterministic stand-in for OllamaProvider (tests never call the LLM)."""

    def __init__(self) -> None:
        self.fail = False
        self.priority = "kritik"
        self.secondary_categories: list[str] = []
        self.verify_verdict = VERDICT_CONFIRMED
        self.verify_calls = 0
        self.translate_calls = 0
        self.detected_language = "tr"
        self.photo_matches_text = True
        self.photo_inappropriate = False

    async def analyze_complaint(self, text, photo_notes=None):
        if self.fail:
            from app.ai.ollama_provider import AIProviderError

            raise AIProviderError("fake failure")
        return ComplaintAnalysis(
            category_slug="su_ve_kanalizasyon",
            priority_slug=self.priority,
            secondary_categories=list(self.secondary_categories),
            detected_language=self.detected_language,
            confidence=90,
            reasoning="Test gerekçesi: boru patlağı sinyali.",
            signals=["boru patladı"],
            masked_text=text.replace("0532 111 22 33", "05•• ••• •• ••"),
            pii_spans=[],
            moderation_flagged="küfür" in text,
            moderation_reason="Hakaret içeriyor." if "küfür" in text else None,
        )

    async def preview_complaint(self, text):
        analysis = await self.analyze_complaint(text)
        return ComplaintPreview(
            category_slug=analysis.category_slug,
            priority_slug=analysis.priority_slug,
            confidence=analysis.confidence,
            reasoning=analysis.reasoning,
            signals=analysis.signals,
        )

    async def verify_analysis(self, text, analysis):
        self.verify_calls += 1
        return AnalysisVerification(
            verdict=self.verify_verdict,
            reason="Test hakem gerekçesi.",
        )

    async def analyze_photo(self, image_bytes, complaint_text):
        return PhotoFinding(
            description="Test fotoğraf bulgusu.",
            observations=["gözlem"],
            matches_text=self.photo_matches_text,
            inappropriate=self.photo_inappropriate,
            flag_reason="Uygunsuz görsel." if self.photo_inappropriate else None,
        )

    async def translate(self, text, target_lang):
        if self.fail:
            from app.ai.ollama_provider import AIProviderError

            raise AIProviderError("fake failure")
        self.translate_calls += 1
        return f"[{target_lang}] {text}"

    async def embed(self, texts):
        # "patladi" texts land on one axis, everything else on the other
        return [
            [1.0, 0.0] if "patladi" in t.lower() else [0.0, 1.0] for t in texts
        ]


@pytest.fixture(autouse=True)
def fake_provider(monkeypatch):
    provider = FakeProvider()
    for target in (
        "app.services.analysis.get_provider",
        "app.services.dedup.get_provider",
        "app.api.routes.ai.get_provider",
    ):
        monkeypatch.setattr(target, lambda: provider)
    return provider


@pytest.fixture(autouse=True)
def reset_login_guard():
    """The login rate limiter holds process-global state; isolate each test."""
    from app.core.login_guard import login_rate_limiter

    login_rate_limiter.reset()
    yield
    login_rate_limiter.reset()


@pytest.fixture()
def ai_ready(monkeypatch):
    """Flip the Ollama status gate to 'ready' for AI-path tests."""
    status = ollama_lifecycle.OllamaStatus(
        ok=True, server_running=True, message="test"
    )
    monkeypatch.setattr(ollama_lifecycle, "current_status", status)
    return status


async def _reset_schema() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)


@pytest.fixture()
def client():
    asyncio.run(_reset_schema())
    with TestClient(app) as test_client:
        yield test_client


def run_async(coro):
    return asyncio.run(coro)


def register_citizen(
    client, email="vatandas@test.tr", name="Test Vatandaş", tckn=None
):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "tc_kimlik_no": tckn or next_tckn(),
            "password": "cokgizli123",
            "full_name": name,
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def login(client, identifier, password="cokgizli123"):
    response = client.post(
        "/api/v1/auth/login", json={"identifier": identifier, "password": password}
    )
    assert response.status_code == 200, response.text
    return response.json()


def make_staff(client, email="memur@test.tr", name="Test Memur"):
    """Ensure a staff user exists (promoted directly in the database) and log in."""
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "tc_kimlik_no": next_tckn(),
            "password": "cokgizli123",
            "full_name": name,
        },
    )
    assert response.status_code in (201, 409), response.text

    async def promote():
        async with SessionLocal() as session:
            user = await session.scalar(select(User).where(User.email == email))
            user.role = "staff"
            await session.commit()

    run_async(promote())
    login(client, email)


def create_complaint(client, text="Sokak lambası günlerdir yanmıyor, çok karanlık."):
    response = client.post("/api/v1/complaints", json={"text": text})
    assert response.status_code == 201, response.text
    return response.json()
