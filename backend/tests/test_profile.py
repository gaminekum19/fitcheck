import pytest
from fastapi.testclient import TestClient

from app.core import auth
from app.core.config import get_settings
from app.main import create_app

USER = {"id": "11111111-1111-1111-1111-111111111111", "email": "a@test"}


@pytest.fixture
def client(monkeypatch):
    monkeypatch.chdir("/")
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setenv("SUPABASE_ANON_KEY", "sb_publishable_test")
    get_settings.cache_clear()

    async def fake_user(settings, token):
        return USER if token == "good-token" else None

    async def fake_rest(settings, user, path, params):
        assert user.access_token == "good-token"  # the user's token is forwarded, so RLS applies
        return [{"display_name": "Asha"}] if path == "profiles" else []

    monkeypatch.setattr(auth, "fetch_supabase_user", fake_user)
    monkeypatch.setattr("app.api.profile.rest_get", fake_rest)
    yield TestClient(create_app())
    get_settings.cache_clear()


def test_profile_requires_sign_in(client):
    assert client.get("/api/profile").status_code == 401


def test_profile_rejects_bad_token(client):
    r = client.get("/api/profile", headers={"Authorization": "Bearer nope"})
    assert r.status_code == 401


def test_profile_ok(client):
    r = client.get("/api/profile", headers={"Authorization": "Bearer good-token"})
    assert r.status_code == 200
    assert r.json() == {"user_id": USER["id"], "email": "a@test", "display_name": "Asha", "is_admin": False}


def test_profile_503_without_supabase(monkeypatch):
    monkeypatch.chdir("/")
    for k in ["SUPABASE_URL", "SUPABASE_ANON_KEY"]:
        monkeypatch.delenv(k, raising=False)
    get_settings.cache_clear()
    r = TestClient(create_app()).get("/api/profile", headers={"Authorization": "Bearer x"})
    assert r.status_code == 503
