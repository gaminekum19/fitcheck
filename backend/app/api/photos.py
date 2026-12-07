"""POST /api/photos: realistic stock photos for the demo product cards.

Uses Unsplash (UNSPLASH_ACCESS_KEY) and, if that is not set, Pexels (PEXELS_API_KEY).
Keys stay on the server. Results are cached in memory for a day, so each item is looked
up once, which keeps a free key (Unsplash demo: 50 requests an hour) going.
"""
import asyncio
import time

import httpx
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.config import Settings, get_settings

router = APIRouter(prefix="/api", tags=["photos"])

UNSPLASH = "https://api.unsplash.com/search/photos"
PEXELS = "https://api.pexels.com/v1/search"
UTM = "utm_source=fitcheck&utm_medium=referral"  # Unsplash asks apps to tag attribution links
TTL = 24 * 3600
_cache: dict[tuple[str, str, str], tuple[float, dict | None]] = {}
_last_error: dict[str, int | None] = {"status": None}  # last non-200 from the photo service, for the health of this feature


class PhotoQuery(BaseModel):
    key: str = Field(max_length=200)
    query: str = Field(min_length=2, max_length=120)
    color: str | None = Field(default=None, pattern=r"^(#[0-9a-fA-F]{6}|[a-z]{3,10})$")


class PhotosIn(BaseModel):
    items: list[PhotoQuery] = Field(max_length=16)


def _utm(url: str) -> str:
    return f"{url}{'&' if '?' in url else '?'}{UTM}" if url else ""


# Words a photo's description must contain to count as the right kind of garment.
GARMENT_WORDS = {
    "tee": ("t-shirt", "tshirt", "tee", "shirt", "top"), "t-shirt": ("t-shirt", "tshirt", "tee", "shirt", "top"),
    "shirt": ("shirt", "blouse"), "blouse": ("blouse", "shirt", "top"), "top": ("top", "blouse", "shirt", "tee", "cami"),
    "camisole": ("camisole", "cami", "top"), "sweater": ("sweater", "knit", "jumper", "pullover"),
    "sweatshirt": ("sweatshirt", "hoodie", "sweater"), "hoodie": ("hoodie", "sweatshirt"), "cardigan": ("cardigan", "sweater", "knit"),
    "jacket": ("jacket", "coat", "blazer"), "blazer": ("blazer", "jacket", "suit"), "coat": ("coat", "jacket", "trench"),
    "dress": ("dress", "gown"), "jumpsuit": ("jumpsuit", "overall"), "skirt": ("skirt",),
    "jeans": ("jeans", "denim"), "trousers": ("trousers", "pants", "slacks"), "pants": ("pants", "trousers"),
    "palazzos": ("pants", "trousers", "palazzo"), "shorts": ("shorts",), "kurta": ("kurta", "kurti", "indian"),
    "kurti": ("kurta", "kurti", "indian"), "saree": ("saree", "sari"), "lehenga": ("lehenga", "indian"),
    "sneakers": ("sneaker", "shoe", "trainer"), "loafers": ("loafer", "shoe"), "heels": ("heel", "shoe", "pump"),
    "pumps": ("pump", "heel", "shoe"), "flats": ("flat", "shoe", "ballet"), "sandals": ("sandal", "slipper", "flip"),
    "boots": ("boot",), "mules": ("mule", "shoe", "slipper"), "juttis": ("jutti", "shoe", "footwear"),
    "kolhapuris": ("sandal", "chappal", "footwear"), "earrings": ("earring",), "necklace": ("necklace", "pendant", "chain"),
    "bag": ("bag", "purse", "handbag", "tote"), "clutch": ("clutch", "purse", "bag"), "belt": ("belt",),
    "scarf": ("scarf", "shawl", "stole"), "shawl": ("shawl", "scarf", "stole"), "watch": ("watch",),
    "sunglasses": ("sunglasses",), "hat": ("hat", "cap"), "bangles": ("bangle", "bracelet"), "tights": ("tights", "stocking"),
}


