from app.core.settings import settings
from tests.conftest import login, register_citizen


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
            "password": "cokgizli123",
            "full_name": "Baska Biri",
        },
    )
    assert response.status_code == 409
    assert "zaten kayıtlı" in response.json()["detail"]


def test_wrong_password_rejected(client):
    register_citizen(client)
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "vatandas@test.tr", "password": "yanlis-sifre"},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "E-posta veya şifre hatalı."


def test_short_password_rejected(client):
    response = client.post(
        "/api/v1/auth/register",
        json={"email": "x@test.tr", "password": "kisa", "full_name": "X"},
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
