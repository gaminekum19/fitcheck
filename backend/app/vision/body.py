"""Approximate body-shape category from a full-body photo.

Method: MediaPipe Pose gives joint landmarks and a person segmentation mask. We measure
the silhouette width of the torso at bust, waist and hip level (between landmarks) and
compare the ratios. These are relative proportions of a 2-D silhouette, NOT body
measurements, and clothing, pose and camera angle all affect them. When the photo is
not suitable we return "uncertain" with a reason instead of guessing.
"""
from dataclasses import dataclass, field

import numpy as np

from app.vision.models import run_pose

L_SHOULDER, R_SHOULDER, L_ELBOW, R_ELBOW, L_WRIST, R_WRIST = 11, 12, 13, 14, 15, 16
L_HIP, R_HIP, L_KNEE, R_KNEE, L_ANKLE, R_ANKLE = 23, 24, 25, 26, 27, 28
REQUIRED = {
    "shoulders": (L_SHOULDER, R_SHOULDER),
    "hips": (L_HIP, R_HIP),
    "knees": (L_KNEE, R_KNEE),
    "ankles": (L_ANKLE, R_ANKLE),
}
MIN_VIS = 0.5

# Classification thresholds on silhouette-width ratios (heuristic, documented in README).
BALANCED = 0.05  # bust and hip within 5% of each other
DEFINED_WAIST = 0.78  # waist at most 78% of the wider of bust/hip
FULL_WAIST = 0.95  # waist at least 95% of the wider of bust/hip


@dataclass
class BodyResult:
    shape: str  # pear | rectangle | hourglass | inverted_triangle | apple | uncertain
    confidence: float
    reasons: list[str] = field(default_factory=list)
    proportions: dict[str, float] | None = None


def _uncertain(*reasons: str) -> BodyResult:
    return BodyResult(shape="uncertain", confidence=0.0, reasons=list(reasons))


