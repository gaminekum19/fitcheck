"""Broad skin undertone estimate (warm / neutral / cool) from a clearly lit face.

Method: MediaPipe face detection locates the face; we sample both cheeks, keep
skin-coloured pixels, and measure their CIELAB hue angle (how yellow vs. pink the
skin reads). We also estimate the photo's colour cast from near-neutral surfaces and
remove it. Lighting, filters, white balance and makeup strongly affect the result, so
this is a styling suggestion only. It says nothing about identity, ethnicity or beauty.
"""
import math
from dataclasses import dataclass, field

import cv2
import numpy as np

from app.vision.models import run_face

WARM_FROM = 58.0  # hue angle in degrees (heuristic, documented in README)
COOL_BELOW = 50.0
CAST_WARN = 6.0
CAST_REJECT = 12.0

PALETTES: dict[str, list[dict[str, str]]] = {
    "warm": [
        {"name": "Terracotta", "hex": "#C5603B"},
        {"name": "Mustard", "hex": "#D3A12A"},
        {"name": "Olive", "hex": "#6B6B2E"},
        {"name": "Rust", "hex": "#A1431D"},
        {"name": "Warm ivory", "hex": "#F3E5CE"},
        {"name": "Camel", "hex": "#B88A57"},
        {"name": "Coral", "hex": "#F07A5A"},
        {"name": "Teal", "hex": "#1F7A74"},
    ],
    "cool": [
        {"name": "Sapphire", "hex": "#24479B"},
        {"name": "Emerald", "hex": "#127A5B"},
        {"name": "Berry", "hex": "#8E2453"},
        {"name": "Lavender", "hex": "#A99BD3"},
        {"name": "Icy grey", "hex": "#C9CED6"},
        {"name": "Navy", "hex": "#1C2541"},
        {"name": "Rose pink", "hex": "#D9668C"},
        {"name": "Pure white", "hex": "#F8F8F8"},
    ],
    "neutral": [
        {"name": "Jade", "hex": "#3E8E7E"},
        {"name": "Dusty rose", "hex": "#C08081"},
        {"name": "Soft white", "hex": "#F2EFE9"},
        {"name": "Taupe", "hex": "#8B7D72"},
        {"name": "Plum", "hex": "#6E3B5A"},
        {"name": "Denim blue", "hex": "#4F6D8F"},
        {"name": "Burgundy", "hex": "#7A1F2B"},
        {"name": "Charcoal", "hex": "#3A3A3C"},
    ],
}


@dataclass
class ColourResult:
    undertone: str  # warm | neutral | cool | uncertain
    confidence: float
    palette: list[dict[str, str]] = field(default_factory=list)
    reasons: list[str] = field(default_factory=list)
    measurements: dict[str, float] | None = None


def _uncertain(*reasons: str) -> ColourResult:
    return ColourResult(undertone="uncertain", confidence=0.0, reasons=list(reasons))


def _lab(rgb_pixels: np.ndarray) -> np.ndarray:
    f = rgb_pixels.reshape(-1, 1, 3).astype(np.float32) / 255.0
    return cv2.cvtColor(f, cv2.COLOR_RGB2LAB).reshape(-1, 3)  # L 0-100, a/b roughly -127..127


def analyse_colour(rgb: np.ndarray, quality_issues: list[str] | None = None) -> ColourResult:
    h, w = rgb.shape[:2]
    res = run_face(rgb)
    if not res.detections:
        return _uncertain("We could not see a face clearly. For colour, use a front-facing photo in natural light.")

    det = max(res.detections, key=lambda d: d.location_data.relative_bounding_box.width)
    box = det.location_data.relative_bounding_box
    fw, fh = box.width * w, box.height * h
    if fw < 70:
        return _uncertain("Your face is too small in this photo for a colour reading. A closer, well-lit selfie works best.")

    kp = det.location_data.relative_keypoints  # 0 right eye, 1 left eye, 2 nose, 3 mouth
    mouth_y = kp[3].y * h
    size = max(6, int(0.13 * fw))
    pixels = []
    for eye in (kp[0], kp[1]):
        cx = eye.x * w + (eye.x * w - kp[2].x * w) * 0.25  # slightly outwards from the nose
        cy = (eye.y * h + mouth_y) / 2
        x0, y0 = int(cx - size / 2), int(cy - size / 2)
        x0, y0 = max(0, x0), max(0, y0)
        patch = rgb[y0 : min(h, y0 + size), x0 : min(w, x0 + size)]
        if patch.size:
            pixels.append(patch.reshape(-1, 3))
    if not pixels:
        return _uncertain("We could not sample your skin colour. Please try another photo.")
    px = np.concatenate(pixels)

    # Keep skin-like pixels (YCrCb range is a standard, lighting-tolerant skin filter).
    ycc = cv2.cvtColor(px.reshape(-1, 1, 3), cv2.COLOR_RGB2YCrCb).reshape(-1, 3)
    skin = px[(ycc[:, 1] >= 133) & (ycc[:, 1] <= 180) & (ycc[:, 2] >= 70) & (ycc[:, 2] <= 135)]
    if len(skin) < 60:
        return _uncertain("Not enough clear skin was visible on your cheeks (hair, shadow or a filter may be in the way).")

    lab = _lab(skin)
    lo, hi = np.percentile(lab[:, 0], [10, 90])
    lab = lab[(lab[:, 0] >= lo) & (lab[:, 0] <= hi)]

    # Estimate the photo's colour cast from near-neutral (grey/white) areas outside the face.
    all_lab = _lab(rgb[:: 4, :: 4].reshape(-1, 3))
    neutral = all_lab[(np.hypot(all_lab[:, 1], all_lab[:, 2]) < 15) & (all_lab[:, 0] > 25) & (all_lab[:, 0] < 95)]
    cast_a = cast_b = 0.0
    if len(neutral) > 0.05 * len(all_lab):
        cast_a, cast_b = float(np.median(neutral[:, 1])), float(np.median(neutral[:, 2]))
    cast = math.hypot(cast_a, cast_b)
    if cast >= CAST_REJECT:
        return _uncertain(
            "The lighting in this photo is strongly tinted, so skin colour can't be read reliably. "
            "Try daylight near a window without filters."
        )

    a = float(np.median(lab[:, 1])) - cast_a
    b = float(np.median(lab[:, 2])) - cast_b
    hue = math.degrees(math.atan2(b, a))

    if hue >= WARM_FROM:
        undertone, margin = "warm", hue - WARM_FROM
    elif hue < COOL_BELOW:
        undertone, margin = "cool", COOL_BELOW - hue
    else:
        undertone, margin = "neutral", min(hue - COOL_BELOW, WARM_FROM - hue)

    confidence = 0.4 + min(margin, 8) / 8 * 0.3
    reasons = [
        "Lighting, filters, camera white balance and makeup affect this reading. Adjust it if it doesn't feel right."
    ]
    if cast >= CAST_WARN:
        confidence -= 0.15
        reasons.insert(0, "The light in this photo has a colour tint, which lowers our confidence.")
    if quality_issues:
        confidence -= 0.1
    return ColourResult(
        undertone=undertone,
        confidence=round(float(np.clip(confidence, 0.2, 0.75)), 3),
        palette=PALETTES[undertone],
        reasons=reasons,
        measurements={"hue_angle": round(hue, 1), "lightness": round(float(np.median(lab[:, 0])), 1), "cast": round(cast, 1)},
    )
