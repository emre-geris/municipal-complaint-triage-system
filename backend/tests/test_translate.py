"""On-demand free-text translation endpoint (POST /ai/translate)."""

from tests.conftest import register_citizen


def test_translate_requires_auth(client):
    response = client.post(
        "/api/v1/ai/translate", json={"text": "Merhaba dünya", "target_lang": "en"}
    )
    assert response.status_code == 401


def test_translate_returns_translation(client, ai_ready):
    register_citizen(client)
    response = client.post(
        "/api/v1/ai/translate",
        json={"text": "Sokak lambası yanmıyor.", "target_lang": "en"},
    )
    assert response.status_code == 200
    assert response.json()["text"] == "[en] Sokak lambası yanmıyor."


def test_translate_is_cached(client, ai_ready, fake_provider):
    register_citizen(client)
    payload = {"text": "Kaldırım çökmüş, tehlikeli.", "target_lang": "en"}
    first = client.post("/api/v1/ai/translate", json=payload)
    assert first.status_code == 200
    calls_after_first = fake_provider.translate_calls
    # Second identical request is served from the DB cache — no new LLM call
    second = client.post("/api/v1/ai/translate", json=payload)
    assert second.status_code == 200
    assert second.json() == first.json()
    assert fake_provider.translate_calls == calls_after_first


def test_translate_service_unavailable_when_ollama_down(client):
    register_citizen(client)
    # No ai_ready fixture → the Ollama gate reports not ready
    response = client.post(
        "/api/v1/ai/translate",
        json={"text": "Bir metin daha, en az on karakter.", "target_lang": "en"},
    )
    assert response.status_code == 503
