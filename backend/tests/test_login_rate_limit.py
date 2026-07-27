"""Login brute-force guard: lockout after repeated failures, reset on success."""

from tests.conftest import register_citizen

WRONG = {"identifier": "vatandas@test.tr", "password": "yanlissifre"}
RIGHT = {"identifier": "vatandas@test.tr", "password": "cokgizli123"}


def test_lockout_after_max_failed_attempts(client):
    register_citizen(client)
    # Default LOGIN_MAX_ATTEMPTS is 5: attempts 1-5 return 401, the 6th is locked.
    for _ in range(5):
        assert client.post("/api/v1/auth/login", json=WRONG).status_code == 401
    locked = client.post("/api/v1/auth/login", json=WRONG)
    assert locked.status_code == 429
    assert "başarısız giriş" in locked.json()["detail"]
    assert int(locked.headers["Retry-After"]) > 0


def test_lockout_blocks_even_correct_password(client):
    register_citizen(client)
    for _ in range(5):
        client.post("/api/v1/auth/login", json=WRONG)
    # Once locked, even the correct password is refused until the window passes.
    blocked = client.post("/api/v1/auth/login", json=RIGHT)
    assert blocked.status_code == 429


def test_success_before_lockout_resets_counter(client):
    register_citizen(client)
    for _ in range(4):  # stay one below the threshold
        assert client.post("/api/v1/auth/login", json=WRONG).status_code == 401
    # A successful login clears the failure counter…
    assert client.post("/api/v1/auth/login", json=RIGHT).status_code == 200
    # …so the next four wrong attempts don't immediately trip the lock.
    for _ in range(4):
        assert client.post("/api/v1/auth/login", json=WRONG).status_code == 401
