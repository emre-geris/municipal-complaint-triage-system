from tests.conftest import create_complaint, login, make_staff, register_citizen


def _notify_citizen(client):
    register_citizen(client)
    cid = create_complaint(client)["id"]
    make_staff(client)
    client.patch(f"/api/v1/staff/complaints/{cid}/status", json={"status": "islemde"})
    client.patch(f"/api/v1/staff/complaints/{cid}/status", json={"status": "cozuldu"})
    login(client, "vatandas@test.tr")
    return cid


def test_list_and_unread_count(client):
    _notify_citizen(client)
    response = client.get("/api/v1/notifications")
    assert response.status_code == 200
    body = response.json()
    # analysis_done + two status changes
    assert len(body["items"]) == 3
    assert body["unread_count"] == 3
    assert "çözüldü" in body["items"][0]["body"]


def test_mark_read_single_and_all(client):
    _notify_citizen(client)
    notifications = client.get("/api/v1/notifications").json()["items"]

    response = client.patch(f"/api/v1/notifications/{notifications[0]['id']}/read")
    assert response.status_code == 200
    assert client.get("/api/v1/notifications").json()["unread_count"] == 2

    assert client.post("/api/v1/notifications/read-all").status_code == 204
    assert client.get("/api/v1/notifications").json()["unread_count"] == 0


def test_cannot_touch_foreign_notification(client):
    _notify_citizen(client)
    notification_id = client.get("/api/v1/notifications").json()["items"][0]["id"]
    register_citizen(client, email="digeri@test.tr", name="Diğer Vatandaş")
    response = client.patch(f"/api/v1/notifications/{notification_id}/read")
    assert response.status_code == 404


def test_objection_notifies_staff(client):
    cid = _notify_citizen(client)
    response = client.post(
        f"/api/v1/complaints/{cid}/objection", json={"note": "Sorun devam ediyor."}
    )
    assert response.status_code == 200

    login(client, "memur@test.tr")
    body = client.get("/api/v1/notifications").json()
    assert body["unread_count"] >= 1
    assert any("itiraz" in n["body"] for n in body["items"])
