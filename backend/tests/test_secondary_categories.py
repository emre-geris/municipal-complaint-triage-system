from sqlalchemy import select

from app.core.database import SessionLocal
from app.models import AIAnalysis
from tests.conftest import (
    create_complaint,
    login,
    make_staff,
    register_citizen,
    run_async,
)


def _detail(client, complaint_id):
    response = client.get(f"/api/v1/staff/complaints/{complaint_id}")
    assert response.status_code == 200, response.text
    return response.json()


def test_secondary_categories_persisted_from_analysis(client, fake_provider):
    register_citizen(client)
    fake_provider.secondary_categories = ["guvenlik_ve_istismar", "yapi_ve_altyapi"]
    created = create_complaint(client)
    cid = created["id"]

    make_staff(client)
    detail = _detail(client, cid)
    assert detail["secondary_categories"] == [
        "guvenlik_ve_istismar",
        "yapi_ve_altyapi",
    ]

    # The append-only analysis row carries the raw AI suggestion too
    async def analysis_row():
        async with SessionLocal() as session:
            return await session.scalar(
                select(AIAnalysis).where(AIAnalysis.complaint_id == cid)
            )

    row = run_async(analysis_row())
    assert row.secondary_categories == ["guvenlik_ve_istismar", "yapi_ve_altyapi"]


def test_provider_cleans_secondary_categories():
    """The provider drops the primary, unknown slugs and duplicates while
    preserving the LLM's declared order (schema caps the raw list at 2)."""
    from app.ai.ollama_provider import OllamaProvider

    clean = OllamaProvider._clean_secondary
    assert clean("su_ve_kanalizasyon", ["su_ve_kanalizasyon", "cevre_ve_temizlik"]) == [
        "cevre_ve_temizlik"
    ]
    assert clean("veterinerlik", ["cevre_ve_temizlik", "cevre_ve_temizlik"]) == [
        "cevre_ve_temizlik"
    ]
    assert clean("veterinerlik", ["yok_boyle", "guvenlik_ve_istismar"]) == [
        "guvenlik_ve_istismar"
    ]


def test_staff_can_add_and_remove_secondary(client):
    register_citizen(client)
    created = create_complaint(client)  # analysis leaves secondary empty
    cid = created["id"]
    make_staff(client)
    assert _detail(client, cid)["secondary_categories"] == []

    # add
    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/secondary-categories",
        json={"category_slugs": ["cevre_ve_temizlik", "zabita_ve_kamu_duzeni"]},
    )
    assert response.status_code == 200
    assert response.json()["secondary_categories"] == [
        "cevre_ve_temizlik",
        "zabita_ve_kamu_duzeni",
    ]

    # remove one
    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/secondary-categories",
        json={"category_slugs": ["zabita_ve_kamu_duzeni"]},
    )
    assert response.status_code == 200
    assert response.json()["secondary_categories"] == ["zabita_ve_kamu_duzeni"]

    # clear
    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/secondary-categories",
        json={"category_slugs": []},
    )
    assert response.status_code == 200
    assert response.json()["secondary_categories"] == []


def test_secondary_excludes_primary_and_caps(client):
    register_citizen(client)
    created = create_complaint(client)  # primary su_ve_kanalizasyon
    cid = created["id"]
    make_staff(client)

    # the primary is silently excluded, not counted
    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/secondary-categories",
        json={"category_slugs": ["su_ve_kanalizasyon", "cevre_ve_temizlik"]},
    )
    assert response.status_code == 200
    assert response.json()["secondary_categories"] == ["cevre_ve_temizlik"]

    # more than two distinct related categories is rejected
    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/secondary-categories",
        json={
            "category_slugs": [
                "cevre_ve_temizlik",
                "zabita_ve_kamu_duzeni",
                "veterinerlik",
            ]
        },
    )
    assert response.status_code == 422

    # an unknown slug is rejected
    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/secondary-categories",
        json={"category_slugs": ["yok_boyle_kategori"]},
    )
    assert response.status_code == 422


def test_secondary_edit_hidden_from_citizen_timeline(client):
    register_citizen(client)
    created = create_complaint(client)
    cid = created["id"]

    make_staff(client)
    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/secondary-categories",
        json={"category_slugs": ["cevre_ve_temizlik"]},
    )
    assert response.status_code == 200

    # Back to the owner: the internal edit must not surface in their timeline
    login(client, "vatandas@test.tr")
    events = client.get(f"/api/v1/complaints/{cid}/events").json()["items"]
    types = {event["event_type"] for event in events}
    assert "secondary_categories_edit" not in types


def test_primary_override_drops_promoted_secondary(client, fake_provider):
    register_citizen(client)
    fake_provider.secondary_categories = ["guvenlik_ve_istismar", "cevre_ve_temizlik"]
    created = create_complaint(client)
    cid = created["id"]
    make_staff(client)

    # promoting guvenlik_ve_istismar to primary must remove it from secondary
    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/category",
        json={"category_slug": "guvenlik_ve_istismar"},
    )
    assert response.status_code == 200
    assert response.json()["secondary_categories"] == ["cevre_ve_temizlik"]
