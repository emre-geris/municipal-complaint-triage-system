from datetime import timedelta

from sqlalchemy import select

from app.core.database import SessionLocal
from app.core.timeutil import utc_now
from app.models import AIAnalysis, Complaint, User
from app.services import sweep
from tests.conftest import create_complaint, make_staff, register_citizen, run_async


def test_analysis_completes_and_denormalizes(client):
    register_citizen(client)
    created = create_complaint(
        client, text="Ben 0532 111 22 33, sokakta ana boru patladi her yer su içinde."
    )
    assert created["analysis_status"] == "pending"  # response serialized pre-task

    fetched = client.get(f"/api/v1/complaints/{created['id']}").json()
    assert fetched["analysis_status"] == "completed"
    assert fetched["category_slug"] == "su_ve_kanalizasyon"
    assert fetched["priority_slug"] == "kritik"
    assert fetched["department_slug"] == "su_ve_kanalizasyon_md"
    assert fetched["ai_confidence"] == 90

    async def masked():
        async with SessionLocal() as session:
            complaint = await session.get(Complaint, created["id"])
            return complaint.masked_text

    assert "05•• ••• •• ••" in run_async(masked())


def test_failed_analysis_recorded(client, fake_provider):
    register_citizen(client)
    fake_provider.fail = True
    created = create_complaint(client)
    fetched = client.get(f"/api/v1/complaints/{created['id']}").json()
    assert fetched["analysis_status"] == "failed"

    async def analysis_rows():
        async with SessionLocal() as session:
            rows = (
                await session.scalars(
                    select(AIAnalysis).where(
                        AIAnalysis.complaint_id == created["id"]
                    )
                )
            ).all()
            return [(r.result_status, r.error) for r in rows]

    rows = run_async(analysis_rows())
    assert rows and rows[0][0] == "failed"
    assert "fake failure" in rows[0][1]


def test_staff_override_survives_reanalysis(client):
    register_citizen(client)
    created = create_complaint(client)
    cid = created["id"]

    async def override():
        async with SessionLocal() as session:
            complaint = await session.get(Complaint, cid)
            complaint.is_category_overridden = True
            complaint.category_slug = "genel_diger"
            complaint.priority_slug = "dusuk"
            complaint.department_slug = "beyaz_masa"
            await session.commit()

    run_async(override())
    make_staff(client)
    response = client.post(f"/api/v1/staff/complaints/{cid}/reanalyze")
    assert response.status_code == 202

    fetched = client.get(f"/api/v1/complaints/{cid}").json()
    assert fetched["category_slug"] == "genel_diger"  # override kept
    assert fetched["priority_slug"] == "dusuk"
    assert fetched["ai_confidence"] == 90  # AI-only fields still refresh


def test_judge_runs_on_critical_and_confirms(client, fake_provider):
    register_citizen(client)
    created = create_complaint(client)  # fake analysis returns kritik → judge runs
    assert fake_provider.verify_calls == 1

    make_staff(client)
    detail = client.get(f"/api/v1/staff/complaints/{created['id']}").json()
    assert detail["ai_needs_review"] is False
    assert detail["ai"]["verification_verdict"] == "onaylandi"
    assert detail["ai"]["verification_reason"]


def test_judge_suspect_tags_for_review_until_staff_acts(client, fake_provider):
    register_citizen(client)
    fake_provider.verify_verdict = "supheli"
    created = create_complaint(client)
    cid = created["id"]

    make_staff(client)
    queue = client.get("/api/v1/staff/complaints").json()
    row = next(item for item in queue["items"] if item["id"] == cid)
    assert row["ai_needs_review"] is True

    detail = client.get(f"/api/v1/staff/complaints/{cid}").json()
    assert detail["ai"]["verification_verdict"] == "supheli"

    # A staff category decision counts as the human review and clears the tag
    response = client.patch(
        f"/api/v1/staff/complaints/{cid}/category",
        json={"category_slug": "genel_diger"},
    )
    assert response.status_code == 200
    assert response.json()["ai_needs_review"] is False


def test_judge_skipped_for_routine_results(client, fake_provider):
    register_citizen(client)
    fake_provider.priority = "orta"  # clean, confident, mid priority → no judge
    created = create_complaint(client)
    assert fake_provider.verify_calls == 0

    make_staff(client)
    detail = client.get(f"/api/v1/staff/complaints/{created['id']}").json()
    assert detail["ai_needs_review"] is False
    assert detail["ai"]["verification_verdict"] is None


def test_preview_requires_ready_ai(client):
    register_citizen(client)
    response = client.post(
        "/api/v1/ai/preview", json={"text": "Sokakta boru patladi, su akiyor."}
    )
    assert response.status_code == 503


def test_preview_returns_classification(client, ai_ready):
    register_citizen(client)
    response = client.post(
        "/api/v1/ai/preview", json={"text": "Sokakta boru patladi, su akiyor."}
    )
    assert response.status_code == 200
    body = response.json()
    assert body["category_slug"] == "su_ve_kanalizasyon"
    assert body["department_slug"] == "su_ve_kanalizasyon_md"
    assert body["confidence"] == 90
    assert body["reasoning"]


