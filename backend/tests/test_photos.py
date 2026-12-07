from fastapi.testclient import TestClient

from app.api import photos
from app.core.config import get_settings
from app.main import create_app


def _client(monkeypatch, unsplash=None, pexels=None):
    monkeypatch.chdir("/")
    for name, val in (("UNSPLASH_ACCESS_KEY", unsplash), ("PEXELS_API_KEY", pexels)):
        if val:
            monkeypatch.setenv(name, val)
        else:
            monkeypatch.delenv(name, raising=False)
    get_settings.cache_clear()
    return TestClient(create_app())


def test_without_key_says_not_configured(monkeypatch):
    c = _client(monkeypatch)
    r = c.post("/api/photos", json={"items": [{"key": "a", "query": "navy blue shirt"}]})
    assert r.json() == {"configured": False, "photos": {}}
    get_settings.cache_clear()


def _fake(seen):
    async def fake_search(client, provider, key, q, color):
        seen.append((provider, key, q, color))
        return None if "nothing" in q else {"src": f"https://img/{q}", "alt": q, "photographer": "P", "photographer_url": "", "url": ""}
    return fake_search


def test_unsplash_is_used_first_and_returns_one_photo_per_item(monkeypatch):
    seen = []
    monkeypatch.setattr(photos, "_search", _fake(seen))
    c = _client(monkeypatch, unsplash="u", pexels="p")
    r = c.post("/api/photos", json={"items": [{"key": "a", "query": "navy blue shirt", "color": "#1C2541"}, {"key": "b", "query": "nothing here"}]})
    body = r.json()
    assert body["configured"] and body["photos"]["a"]["src"] == "https://img/navy blue shirt" and body["photos"]["b"] is None
    assert seen[0] == ("unsplash", "u", "navy blue shirt", "#1C2541")
    get_settings.cache_clear()


def test_pexels_is_the_fallback(monkeypatch):
    seen = []
    monkeypatch.setattr(photos, "_search", _fake(seen))
    c = _client(monkeypatch, pexels="p")
    c.post("/api/photos", json={"items": [{"key": "a", "query": "white sneakers"}]})
    assert seen[0][:2] == ("pexels", "p")
    get_settings.cache_clear()


def test_unsplash_result_is_credited_with_referral_links():
    data = {"results": [{"urls": {"small": "https://images.unsplash.com/x"}, "alt_description": "a shirt",
                         "user": {"name": "Asha", "links": {"html": "https://unsplash.com/@asha"}}, "links": {"html": "https://unsplash.com/photos/x"}}]}
    p = photos._pick_unsplash(data)
    assert p["src"] == "https://images.unsplash.com/x" and p["photographer"] == "Asha" and p["source"] == "Unsplash"
    assert p["photographer_url"].endswith("?utm_source=fitcheck&utm_medium=referral")


def test_unsplash_skips_photos_of_the_wrong_garment():
    def ph(alt, src):
        return {"urls": {"small": src}, "alt_description": alt, "user": {}, "links": {}}
    data = {"results": [ph("gold and purple gemstone studded crown", "crown"), ph("woman wearing silver earrings", "silver"),
                        ph("pair of gold earrings on a table", "gold")]}
    assert photos._pick_unsplash(data, "gold earrings")["src"] == "gold"
    assert photos._pick_unsplash({"results": [ph("a crown", "crown")]}, "gold earrings") is None
