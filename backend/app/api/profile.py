from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.core.auth import CurrentUser, get_current_user
from app.core.config import Settings, get_settings
from app.core.supabase_rest import rest_get

router = APIRouter(prefix="/api", tags=["profile"])


class ProfileOut(BaseModel):
    user_id: str
    email: str | None
    display_name: str | None
    is_admin: bool


@router.get("/profile", response_model=ProfileOut)
async def get_profile(
    user: CurrentUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> ProfileOut:
    """The signed-in user's profile. Proves the backend can verify a Supabase session."""
    rows = await rest_get(settings, user, "profiles", {"select": "display_name", "user_id": f"eq.{user.id}"})
    admin = await rest_get(settings, user, "admin_users", {"select": "user_id", "user_id": f"eq.{user.id}"})
    return ProfileOut(
        user_id=user.id,
        email=user.email,
        display_name=rows[0]["display_name"] if rows else None,
        is_admin=bool(admin),
    )
