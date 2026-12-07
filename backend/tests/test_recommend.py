import pytest
from fastapi.testclient import TestClient

from app.core import auth
from app.core.config import get_settings
from app.main import create_app
from app.recommend.catalogue_rules import FORMULAS
from app.recommend.engine import Profile, recommend, resolve_occasion

WARM = [{"name": n, "hex": "#000"} for n in ["Terracotta", "Mustard", "Olive", "Rust"]]


def all_tags(result):
    return [set(next(f for f in FORMULAS[result["occasion"]] if f["name"] == o["name"])["tags"]) for o in result["outfits"]]


@pytest.mark.parametrize("occ", ["party", "casual", "formal", "winter", "summer", "traditional", "date", "travel"])
def test_every_occasion_gives_three_outfits(occ):
    r = recommend(occ, None, Profile())
    assert len(r["outfits"]) == 3
    assert all(o["occasion"] == occ for o in r["outfits"])
    assert r["source"] == "rules"


def test_changes_with_occasion():
    p = Profile(body_shape="pear", undertone="warm", palette=WARM)
    assert [o["name"] for o in recommend("party", None, p)["outfits"]] != [o["name"] for o in recommend("formal", None, p)["outfits"]]


def test_changes_with_body_shape():
    a = recommend("casual", None, Profile(body_shape="apple"))
    h = recommend("casual", None, Profile(body_shape="hourglass"))
    assert [o["name"] for o in a["outfits"]] != [o["name"] for o in h["outfits"]]


def test_apple_avoids_crop_and_bodycon():
    r = recommend("casual", None, Profile(body_shape="apple"))
    assert all(not ({"crop", "bodycon"} & t) for t in all_tags(r))


def test_dislikes_are_respected():
    r = recommend("summer", None, Profile(dislikes=["Sleeveless", "Ruffles"]))
    assert all(not ({"sleeveless", "ruffles"} & t) for t in all_tags(r))


def test_full_coverage():
    r = recommend("party", None, Profile(coverage="full"))
    assert all(not ({"crop", "short", "sleeveless", "sheer"} & t) for t in all_tags(r))


def test_loved_colour_used_and_explained():
    r = recommend("date", None, Profile(undertone="warm", palette=WARM, colours=["Maroon"]))
    first = r["outfits"][0]
    assert first["pieces"][0]["colour"] in {"maroon", ""}
    assert any("maroon" in p["colour"] for o in r["outfits"] for p in o["pieces"])
    assert any("colours you love" in w for o in r["outfits"] for w in o["why"])


def test_reasons_mention_shape():
    r = recommend("formal", None, Profile(body_shape="inverted_triangle"))
    assert "inverted triangle" in r["outfits"][0]["why"][0]


def test_refresh_gives_different_ideas():
    p = Profile(body_shape="rectangle")
    assert [o["name"] for o in recommend("party", None, p)["outfits"]] != [o["name"] for o in recommend("party", None, p, seed=1)["outfits"]]


def test_custom_occasion_mapping():
    assert resolve_occasion("custom", "My cousin's Haldi")[0] == "traditional"
    assert resolve_occasion("custom", "job interview")[0] == "formal"
    occ, note = resolve_occasion("custom", "something odd")
    assert occ == "casual" and "didn't recognise" in note


def test_budget_note():
    r = recommend("casual", None, Profile(budget_min=500, budget_max=1500))
    assert any("between ₹500 and ₹1500" in n for n in r["notes"])
    assert any("up to ₹900" in n for n in recommend("casual", None, Profile(budget_max=900))["notes"])


def test_no_products_or_links_invented():
    r = recommend("party", None, Profile())
    text = str(r)
    assert "http" not in text and "₹" not in text.replace("₹0", "")


# ---- endpoint ----
@pytest.fixture
def client(monkeypatch):
    monkeypatch.chdir("/")
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setenv("SUPABASE_ANON_KEY", "k")
    get_settings.cache_clear()

    async def fake_user(settings, token):
        return {"id": "u1", "email": "a@test"} if token == "good" else None

    saved = {}

    async def fake_get(settings, user, path, params):
        assert user.access_token == "good"
        return {
            "body_analyses": [{"id": "b1", "body_shape_estimate": "pear"}],
            "color_analyses": [{"id": "c1", "undertone_estimate": "warm", "palette": WARM}],
            "fashion_preferences": [{"colours": ["Maroon"], "dislikes": ["Sleeveless"], "coverage": "moderate", "budget_min_inr": None, "budget_max_inr": 2000}],
        }[path]

    async def fake_post(settings, user, path, row):
        saved.update(path=path, row=row)
        return {"id": "rec1"}

    monkeypatch.setattr(auth, "fetch_supabase_user", fake_user)
    monkeypatch.setattr("app.api.recommendations.rest_get", fake_get)
    monkeypatch.setattr("app.api.recommendations.rest_post", fake_post)
    c = TestClient(create_app())
    c.saved = saved
    yield c
    get_settings.cache_clear()


def test_endpoint_requires_sign_in(client):
    assert client.post("/api/recommendations", json={"occasion": "party"}).status_code == 401


def test_endpoint_rejects_unknown_occasion(client):
    r = client.post("/api/recommendations", json={"occasion": "space"}, headers={"Authorization": "Bearer good"})
    assert r.status_code == 422


def test_endpoint_uses_profile_and_saves(client):
    r = client.post("/api/recommendations", json={"occasion": "party"}, headers={"Authorization": "Bearer good"})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["id"] == "rec1"
    assert body["profile_used"] == {"body_shape": "pear", "undertone": "warm"}
    assert len(body["outfits"]) == 3
    assert client.saved["path"] == "outfit_recommendations"
    assert client.saved["row"]["body_analysis_id"] == "b1"
    assert client.saved["row"]["user_id"] == "u1"
    assert any("₹2000" in n for n in body["notes"])
