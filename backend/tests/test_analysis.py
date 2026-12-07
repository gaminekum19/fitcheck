from io import BytesIO
from pathlib import Path

import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.core import auth
from app.core.config import get_settings
from app.main import create_app
from app.vision.body import _run_containing, classify
from app.vision.image_io import ImageRejected, load_image

FIX = Path(__file__).parent / "fixtures"


def img_bytes(size=(600, 800), fmt="JPEG", color=(180, 140, 120)) -> bytes:
    b = BytesIO()
    Image.new("RGB", size, color).save(b, fmt)
    return b.getvalue()


# ---- image validation -------------------------------------------------------
def test_rejects_empty():
    with pytest.raises(ImageRejected, match="empty"):
        load_image(b"")


def test_rejects_non_image():
    with pytest.raises(ImageRejected, match="not a readable image"):
        load_image(b"%PDF-1.4 not really an image" * 10)


def test_rejects_too_large():
    with pytest.raises(ImageRejected, match="8 MB"):
        load_image(b"\xff" * (8 * 1024 * 1024 + 1))


def test_rejects_too_small():
    with pytest.raises(ImageRejected, match="too small"):
        load_image(img_bytes((200, 200)))


def test_rejects_gif():
    with pytest.raises(ImageRejected, match="Unsupported format"):
        load_image(img_bytes(fmt="GIF"))


@pytest.mark.parametrize("fmt", ["JPEG", "PNG", "WEBP"])
def test_accepts_and_downscales(fmt):
    rgb, q = load_image(img_bytes((2000, 3000), fmt))
    assert max(rgb.shape[:2]) == 1280
    assert (q.width, q.height) == (2000, 3000)


def test_flags_dark_photo():
    _, q = load_image(img_bytes(color=(10, 10, 10)))
    assert any("dark" in i for i in q.issues)


# ---- body-shape maths -------------------------------------------------------
@pytest.mark.parametrize(
    "B,W,H,shape",
    [
        (100, 70, 100, "hourglass"),
        (100, 90, 100, "rectangle"),
        (90, 70, 105, "pear"),
        (110, 80, 95, "inverted_triangle"),
        (100, 98, 100, "apple"),
    ],
)
def test_classify(B, W, H, shape):
    assert classify(B, W, H)[0] == shape


def test_run_containing():
    row = np.array([0, 1, 1, 0, 1, 1, 1, 1, 0, 0], dtype=bool)
    assert _run_containing(row, 5) == (4, 7)
    assert _run_containing(np.zeros(100, dtype=bool), 50) is None


# ---- real models on a real photo -----------------------------------------------
def test_face_only_photo_gives_uncertain_body_but_reads_colour():
    from app.vision.body import analyse_body
    from app.vision.colour import analyse_colour

    rgb, q = load_image((FIX / "face_portrait.jpg").read_bytes())
    body = analyse_body(rgb)
    assert body.shape == "uncertain"
    assert "full body" in body.reasons[0]
    colour = analyse_colour(rgb, q.issues)
    assert colour.undertone in {"warm", "neutral", "cool"}
    assert len(colour.palette) == 8


def test_plain_image_has_no_face():
    from app.vision.colour import analyse_colour

    rgb, _ = load_image(img_bytes())
    assert analyse_colour(rgb).undertone == "uncertain"


# ---- endpoint -------------------------------------------------------------
@pytest.fixture
def client(monkeypatch):
    monkeypatch.chdir("/")
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setenv("SUPABASE_ANON_KEY", "sb_publishable_test")
    get_settings.cache_clear()

    async def fake_user(settings, token):
        return {"id": "u1", "email": "a@test"} if token == "good" else None

    monkeypatch.setattr(auth, "fetch_supabase_user", fake_user)
    yield TestClient(create_app())
    get_settings.cache_clear()


H = {"Authorization": "Bearer good"}


def test_endpoint_requires_sign_in(client):
    r = client.post("/api/analysis/photo", files={"selfie": ("a.jpg", img_bytes(), "image/jpeg")})
    assert r.status_code == 401


def test_endpoint_needs_a_photo(client):
    assert client.post("/api/analysis/photo", headers=H).status_code == 422


def test_endpoint_rejects_bad_file(client):
    r = client.post("/api/analysis/photo", headers=H, files={"selfie": ("a.jpg", b"hello", "image/jpeg")})
    assert r.status_code == 422
    assert "Selfie" in r.json()["detail"]


def test_endpoint_selfie_only(client):
    r = client.post(
        "/api/analysis/photo",
        headers=H,
        files={"selfie": ("face.jpg", (FIX / "face_portrait.jpg").read_bytes(), "image/jpeg")},
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["body"]["shape"] == "uncertain"
    assert "full-body photo" in body["body"]["reasons"][0]
    assert body["colour"]["undertone"] in {"warm", "neutral", "cool"}
