"""Supabase session verification.

The browser sends `Authorization: Bearer <access token>`. We ask Supabase Auth who the
token belongs to, so we never need the JWT signing secret and expired or revoked
tokens are rejected by Supabase itself.
"""
from dataclasses import dataclass

import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings, get_settings

bearer = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class CurrentUser:
    id: str
    email: str | None
    access_token: str


async def fetch_supabase_user(settings: Settings, token: str) -> dict | None:
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.get(
            f"{settings.supabase_url}/auth/v1/user",
            headers={"apikey": settings.supabase_anon_key or "", "Authorization": f"Bearer {token}"},
        )
    if r.status_code == 200:
        return r.json()
    if r.status_code in (401, 403):
        return None
    raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Could not reach Supabase Auth")


async def get_current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer),
    settings: Settings = Depends(get_settings),
) -> CurrentUser:
    if not settings.supabase_configured:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Supabase is not configured on the server")
    if creds is None or creds.scheme.lower() != "bearer" or not creds.credentials:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Sign in required")
    user = await fetch_supabase_user(settings, creds.credentials)
    if not user or "id" not in user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Session expired or invalid. Please sign in again.")
    return CurrentUser(id=user["id"], email=user.get("email"), access_token=creds.credentials)
