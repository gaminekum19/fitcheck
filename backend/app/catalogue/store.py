"""Affiliate product catalogue, loaded from products.csv (no admin panel by design).

Columns: id, name, link, image_url, price_inr, category, colour, gender, tags, occasions
  category  one of CATEGORIES below
  colour    free text, e.g. "wine", "navy blue"; mapped to a colour family
  gender    women | men | unisex (blank = unisex)
  tags      optional, space-separated style tags (v_neck a_line wide_leg ...)
  occasions optional, space-separated (party casual formal winter summer traditional date travel)
Rows with a non-https link are skipped, so nothing unsafe can be shown.
"""
import csv
import logging
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path
from urllib.parse import urlparse

log = logging.getLogger(__name__)
CSV_PATH = Path(__file__).with_name("products.csv")

CATEGORIES = {"tops", "bottoms", "skirts", "dresses", "coords", "ethnic", "winterwear", "footwear", "accessories"}
CATEGORY_WORDS = {
    "kurti": "ethnic", "kurta": "ethnic", "saree": "ethnic", "sari": "ethnic", "lehenga": "ethnic", "anarkali": "ethnic",
    "salwar": "ethnic", "dupatta": "ethnic", "top": "tops", "shirt": "tops", "tshirt": "tops", "t-shirt": "tops", "blouse": "tops",
    "jeans": "bottoms", "trouser": "bottoms", "pant": "bottoms", "palazzo": "bottoms", "skirt": "skirts", "dress": "dresses",
    "gown": "dresses", "co-ord": "coords", "coord": "coords", "jacket": "winterwear", "blazer": "winterwear", "sweater": "winterwear",
    "cardigan": "winterwear", "shoe": "footwear", "sandal": "footwear", "heel": "footwear", "sneaker": "footwear", "jutti": "footwear",
    "bag": "accessories", "earring": "accessories", "jewellery": "accessories", "necklace": "accessories", "watch": "accessories",
}

# Free-text colour -> the app's colour names (same list as the preferences screen).
COLOUR_WORDS = {
    "Maroon": ["maroon", "wine", "burgundy", "oxblood"], "Red": ["red", "crimson", "scarlet", "cherry"],
    "Pink": ["pink", "rose", "blush", "magenta", "fuchsia", "peach"], "Orange": ["orange", "rust", "coral", "tangerine"],
    "Yellow": ["yellow", "mustard", "lemon"], "Gold": ["gold", "golden", "zari"], "Green": ["green", "emerald", "mint", "teal", "jade", "bottle"],
    "Olive": ["olive", "khaki"], "Blue": ["blue", "sky", "denim", "turquoise", "aqua", "cobalt"], "Navy": ["navy"],
    "Purple": ["purple", "lavender", "violet", "plum", "lilac", "mauve"], "Brown": ["brown", "chocolate", "coffee", "tan", "camel"],
    "Beige": ["beige", "cream", "nude", "off-white", "off white", "ivory", "sand"], "White": ["white"],
    "Grey": ["grey", "gray", "silver", "charcoal"], "Black": ["black"],
}


def colour_family(text: str) -> set[str]:
    t = text.lower()
    found = {name for name, words in COLOUR_WORDS.items() if any(w in t for w in words)}
    if "off" in t and "white" in t:
        found.discard("White")
    if "navy" in t:
        found.discard("Blue")
    return found


@dataclass(frozen=True)
class Product:
    id: str
    name: str
    link: str
    image_url: str | None
    price_inr: int | None
    category: str
    colour: str
    colours: frozenset[str]
    gender: str = "unisex"
    tags: frozenset[str] = field(default_factory=frozenset)
    occasions: frozenset[str] = field(default_factory=frozenset)


def _https(url: str) -> bool:
    u = urlparse(url.strip())
    return u.scheme == "https" and bool(u.netloc)


def _category(raw: str, name: str) -> str | None:
    c = raw.strip().lower()
    if c in CATEGORIES:
        return c
    for text in (c, name.lower()):
        for word, cat in CATEGORY_WORDS.items():
            if word in text:
                return cat
    return None


def parse_rows(rows: list[dict]) -> list[Product]:
    out: list[Product] = []
    for i, r in enumerate(rows, start=2):
        name = (r.get("name") or "").strip()
        link = (r.get("link") or "").strip()
        if not name or not _https(link):
            log.warning("products.csv line %s skipped: needs a name and an https link", i)
            continue
        cat = _category(r.get("category") or "", name)
        if not cat:
            log.warning("products.csv line %s skipped: unknown category %r", i, r.get("category"))
            continue
        img = (r.get("image_url") or "").strip()
        price_raw = (r.get("price_inr") or "").replace("₹", "").replace(",", "").strip()
        price = int(float(price_raw)) if price_raw.replace(".", "", 1).isdigit() else None
        colour = (r.get("colour") or "").strip()
        out.append(Product(
            id=(r.get("id") or str(i)).strip(), name=name, link=link,
            image_url=img if _https(img) else None, price_inr=price, category=cat, colour=colour,
            colours=frozenset(colour_family(colour + " " + name) if colour else colour_family(name)),
            gender=(r.get("gender") or "unisex").strip().lower() or "unisex",
            tags=frozenset((r.get("tags") or "").lower().split()),
            occasions=frozenset((r.get("occasions") or "").lower().split()),
        ))
    return out


@lru_cache
def load_products(path: str = str(CSV_PATH)) -> tuple[Product, ...]:
    p = Path(path)
    if not p.exists():
        return ()
    with p.open(newline="", encoding="utf-8-sig") as f:
        return tuple(parse_rows(list(csv.DictReader(f))))
