from tests.conftest import create_complaint, login, make_staff, register_citizen


def _resolve(client, complaint_id):
    make_staff(client)
    client.patch(
        f"/api/v1/staff/complaints/{complaint_id}/status", json={"status": "islemde"}
    )
    client.patch(
        f"/api/v1/staff/complaints/{complaint_id}/status", json={"status": "cozuldu"}
    )
    login(client, "vatandas@test.tr")


def test_public_stats_empty(client):
    response = client.get("/api/v1/stats/public")
    assert response.status_code == 200
    body = response.json()
    assert body["resolved_count"] == 0
    assert body["avg_resolution_days"] is None
    assert body["satisfaction_avg"] is None
    assert body["recently_resolved"] == []
    assert len(body["weekly_resolved"]) == 8


def test_public_stats_requires_no_auth(client):
    # No session cookie at all
    assert client.get("/api/v1/stats/public").status_code == 200


def test_public_stats_aggregates(client, ai_ready):
    register_citizen(client)
    first = create_complaint(client, text="Su borusu patladi, cadde su icinde kaldi.")
    second = create_complaint(client, text="Sokak lambası günlerdir yanmıyor, karanlık.")
    _resolve(client, first["id"])
    _resolve(client, second["id"])
    client.post(f"/api/v1/complaints/{first['id']}/rating", json={"rating": 4})

    body = client.get("/api/v1/stats/public").json()
    assert body["resolved_count"] == 2
    assert body["avg_resolution_days"] is not None
    assert body["satisfaction_avg"] == 4.0
    assert body["satisfaction_count"] == 1
    assert body["rated_share_pct"] == 50
    assert len(body["recently_resolved"]) == 2
    entry = body["recently_resolved"][0]
    assert set(entry) == {
        "masked_text",
        "address",
        "department_slug",
        "duration_days",
        "resolved_at",
    }
    assert sum(body["weekly_resolved"]) == 2


def test_public_stats_no_pii(client, ai_ready):
    register_citizen(client)
    complaint = create_complaint(
        client,
        text="Ben Ahmet, telefonum 0532 111 22 33, sokakta su borusu patladi.",
    )
    _resolve(client, complaint["id"])

    body = client.get("/api/v1/stats/public").json()
    text = str(body)
    assert "0532 111 22 33" not in text  # FakeProvider masks this number


def test_public_stats_period_validation(client):
    assert client.get("/api/v1/stats/public?period=7d").status_code == 422
    body = client.get("/api/v1/stats/public?period=all").json()
    assert body["period"] == "all"
    assert body["resolved_delta_pct"] is None
