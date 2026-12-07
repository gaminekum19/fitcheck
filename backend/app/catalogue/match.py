"""Pick the most relevant affiliate products for each recommended outfit.

Scores every catalogue product against the user's real analysis (body shape,
undertone palette), saved preferences (loved colours, dislikes, coverage, budget)
and the outfit's own pieces, so different users see different products.
"""
from app.catalogue.store import Product, colour_family
from app.recommend.catalogue_rules import COLOUR_FAMILY, COVERAGE_EXCLUDES, DISLIKE_TAGS, SHAPE_RULES
from app.recommend.engine import Profile

SLOT_CATEGORY = {"shoes": "footwear", "accessory": "accessories"}


def _piece_categories(outfit: dict) -> dict[str, set[str]]:
    """category -> colour families the outfit wants for that category."""
    want: dict[str, set[str]] = {}
    for p in outfit["pieces"]:
        cat = p.get("category") or SLOT_CATEGORY.get(p["slot"])
        if cat:
            want.setdefault(cat, set()).update(colour_family(p.get("colour") or ""))
    if outfit.get("occasion") == "traditional":
        # A lehenga skirt or choli is filed as skirts/tops in the formula but sold as ethnic wear.
        want.setdefault("ethnic", set()).update(*want.values())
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
    piece_colours = want[prod.category]
    loved = {c.capitalize() for c in p.colours}
    palette = {w.capitalize() for c in p.palette for w in colour_family(c.get("name", ""))}
    family = COLOUR_FAMILY.get(p.undertone, set())

    if prod.colours & piece_colours:
        score += 3
        why.append("Matches the colour of this look")
    if prod.colours & loved:
        score += 3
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
    """Adds `products` to every outfit. A product appears at most once across the looks."""
    used: set[str] = set()
    pool = [x for x in catalogue if not gender or x.gender in {gender, "unisex"}]
    for outfit in result["outfits"]:
        want = _piece_categories(outfit)
        ranked = []
        for prod in pool:
            s = _score(prod, outfit, want, p)
            if s is not None:
                ranked.append((s[0] - (100 if prod.id in used else 0), prod, s[1]))
        ranked.sort(key=lambda t: (-t[0], t[1].price_inr or 0, t[1].id))
        picks, cats = [], {}
        for score, prod, why in ranked:
            if prod.id in {x["id"] for x in picks} or cats.get(prod.category, 0) >= 2:
                continue
            picks.append(_public(prod, why))
            cats[prod.category] = cats.get(prod.category, 0) + 1
            if len(picks) == per_outfit:
                break
        used.update(x["id"] for x in picks)
        outfit["products"] = picks
    return result
