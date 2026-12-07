"""Safe image loading and quality checks. Images are only ever held in memory."""
from dataclasses import dataclass, field
from io import BytesIO

import cv2
import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError
from pillow_heif import register_heif_opener

register_heif_opener()  # iPhone photos (HEIC)

MAX_BYTES = 8 * 1024 * 1024
MIN_SHORT_SIDE = 320
MAX_PIXELS = 40_000_000
WORK_LONG_SIDE = 1280
ALLOWED_FORMATS = {"JPEG": "image/jpeg", "PNG": "image/png", "WEBP": "image/webp", "HEIF": "image/heic"}
Image.MAX_IMAGE_PIXELS = MAX_PIXELS


class ImageRejected(ValueError):
    """Raised with a user-facing message when an upload is not acceptable."""


@dataclass
class Quality:
    width: int
    height: int
    brightness: float  # 0-255 mean luminance
    sharpness: float  # variance of Laplacian on the working image
    issues: list[str] = field(default_factory=list)


def load_image(data: bytes) -> tuple[np.ndarray, Quality]:
    """Validate bytes and return an RGB uint8 array (downscaled for processing) plus quality info."""
    if not data:
        raise ImageRejected("The file is empty.")
    if len(data) > MAX_BYTES:
        raise ImageRejected("The photo is larger than 8 MB. Please choose a smaller file.")
    try:
        img = Image.open(BytesIO(data))
        fmt = img.format
        img.verify()  # structural check
        img = Image.open(BytesIO(data))
        img.load()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError, SyntaxError):
        raise ImageRejected("This file is not a readable image. Please upload a JPG, PNG, WebP or HEIC photo.")
    if fmt not in ALLOWED_FORMATS:
        raise ImageRejected("Unsupported format. Please upload a JPG, PNG, WebP or HEIC photo.")

    img = ImageOps.exif_transpose(img).convert("RGB")
    w, h = img.size
    if min(w, h) < MIN_SHORT_SIDE:
        raise ImageRejected(f"The photo is too small ({w}×{h}). Please use one at least {MIN_SHORT_SIDE} pixels on each side.")

    scale = WORK_LONG_SIDE / max(w, h)
    if scale < 1:
        img = img.resize((round(w * scale), round(h * scale)), Image.Resampling.LANCZOS)
    rgb = np.asarray(img, dtype=np.uint8)

    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    q = Quality(width=w, height=h, brightness=float(gray.mean()), sharpness=float(cv2.Laplacian(gray, cv2.CV_64F).var()))
    if q.brightness < 55:
        q.issues.append("The photo is quite dark.")
    elif q.brightness > 215:
        q.issues.append("The photo is very bright or overexposed.")
    if q.sharpness < 40:
        q.issues.append("The photo looks blurry.")
    return rgb, q
