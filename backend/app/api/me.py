"""Module 8: the signed-in user's own data. Saved looks, history, dashboard, deletion.

Everything here runs as the user (their token is forwarded), so Row Level Security
keeps each person to their own rows. Only full account deletion uses the server
secret key, and only to delete the caller's own login.
"""
import asyncio
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.auth import CurrentUser, get_current_user
from app.core.config import Settings, get_settings
from app.core.supabase_rest import admin_delete_auth_user, rest_delete, rest_get, rest_post

router = APIRouter(prefix="/api/me", tags=["my data"])

UUID_RE = r"^[0-9a-fA-F-]{36}$"
REC_FIELDS = "id,selected_occasion,custom_occasion,outfits,created_at"
USER_TABLES = ["saved_outfits", "outfit_recommendations", "body_analyses", "color_analyses"]


class SaveIn(BaseModel):
    recommendation_id: str = Field(pattern=UUID_RE)
    outfit_index: int = Field(ge=0, le=20)


def _occasion(rec: dict[str, Any]) -> str:
    return rec.get("custom_occasion") or rec.get("selected_occasion") or ""


def _saved_view(row: dict[str, Any]) -> dict[str, Any] | None:
    rec = row.get("outfit_recommendations") or {}
    outfits = rec.get("outfits") or []
    i = row.get("outfit_index")
    if i is None or not 0 <= i < len(outfits):
        return None  # the look it pointed to is gone
    return {
        "id": row["id"],
        "recommendation_id": rec.get("id"),
        "outfit_index": i,
        "occasion": _occasion(rec),
        "saved_at": row.get("created_at"),
        "outfit": outfits[i],
    }


@router.get("/saved")
async def list_saved(user: CurrentUser = Depends(get_current_user), settings: Settings = Depends(get_settings)) -> list[dict]:
    rows = await rest_get(settings, user, "saved_outfits", {
        "select": f"id,outfit_index,created_at,outfit_recommendations({REC_FIELDS})",
        "user_id": f"eq.{user.id}",
        "recommendation_id": "not.is.null",
        "order": "created_at.desc",
        "limit": "100",
    })
    return [v for v in (_saved_view(r) for r in rows) if v]


@router.post("/saved", status_code=201)
async def save_look(body: SaveIn, user: CurrentUser = Depends(get_current_user), settings: Settings = Depends(get_settings)) -> dict:
    recs = await rest_get(settings, user, "outfit_recommendations", {
        "select": "id,outfits", "id": f"eq.{body.recommendation_id}", "user_id": f"eq.{user.id}",
    })
    if not recs or body.outfit_index >= len(recs[0].get("outfits") or []):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "That look was not found.")
    existing = await rest_get(settings, user, "saved_outfits", {
        "select": "id", "user_id": f"eq.{user.id}",
        "recommendation_id": f"eq.{body.recommendation_id}", "outfit_index": f"eq.{body.outfit_index}",
    })
    if existing:
        return {"id": existing[0]["id"]}
    row = await rest_post(settings, user, "saved_outfits", {
        "user_id": user.id, "recommendation_id": body.recommendation_id, "outfit_index": body.outfit_index,
    })
    return {"id": row.get("id")}


@router.delete("/saved/{saved_id}", status_code=204)
async def unsave_look(saved_id: str, user: CurrentUser = Depends(get_current_user), settings: Settings = Depends(get_settings)) -> None:
    if len(saved_id) != 36:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Not found")
    await rest_delete(settings, user, "saved_outfits", {"id": f"eq.{saved_id}", "user_id": f"eq.{user.id}"})


@router.get("/history")
async def history(user: CurrentUser = Depends(get_current_user), settings: Settings = Depends(get_settings)) -> list[dict]:
    rows = await rest_get(settings, user, "outfit_recommendations", {
        "select": REC_FIELDS, "user_id": f"eq.{user.id}", "order": "created_at.desc", "limit": "30",
    })
    return [{"id": r["id"], "occasion": _occasion(r), "created_at": r.get("created_at"), "outfits": r.get("outfits") or []} for r in rows]


@router.delete("/history/{rec_id}", status_code=204)
async def delete_history_item(rec_id: str, user: CurrentUser = Depends(get_current_user), settings: Settings = Depends(get_settings)) -> None:
    if len(rec_id) != 36:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Not found")
    await rest_delete(settings, user, "outfit_recommendations", {"id": f"eq.{rec_id}", "user_id": f"eq.{user.id}"})


@router.get("/summary")
async def summary(user: CurrentUser = Depends(get_current_user), settings: Settings = Depends(get_settings)) -> dict:
    latest = {"user_id": f"eq.{user.id}", "order": "created_at.desc", "limit": "1"}
    bodies, colours, prefs, recs, saved = await asyncio.gather(
        rest_get(settings, user, "body_analyses", {"select": "body_shape_estimate,created_at", **latest}),
        rest_get(settings, user, "color_analyses", {"select": "undertone_estimate,palette,created_at", **latest}),
        rest_get(settings, user, "fashion_preferences", {"select": "colours,budget_min_inr,budget_max_inr,coverage,dislikes", "user_id": f"eq.{user.id}"}),
        rest_get(settings, user, "outfit_recommendations", {"select": "id", "user_id": f"eq.{user.id}", "limit": "1000"}),
        rest_get(settings, user, "saved_outfits", {"select": "id", "user_id": f"eq.{user.id}", "limit": "1000"}),
    )
    b, c, p = (bodies or [None])[0], (colours or [None])[0], (prefs or [{}])[0]
    return {
        "body_shape": b["body_shape_estimate"] if b else None,
        "undertone": c["undertone_estimate"] if c else None,
        "palette": (c or {}).get("palette") or [],
        "last_analysis_at": (b or c or {}).get("created_at"),
        "preferences": p,
        "looks_generated": len(recs),
        "looks_saved": len(saved),
    }


@router.delete("/data")
async def delete_my_data(user: CurrentUser = Depends(get_current_user), settings: Settings = Depends(get_settings)) -> dict:
    """Wipe the user's analyses, looks and saves and reset preferences. The login stays."""
    for t in USER_TABLES:  # saved first: it points at recommendations
        await rest_delete(settings, user, t, {"user_id": f"eq.{user.id}"})
    await rest_delete(settings, user, "fashion_preferences", {"user_id": f"eq.{user.id}"})
    await rest_post(settings, user, "fashion_preferences", {"user_id": user.id})
    return {"deleted": True}


@router.delete("/account")
async def delete_my_account(user: CurrentUser = Depends(get_current_user), settings: Settings = Depends(get_settings)) -> dict:
    """Delete the login itself. All tables cascade from auth.users, so every row goes too."""
    if not settings.supabase_service_role_key:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE,
                            "Account deletion isn't switched on on the server yet. 'Delete my data' still works.")
    await admin_delete_auth_user(settings, user.id)
    return {"deleted": True}
