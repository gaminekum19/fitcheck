"""Outfit formulas and styling rules for the deterministic recommendation engine.

Every outfit is a *concept* (garment types and colours), never a product. Real
products are matched separately from the catalogue (Module 6), so nothing here can
invent a listing, price or link.
"""

# Each formula: name, pieces (slot, item, catalogue category), feature tags, tip.
# Tags drive body-shape scoring and dislike/coverage filtering.
FORMULAS: dict[str, list[dict]] = {
    "party": [
        {"name": "Satin & Sharp", "pieces": [("top", "satin cowl-neck top", "tops"), ("bottom", "high-waist wide-leg trousers", "bottoms"), ("shoes", "block heels or embellished flats", None)], "tags": ["v_neck", "wide_leg", "high_waist", "flowy"], "tip": "Keep jewellery to one statement piece so the fabric does the talking."},
        {"name": "Co-ord Night", "pieces": [("set", "shimmer co-ord set (shirt + straight pants)", "coords"), ("shoes", "metallic sandals", None), ("accessory", "small clutch", None)], "tags": ["straight_leg", "monochrome", "layered"], "tip": "Wear the shirt half-tucked to show where your waist is."},
        {"name": "Fit-and-Flare Moment", "pieces": [("dress", "fit-and-flare midi dress", "dresses"), ("shoes", "strappy heels", None), ("accessory", "statement earrings", None)], "tags": ["defined_waist", "a_line", "flare", "heels"], "tip": "A midi length works from house parties to clubs."},
        {"name": "Statement Top Edit", "pieces": [("top", "embellished or puff-sleeve top", "tops"), ("bottom", "dark straight-fit jeans", "bottoms"), ("shoes", "pointed flats", None)], "tags": ["statement_top", "structured_shoulders", "dark_bottom", "straight_leg"], "tip": "Let the top be the only sparkly piece."},
        {"name": "Slip & Layer", "pieces": [("dress", "bias-cut slip dress", "dresses"), ("layer", "cropped blazer", "winterwear"), ("shoes", "heeled mules", None)], "tags": ["flowy", "layered", "sleeveless", "heels"], "tip": "The blazer makes it work for cooler venues too."},
        {"name": "Mini Sparkle", "pieces": [("dress", "sequin mini dress", "dresses"), ("shoes", "block heels", None)], "tags": ["short", "bold_print", "fitted", "bodycon"], "tip": "Balance a short hem with longer sleeves if you like more coverage."},
    ],
    "casual": [
        {"name": "Easy Weekend", "pieces": [("top", "relaxed cotton shirt", "tops"), ("bottom", "straight-fit jeans", "bottoms"), ("shoes", "white sneakers", None)], "tags": ["straight_leg", "layered"], "tip": "Roll the sleeves and do a front tuck for shape."},
        {"name": "Wrap & Go", "pieces": [("top", "wrap top", "tops"), ("bottom", "wide-leg palazzos", "skirts"), ("shoes", "flat sandals", None)], "tags": ["wrap", "v_neck", "defined_waist", "wide_leg", "flowy"], "tip": "Tie the wrap at your natural waist."},
        {"name": "Day Dress", "pieces": [("dress", "A-line shirt dress", "dresses"), ("accessory", "thin belt", None), ("shoes", "loafers or sneakers", None)], "tags": ["a_line", "belted", "defined_waist"], "tip": "Leave the belt off for a relaxed, straight look."},
        {"name": "Tee & Skirt", "pieces": [("top", "boat-neck tee", "tops"), ("bottom", "pleated midi skirt", "skirts"), ("shoes", "sneakers", None)], "tags": ["boat_neck", "a_line", "flowy", "high_waist"], "tip": "Tuck the tee in fully to keep proportions clean."},
        {"name": "Longline Comfort", "pieces": [("top", "longline tunic top", "tops"), ("bottom", "slim straight trousers", "bottoms"), ("shoes", "flats", None)], "tags": ["longline", "straight_leg", "v_neck"], "tip": "Side slits on the tunic keep it from feeling bulky."},
        {"name": "Crop & Highrise", "pieces": [("top", "fitted crop top", "tops"), ("bottom", "high-rise mom jeans", "bottoms"), ("shoes", "chunky sneakers", None)], "tags": ["crop", "high_waist", "fitted"], "tip": "A high rise means only a sliver of skin shows."},
    ],
    "formal": [
        {"name": "Sharp Classic", "pieces": [("top", "crisp button-down shirt", "tops"), ("bottom", "tailored straight trousers", "bottoms"), ("layer", "single-breasted blazer", "winterwear"), ("shoes", "pointed flats or low pumps", None)], "tags": ["structured_shoulders", "straight_leg", "layered"], "tip": "Match blazer and trouser colour for a longer line."},
        {"name": "Wide-Leg Power", "pieces": [("top", "V-neck silk blouse", "tops"), ("bottom", "high-waist wide-leg trousers", "bottoms"), ("shoes", "block heels", None)], "tags": ["v_neck", "wide_leg", "high_waist", "flowy"], "tip": "A full tuck with a slim belt looks polished."},
        {"name": "Sheath Day", "pieces": [("dress", "knee-length sheath dress", "dresses"), ("layer", "cropped cardigan", "winterwear"), ("shoes", "low pumps", None)], "tags": ["fitted", "defined_waist", "layered"], "tip": "Pick a structured fabric so it holds its shape all day."},
        {"name": "Peplum & Pencil", "pieces": [("top", "peplum blouse", "tops"), ("bottom", "A-line knee skirt", "skirts"), ("shoes", "slingback flats", None)], "tags": ["peplum", "defined_waist", "a_line"], "tip": "The peplum adds shape at the waist without a belt."},
        {"name": "Longline Suit", "pieces": [("layer", "longline blazer", "winterwear"), ("top", "shell top", "tops"), ("bottom", "straight-leg trousers", "bottoms"), ("shoes", "loafers", None)], "tags": ["longline", "straight_leg", "layered", "v_neck"], "tip": "Wear the blazer open for a long vertical line."},
    ],
    "winter": [
        {"name": "Cosy Layers", "pieces": [("top", "fine-knit turtleneck", "winterwear"), ("layer", "longline coat", "winterwear"), ("bottom", "straight jeans", "bottoms"), ("shoes", "ankle boots", None)], "tags": ["longline", "layered", "straight_leg"], "tip": "Keep the inner layers in one colour family."},
        {"name": "Belted Cardigan", "pieces": [("layer", "belted wrap cardigan", "winterwear"), ("top", "fitted thermal tee", "tops"), ("bottom", "wide-leg trousers", "bottoms"), ("shoes", "loafers", None)], "tags": ["wrap", "belted", "defined_waist", "wide_leg"], "tip": "Belting a knit stops layers from hiding your shape."},
        {"name": "Sweater Dress", "pieces": [("dress", "A-line sweater dress", "dresses"), ("accessory", "opaque tights", None), ("shoes", "knee boots", None)], "tags": ["a_line", "flowy"], "tip": "A V-neck version looks less bulky than a crew neck."},
        {"name": "Jacket & Skirt", "pieces": [("layer", "cropped puffer or denim jacket", "winterwear"), ("top", "ribbed sweater", "winterwear"), ("bottom", "pleated midi skirt", "skirts"), ("shoes", "boots", None)], "tags": ["structured_shoulders", "a_line", "high_waist", "layered"], "tip": "A cropped jacket keeps your waist visible over a midi skirt."},
        {"name": "Shawl Ethnic", "pieces": [("set", "woollen kurta set", "ethnic"), ("layer", "printed shawl", None), ("shoes", "juttis", None)], "tags": ["straight_leg", "longline", "layered"], "tip": "Drape the shawl over one shoulder to keep it light."},
    ],
    "summer": [
        {"name": "Linen Breeze", "pieces": [("top", "linen shirt", "tops"), ("bottom", "linen wide-leg trousers", "bottoms"), ("shoes", "flat sandals", None)], "tags": ["wide_leg", "flowy", "layered"], "tip": "Natural fabrics breathe best in Indian summers."},
        {"name": "Sundress", "pieces": [("dress", "cotton A-line sundress", "dresses"), ("accessory", "straw hat or sunglasses", None), ("shoes", "sandals", None)], "tags": ["a_line", "sleeveless", "flowy", "defined_waist"], "tip": "Pick light colours to stay cooler."},
        {"name": "Cotton Co-ord", "pieces": [("set", "cotton co-ord (top + shorts or pants)", "coords"), ("shoes", "slides", None)], "tags": ["monochrome", "straight_leg"], "tip": "Matching sets look put-together with zero effort."},
        {"name": "Kurti & Palazzo", "pieces": [("top", "short cotton kurti", "ethnic"), ("bottom", "flowy palazzos", "skirts"), ("shoes", "kolhapuris", None)], "tags": ["flowy", "wide_leg", "v_neck"], "tip": "A V-neck kurti keeps the look light and long."},
        {"name": "Tank & Skirt", "pieces": [("top", "ribbed tank top", "tops"), ("bottom", "tiered maxi skirt", "skirts"), ("shoes", "sandals", None)], "tags": ["sleeveless", "fitted", "flowy", "ruffles"], "tip": "A fitted top balances a full skirt."},
    ],
    "traditional": [
        {"name": "Anarkali Grace", "pieces": [("set", "flared Anarkali kurta set", "ethnic"), ("accessory", "jhumkas", None), ("shoes", "juttis", None)], "tags": ["a_line", "flare", "defined_waist", "flowy"], "tip": "The fitted bodice and flare work for most festivities."},
        {"name": "Straight Kurta Set", "pieces": [("set", "straight kurta with palazzo and dupatta", "ethnic"), ("shoes", "kolhapuris", None)], "tags": ["straight_leg", "longline", "wide_leg", "v_neck"], "tip": "Keep the dupatta to one side for a long line."},
        {"name": "Saree Drape", "pieces": [("saree", "lightweight georgette saree", "ethnic"), ("top", "structured blouse", "tops"), ("shoes", "block heels", None)], "tags": ["flowy", "structured_shoulders", "heels"], "tip": "Georgette and chiffon drape closer than cotton."},
        {"name": "Indo-Western Co-ord", "pieces": [("set", "ethnic co-ord (short kurta + flared pants)", "coords"), ("accessory", "oxidised jewellery", None), ("shoes", "juttis", None)], "tags": ["wide_leg", "monochrome", "layered"], "tip": "Great for mehendi and day functions."},
        {"name": "Lehenga Lite", "pieces": [("bottom", "flared lehenga skirt", "skirts"), ("top", "crop choli or longline top", "tops"), ("layer", "dupatta", None)], "tags": ["a_line", "flare", "crop", "defined_waist"], "tip": "Swap the crop choli for a longline top if you want more coverage."},
    ],
    "date": [
        {"name": "Wrap Dress Date", "pieces": [("dress", "wrap midi dress", "dresses"), ("shoes", "strappy sandals", None)], "tags": ["wrap", "v_neck", "defined_waist", "flowy"], "tip": "A midi wrap is relaxed but intentional."},
        {"name": "Smart Casual", "pieces": [("top", "silky camisole", "tops"), ("layer", "open blazer", "winterwear"), ("bottom", "dark straight jeans", "bottoms"), ("shoes", "pointed flats", None)], "tags": ["v_neck", "layered", "dark_bottom", "straight_leg", "sleeveless"], "tip": "The blazer dresses up jeans instantly."},
        {"name": "Skirt & Knit", "pieces": [("top", "fitted knit top", "tops"), ("bottom", "satin midi skirt", "skirts"), ("shoes", "block heels", None)], "tags": ["fitted", "a_line", "high_waist", "flowy"], "tip": "Satin catches evening light nicely."},
        {"name": "Co-ord Chic", "pieces": [("set", "linen-blend co-ord set", "coords"), ("accessory", "delicate necklace", None), ("shoes", "mules", None)], "tags": ["monochrome", "wide_leg"], "tip": "One colour head to toe looks elegant and lengthening."},
    ],
    "travel": [
        {"name": "Airport Ease", "pieces": [("top", "oversized tee", "tops"), ("bottom", "wide-leg joggers or trousers", "bottoms"), ("layer", "light shacket", "winterwear"), ("shoes", "sneakers", None)], "tags": ["wide_leg", "layered", "flowy"], "tip": "Layers handle cold flights and hot arrivals."},
        {"name": "Explorer", "pieces": [("top", "breathable shirt", "tops"), ("bottom", "straight cargo pants", "bottoms"), ("shoes", "walking shoes", None)], "tags": ["straight_leg", "layered"], "tip": "Pockets help on long sightseeing days."},
        {"name": "One-Dress Trip", "pieces": [("dress", "wrinkle-free A-line dress", "dresses"), ("layer", "denim jacket", "winterwear"), ("shoes", "sneakers", None)], "tags": ["a_line", "layered", "defined_waist"], "tip": "Works from sightseeing to dinner with a shoe swap."},
        {"name": "Comfy Co-ord", "pieces": [("set", "knit co-ord set", "coords"), ("shoes", "slip-ons", None)], "tags": ["monochrome", "straight_leg", "longline"], "tip": "Matching sets pack small and mix with other pieces."},
    ],
}

