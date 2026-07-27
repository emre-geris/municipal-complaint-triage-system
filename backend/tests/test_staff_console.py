"""Staff console API: triage queue, detail, actions and overview stats."""

from sqlalchemy import select

from app.core.database import SessionLocal
from app.models import Complaint, ComplaintEvent
from tests.conftest import (
    create_complaint,
    login,
    make_staff,
    register_citizen,
    run_async,
)


def test_staff_endpoints_require_staff_role(client):
    register_citizen(client)
    cid = create_complaint(client)["id"]
    assert client.get("/api/v1/staff/complaints").status_code == 403
    assert client.get(f"/api/v1/staff/complaints/{cid}").status_code == 403
    assert client.get("/api/v1/stats/staff").status_code == 403


def test_queue_filters_search_and_ordering(client, fake_provider):
    register_citizen(client)
    create_complaint(client, text="Ana boru patladı, cadde su altında kaldı.")
    create_complaint(client, text="Rögar kapağı kayıp, çukur açıkta duruyor.")
    fake_provider.fail = True  # third complaint stays unclassified
    unclassified = create_complaint(client, text="Analizi başarısız olacak kayıt.")
    fake_provider.fail = False

    make_staff(client)
    body = client.get("/api/v1/staff/complaints").json()
    assert body["total"] == 3
    # unclassified rows surface before urgency-sorted ones
    assert body["items"][0]["id"] == unclassified["id"]
    assert body["items"][0]["priority_slug"] is None

    assert client.get("/api/v1/staff/complaints?priority=dusuk").json()["total"] == 0
    assert client.get("/api/v1/staff/complaints?priority=kritik").json()["total"] == 2
    assert (
        client.get("/api/v1/staff/complaints?category=su_ve_kanalizasyon").json()[
            "total"
        ]
        == 2
    )
    assert client.get("/api/v1/staff/complaints?q=rögar").json()["total"] == 1
    assert client.get("/api/v1/staff/complaints?status=alindi").json()["total"] == 3


def test_detail_contact_masked_and_reveal_audited(client):
    register_citizen(client)
    cid = create_complaint(client)["id"]
    make_staff(client)

    detail = client.get(f"/api/v1/staff/complaints/{cid}").json()
    assert detail["contact"]["name"] == "T••• V."
    assert detail["contact"]["email"] == "v•••@test.tr"
    assert detail["ai"]["category_slug"] == "su_ve_kanalizasyon"
    assert detail["ai"]["reasoning"]

    reveal = client.post(f"/api/v1/staff/complaints/{cid}/contact-reveal")
    assert reveal.status_code == 200
    assert reveal.json()["name"] == "Test Vatandaş"

    async def reveal_events():
        async with SessionLocal() as session:
            rows = (
                await session.scalars(
                    select(ComplaintEvent).where(
                        ComplaintEvent.complaint_id == cid,
                        ComplaintEvent.event_type == "kvkk_reveal",
                    )
                )
            ).all()
            return len(rows)

    assert run_async(reveal_events()) == 1


def test_category_override(client):
    register_citizen(client)
    cid = create_complaint(client)["id"]
    make_staff(client)

    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/category",
        json={"category_slug": "yapi_ve_altyapi"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["category_slug"] == "yapi_ve_altyapi"
    assert body["department_slug"] == "fen_isleri"  # re-derived from taxonomy
    assert body["is_category_overridden"] is True
    assert body["ai"]["category_slug"] == "su_ve_kanalizasyon"  # model suggestion kept

    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/category", json={"category_slug": "yok_boyle"}
    )
    assert response.status_code == 422


def test_route_to_department(client):
    register_citizen(client)
    cid = create_complaint(client)["id"]
    make_staff(client)

    response = client.post(f"/api/v1/staff/complaints/{cid}/route")
    assert response.status_code == 200
    assert response.json()["status"] == "islemde"

    # already routed → conflict
    assert client.post(f"/api/v1/staff/complaints/{cid}/route").status_code == 409

    events = client.get(f"/api/v1/complaints/{cid}/events").json()["items"]
    notes = [e["payload"].get("note") for e in events if e["payload"]]
    assert any(note and "Birime yönlendirildi" in note for note in notes)

    login(client, "vatandas@test.tr")
    notifications = client.get("/api/v1/notifications").json()
    assert any(n["complaint_id"] == cid for n in notifications["items"])


def test_moderation_flag_and_clear(client):
    register_citizen(client)
    cid = create_complaint(client, text="Bu metin küfür içeriyor, yetkili uyusun.")[
        "id"
    ]
    make_staff(client)

    assert client.get("/api/v1/staff/complaints?moderation=true").json()["total"] == 1

    response = client.post(f"/api/v1/staff/complaints/{cid}/moderation-clear")
    assert response.status_code == 200
    assert response.json()["moderation_flagged"] is False
    assert client.get("/api/v1/staff/complaints?moderation=true").json()["total"] == 0
    # flag already cleared → conflict
    assert (
        client.post(f"/api/v1/staff/complaints/{cid}/moderation-clear").status_code
        == 409
    )


def test_internal_events_hidden_from_citizen_timeline(client):
    register_citizen(client)
    cid = create_complaint(client, text="Bu metin küfür içeriyor, yetkili uyusun.")[
        "id"
    ]
    make_staff(client)
    # Both actions write audit events that are staff-internal only
    assert client.post(f"/api/v1/staff/complaints/{cid}/moderation-clear").status_code == 200
    assert client.post(f"/api/v1/staff/complaints/{cid}/reanalyze").status_code == 202

    login(client, "vatandas@test.tr")
    events = client.get(f"/api/v1/complaints/{cid}/events").json()["items"]
    types = {event["event_type"] for event in events}
    assert "reanalysis" not in types
    assert "moderation_decision" not in types


