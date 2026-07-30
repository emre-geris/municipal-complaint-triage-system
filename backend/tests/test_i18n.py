"""Backend i18n: Accept-Language selects the language of API `detail` and
validation messages; Turkish stays the default."""

from app.core.i18n import DEFAULT_LOCALE, resolve_locale, t

from .conftest import (
    create_complaint,
    login,
    make_staff,
    next_tckn,
    register_citizen,
)


def test_resolve_locale_parsing():
    assert resolve_locale(None) == "tr"
    assert resolve_locale("") == "tr"
    assert resolve_locale("en") == "en"
    assert resolve_locale("en-US,en;q=0.9,tr;q=0.8") == "en"
    assert resolve_locale("tr-TR,tr;q=0.9") == "tr"
    # Unsupported primaries fall back to the default
    assert resolve_locale("de-DE,fr;q=0.7") == DEFAULT_LOCALE
    # Quality weights are honored regardless of order
    assert resolve_locale("tr;q=0.3, en;q=0.9") == "en"


def test_t_defaults_to_turkish_outside_a_request():
    # No request context set → default locale
    assert t("stats.invalid_period").startswith("Geçersiz dönem")


def test_detail_defaults_to_turkish(client):
    response = client.get("/api/v1/stats/public", params={"period": "bogus"})
    assert response.status_code == 422
    assert "Geçersiz dönem" in response.json()["detail"]


def test_detail_localized_to_english(client):
    response = client.get(
        "/api/v1/stats/public",
        params={"period": "bogus"},
        headers={"Accept-Language": "en-US,en;q=0.9"},
    )
    assert response.status_code == 422
    assert response.json()["detail"] == "Invalid period. Available: 30d, 90d, all."


def test_auth_error_localized(client):
    response = client.post(
        "/api/v1/auth/login",
        json={"identifier": "nobody@example.com", "password": "wrong-pass"},
        headers={"Accept-Language": "en"},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Email/national ID or password is incorrect."


def test_validation_message_localized(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "new@example.com",
            "tc_kimlik_no": "00000000000",  # invalid checksum
            "password": "SehirMasasi1!",
            "full_name": "Test User",
        },
        headers={"Accept-Language": "en"},
    )
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert any("valid national ID" in item["msg"] for item in detail)


def test_registered_conflict_localized(client):
    tckn = next_tckn()
    payload = {
        "email": "dupe@example.com",
        "tc_kimlik_no": tckn,
        "password": "SehirMasasi1!",
        "full_name": "Dupe User",
    }
    first = client.post("/api/v1/auth/register", json=payload)
    assert first.status_code == 201
    second = client.post(
        "/api/v1/auth/register",
        json={**payload, "tc_kimlik_no": next_tckn()},
        headers={"Accept-Language": "en"},
    )
    assert second.status_code == 409
    assert second.json()["detail"] == "This email address is already registered."


def test_analysis_records_detected_language(client, fake_provider):
    """The AI analysis detects the complaint's language and the staff detail
    exposes it (used to gate the on-demand translate button)."""
    fake_provider.detected_language = "en"
    register_citizen(client)
    cid = create_complaint(client)["id"]
    make_staff(client)
    detail = client.get(f"/api/v1/staff/complaints/{cid}").json()
    assert detail["ai"]["detected_language"] == "en"


def test_notification_renders_in_reader_locale(client):
    """A notification stored while the UI was Turkish still reads in English
    for an English reader — it is rendered from a key + params at read time."""
    register_citizen(client)
    cid = create_complaint(client)["id"]
    make_staff(client)
    client.patch(f"/api/v1/staff/complaints/{cid}/status", json={"status": "islemde"})
    client.patch(f"/api/v1/staff/complaints/{cid}/status", json={"status": "cozuldu"})
    login(client, "vatandas@test.tr")

    # Turkish reader (default)
    tr_body = client.get("/api/v1/notifications").json()["items"][0]["body"]
    assert "çözüldü" in tr_body

    # English reader — same stored rows, rendered in English
    en_body = client.get(
        "/api/v1/notifications", headers={"Accept-Language": "en"}
    ).json()["items"][0]["body"]
    assert "has been resolved" in en_body
    assert "object within 7 days" in en_body