def _run_containing(row: np.ndarray, x: int) -> tuple[int, int] | None:
    """Return (left, right) of the contiguous mask segment that contains column x (or the nearest one within 3%)."""
    w = row.shape[0]
    if not row[x]:
        win = max(3, w // 33)
        cand = [c for c in range(max(0, x - win), min(w, x + win + 1)) if row[c]]
        if not cand:
            return None
        x = min(cand, key=lambda c: abs(c - x))
    left = x
    while left > 0 and row[left - 1]:
        left -= 1
    right = x
    while right < w - 1 and row[right + 1]:
        right += 1
    return left, right


def classify(B: float, W: float, H: float) -> tuple[str, float, float, float]:
    """Map bust/waist/hip silhouette widths to a category. Returns (shape, margin, bust_to_hip, waist_to_widest)."""
    widest = max(B, H)
    bh = B / H
    waist_ratio = W / widest
    diff = abs(B - H) / widest
    if waist_ratio >= FULL_WAIST:
        return "apple", waist_ratio - FULL_WAIST, bh, waist_ratio
    if diff <= BALANCED:
        if waist_ratio <= DEFINED_WAIST:
            return "hourglass", min(BALANCED - diff, DEFINED_WAIST - waist_ratio), bh, waist_ratio
        return "rectangle", min(BALANCED - diff, waist_ratio - DEFINED_WAIST), bh, waist_ratio
    if H > B:
        return "pear", diff - BALANCED, bh, waist_ratio
    return "inverted_triangle", diff - BALANCED, bh, waist_ratio


def analyse_body(rgb: np.ndarray) -> BodyResult:
    h, w = rgb.shape[:2]
    res = run_pose(rgb)
    if res.pose_landmarks is None:
        return _uncertain("We could not find a full body in this photo. Body shape needs a clear photo from head to feet.")

    lm = res.pose_landmarks.landmark

    def ok(i: int) -> bool:
        p = lm[i]
        return p.visibility >= MIN_VIS and 0.0 <= p.x <= 1.0 and 0.0 <= p.y <= 1.0

    missing = [name for name, idx in REQUIRED.items() if not all(ok(i) for i in idx)]
    if missing:
        return _uncertain(
            "A full-body photo is needed for body-shape estimation. "
            f"We could not clearly see your {', '.join(missing)}. Stand back so you are visible from head to feet."
        )

    px = lambda i: (lm[i].x * w, lm[i].y * h)  # noqa: E731
    sx = (px(L_SHOULDER)[0] + px(R_SHOULDER)[0]) / 2
    sy = (px(L_SHOULDER)[1] + px(R_SHOULDER)[1]) / 2
    hx = (px(L_HIP)[0] + px(R_HIP)[0]) / 2
    hy = (px(L_HIP)[1] + px(R_HIP)[1]) / 2
    ky = (px(L_KNEE)[1] + px(R_KNEE)[1]) / 2
    torso = hy - sy
    thigh = ky - hy
    if torso < 0.1 * h or thigh <= 0:
        return _uncertain("Please stand upright, facing the camera, with your whole body in the frame.")

    shoulder_span = abs(px(L_SHOULDER)[0] - px(R_SHOULDER)[0])
    if shoulder_span < 0.3 * torso:
        return _uncertain("You seem to be turned sideways. Please face the camera directly.")

    if res.segmentation_mask is None:
        return _uncertain("We could not separate you from the background. Try a plainer background.")
    mask = res.segmentation_mask > 0.5

    def mid_x(y: float) -> int:
        t = (y - sy) / torso
        return int(round(sx + (hx - sx) * min(max(t, 0), 1.3)))

    def band(lo: float, hi: float, base: float, span: float):
        rows = range(int(base + lo * span), int(base + hi * span) + 1)
        out = []
        for y in rows:
            if 0 <= y < h:
                seg = _run_containing(mask[y], min(max(mid_x(y), 0), w - 1))
                if seg:
                    out.append((y, seg))
        return out

    bust = band(0.18, 0.32, sy, torso)
    waist = band(0.50, 0.80, sy, torso)
    hip = band(-0.05, 0.35, hy, thigh)
    if min(len(bust), len(waist), len(hip)) < 3:
        return _uncertain("We could not measure your silhouette. Try a plainer background and fitted clothing.")

    # Arms touching the torso make the silhouette look wider than it is.
    for name, rows in (("bust", bust), ("waist", waist), ("hip", hip)):
        y0, y1 = rows[0][0], rows[-1][0]
        for j in (L_ELBOW, R_ELBOW, L_WRIST, R_WRIST):
            if lm[j].visibility < MIN_VIS:
                continue
            jx, jy = px(j)
            if y0 - 0.04 * h <= jy <= y1 + 0.04 * h:
                near = min(rows, key=lambda r: abs(r[0] - jy))
                left, right = near[1]
                if left <= jx <= right:
                    return _uncertain(
                        "Your arms seem to be touching your body, which hides your outline. "
                        "Please hold your arms slightly away from your sides and try again."
                    )

    for rows in (bust, waist, hip):
        if any(l <= 0 or r >= w - 1 for _, (l, r) in rows):
            return _uncertain("Your body touches the edge of the photo. Please leave some space on both sides.")

    widths = lambda rows: np.array([r - l for _, (l, r) in rows], dtype=float)  # noqa: E731
    B = float(np.percentile(widths(bust), 80))
    W = float(np.percentile(widths(waist), 20))
    H = float(np.percentile(widths(hip), 80))
    shape, margin, bh, waist_ratio = classify(B, W, H)

    vis = float(np.mean([lm[i].visibility for idx in REQUIRED.values() for i in idx]))
    # Small margin to a threshold means a borderline call: lower confidence.
    confidence = float(np.clip(0.45 + min(margin, 0.1) * 3.5, 0.3, 0.8) * vis)
    reasons = ["Clothing, posture and camera angle all change your outline, so treat this as a starting point."]
    if margin < 0.02:
        reasons.insert(0, "Your proportions sit close to the line between two categories.")
    return BodyResult(
        shape=shape,
        confidence=round(confidence, 3),
        reasons=reasons,
        proportions={"bust_to_hip": round(bh, 3), "waist_to_widest": round(waist_ratio, 3)},
    )
