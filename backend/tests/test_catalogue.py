from app.catalogue.match import attach_products
from app.catalogue.store import colour_family, parse_rows
from app.recommend.engine import Profile, recommend

ROWS = [
    {"id": "k1", "name": "Maroon Anarkali Kurta Set", "link": "https://www.meesho.com/s/p/aaa", "image_url": "https://images.meesho.com/a.jpg", "price_inr": "₹799", "category": "kurta set", "colour": "wine", "tags": "a_line flare", "occasions": "traditional"},
    {"id": "k2", "name": "Navy Straight Kurti", "link": "https://www.meesho.com/s/p/bbb", "image_url": "", "price_inr": "450", "category": "ethnic", "colour": "navy", "tags": "straight_leg", "occasions": ""},
    {"id": "k3", "name": "Mustard Bodycon Kurti", "link": "https://www.meesho.com/s/p/ccc", "image_url": "", "price_inr": "2500", "category": "ethnic", "colour": "mustard", "tags": "bodycon", "occasions": "traditional"},
    {"id": "j1", "name": "Gold Juttis", "link": "https://www.meesho.com/s/p/ddd", "image_url": "", "price_inr": "", "category": "footwear", "colour": "gold", "tags": "", "occasions": "traditional"},
    {"id": "bad", "name": "Unsafe", "link": "javascript:alert(1)", "category": "tops", "colour": "red"},
    {"id": "bad2", "name": "Mystery", "link": "https://x.example/p", "category": "spaceship", "colour": "red"},
]


def test_parse_skips_unsafe_and_unknown():
    prods = parse_rows(ROWS)
    assert [p.id for p in prods] == ["k1", "k2", "k3", "j1"]
    assert prods[0].category == "ethnic" and prods[0].price_inr == 799 and "Maroon" in prods[0].colours
    assert prods[1].image_url is None and prods[3].price_inr is None


def test_colour_family_synonyms():
    assert colour_family("Navy blue") == {"Navy"}
    assert colour_family("off white") == {"Beige"}


def _run(profile: Profile):
    res = recommend("traditional", None, profile)
    return attach_products(res, profile, tuple(parse_rows(ROWS)))


def test_products_follow_the_users_analysis():
    warm_pear = Profile(body_shape="pear", undertone="warm", palette=[{"name": "Maroon", "hex": "#6d1a24"}], colours=["Maroon"])
    cool_apple = Profile(body_shape="apple", undertone="cool", palette=[{"name": "Navy", "hex": "#1c2541"}], colours=["Navy"])
    a = next(o["products"] for o in _run(warm_pear)["outfits"] if o["products"])
    b = next(o["products"] for o in _run(cool_apple)["outfits"] if o["products"])
    assert a and b
    assert a[0]["id"] == "k1"  # wine colour the user loves + A-line flatters pear
    assert b[0]["id"] == "k2"  # navy for a cool palette; bodycon is penalised for apple
    assert all(p["affiliate"] and p["link"].startswith("https://") for p in a + b)


def test_dislikes_and_budget_exclude_products():
    p = Profile(body_shape="hourglass", undertone="warm", dislikes=["Bodycon"], budget_max=1000)
    ids = {x["id"] for o in _run(p)["outfits"] for x in o["products"]}
    assert "k3" not in ids  # bodycon disliked


def test_budget_is_a_preference_not_a_wall():
    p = Profile(body_shape="pear", undertone="warm", budget_min=900, budget_max=1000)
    prods = [x for o in _run(p)["outfits"] for x in o["products"]]
    assert prods, "products outside the budget still show"
    assert any("budget" in w for x in prods for w in x["why"])


def test_empty_catalogue_is_harmless():
    p = Profile()
    res = attach_products(recommend("party", None, p), p, ())
    assert all(o["products"] == [] for o in res["outfits"])


