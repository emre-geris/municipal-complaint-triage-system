from datetime import timedelta

from sqlalchemy import select

from app.core.database import SessionLocal
from app.core.timeutil import utc_now
from app.models import Complaint
from tests.conftest import (
    create_complaint,
    login,
    make_staff,
    register_citizen,
    run_async,
)


def test_create_returns_sequential_references(client):
    register_citizen(client)
    first = create_complaint(client)
    second = create_complaint(client, text="Kaldırımda derin çukur oluştu, tehlikeli.")
    year = utc_now().year
    assert first["reference"] == f"ŞKT-{year}-0001"
    assert second["reference"] == f"ŞKT-{year}-0002"
    assert first["status"] == "alindi"
    assert first["analysis_status"] == "pending"


def test_short_text_rejected(client):
    register_citizen(client)
    response = client.post("/api/v1/complaints", json={"text": "kısa"})
    assert response.status_code == 422


def test_daily_cap(client):
    register_citizen(client)
    for i in range(3):  # DAILY_COMPLAINT_CAP=3 in tests
        create_complaint(client, text=f"Deneme şikayet metni numara {i} uzun uzun.")
    response = client.post(
        "/api/v1/complaints", json={"text": "Dördüncü şikayet metni deneme deneme."}
    )
    assert response.status_code == 429
    assert "Günlük şikayet limitine" in response.json()["detail"]


def test_api_datetimes_are_timezone_aware(client):
    """Naive UTC leaking to the browser renders as wrong local times."""
    register_citizen(client)
    complaint = create_complaint(client)
    assert complaint["created_at"].endswith(("Z", "+00:00"))
    events = client.get(f"/api/v1/complaints/{complaint['id']}/events").json()["items"]
    assert events[0]["created_at"].endswith(("Z", "+00:00"))


def test_complaints_are_private(client):
    register_citizen(client)
    complaint = create_complaint(client)
    register_citizen(client, email="digeri@test.tr", name="Diğer Vatandaş")
    response = client.get(f"/api/v1/complaints/{complaint['id']}")
    assert response.status_code == 404


def test_my_complaints_newest_first(client):
    register_citizen(client)
    create_complaint(client)
    second = create_complaint(client, text="İkinci şikayet metni, yeterince uzun.")
    response = client.get("/api/v1/complaints/my")
    items = response.json()["items"]
    assert len(items) == 2
    assert items[0]["id"] == second["id"]


def _resolve(client, complaint_id):
    make_staff(client)
    client.patch(
        f"/api/v1/staff/complaints/{complaint_id}/status", json={"status": "islemde"}
    )
    client.patch(
        f"/api/v1/staff/complaints/{complaint_id}/status", json={"status": "cozuldu"}
    )
    login(client, "vatandas@test.tr")


def test_objection_flow(client):
    register_citizen(client)
    complaint = create_complaint(client)
    cid = complaint["id"]
    assert complaint["objection_deadline"] is None

    # objection before resolution is rejected
    response = client.post(
        f"/api/v1/complaints/{cid}/objection", json={"note": "Henüz çözülmedi ki."}
    )
    assert response.status_code == 409

    _resolve(client, cid)
    # resolution opens the objection window and exposes its deadline
    detail = client.get(f"/api/v1/complaints/{cid}").json()
    assert detail["objection_deadline"] is not None
    response = client.post(
        f"/api/v1/complaints/{cid}/objection", json={"note": "Sorun devam ediyor."}
    )
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "islemde"
    assert body["objection_used"] is True

    # one-shot: a second objection is rejected even after re-resolution
    _resolve(client, cid)
    response = client.post(
        f"/api/v1/complaints/{cid}/objection", json={"note": "Yine olmadı."}
    )
    assert response.status_code == 409
    assert "itiraz hakkınızı zaten kullandınız" in response.json()["detail"]


def test_objection_window_expired(client):
    register_citizen(client)
    complaint = create_complaint(client)
    cid = complaint["id"]
    _resolve(client, cid)

    async def age_resolution():
        async with SessionLocal() as session:
            db_complaint = await session.scalar(
                select(Complaint).where(Complaint.id == cid)
            )
            db_complaint.resolved_at = utc_now() - timedelta(days=8)
            await session.commit()

    run_async(age_resolution())
    response = client.post(
        f"/api/v1/complaints/{cid}/objection", json={"note": "Geç kaldım ama olmadı."}
    )
    assert response.status_code == 409
    assert "İtiraz süresi doldu" in response.json()["detail"]


def test_rating_requires_resolution(client):
    register_citizen(client)
    complaint = create_complaint(client)
    response = client.post(
        f"/api/v1/complaints/{complaint['id']}/rating", json={"rating": 5}
    )
    assert response.status_code == 409
    assert "çözülen şikayetler" in response.json()["detail"]


def test_rating_flow_and_one_shot(client):
    register_citizen(client)
    complaint = create_complaint(client)
    cid = complaint["id"]
    _resolve(client, cid)

    response = client.post(f"/api/v1/complaints/{cid}/rating", json={"rating": 4})
    assert response.status_code == 200
    assert response.json()["rating"] == 4

    # one-shot
    response = client.post(f"/api/v1/complaints/{cid}/rating", json={"rating": 1})
    assert response.status_code == 409
    assert "zaten puanladınız" in response.json()["detail"]

    # out-of-range value is a validation error
    other = create_complaint(client, text="Başka bir sorun, yeterince uzun metin.")
    response = client.post(
        f"/api/v1/complaints/{other['id']}/rating", json={"rating": 6}
    )
    assert response.status_code == 422


def test_rating_not_allowed_for_other_users(client):
    register_citizen(client)
    complaint = create_complaint(client)
    cid = complaint["id"]
    _resolve(client, cid)

    register_citizen(client, email="digeri@test.tr", name="Diğer Vatandaş")
    response = client.post(f"/api/v1/complaints/{cid}/rating", json={"rating": 3})
    assert response.status_code == 404  # private: existence not revealed