SHAPE_RULES: dict[str, dict] = {
    "pear": {
        "plus": {"boat_neck": "a boat neck widens the shoulder line to balance your hips", "structured_shoulders": "structured shoulders balance a fuller hip line", "statement_top": "a statement top draws the eye upward", "a_line": "an A-line skims past the hips", "wide_leg": "wide legs balance hips with a long, even line", "dark_bottom": "a darker bottom keeps attention on your upper half", "flare": "a flare from the waist skims over the hips"},
        "minus": ["bodycon"],
    },
    "inverted_triangle": {
        "plus": {"v_neck": "a V-neck softens and narrows the shoulder line", "wide_leg": "wide legs add volume below to balance your shoulders", "a_line": "an A-line adds shape at the hip", "flare": "flare below the waist balances broader shoulders", "flowy": "soft, flowing fabric keeps the top half light"},
        "minus": ["structured_shoulders", "boat_neck", "ruffles"],
    },
    "hourglass": {
        "plus": {"wrap": "a wrap follows your natural waist", "defined_waist": "it marks your waist, which follows your outline", "belted": "a belt highlights your waist", "fitted": "fitted shapes follow balanced proportions", "high_waist": "a high waist shows your waist line", "v_neck": "a V-neck balances the bust line"},
        "minus": [],
    },
    "rectangle": {
        "plus": {"belted": "a belt creates waist definition", "peplum": "a peplum adds shape at the waist", "wrap": "a wrap creates a waist", "ruffles": "ruffles add soft volume", "layered": "layers add depth and shape", "defined_waist": "it adds a defined waist", "flare": "a flare adds curve below the waist"},
        "minus": [],
    },
    "apple": {
        "plus": {"v_neck": "a V-neck draws the eye up and lengthens", "empire": "an empire line flows past the midsection", "longline": "longline pieces create a long vertical line", "flowy": "flowing fabric skims rather than clings", "a_line": "an A-line skims the midsection", "straight_leg": "straight legs balance the silhouette"},
        "minus": ["bodycon", "crop", "belted"],
    },
}