def test_public_products_endpoint(monkeypatch):
    from fastapi.testclient import TestClient
    from app.main import create_app
    c = TestClient(create_app())
    allp = c.get("/api/products").json()
    assert len(allp) >= 70 and all(p["link"].startswith("https://www.meesho.com/") for p in allp)
    prices = [p["price_inr"] for p in allp if p["price_inr"] is not None]
    assert prices == sorted(prices)
    shoes = c.get("/api/products", params={"category": "footwear", "gender": "women"}).json()
    assert shoes and all(p["category"] == "footwear" and p["gender"] != "men" for p in shoes)


def test_a_product_never_repeats_across_looks_and_goes_to_its_best_look():
    from app.catalogue.store import load_products
    from app.recommend.engine import recommend
    cat = load_products()
    p = Profile(body_shape="pear", undertone="warm", budget_min=500, budget_max=1000)
    for occ in ["formal", "party", "casual", "date", "traditional", "winter", "summer", "travel"]:
        for seed in range(3):
            r = attach_products(recommend(occ, None, p, seed=seed), p, cat, gender="women")
            ids = [x["id"] for o in r["outfits"] for x in o["products"]]
            assert len(ids) == len(set(ids)), (occ, seed)
    r = attach_products(recommend("formal", None, p), p, cat, gender="women")
    peplum = [o for o in r["outfits"] if any(x["name"].startswith("Floral Printed Cotton Peplum") for x in o["products"])]
    assert len(peplum) == 1 and "peplum" in " ".join(pc["item"] for pc in peplum[0]["pieces"])


def test_different_garments_are_not_matched():
    from app.catalogue.store import parse_rows
    rows = [
        {"id": "j", "name": "Long Ladies Jumpsuit", "link": "https://x/j", "image_url": "", "price_inr": "500", "category": "dresses", "colour": "pink", "gender": "women", "tags": "", "occasions": ""},
        {"id": "e", "name": "Gold Stud Earrings", "link": "https://x/e", "image_url": "", "price_inr": "200", "category": "accessories", "colour": "gold", "gender": "women", "tags": "", "occasions": ""},
    ]
    outfit = {"name": "x", "occasion": "party", "why": [], "tip": "", "pieces": [
        {"slot": "dress", "item": "fit-and-flare midi dress", "colour": "pink", "category": "dresses"},
        {"slot": "accessory", "item": "delicate necklace", "colour": "gold", "category": None},
    ]}
    r = attach_products({"outfits": [outfit]}, Profile(), parse_rows(rows))
    assert r["outfits"][0]["products"] == []


def test_unrelated_products_are_left_out_rather_than_filling_a_look():
    from app.catalogue.store import parse_rows
    rows = [{"id": "t", "name": "Floral Printed Peplum Top", "link": "https://x/t", "image_url": "", "price_inr": "500", "category": "tops", "colour": "beige", "gender": "women", "tags": "", "occasions": ""}]
    outfit = {"name": "x", "occasion": "formal", "why": [], "tip": "", "pieces": [
        {"slot": "top", "item": "crisp button-down shirt", "colour": "navy", "category": "tops"}]}
    assert attach_products({"outfits": [outfit]}, Profile(), parse_rows(rows))["outfits"][0]["products"] == []


def test_each_pick_names_the_outfit_piece_it_stands_in_for():
    from app.catalogue.match import attach_products
    from app.catalogue.store import load_products
    from app.recommend.engine import Profile, recommend
    p = Profile(body_shape="pear", undertone="warm")
    r = attach_products(recommend("casual", None, p, seed=0), p, load_products(), per_outfit=2, gender="women")
    picks = [x for o in r["outfits"] for x in o["products"]]
    assert picks and all(1 <= len(o["products"]) <= 2 for o in r["outfits"])
    for o in r["outfits"]:
        idx = [x["piece_index"] for x in o["products"] if x["piece_index"] is not None]
        assert len(idx) == len(set(idx)) and all(0 <= i < len(o["pieces"]) for i in idx)


def test_palazzo_piece_filed_as_skirt_matches_catalogue_bottoms():
    from app.catalogue.match import _piece_categories
    want = _piece_categories({"occasion": "casual", "pieces": [{"slot": "bottom", "item": "wide-leg palazzos", "colour": "brown", "category": "skirts"}]})
    assert "bottoms" in want and want["bottoms"]["pieces"][0][0] == 0