def _grouped_pair(client):
    """Two different-user complaints that auto-group (unconfirmed)."""
    register_citizen(client, email="b@test.tr", name="B Vatandaş")
    first = client.post(
        "/api/v1/complaints",
        json={
            "text": "Caddede boru patladi, her yerden su fiskiriyor.",
            "lat": 41.0521,
            "lon": 28.9871,
        },
    ).json()
    register_citizen(client, email="c@test.tr", name="C Vatandaş")
    second = client.post(
        "/api/v1/complaints",
        json={
            "text": "Boru patladi su yolu kapladi, mudahale edilmedi.",
            "lat": 41.0523,
            "lon": 28.9874,
        },
    ).json()
    return first, second


def test_duplicate_confirm_collapses_queue_and_split_restores(client, ai_ready):
    first, second = _grouped_pair(client)
    make_staff(client)

    body = client.get("/api/v1/staff/complaints").json()
    assert body["total"] == 2  # unconfirmed: both rows visible as suggestions
    assert all(item["duplicate_suggested"] for item in body["items"])

    detail = client.get(f"/api/v1/staff/complaints/{second['id']}").json()
    assert detail["duplicate"]["is_confirmed"] is False
    assert len(detail["duplicate"]["members"]) == 2

    confirmed = client.post(
        f"/api/v1/staff/complaints/{second['id']}/duplicate/confirm"
    ).json()
    assert confirmed["duplicate"]["is_confirmed"] is True
    assert confirmed["report_count"] == 2

    body = client.get("/api/v1/staff/complaints").json()
    assert body["total"] == 1  # collapsed to the earliest member
    assert body["items"][0]["id"] == first["id"]
    assert body["items"][0]["report_count"] == 2

    split = client.post(
        f"/api/v1/staff/complaints/{first['id']}/duplicate/split"
    ).json()
    assert split["duplicate"] is None
    assert client.get("/api/v1/staff/complaints").json()["total"] == 2

    async def group_ids():
        async with SessionLocal() as session:
            one = await session.get(Complaint, first["id"])
            two = await session.get(Complaint, second["id"])
            return one.duplicate_group_id, two.duplicate_group_id

    assert run_async(group_ids()) == (None, None)


def test_confirmed_group_status_fans_out(client, ai_ready):
    first, second = _grouped_pair(client)
    make_staff(client)
    client.post(f"/api/v1/staff/complaints/{first['id']}/duplicate/confirm")

    response = client.patch(
        f"/api/v1/staff/complaints/{first['id']}/status", json={"status": "islemde"}
    )
    assert response.status_code == 200

    async def statuses():
        async with SessionLocal() as session:
            one = await session.get(Complaint, first["id"])
            two = await session.get(Complaint, second["id"])
            return one.status, two.status

    assert run_async(statuses()) == ("islemde", "islemde")


def test_staff_stats_shape(client):
    register_citizen(client)
    first = create_complaint(client, text="Boru patladı, su her yerde birikiyor.")
    create_complaint(client, text="İkinci sorun kaydı, yeterince uzun metin.")
    make_staff(client)
    client.patch(
        f"/api/v1/staff/complaints/{first['id']}/status", json={"status": "islemde"}
    )
    client.patch(
        f"/api/v1/staff/complaints/{first['id']}/status", json={"status": "cozuldu"}
    )

    stats = client.get("/api/v1/stats/staff?period=all").json()
    assert stats["open_count"] == 1
    assert stats["critical_pending"] == 1
    assert stats["resolved_count"] == 1
    assert stats["avg_resolution_days"] is not None

    histogram = {row["label"]: row["count"] for row in stats["duration_histogram"]}
    assert histogram["0-1 gün"] == 1
    assert sum(histogram.values()) == 1

    rates = {
        row["department_slug"]: row["rate_pct"] for row in stats["department_rates"]
    }
    assert rates["su_ve_kanalizasyon_md"] == 50  # 1 of 2 resolved

    assert stats["category_counts"] == [
        {"category_slug": "su_ve_kanalizasyon", "count": 1}
    ]
    split = {row["priority_slug"]: row for row in stats["priority_split"]}
    assert [row["priority_slug"] for row in stats["priority_split"]][0] == "kritik"
    assert split["kritik"] == {"priority_slug": "kritik", "count": 1, "pct": 100}
    assert split["dusuk"]["count"] == 0 and split["dusuk"]["pct"] == 0

    # Durum dağılımı: one resolved (first) + one open (second)
    assert [row["status_slug"] for row in stats["status_counts"]] == [
        "alindi",
        "islemde",
        "cozuldu",
        "kapatildi",
        "reddedildi",
    ]
    status_counts = {row["status_slug"]: row["count"] for row in stats["status_counts"]}
    assert status_counts["cozuldu"] == 1
    assert status_counts["alindi"] == 1

    # Puan dağılımı: resolved complaint is unrated → all five buckets zero
    assert stats["rating_distribution"] == [
        {"rating": r, "count": 0} for r in range(1, 6)
    ]

    # Haftalık gelen: both complaints created just now → total 2 across 8 weeks
    assert len(stats["weekly_incoming"]) == 8
    assert sum(stats["weekly_incoming"]) == 2

    assert client.get("/api/v1/stats/staff?period=hafta").status_code == 422
