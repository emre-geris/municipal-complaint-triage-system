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

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import select  # noqa: E402

import app.models  # noqa: F401, E402
from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import User  # noqa: E402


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


def register_citizen(client, email="vatandas@test.tr", name="Test Vatandaş"):
    response = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "cokgizli123", "full_name": name},
    )
    assert response.status_code == 201, response.text
    return response.json()


def login(client, email, password="cokgizli123"):
    response = client.post(
        "/api/v1/auth/login", json={"email": email, "password": password}
    )
    assert response.status_code == 200, response.text
    return response.json()


def make_staff(client, email="memur@test.tr", name="Test Memur"):
    """Ensure a staff user exists (promoted directly in the database) and log in."""
    response = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "cokgizli123", "full_name": name},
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