DISLIKE_TAGS = {
    "Sleeveless": "sleeveless", "Crop tops": "crop", "Bodycon": "bodycon", "Short hemlines": "short",
    "Bold prints": "bold_print", "Ruffles": "ruffles", "Heels-dependent looks": "heels", "Sheer fabrics": "sheer",
}
COVERAGE_EXCLUDES = {"any": set(), "moderate": {"crop", "short"}, "full": {"crop", "short", "sleeveless", "sheer"}}

NEUTRALS = {"warm": ["camel", "ivory", "chocolate brown"], "cool": ["navy", "soft grey", "crisp white"], "neutral": ["taupe", "charcoal", "soft white"], "uncertain": ["black", "white", "denim blue"]}

# How well each basic colour usually sits with an undertone (used only to order loved colours).
COLOUR_FAMILY = {
    "warm": {"Beige", "Brown", "Orange", "Yellow", "Olive", "Gold", "Red", "Maroon", "Green"},
    "cool": {"White", "Navy", "Blue", "Purple", "Pink", "Grey", "Black", "Maroon", "Green"},
    "neutral": {"Black", "White", "Beige", "Brown", "Red", "Maroon", "Pink", "Green", "Blue", "Navy", "Purple", "Grey"},
}

OCCASION_WORDS = {
    "traditional": ["wedding", "haldi", "mehendi", "mehndi", "sangeet", "diwali", "eid", "puja", "pooja", "festival", "navratri", "garba", "karwa", "reception", "ethnic"],
    "formal": ["office", "interview", "meeting", "work", "presentation", "conference", "formal"],
    "party": ["party", "club", "birthday", "night out", "farewell", "cocktail", "new year"],
    "date": ["date", "dinner", "anniversary", "romantic"],
    "travel": ["travel", "trip", "flight", "airport", "road trip", "vacation", "holiday"],
    "summer": ["beach", "brunch", "pool", "summer", "goa"],
    "winter": ["winter", "snow", "hill", "manali", "shimla", "cold"],
}
