"""Pick the most relevant affiliate products for each recommended outfit.

Scores every catalogue product against the user's real analysis (body shape,
undertone palette), saved preferences (loved colours, dislikes, coverage, budget)
and the outfit's own pieces, so different users see different products.
"""
from app.catalogue.store import Product, colour_family
from app.recommend.catalogue_rules import COLOUR_FAMILY, COVERAGE_EXCLUDES, DISLIKE_TAGS, SHAPE_RULES
from app.recommend.engine import Profile

SLOT_CATEGORY = {"shoes": "footwear", "accessory": "accessories"}


STYLE_WORDS = (
    "peplum", "wrap", "blazer", "shirt", "kurta", "kurti", "saree", "lehenga", "anarkali", "wide leg", "straight",
    "pencil", "a line", "maxi", "midi", "mini", "bodycon", "crop", "oversized", "cardigan", "sweater", "sweatshirt",
    "hoodie", "jacket", "bomber", "coat", "jeans", "denim", "trouser", "palazzo", "pleated", "flats", "heels",
    "sneakers", "boots", "loafers", "sandals", "earring", "bag", "necklace", "bangle", "bracelet", "belt", "co ord",
    "jumpsuit", "tunic", "shrug", "tank", "cami", "halter", "bell sleeve", "puff", "ruffle", "tie", "cargo", "skater",
    "slip", "satin", "silk", "velvet", "knit", "linen", "floral", "stripe", "checked", "printed", "embroidered",
)


def _norm(text: str) -> str:
    return " " + text.lower().replace("-", " ").replace("/", " ") + " "


def _style_words(text: str) -> set[str]:
    t = _norm(text)
    return {w for w in STYLE_WORDS if f" {w}" in t}


# Garment types. If a piece and a product both name one and none overlap, they are different
# garments (a jumpsuit is not a dress, boots are not kolhapuris), so the product is not shown.
GARMENTS = {
    "dress": "dress", "jumpsuit": "jumpsuit", "kurta": "kurta", "kurti": "kurta", "saree": "saree", "lehenga": "lehenga",
    "jeans": "jeans", "palazzo": "trousers", "trouser": "trousers", "pant": "trousers", "jogger": "trousers",
    "skirt": "skirt", "blazer": "blazer", "jacket": "jacket", "shacket": "jacket", "coat": "coat", "cardigan": "cardigan",
    "sweater": "sweater", "sweatshirt": "sweater", "hoodie": "sweater", "shirt": "shirt", "sneakers": "sneakers",
    "boots": "boots", "heels": "heels", "pumps": "heels", "flats": "flats", "sandals": "sandals", "loafers": "loafers",
    "kolhapuri": "sandals", "jutti": "juttis", "mules": "mules", "slides": "sandals", "earring": "earrings",
    "jhumka": "earrings", "necklace": "necklace", "bangle": "bangle", "bracelet": "bangle", "bag": "bag", "belt": "belt",
}


def _garments(text: str) -> set[str]:
    t = _norm(text)
    return {g for w, g in GARMENTS.items() if f" {w}" in t}


def _piece_categories(outfit: dict) -> dict[str, dict[str, set[str]]]:
    """category -> {"colours": families the look wants, "styles": garment words like peplum or blazer}."""
    want: dict[str, dict[str, set[str]]] = {}
    for p in outfit["pieces"]:
        cat = p.get("category") or SLOT_CATEGORY.get(p["slot"])
        if cat:
            w = want.setdefault(cat, {"colours": set(), "styles": set(), "garments": set()})
            w["colours"].update(colour_family(p.get("colour") or ""))
            w["styles"].update(_style_words(p.get("item") or ""))
            w["garments"].update(_garments(p.get("item") or ""))
    if outfit.get("occasion") == "traditional":
        # A lehenga skirt or choli is filed as skirts/tops in the formula but sold as ethnic wear.
        e = want.setdefault("ethnic", {"colours": set(), "styles": set(), "garments": set()})
        for k in ("tops", "skirts", "dresses"):
            if k in want:
                for f in ("colours", "styles", "garments"):
                    e[f] |= want[k][f]
    return want


