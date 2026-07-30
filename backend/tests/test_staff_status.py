from sqlalchemy import select

from app.core.database import SessionLocal
from app.models import Notification, User
from app.services.notification import render_notification
from tests.conftest import (
    create_complaint,
    login,
    make_staff,
    register_citizen,
    run_async,
)


def test_citizen_cannot_use_staff_endpoint(client):
    register_citizen(client)
    complaint = create_complaint(client)
    response = client.patch(
        f"/api/v1/staff/complaints/{complaint['id']}/status",
        json={"status": "islemde"},
    )
    assert response.status_code == 403


def test_status_transitions_and_guards(client):
    register_citizen(client)
    cid = create_complaint(client)["id"]
    make_staff(client)

    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/status",
        json={"status": "islemde", "note": "Ekip yönlendirildi"},
    )
    assert response.status_code == 200
    assert response.json()["status"] == "islemde"

    # same status rejected
    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/status", json={"status": "islemde"}
    )
    assert response.status_code == 409

    # reject requires a reason
    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/status", json={"status": "reddedildi"}
    )
    assert response.status_code == 422

    # resolution stamps resolved_at
    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/status", json={"status": "cozuldu"}
    )
    assert response.json()["resolved_at"] is not None

    # terminal close, then everything is locked
    client.patch(f"/api/v1/staff/complaints/{cid}/status", json={"status": "kapatildi"})
    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/status", json={"status": "islemde"}
    )
    assert response.status_code == 409
    assert "güncellenemez" in response.json()["detail"]


def test_rejection_stores_reason(client):
    register_citizen(client)
    cid = create_complaint(client)["id"]
    make_staff(client)
    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/status",
        json={"status": "reddedildi", "rejection_reason": "Belediye yetki alanı dışında."},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "reddedildi"
    assert body["rejection_reason"] == "Belediye yetki alanı dışında."


def test_timeline_events_and_citizen_notifications(client):
    register_citizen(client)
    cid = create_complaint(client)["id"]
    make_staff(client)
    client.patch(f"/api/v1/staff/complaints/{cid}/status", json={"status": "islemde"})
    client.patch(f"/api/v1/staff/complaints/{cid}/status", json={"status": "cozuldu"})

    login(client, "vatandas@test.tr")
    response = client.get(f"/api/v1/complaints/{cid}/events")
    events = response.json()["items"]
    assert [e["event_type"] for e in events] == [
        "created",
        "status_change",
        "status_change",
    ]
    assert events[2]["payload"]["to"] == "cozuldu"

    async def citizen_notifications():
        async with SessionLocal() as session:
            user = await session.scalar(
                select(User).where(User.email == "vatandas@test.tr")
            )
            rows = (
                await session.scalars(
                    select(Notification).where(Notification.user_id == user.id)
                )
            ).all()
            # Notifications store a message key + params; render to read them
            return [render_notification(n, "tr") for n in rows]

    bodies = run_async(citizen_notifications())
    # analysis_done + two status changes
    assert len(bodies) == 3
    assert any("çözüldü" in b for b in bodies)
