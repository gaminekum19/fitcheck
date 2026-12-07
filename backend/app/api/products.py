"""GET /api/products: the public FitCheck Picks catalogue (real Meesho affiliate products)."""
from typing import Literal

from fastapi import APIRouter, Query

from app.catalogue.store import CATEGORIES, load_products

router = APIRouter(prefix="/api", tags=["products"])


@router.get("/products")
def list_products(
    category: str | None = Query(default=None, max_length=20),
    gender: Literal["women", "men"] | None = None,
    sort: Literal["price_asc", "price_desc"] = "price_asc",
) -> list[dict]:
    items = [p for p in load_products()
             if (not category or category not in CATEGORIES or p.category == category)
             and (not gender or p.gender in {gender, "unisex"})]
    items.sort(key=lambda p: (p.price_inr is None, p.price_inr or 0), reverse=False)
    if sort == "price_desc":
        items.sort(key=lambda p: p.price_inr or 0, reverse=True)
    return [{"id": p.id, "name": p.name, "link": p.link, "image_url": p.image_url, "price_inr": p.price_inr,
             "category": p.category, "colour": p.colour, "gender": p.gender, "platform": "Meesho"} for p in items]
