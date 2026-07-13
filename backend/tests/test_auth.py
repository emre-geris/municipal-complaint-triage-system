from app.core.settings import settings
from tests.conftest import login, next_tckn, register_citizen


def test_register_sets_cookie_and_me_works(client):
    register_citizen(client)
    assert settings.auth_cookie_name in client.cookies

    response = client.get("/api/v1/auth/me")
    assert response.status_code == 200
    body = response.json()
    assert body["email"] == "vatandas@test.tr"
    assert body["role"] == "citizen"


def test_duplicate_email_conflict(client):
    register_citizen(client)
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "vatandas@test.tr",
            "tc_kimlik_no": next_tckn(),
            "password": "cokgizli123",
            "full_name": "Baska Biri",
        },
    )
    assert response.status_code == 409
    assert "zaten kayıtlı" in response.json()["detail"]


def test_duplicate_tckn_conflict(client):
    tckn = next_tckn()
    register_citizen(client, tckn=tckn)
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "baska@test.tr",
            "tc_kimlik_no": tckn,
            "password": "cokgizli123",
            "full_name": "Baska Biri",
        },
    )
    assert response.status_code == 409
    assert "TC kimlik numarası zaten kayıtlı" in response.json()["detail"]


def test_invalid_tckn_rejected(client):
    for bad in ("12345678901", "1234567890", "abcdefghijk", "01234567890"):
        response = client.post(
            "/api/v1/auth/register",
            json={
                "email": "x@test.tr",
                "tc_kimlik_no": bad,
                "password": "cokgizli123",
                "full_name": "X Y",
            },
        )
        assert response.status_code == 422, bad


def test_login_with_tckn(client):
    tckn = next_tckn()
    register_citizen(client, tckn=tckn)
    client.post("/api/v1/auth/logout")
    login(client, tckn)
    assert client.get("/api/v1/auth/me").status_code == 200


def test_tckn_masked_in_responses(client):
    tckn = next_tckn()
    body = register_citizen(client, tckn=tckn)
    assert body["tc_kimlik_no"] == tckn[:2] + "•" * 7 + tckn[9:]
    assert tckn not in str(body)

    me = client.get("/api/v1/auth/me").json()
    assert me["tc_kimlik_no"] == tckn[:2] + "•" * 7 + tckn[9:]


def test_profile_phone_update(client):
    register_citizen(client)
    response = client.patch(
        "/api/v1/auth/me", json={"phone": "0530 111 22 33"}
    )
    assert response.status_code == 200
    assert response.json()["phone"] == "0530 111 22 33"


def test_remember_me_extends_cookie(client):
    register_citizen(client)
    client.post("/api/v1/auth/logout")

    response = client.post(
        "/api/v1/auth/login",
        json={
            "identifier": "vatandas@test.tr",
            "password": "cokgizli123",
            "remember": True,
        },
    )
    assert response.status_code == 200
    set_cookie = response.headers["set-cookie"]
    assert f"Max-Age={settings.remember_expires_days * 24 * 3600}" in set_cookie


def test_wrong_password_rejected(client):
    register_citizen(client)
    response = client.post(
        "/api/v1/auth/login",
        json={"identifier": "vatandas@test.tr", "password": "yanlis-sifre"},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "E-posta/TC kimlik no veya şifre hatalı."


def test_short_password_rejected(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "x@test.tr",
            "tc_kimlik_no": next_tckn(),
            "password": "kisa",
            "full_name": "X",
        },
    )
    assert response.status_code == 422


def test_logout_clears_session(client):
    register_citizen(client)
    assert client.post("/api/v1/auth/logout").status_code == 204
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401
    assert response.json()["detail"] == "Oturum bulunamadı, lütfen giriş yapın."


def test_login_after_logout(client):
    register_citizen(client)
    client.post("/api/v1/auth/logout")
    login(client, "vatandas@test.tr")
    assert client.get("/api/v1/auth/me").status_code == 200
