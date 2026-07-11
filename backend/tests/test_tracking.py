from sqlalchemy import select

from app.core.database import SessionLocal
from app.models import Complaint
from tests.conftest import create_complaint, make_staff, register_citizen, run_async


def _prepare_tracked_complaint(client):
    register_citizen(client)
    complaint = create_complaint(
        client,
        text="Adım Test Vatandaş, telefonum 0532 111 22 33. Rögar kapağı açık.",
    )

    async def add_masked_copy():
        async with SessionLocal() as session:
            db_complaint = await session.scalar(
                select(Complaint).where(Complaint.id == complaint["id"])
            )
            db_complaint.masked_text = (
                "Adım T••• V••••••, telefonum 05•• ••• •• ••. Rögar kapağı açık."
            )
            await session.commit()

    run_async(add_masked_copy())
    make_staff(client)
    client.patch(
        f"/api/v1/complaints/{complaint['id']}/status".replace(
            "/complaints", "/staff/complaints"
        ),
        json={"status": "islemde", "note": "Ekip gitti - GSM 0555 999 88 77"},
    )
    return complaint


def test_tracking_is_public_and_masked(client):
    complaint = _prepare_tracked_complaint(client)
    client.post("/api/v1/auth/logout")

    response = client.get(f"/api/v1/tracking/{complaint['reference']}")
    assert response.status_code == 200
    body = response.json()
    assert body["reference"] == complaint["reference"]
    assert body["status"] == "islemde"
    # public payload never carries the original text or staff notes
    assert "0532" not in str(body)
    assert "0555" not in str(body)
    assert "05••" in body["masked_text"]
    assert [s["status"] for s in body["steps"]] == ["alindi", "islemde"]


def test_tracking_reference_normalization(client):
    complaint = _prepare_tracked_complaint(client)
    client.post("/api/v1/auth/logout")
    bare = complaint["reference"].split("-", 1)[1]

    assert client.get(f"/api/v1/tracking/SKT-{bare}").status_code == 200
    assert client.get(f"/api/v1/tracking/{bare}").status_code == 200


def test_tracking_unknown_reference(client):
    response = client.get("/api/v1/tracking/SKT-2020-9999")
    assert response.status_code == 404
    assert "bulunamadı" in response.json()["detail"]
