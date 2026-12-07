from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import create_app


def client(monkeypatch, **env) -> TestClient:
    for k in ["SUPABASE_URL", "SUPABASE_ANON_KEY", "GEMINI_API_KEY", "CORS_ORIGINS"]:
        monkeypatch.delenv(k, raising=False)
    for k, v in env.items():
        monkeypatch.setenv(k, v)
    monkeypatch.chdir("/")  # ignore any local .env file during tests
    get_settings.cache_clear()
    return TestClient(create_app())


def test_health_ok(monkeypatch):
    r = client(monkeypatch).get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert body["supabase_configured"] is False
    assert body["gemini_configured"] is False


def test_health_never_leaks_secrets(monkeypatch):
    r = client(monkeypatch, GEMINI_API_KEY="secret-gemini-value", SUPABASE_URL="https://x.supabase.co", SUPABASE_ANON_KEY="anon").get("/health")
    assert r.json()["gemini_configured"] is True
    assert r.json()["supabase_configured"] is True
    assert "secret-gemini-value" not in r.text


def test_cors_allows_only_listed_origin(monkeypatch):
    c = client(monkeypatch, CORS_ORIGINS="https://fitcheck.pages.dev")
    ok = c.get("/health", headers={"Origin": "https://fitcheck.pages.dev"})
    assert ok.headers.get("access-control-allow-origin") == "https://fitcheck.pages.dev"
    bad = c.get("/health", headers={"Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in bad.headers
