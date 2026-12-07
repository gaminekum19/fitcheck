"""POST /api/recommendations: outfit ideas from the user's saved profile + chosen occasion."""
import asyncio
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.auth import CurrentUser, get_current_user
from app.core.config import Settings, get_settings
from app.core.supabase_rest import rest_get, rest_post
from app.catalogue.match import attach_products
from app.catalogue.store import load_products
from app.recommend.engine import Profile, recommend

router = APIRouter(prefix="/api", tags=["recommendations"])

Occasion = Literal["party", "casual", "formal", "winter", "summer", "traditional", "date", "travel", "custom"]


class RecommendIn(BaseModel):
    occasion: Occasion
    custom_occasion: str | None = Field(default=None, max_length=120)
    seed: int = Field(default=0, ge=0, le=1000, description="Change to get different ideas (Refresh)")


class Piece(BaseModel):
    slot: str
    item: str
    colour: str
    category: str | None


class Product(BaseModel):
    id: str
    piece_index: int | None = None
    name: str
    link: str
    image_url: str | None
    price_inr: int | None
    category: str
    colour: str
    affiliate: bool
    why: list[str]


class Outfit(BaseModel):
    name: str
    occasion: str
    pieces: list[Piece]
    why: list[str]
    tip: str
    products: list[Product] = []


class RecommendOut(BaseModel):
    id: str | None
    occasion: str
    outfits: list[Outfit]
    notes: list[str]
    source: str
    profile_used: dict


@router.post("/recommendations", response_model=RecommendOut)
async def create_recommendations(
    body: RecommendIn,
    user: CurrentUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> RecommendOut:
    latest = {"select": "*", "user_id": f"eq.{user.id}", "order": "created_at.desc", "limit": "1"}
    bodies, colours, prefs = await asyncio.gather(
        rest_get(settings, user, "body_analyses", latest),
        rest_get(settings, user, "color_analyses", latest),
        rest_get(settings, user, "fashion_preferences", {"select": "*", "user_id": f"eq.{user.id}"}),
    )
    b = bodies[0] if bodies else None
    c = colours[0] if colours else None
    pr = prefs[0] if prefs else {}
    profile = Profile(
        body_shape=b["body_shape_estimate"] if b else "uncertain",
        undertone=c["undertone_estimate"] if c else "uncertain",
        palette=(c or {}).get("palette") or [],
        colours=pr.get("colours") or [],
        dislikes=pr.get("dislikes") or [],
        coverage=pr.get("coverage"),
        budget_min=pr.get("budget_min_inr"),
        budget_max=pr.get("budget_max_inr"),
    )
    result = recommend(body.occasion, body.custom_occasion, profile, seed=body.seed)
    catalogue = load_products()
    if catalogue:
        # Outfit formulas are womenswear today, so men's items are left out of these looks.
        attach_products(result, profile, catalogue, per_outfit=2, gender="women")
    if not b or not c:
        result["notes"].insert(0, "Your body shape or colours aren't saved yet, so these ideas are less personal. Set them on the Analyze page.")

    saved = await rest_post(
        settings,
        user,
        "outfit_recommendations",
        {
            "user_id": user.id,
            "selected_occasion": body.occasion,
            "custom_occasion": body.custom_occasion,
            "outfits": result["outfits"],
            "explanation": " ".join(result["notes"]) or None,
            "source": result["source"],
            "body_analysis_id": b["id"] if b else None,
            "color_analysis_id": c["id"] if c else None,
        },
    )
    return RecommendOut(
        id=saved.get("id"),
        profile_used={"body_shape": profile.body_shape, "undertone": profile.undertone},
        **result,
    )
