"""Tiny PostgREST helper that queries Supabase *as the signed-in user*.

Because the user's own access token is forwarded, Row Level Security applies exactly
as it does in the browser. The server secret key is not used here.
"""
from typing import Any

import httpx
from fastapi import HTTPException, status

from app.core.auth import CurrentUser
from app.core.config import Settings


async def rest_get(settings: Settings, user: CurrentUser, path: str, params: dict[str, str]) -> list[dict[str, Any]]:
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.get(
            f"{settings.supabase_url}/rest/v1/{path}",
            params=params,
            headers={"apikey": settings.supabase_anon_key or "", "Authorization": f"Bearer {user.access_token}"},
        )
    if r.status_code != 200:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Database request failed ({r.status_code})")
    return r.json()


async def rest_post(settings: Settings, user: CurrentUser, path: str, row: dict[str, Any]) -> dict[str, Any]:
    """Insert one row as the signed-in user (RLS applies) and return it."""
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.post(
            f"{settings.supabase_url}/rest/v1/{path}",
            json=row,
            headers={
                "apikey": settings.supabase_anon_key or "",
                "Authorization": f"Bearer {user.access_token}",
                "Prefer": "return=representation",
            },
        )
    if r.status_code not in (200, 201):
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Database write failed ({r.status_code})")
    data = r.json()
    if isinstance(data, list):
        return data[0] if data else {}
    return data


async def rest_delete(settings: Settings, user: CurrentUser, path: str, params: dict[str, str]) -> int:
    """Delete rows as the signed-in user (RLS applies). Returns how many rows went."""
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.delete(
            f"{settings.supabase_url}/rest/v1/{path}",
            params=params,
            headers={
                "apikey": settings.supabase_anon_key or "",
                "Authorization": f"Bearer {user.access_token}",
                "Prefer": "return=representation",
            },
        )
    if r.status_code not in (200, 204):
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Database delete failed ({r.status_code})")
    return len(r.json()) if r.status_code == 200 and r.content else 0


async def admin_delete_auth_user(settings: Settings, user_id: str) -> None:
    """Remove the login itself. Needs the server-only secret key; every table cascades from it."""
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.delete(
            f"{settings.supabase_url}/auth/v1/admin/users/{user_id}",
            headers={
                "apikey": settings.supabase_service_role_key or "",
                "Authorization": f"Bearer {settings.supabase_service_role_key}",
            },
        )
    if r.status_code not in (200, 204):
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Account deletion failed ({r.status_code})")
