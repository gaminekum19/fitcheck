import pytest
from fastapi.testclient import TestClient

from app.core import auth
from app.core.config import get_settings
from app.main import create_app

REC = "a" * 8 + "-aaaa-aaaa-aaaa-" + "a" * 12
SAVED = "b" * 8 + "-bbbb-bbbb-bbbb-" + "b" * 12
OUTFITS = [{"name": "Look one"}, {"name": "Look two"}]
H = {"Authorization": "Bearer good"}


@pytest.fixture
def client(monkeypatch):
    monkeypatch.chdir("/")
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setenv("SUPABASE_ANON_KEY", "k")
    monkeypatch.delenv("SUPABASE_SERVICE_ROLE_KEY", raising=False)
    get_settings.cache_clear()
    calls = []
    state = {"saved": []}

    async def fake_user(settings, token):
        return {"id": "u1", "email": "a@test"} if token == "good" else None

    async def fake_get(settings, user, path, params):
        calls.append(("get", path, params))
        assert params.get("user_id") == "eq.u1"
        if path == "outfit_recommendations":
            if params.get("id") and params["id"] != f"eq.{REC}":
                return []
            return [{"id": REC, "selected_occasion": "party", "custom_occasion": None, "outfits": OUTFITS, "created_at": "2026-12-07"}]
        if path == "saved_outfits":
            if "outfit_recommendations" in params.get("select", ""):
                return [
                    {"id": SAVED, "outfit_index": 1, "created_at": "2026-12-07", "outfit_recommendations": {"id": REC, "selected_occasion": "party", "outfits": OUTFITS}},
                    {"id": "gone", "outfit_index": 5, "created_at": "2026-12-07", "outfit_recommendations": {"id": REC, "outfits": OUTFITS}},
                ]
            return state["saved"]
        if path == "body_analyses":
            return [{"body_shape_estimate": "pear", "created_at": "2026-12-06"}]
        if path == "color_analyses":
            return []
        if path == "fashion_preferences":
            return [{"colours": ["Maroon"]}]
        return []

    async def fake_post(settings, user, path, row):
        calls.append(("post", path, row))
        return {"id": "new"}

    async def fake_delete(settings, user, path, params):
        calls.append(("delete", path, params))
        assert params["user_id"] == "eq.u1"
        return 1

    deleted_users = []

    async def fake_admin_delete(settings, uid):
        deleted_users.append(uid)

    monkeypatch.setattr(auth, "fetch_supabase_user", fake_user)
    for name, fn in [("rest_get", fake_get), ("rest_post", fake_post), ("rest_delete", fake_delete), ("admin_delete_auth_user", fake_admin_delete)]:
        monkeypatch.setattr(f"app.api.me.{name}", fn)
    c = TestClient(create_app())
    c.calls, c.state, c.deleted_users = calls, state, deleted_users
    yield c
    get_settings.cache_clear()


def test_requires_sign_in(client):
    for method, url in [("get", "/api/me/saved"), ("get", "/api/me/history"), ("get", "/api/me/summary"), ("delete", "/api/me/data")]:
        assert getattr(client, method)(url).status_code == 401


def test_saved_list_resolves_the_outfit_and_drops_broken_rows(client):
    r = client.get("/api/me/saved", headers=H)
    assert r.status_code == 200
    body = r.json()
    assert len(body) == 1
    assert body[0]["outfit"]["name"] == "Look two" and body[0]["occasion"] == "party"


def test_save_checks_the_look_exists(client):
    assert client.post("/api/me/saved", json={"recommendation_id": REC, "outfit_index": 9}, headers=H).status_code == 404
    other = "c" * 8 + "-cccc-cccc-cccc-" + "c" * 12
    assert client.post("/api/me/saved", json={"recommendation_id": other, "outfit_index": 0}, headers=H).status_code == 404
    assert client.post("/api/me/saved", json={"recommendation_id": "nope", "outfit_index": 0}, headers=H).status_code == 422


def test_save_inserts_once(client):
    r = client.post("/api/me/saved", json={"recommendation_id": REC, "outfit_index": 1}, headers=H)
    assert r.status_code == 201 and r.json() == {"id": "new"}
    assert ("post", "saved_outfits", {"user_id": "u1", "recommendation_id": REC, "outfit_index": 1}) in client.calls
    client.state["saved"] = [{"id": "existing"}]
    assert client.post("/api/me/saved", json={"recommendation_id": REC, "outfit_index": 1}, headers=H).json() == {"id": "existing"}


def test_unsave(client):
    assert client.delete(f"/api/me/saved/{SAVED}", headers=H).status_code == 204
    assert ("delete", "saved_outfits", {"id": f"eq.{SAVED}", "user_id": "eq.u1"}) in client.calls


def test_history_and_delete_item(client):
    h = client.get("/api/me/history", headers=H).json()
    assert h[0]["id"] == REC and h[0]["occasion"] == "party" and len(h[0]["outfits"]) == 2
    assert client.delete(f"/api/me/history/{REC}", headers=H).status_code == 204


def test_summary(client):
    s = client.get("/api/me/summary", headers=H).json()
    assert s["body_shape"] == "pear" and s["undertone"] is None
    assert s["looks_generated"] == 1 and s["preferences"]["colours"] == ["Maroon"]


def test_delete_my_data_clears_every_table_and_resets_preferences(client):
    r = client.delete("/api/me/data", headers=H)
    assert r.status_code == 200
    deleted = [c[1] for c in client.calls if c[0] == "delete"]
    assert deleted[:4] == ["saved_outfits", "outfit_recommendations", "body_analyses", "color_analyses"]
    assert "fashion_preferences" in deleted
    assert ("post", "fashion_preferences", {"user_id": "u1"}) in client.calls


def test_account_deletion_needs_server_key(client, monkeypatch):
    r = client.delete("/api/me/account", headers=H)
    assert r.status_code == 503 and not client.deleted_users
    monkeypatch.setenv("SUPABASE_SERVICE_ROLE_KEY", "secret")
    get_settings.cache_clear()
    assert client.delete("/api/me/account", headers=H).status_code == 200
    assert client.deleted_users == ["u1"]
