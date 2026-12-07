from fastapi import APIRouter
from pydantic import BaseModel

from app import __version__
from app.core.config import get_settings

router = APIRouter(tags=["health"])


def _vision_available() -> bool:
    import importlib.util

    return all(importlib.util.find_spec(m) is not None for m in ("mediapipe", "cv2", "PIL", "pillow_heif"))


class Health(BaseModel):
    status: str
    service: str
    version: str
    environment: str
    supabase_configured: bool
    gemini_configured: bool
    vision_available: bool


@router.get("/health", response_model=Health)
def health() -> Health:
    """Backend health check. Reports which integrations are configured, never their values."""
    s = get_settings()
    return Health(
        status="ok",
        service="fitcheck-api",
        version=__version__,
        environment=s.environment,
        supabase_configured=s.supabase_configured,
        gemini_configured=s.gemini_configured,
        vision_available=_vision_available(),
    )