def test_same_user_duplicate_warning_and_force(client, ai_ready):
    register_citizen(client)
    create_complaint(client, text="Ana su borusu patladi, yol su altinda kaldi.")

    response = client.post(
        "/api/v1/complaints",
        json={"text": "Su borusu patladi diye tekrar yaziyorum, yol hala su icinde."},
    )
    assert response.status_code == 409
    assert "zaten ilettiniz" in response.json()["detail"]

    response = client.post(
        "/api/v1/complaints",
        json={
            "text": "Su borusu patladi diye tekrar yaziyorum, yol hala su icinde.",
            "force": True,
        },
    )
    assert response.status_code == 201


def test_same_user_duplicate_caught_before_embedding(client, ai_ready):
    """Rapid resubmit: the warning fires even when the earlier complaint has no
    stored embedding yet — the outer join finds it and embeds it on the fly."""
    register_citizen(client)

    async def insert_unembedded():
        async with SessionLocal() as session:
            user = await session.scalar(
                select(User).where(User.email == "vatandas@test.tr")
            )
            session.add(
                Complaint(
                    reference="ŞKT-2026-9001",
                    user_id=user.id,
                    text="Ana su borusu patladi, yol su altinda kaldi.",
                )
            )
            await session.commit()

    run_async(insert_unembedded())

    # No ComplaintEmbedding row exists for the inserted complaint
    response = client.post(
        "/api/v1/complaints",
        json={"text": "Su borusu patladi diye tekrar yaziyorum, yol hala su icinde."},
    )
    assert response.status_code == 409
    assert "zaten ilettiniz" in response.json()["detail"]


def test_duplicate_grouping_across_users(client, ai_ready):
    register_citizen(client, email="a@test.tr", name="A")
    first = create_complaint(
        client,
        text="Ana su borusu patladi, cadde su icinde.",
    )

    register_citizen(client, email="b@test.tr", name="B")
    second = client.post(
        "/api/v1/complaints",
        json={
            "text": "Caddede boru patladi, her yerden su fiskiriyor.",
            "lat": 41.0521,
            "lon": 28.9871,
        },
    ).json()

    # first complaint had no coordinates -> geo criterion keeps it ungrouped
    async def groups():
        async with SessionLocal() as session:
            one = await session.get(Complaint, first["id"])
            two = await session.get(Complaint, second["id"])
            return one.duplicate_group_id, two.duplicate_group_id

    g1, g2 = run_async(groups())
    assert g1 is None and g2 is None

    register_citizen(client, email="c@test.tr", name="C")
    third = client.post(
        "/api/v1/complaints",
        json={
            "text": "Boru patladi su yolu kapladi, mudahale edilmedi.",
            "lat": 41.0523,
            "lon": 28.9874,
        },
    ).json()

    async def group_pair():
        async with SessionLocal() as session:
            two = await session.get(Complaint, second["id"])
            three = await session.get(Complaint, third["id"])
            return two.duplicate_group_id, three.duplicate_group_id

    g2, g3 = run_async(group_pair())
    assert g3 is not None and g2 == g3


def test_sweep_auto_close_and_retry(client, fake_provider):
    register_citizen(client)
    created = create_complaint(client)
    cid = created["id"]

    async def prepare():
        async with SessionLocal() as session:
            complaint = await session.get(Complaint, cid)
            complaint.status = "cozuldu"
            complaint.resolved_at = utc_now() - timedelta(days=8)
            failed = Complaint(
                reference="ŞKT-2097-0001",
                user_id=complaint.user_id,
                text="Kaldirimda cukur var, tehlikeli.",
                analysis_status="failed",
                created_at=utc_now() - timedelta(hours=1),
                updated_at=utc_now() - timedelta(hours=1),
            )
            session.add(failed)
            await session.commit()
            return failed.id

    failed_id = run_async(prepare())
    counters = run_async(sweep.sweep_once())
    assert counters["auto_closed"] == 1
    assert counters["retried"] == 0  # AI gate is closed by default in tests

    async def closed_state():
        async with SessionLocal() as session:
            complaint = await session.get(Complaint, cid)
            return complaint.status, complaint.closed_at is not None

    status, has_closed_at = run_async(closed_state())
    assert status == "kapatildi" and has_closed_at

    # open the AI gate: the failed analysis is retried with the fake provider
    from app.core import ollama_lifecycle

    original = ollama_lifecycle.current_status
    ollama_lifecycle.current_status = ollama_lifecycle.OllamaStatus(
        ok=True, server_running=True, message="test"
    )
    try:
        counters = run_async(sweep.sweep_once())
    finally:
        ollama_lifecycle.current_status = original
    assert counters["retried"] >= 1

    async def retried_state():
        async with SessionLocal() as session:
            complaint = await session.get(Complaint, failed_id)
            return complaint.analysis_status, complaint.category_slug

    analysis_status, category = run_async(retried_state())
    assert analysis_status == "completed"
    assert category == "su_ve_kanalizasyon"
