"""POST /api/analysis/photo: estimate body shape and undertone from up to two photos.

Photos are processed in memory and never stored or sent to any third party.
"""
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel

from app.core.auth import CurrentUser, get_current_user

MAX_BYTES = 8 * 1024 * 1024


def _vision():
    """Import the computer-vision stack lazily, so the rest of the API still starts if it isn't installed."""
    try:
        from app.vision import body, colour, image_io
    except ImportError as e:  # pragma: no cover - depends on the environment
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            f"Photo analysis is not available on this server yet (missing package: {e.name}). "
            "Run: pip install -r requirements.txt",
        ) from None
    return body, colour, image_io

router = APIRouter(prefix="/api/analysis", tags=["analysis"])


class BodyOut(BaseModel):
    shape: str
    confidence: float
    reasons: list[str]
    proportions: dict[str, float] | None = None


class ColourOut(BaseModel):
    undertone: str
    confidence: float
    palette: list[dict[str, str]]
    reasons: list[str]


class PhotoQuality(BaseModel):
    role: str
    issues: list[str]


class AnalysisOut(BaseModel):
    body: BodyOut
    colour: ColourOut
    quality: list[PhotoQuality]
    disclaimer: str = (
        "These are approximate fashion estimates from your photo, not measurements. "
        "They don't describe your identity or attractiveness, and you can change them."
    )


async def _read(upload: UploadFile, label: str):
    _, _, image_io = _vision()
    data = await upload.read(MAX_BYTES + 1)
    try:
        return image_io.load_image(data)
    except image_io.ImageRejected as e:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, f"{label}: {e}") from None


@router.post("/photo", response_model=AnalysisOut)
async def analyse_photo(
    full_body: UploadFile | None = File(default=None, description="Full-body photo for body-shape estimation"),
    selfie: UploadFile | None = File(default=None, description="Clear, naturally lit face photo for colour"),
    _user: CurrentUser = Depends(get_current_user),
) -> AnalysisOut:
    if full_body is None and selfie is None:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Please upload at least one photo.")

    body_mod, colour_mod, _ = _vision()
    quality: list[PhotoQuality] = []
    body_img = colour_img = None
    if full_body is not None:
        body_img, q = await _read(full_body, "Full-body photo")
        quality.append(PhotoQuality(role="full_body", issues=q.issues))
        colour_img, colour_issues = body_img, q.issues
    if selfie is not None:
        colour_img, q = await _read(selfie, "Selfie")
        colour_issues = q.issues
        quality.append(PhotoQuality(role="selfie", issues=q.issues))

    if body_img is not None:
        body = await run_in_threadpool(body_mod.analyse_body, body_img)
    else:
        body = None
    colour = await run_in_threadpool(colour_mod.analyse_colour, colour_img, colour_issues)

    body_out = (
        BodyOut(**body.__dict__)
        if body
        else BodyOut(
            shape="uncertain",
            confidence=0,
            reasons=["Body shape needs a full-body photo. A face-only selfie can't show proportions."],
        )
    )
    return AnalysisOut(
        body=body_out,
        colour=ColourOut(undertone=colour.undertone, confidence=colour.confidence, palette=colour.palette, reasons=colour.reasons),
        quality=quality,
    )
