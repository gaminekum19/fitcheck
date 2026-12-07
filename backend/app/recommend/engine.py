"""Deterministic outfit recommendation engine (blueprint §5.3).

Combines body-shape category, undertone palette, chosen occasion and preferences
into outfit concepts with plain-language reasons. Works with no external API.
"""
from dataclasses import dataclass, field

from app.recommend.catalogue_rules import (
    COLOUR_FAMILY,
    COVERAGE_EXCLUDES,
    DISLIKE_TAGS,
    FORMULAS,
    NEUTRALS,
    OCCASION_WORDS,
    SHAPE_RULES,
)

FIXED_COLOUR_WORDS = ("dark ", "white ", "metallic", "denim", "shimmer", "sequin", "printed", "oxidised", "embellished")

OCCASION_LABEL = {
    "party": "a party", "casual": "a casual day", "formal": "the office", "winter": "winter", "summer": "summer",
    "traditional": "a traditional occasion", "date": "a date night", "travel": "travel",
}


@dataclass
class Profile:
    body_shape: str = "uncertain"
    undertone: str = "uncertain"
    palette: list[dict] = field(default_factory=list)
    colours: list[str] = field(default_factory=list)
    dislikes: list[str] = field(default_factory=list)
    coverage: str | None = None
    budget_min: int | None = None
    budget_max: int | None = None


def resolve_occasion(occasion: str, custom: str | None) -> tuple[str, str | None]:
    """Map a custom description onto the closest built-in occasion. Returns (occasion, note)."""
    if occasion != "custom":
        return occasion, None
    text = (custom or "").lower()
    for occ, words in OCCASION_WORDS.items():
        if any(w in text for w in words):
            return occ, f'We styled "{custom}" using our {occ} ideas.'
    return "casual", f'We didn\'t recognise "{custom}", so these are versatile smart-casual ideas. Try words like wedding, office or beach.'


def _excluded(tags: set[str], p: Profile) -> bool:
    banned = {DISLIKE_TAGS[d] for d in p.dislikes if d in DISLIKE_TAGS}
    banned |= COVERAGE_EXCLUDES.get(p.coverage or "any", set())
    return bool(tags & banned)


def _score(formula: dict, shape: str) -> tuple[float, list[str]]:
    rules = SHAPE_RULES.get(shape)
    if not rules:
        return 0.0, []
    tags = set(formula["tags"])
    reasons = [rules["plus"][t] for t in formula["tags"] if t in rules["plus"]]
    score = len(reasons) * 2 - 3 * len(tags & set(rules["minus"]))
    return score, reasons


def _colour_story(p: Profile, index: int) -> dict[str, str]:
    palette = [c["name"] for c in p.palette] or ["Black", "White", "Denim blue"]
    family = COLOUR_FAMILY.get(p.undertone, set())
    loved = sorted(p.colours, key=lambda c: c not in family)  # palette-friendly loved colours first
    main = loved[index % len(loved)] if loved else palette[index % len(palette)]
    accent = palette[(index * 3 + 1) % len(palette)]
    if accent.lower() == main.lower():
        accent = palette[(index * 3 + 2) % len(palette)]
    neutral = NEUTRALS.get(p.undertone, NEUTRALS["uncertain"])[index % 3]
    return {"main": main.lower(), "accent": accent.lower(), "neutral": neutral}


def recommend(occasion: str, custom: str | None, p: Profile, seed: int = 0, count: int = 3) -> dict:
    occ, note = resolve_occasion(occasion, custom)
    formulas = FORMULAS[occ]
    allowed = [f for f in formulas if not _excluded(set(f["tags"]), p)]
    notes = [note] if note else []
    if not allowed:
        allowed = formulas
        notes.append("Your filters ruled out every idea for this occasion, so we relaxed them. Adjust your dislikes or coverage if needed.")

    scored = []
    for i, f in enumerate(allowed):
        s, reasons = _score(f, p.body_shape)
        # Seed rotates ties and near-ties so "Refresh" shows other ideas.
        jitter = ((i + seed * 7) % len(allowed)) / (len(allowed) * 10)
        scored.append((s + jitter, f, reasons))
    scored.sort(key=lambda x: x[0], reverse=True)
    if seed:
        k = seed % len(scored)
        scored = scored[k:] + scored[:k]

    outfits = []
    for idx, (_, f, reasons) in enumerate(scored[:count]):
        colours = _colour_story(p, idx + seed)
        pieces = []
        for j, (slot, item, category) in enumerate(f["pieces"]):
            colour = colours["main"] if j == 0 else colours["neutral"] if slot in {"bottom", "shoes", "layer"} else colours["accent"]
            if any(w in item for w in FIXED_COLOUR_WORDS):
                colour = ""  # the item already names its colour or finish
            pieces.append({"slot": slot, "item": item, "colour": colour, "category": category})
        why = []
        if reasons:
            why.append(f"For your {p.body_shape.replace('_', ' ')} shape: {reasons[0]}.")
            if len(reasons) > 1:
                why.append(f"Also, {reasons[1]}.")
        elif p.body_shape == "uncertain":
            why.append("A versatile shape that works across body types (set your body shape for more tailored picks).")
        loved = colours["main"] in {c.lower() for c in p.colours}
        fits = colours["main"] in {c["name"].lower() for c in p.palette} or colours["main"].capitalize() in COLOUR_FAMILY.get(p.undertone, set())
        if p.undertone in {"warm", "cool", "neutral"}:
            if fits:
                why.append(f"{colours['main'].capitalize()} with {colours['accent']} suits your {p.undertone} palette.")
            else:
                why.append(f"{colours['accent'].capitalize()} from your {p.undertone} palette balances the {colours['main']}.")
        if loved:
            why.append(f"Uses {colours['main']}, one of the colours you love.")
        why.append(f"Made for {OCCASION_LABEL[occ]}.")
        outfits.append({"name": f["name"], "occasion": occ, "pieces": pieces, "why": why, "tip": f["tip"]})

    if p.budget_max or p.budget_min:
        if p.budget_min and p.budget_max:
            rng = f"between ₹{p.budget_min} and ₹{p.budget_max}"
        elif p.budget_max:
            rng = f"up to ₹{p.budget_max}"
        else:
            rng = f"from ₹{p.budget_min}"
        notes.append(f"FitCheck Picks within your budget ({rng}) are shown first.")
    return {"occasion": occ, "outfits": outfits, "notes": notes, "source": "rules"}