def _needs(q: str) -> tuple[str, ...]:
    words = q.lower().replace(",", " ").split()
    for w in reversed(words):  # the garment is usually the last word: "navy blue casual shirt"
        if w in GARMENT_WORDS:
            return GARMENT_WORDS[w]
    return ()


def _text(ph: dict) -> str:
    tags = " ".join(t.get("title", "") for t in ph.get("tags") or [] if isinstance(t, dict))
    return f"{ph.get('alt_description') or ''} {ph.get('description') or ''} {tags}".lower()


def _pick_unsplash(data: dict, q: str = "") -> dict | None:
    """The first result whose description names the right garment, so earrings never show a crown."""
    needs = _needs(q)
    colours = [w for w in q.lower().split() if w not in GARMENT_WORDS][:2]
    results = [ph for ph in data.get("results") or [] if not needs or any(n in _text(ph) for n in needs)]
    results.sort(key=lambda ph: -sum(c in _text(ph) for c in colours))  # stable: keeps Unsplash's order otherwise
    for ph in results:
        urls, user = ph.get("urls") or {}, ph.get("user") or {}
        if urls.get("small") or urls.get("regular"):
            return {
                "src": urls.get("small") or urls.get("regular"),
                "alt": ph.get("alt_description") or "",
                "photographer": user.get("name") or "",
                "photographer_url": _utm((user.get("links") or {}).get("html") or ""),
                "url": _utm((ph.get("links") or {}).get("html") or ""),
                "source": "Unsplash",
                "source_url": f"https://unsplash.com/?{UTM}",
            }
    return None


def _pick_pexels(data: dict, q: str = "") -> dict | None:
    for ph in data.get("photos") or []:
        src = ph.get("src") or {}
        if src.get("portrait") or src.get("large"):
            return {
                "src": src.get("portrait") or src.get("large"),
                "alt": ph.get("alt") or "",
                "photographer": ph.get("photographer") or "",
                "photographer_url": ph.get("photographer_url") or "",
                "url": ph.get("url") or "",
                "source": "Pexels",
                "source_url": "https://www.pexels.com",
            }
    return None


async def _search(client: httpx.AsyncClient, provider: str, key: str, q: str, color: str | None) -> dict | None:
    ck = (provider, q.lower(), color or "")
    hit = _cache.get(ck)
    if hit and time.time() - hit[0] < TTL:
        return hit[1]
    if provider == "unsplash":
        # The colour is already in the query; Unsplash's colour filter only knows a few names.
        attempts = [({"query": q, "orientation": "portrait", "per_page": "30", "content_filter": "high"}, {"Authorization": f"Client-ID {key}", "Accept-Version": "v1"})]
        url, pick = UNSPLASH, _pick_unsplash
    else:
        base = {"query": q, "orientation": "portrait", "per_page": "5", "locale": "en-US"}
        attempts = [({**base, "color": c} if c else base, {"Authorization": key}) for c in ([color, None] if color else [None])]
        url, pick = PEXELS, _pick_pexels
    photo = None
    for params, headers in attempts:
        try:
            r = await client.get(url, params=params, headers=headers)
        except httpx.HTTPError:
            return None
        if r.status_code != 200:
            _last_error["status"] = r.status_code
            return None  # rate limit or bad key: show no photo rather than a wrong one, and retry later
        photo = pick(r.json(), q)
        if photo:
            break
    _cache[ck] = (time.time(), photo)
    return photo


def _provider(settings: Settings) -> tuple[str, str] | None:
    if settings.unsplash_access_key:
        return "unsplash", settings.unsplash_access_key
    if settings.pexels_api_key:
        return "pexels", settings.pexels_api_key
    return None


@router.post("/photos")
async def photos(body: PhotosIn, settings: Settings = Depends(get_settings)) -> dict:
    prov = _provider(settings)
    if not prov:
        return {"configured": False, "photos": {}}
    async with httpx.AsyncClient(timeout=8) as client:
        found = await asyncio.gather(*(_search(client, prov[0], prov[1], i.query, i.color) for i in body.items))
    return {"configured": True, "photos": {i.key: f for i, f in zip(body.items, found)}, "last_error": _last_error["status"]}
