import base64
import io

from tests.conftest import create_complaint, login, make_staff, register_citizen

PNG_1PX = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk"
    "+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
)


def _png(name="foto.png"):
    return ("files", (name, io.BytesIO(PNG_1PX), "image/png"))


def test_upload_list_and_owner_serving(client):
    register_citizen(client)
    cid = create_complaint(client)["id"]

    response = client.post(
        f"/api/v1/complaints/{cid}/photos", files=[_png("a.png"), _png("b.png")]
    )
    assert response.status_code == 201
    media_id = response.json()["items"][0]["id"]

    listing = client.get(f"/api/v1/complaints/{cid}/photos")
    assert len(listing.json()["items"]) == 2

    served = client.get(f"/api/v1/media/{media_id}")
    assert served.status_code == 200
    assert served.headers["content-type"].startswith("image/png")
    assert served.content == PNG_1PX


def test_photo_count_cap(client):
    register_citizen(client)
    cid = create_complaint(client)["id"]
    client.post(f"/api/v1/complaints/{cid}/photos", files=[_png(), _png()])
    response = client.post(f"/api/v1/complaints/{cid}/photos", files=[_png()])
    assert response.status_code == 422  # MEDIA_MAX_FILES=2 in tests
    assert "En fazla 2 fotoğraf" in response.json()["detail"]


def test_photo_type_rejected(client):
    register_citizen(client)
    cid = create_complaint(client)["id"]
    response = client.post(
        f"/api/v1/complaints/{cid}/photos",
        files=[("files", ("virus.exe", io.BytesIO(b"MZ..."), "application/octet-stream"))],
    )
    assert response.status_code == 422
    assert "JPEG, PNG veya WebP" in response.json()["detail"]


def test_photo_size_rejected(client):
    register_citizen(client)
    cid = create_complaint(client)["id"]
    big = b"x" * (1024 * 1024 + 10)  # MEDIA_MAX_SIZE_MB=1 in tests
    response = client.post(
        f"/api/v1/complaints/{cid}/photos",
        files=[("files", ("big.png", io.BytesIO(big), "image/png"))],
    )
    assert response.status_code == 413


def test_inappropriate_photo_trips_moderation(client, fake_provider):
    register_citizen(client)
    # Clean text → no text-level moderation on the initial analysis
    cid = create_complaint(client, text="Parktaki bank kırılmış, oturulamıyor.")["id"]
    client.post(f"/api/v1/complaints/{cid}/photos", files=[_png()])

    make_staff(client)
    fake_provider.photo_inappropriate = True
    # Re-run analysis now that the photo is attached and flagged inappropriate
    assert client.post(f"/api/v1/staff/complaints/{cid}/reanalyze").status_code == 202

    detail = client.get(f"/api/v1/staff/complaints/{cid}").json()
    assert detail["moderation_flagged"] is True
    assert detail["ai"]["moderation_reason"] == "Uygunsuz görsel."
    assert detail["ai"]["photo_findings"][0]["inappropriate"] is True
    assert client.get("/api/v1/staff/complaints?moderation=true").json()["total"] == 1


def test_media_private_to_owner_and_staff(client):
    register_citizen(client)
    cid = create_complaint(client)["id"]
    response = client.post(f"/api/v1/complaints/{cid}/photos", files=[_png()])
    media_id = response.json()["items"][0]["id"]

    register_citizen(client, email="digeri@test.tr", name="Diğer Vatandaş")
    assert client.get(f"/api/v1/media/{media_id}").status_code == 404

    make_staff(client)
    assert client.get(f"/api/v1/media/{media_id}").status_code == 200

    # only the owner can add photos
    response = client.post(f"/api/v1/complaints/{cid}/photos", files=[_png()])
    assert response.status_code == 403

    login(client, "vatandas@test.tr")
    assert client.get(f"/api/v1/media/{media_id}").status_code == 200