def _score(prod: Product, outfit: dict, want: dict[str, set[str]], p: Profile) -> tuple[float, list[str]] | None:
    if prod.category not in want:
        return None
    banned = {DISLIKE_TAGS[d] for d in p.dislikes if d in DISLIKE_TAGS} | COVERAGE_EXCLUDES.get(p.coverage or "any", set())
    if prod.tags & banned:
        return None
    score, why = 5.0, []
    budget_note = None
    if prod.price_inr is not None:
        # Budget is a preference: products outside it rank lower and say so, instead of vanishing.
        if p.budget_max and prod.price_inr > p.budget_max:
            score -= 6
            budget_note = "Above your budget"
        elif p.budget_min and prod.price_inr < p.budget_min:
            score -= 2
            budget_note = "Below your usual budget"
        elif p.budget_min or p.budget_max:
            score += 1
            budget_note = "Within your budget"
    piece_colours = want[prod.category]["colours"]
    piece_styles = want[prod.category]["styles"]
    prod_styles = _style_words(prod.name + " " + " ".join(prod.tags))
    pg, wg = _garments(prod.name), want[prod.category]["garments"]
    if pg and wg and not pg & wg:
        return None  # a different garment from the one this look asks for
    loved = {c.capitalize() for c in p.colours}
    palette = {w.capitalize() for c in p.palette for w in colour_family(c.get("name", ""))}
    family = COLOUR_FAMILY.get(p.undertone, set())

    relevant = False
    same_style = piece_styles & prod_styles
    if same_style:
        score += 4
        relevant = True
        why.append(f"The {sorted(same_style)[0]} style this look calls for")
    if prod.colours & piece_colours:
        score += 3
        relevant = True
        why.append("Matches the colour of this look")
    if prod.colours & loved:
        score += 3
        relevant = True
        why.append(f"{sorted(prod.colours & loved)[0]} is a colour you love")
    if prod.colours & (palette | family):
        score += 2
        if p.undertone in {"warm", "cool", "neutral"}:
            why.append(f"Suits your {p.undertone} undertone")
    elif prod.colours and family and p.undertone in {"warm", "cool"}:
        score -= 1

    rules = SHAPE_RULES.get(p.body_shape)
    if rules:
        plus = [t for t in prod.tags if t in rules["plus"]]
        minus = prod.tags & set(rules["minus"])
        score += 2 * len(plus) - 3 * len(minus)
        if plus:
            shape = p.body_shape.replace('_', ' ')
            why.append(f"Flatters {'an' if shape[0] in 'aeiou' else 'a'} {shape} shape: {rules['plus'][sorted(plus)[0]]}")
    if prod.occasions and outfit["occasion"] not in prod.occasions:
        return None  # tagged for other occasions only
    if not relevant:
        return None  # right category but nothing ties it to this look: better no pick than a wrong one
    if prod.occasions:
        score += 2
    if not why:
        why.append("Completes this look")
    if budget_note:
        why.append(budget_note)
    return score, why


def _public(prod: Product, why: list[str]) -> dict:
    return {
        "id": prod.id, "name": prod.name, "link": prod.link, "image_url": prod.image_url,
        "price_inr": prod.price_inr, "category": prod.category, "colour": prod.colour,
        "affiliate": True, "why": why[:2] + [w for w in why[2:] if w.endswith("budget")],
    }


def attach_products(result: dict, p: Profile, catalogue: tuple[Product, ...], per_outfit: int = 4, gender: str | None = None) -> dict:
    """Adds `products` to every outfit.

    Products are shared out across all looks best-match first, so each product appears in
    at most one look and goes to the look it fits best. A look with no relevant product
    gets none rather than a filler.
    """
    pool = [x for x in catalogue if not gender or x.gender in {gender, "unisex"}]
    outfits = result["outfits"]
    cands = []
    for li, outfit in enumerate(outfits):
        want = _piece_categories(outfit)
        for prod in pool:
            s = _score(prod, outfit, want, p)
            if s is not None:
                cands.append((s[0], li, prod, s[1]))
    cands.sort(key=lambda t: (-t[0], t[2].price_inr or 0, t[2].id, t[1]))
    used: set[str] = set()
    picks: list[list[tuple[float, dict]]] = [[] for _ in outfits]
    cats: list[dict[str, int]] = [{} for _ in outfits]
    for score, li, prod, why in cands:
        if prod.id in used or len(picks[li]) >= per_outfit or cats[li].get(prod.category, 0) >= (1 if per_outfit <= 2 else 2):
            continue
        used.add(prod.id)
        picks[li].append((score, _public(prod, why)))
        cats[li][prod.category] = cats[li].get(prod.category, 0) + 1
    for outfit, mine in zip(outfits, picks):
        outfit["products"] = [x for _, x in mine]
    return result
