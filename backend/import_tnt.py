"""Turn a T&T Supermarket price workbook into tnt-prices.json.

    python3 backend/import_tnt.py prices.xlsx

T&T's site has one online price list, so the workbook's city sheets must agree and become one list.
This only reads workbooks. It does not contact the store. Needs openpyxl and Node.
"""
import collections, json, re, subprocess, sys
from pathlib import Path
from openpyxl import load_workbook
from import_superstore import cents, record_history

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "tnt-prices.json"
PHOTOS = "https://www.tntsupermarket.com/media/catalog/product/cache/f8158826193ba5faa8b862a9bd1eb9e9/"
UNITS = {"g": "g", "kg": "kg", "ml": "mL", "l": "L", "lb": "lb", "lbs": "lb", "oz": "oz"}
ONE = r"~?\s*([\d,]*\.?\d+)\s*(kg|g|ml|l|lbs?|oz)\b"
TIMES = r"\s*[x×*]\s*"
COUNT = r"(\d+)\s*(?:pcs?|pieces?|s|packs?|ct)?"
# Which of place-products.mjs's shelves each T&T category matches. The first line that fits is used.
SHELVES = [
    (r"T&T Kitchen", "3095-prepared-foods"), (r"T&T Bakery", "baked-goods"),
    (r"Fruits & Vegetables > Frozen|Frozen Meals|Dim Sums|Dumplings|Frozen Desserts|Dairy & Frozen > Frozen", "frozen"),
    (r"Fruits & Vegetables|Tofu", "produce"), (r"Processed Meat", "3089-deli"), (r"Meat & Seafood|> Seafood", "meat-and-seafood"),
    (r"> Eggs|Dairy & Plant", "dairy"), (r"Beverage$|Brewed Drinks", "beverages"),
    (r"Snacks & Drinks|Snacks & Beverages", "snacks-and-candy"), (r"Instant (?:Noodles|Meals)", "3206-instant-food"),
    (r"Dry Noodles|Rice & Grains", "dry-goods-pasta"), (r"Sauces & Condiments", "3238-seasoning-sauces"), (r"Canned|Pickles", "canned-goods"),
    (r"> Oils", "oils-vinegars-spices"), (r"Honey & Spreads|Herbs & Dried|Pantry & Sauces", "3228-dry-goods"),
]
# Where a T&T category knows better than the name: sesame oil noodles are not oil, and honey tea is not honey.
# Each line is a category, words the name needs, the aisles or types that are already right, and where the rest go.
MOVES = [
    (r"T&T Kitchen", "", "Deli & prepared|Drinks|Bakery", "Deli & prepared|Party trays & ready meals"),
    ("", r"bean curd", "Deli & prepared|Frozen|Snacks & sweets|Pantry", "Deli & prepared|Plant-based & tofu"),
    (r"Beverage$", "sparkling|water", "Drinks", "Drinks|Water & sparkling"),
    (r"> Eggs", r"preserved|salted|cooked|boiled|century|duck|quail|marinated|braised", "", "Pantry|Other pantry"),
    (r"Noodles", r"noodle|ramen|vermicelli|udon|soba|pho\b|somen|laksa|pasta", "", "Pantry|Pasta, rice & noodles"),
    (r"> Chips", "", "Snacks & sweets", "Snacks & sweets|Chips, popcorn & pretzels"),
    (r"Frozen Desserts", "", "Frozen|Bakery", "Frozen|Ice cream & desserts"),
    (r"Fresh Fruits", "", "", "Produce|Fruit"),
    (r"Fruiting Vegetables", "", "", "Produce|Vegetables"),
    (r"Tofu", r"tofu|bean ?curd|natto|soy", "", "Deli & prepared|Plant-based & tofu"),
    (r"Beverage$|Brewed Drinks", r"\bteas?\b", "Drinks|Dairy & eggs", "Drinks|Tea & hot chocolate"),
    (r"Beverage$", "", "Drinks|Dairy & eggs", "Drinks|Other drinks"),
    (r"Brewed Drinks", "", "Drinks|Dairy & eggs|Pantry|Breakfast|Baking & spices", "Drinks|Other drinks"),
    (r"Processed Meat", r"sausage|ham\b|bacon", "", "Meat & seafood|Bacon, ham & sausage"),
    (r"Jelly|Instant Meals|Herbal", r"jelly", "", "Snacks & sweets|Other snacks"),
]
SKIN_CARE = re.compile(r"medicube|centellian|cosrx|mediheal|biodance|skin1004|\banua\b|benthene|sk-ii|diffuser|jm solution|facial|retinol|hydrating|handle plate", re.I)
# Typos on T&T's own labels. One "Chiken" would stop the search from correcting that spelling for everyone.
TYPOS = dict(x.split(">") for x in """assian>asian vegetarin>vegetarian almon>almond cocnt>coconut chickent>chicken orighinal>original fronzen>frozen dilicious>delicious
roastedd>roasted mago>mango truffl>truffle mushrom>mushroom prmium>premium jasmile>jasmine seasning>seasoning vanila>vanilla gloden>golden bufflo>buffalo instan>instant
crakcer>cracker tomoto>tomato mandarian>mandarin sytle>style japaness>japanese traditonal>traditional noodel>noodle sandwish>sandwich suprise>surprise bouillion>bouillon
philladelphia>philadelphia passsion>passion galic>garlic suace>sauce coffe>coffee beaf>beef strawbery>strawberry assortd>assorted shrmp>shrimp hearbal>herbal orignal>original
cocount>coconut peper>pepper organice>organic shushi>sushi chiken>chicken scallap>scallop shshi>sushi caremel>caramel unsweetented>unsweetened dumping>dumpling
dumpings>dumplings terriyaki>teriyaki seawed>seaweed prok>pork seasonin>seasoning sasame>sesame seasame>sesame""".split())
BY_WEIGHT = re.compile(r"Fruits & Vegetables|Meat & Seafood > (?!Processed)|> Seafood$|T&T Kitchen|Processed Seafood")


def shelf(category):
    # Seasonal pages mix food with face cream and rice cookers, so only names the rules know count there.
    return next((s for pattern, s in SHELVES if re.search(pattern, category)), "9-mixed")


def final_place(name, category, kind):
    if SKIN_CARE.search(name) or not kind:
        return None
    for where, words, fine, to in MOVES:
        if re.search(where, category) and re.search(words, name, re.I):
            return kind if fine and kind.split("|")[0] in fine.split("|") else to
    return kind


def tidy(value):
    return f"{float(value.replace(',', '')):.2f}".rstrip("0").rstrip(".")


def read_size(text):
    """'330mLx6' -> '6x330 mL', '4.5kg / 10lb' -> '4.5 kg', '12s' -> '12 ct'. Empty when there is none."""
    text = text.strip()
    if m := re.search(r"BC/AB:\s*([^;]+)", text):
        text = m[1]
    # Two products of different sizes in one pack have no single size.
    if re.search(r"\d\s*(?:g|ml)\w*\s*\+", text, re.I):
        return ""
    if m := re.search(COUNT + TIMES + ONE, text, re.I):
        return f"{m[1]}x{tidy(m[2])} {UNITS[m[3].lower()]}"
    if m := re.search(ONE[:-2] + r"\)?" + TIMES + COUNT, text, re.I):
        return f"{m[3]}x{tidy(m[1])} {UNITS[m[2].lower()]}"
    if m := re.search(ONE, text, re.I):
        return f"{tidy(m[1])} {UNITS[m[2].lower()]}"
    if m := re.search(r"(\d+)\s*pcs?" + TIMES + r"(\d+)\s*pack", text, re.I):
        return f"{int(m[1]) * int(m[2])} ct"
    m = re.search(r"\b(\d+)\s*(?:pcs?|pieces|s|bags|rolls|packs|skewers)\b", text, re.I)
    return f"{m[1]} ct" if m and int(m[1]) > 1 else ""


def read_product(name, category):
    """(name to show, sold): sold is 1 for a price per pound, 2 for one loose piece or bag, else 0."""
    name = re.sub(r"\s+", " ", name).strip()
    name = re.sub(r"[A-Za-z]+", lambda m: m[0] if not (w := TYPOS.get(m[0].lower())) else w.upper() if m[0].isupper() else w.capitalize() if m[0][0].isupper() else w, name)
    name = re.sub(r"^((?:Baby )?Napa)(?= \()", r"\1 Cabbage", name)
    if re.sub(r"\d\s*[a-zA-Z]+", "", name).isupper():
        name = re.sub(r"\b[A-Z][A-Z']+", lambda m: m[0] if m[0] in ("BBQ", "IQF", "RWA", "XO", "MSG", "UFC") else m[0].capitalize(), name)
    # "Fresh Banana (~3lbs)" for $0.88 is the price of a pound, next to what a usual bag weighs.
    weight = re.search(r"\s*\((?:~|below)?\s*(?:[\d.]+(?:\s*-\s*[\d.]+)?\s*)?lbs?(?:/ea| before cleaning)?\)\s*$", name, re.I)
    if weight and BY_WEIGHT.search(category):
        rest, exact = name[:weight.start()].strip(), re.search(r"([\d.]+)\s*lb", weight[0], re.I)
        # Bags and boxed frozen seafood have one price. Whole melons are sold by the piece.
        if re.search(r"\bbag(?:ged)?\b|^(?:omstead|top chef|ocean jewel)\b|8/12", rest, re.I) and exact and not re.search(r"headless 8/12", rest, re.I):
            return f"{rest}, {tidy(exact[1])} lb", 0
        if re.search(r"honeydew|watermelon", rest, re.I):
            return rest, 2
        return rest, 1
    if m := re.search(r"\s*\(([^()]*(?:\([^()]*\)[^()]*)?)\)(\s*[x×]\s*\d+)?(\s*packs?)?\s*$", name):
        size = read_size(m[1] + (")" + m[2].strip() if m[2] else ""))
        base = re.sub(r"\s*\(\d[^()]*\)$|[\s,]+\d+\s*(?:g|ml)$", "", name[:m.start()], flags=re.I)
        words = [w.strip() for w in re.split(r"[,/]", m[1]) if not re.search(r"\d", w)]
        if size and "Eggs" in category and (n := re.match(r"(\d+)x", size)):
            size = n[1] + " ct"
        if size:
            return base + (f" ({', '.join(words)})" if words else "") + ", " + size, 0
    elif m := re.search(r"[\s,-]+((?:\d+\s*[x×*]\s*)?~?[\d.]+\s*(?:kg|g|ml|l|lbs?|oz)(?:\s*[x×*]\s*\d+\s*(?:pcs?|packs?)?)?)\s*$", name, re.I):
        return f"{name[:m.start()]}, {read_size(m[1])}", 0
    return name, 2 if "Fruits & Vegetables" in category and "Frozen" not in category else 0


def main(path):
    book = load_workbook(path, read_only=True)
    sheets = {}
    for sheet in book:
        lines = sheet.iter_rows(values_only=True)
        names = next(lines)
        if "product_id" in names:
            sheets[sheet.title] = {x["product_id"]: x for x in (dict(zip(names, line)) for line in lines)}
    lists = list(sheets.values())
    if not lists or len(lists[0]) < 2000:
        raise SystemExit("This workbook looks incomplete")
    price = lambda s: {k: (x["name"], x["price"], x["was_price"]) for k, x in s.items()}
    if any(price(s) != price(lists[0]) for s in lists):
        raise SystemExit("The city sheets have different prices, so they cannot share one list")
    items, skipped = [], collections.Counter()
    for sku, x in lists[0].items():
        now, was = cents(x["price"]), cents(x["was_price"]) if x["was_price"] else None
        if not now or x["inventory"] != "IN_STOCK":
            skipped["no price or out of stock"] += 1
            continue
        category = re.sub(r"^.*?(?=Product Categories|Flyer Featured|New Arrivals|Events)", "", x["category"])
        name, sold = read_product(x["name"], category)
        photo = x["photo_url"] or ""
        items.append((name[0].upper() + name[1:200], str(sku), now, was if was and was > now else 0, sold, category, photo[len(PHOTOS):] if photo.startswith(PHOTOS) else ""))
    items.sort(key=lambda r: (r[0].lower(), r[1]))
    placed = json.loads(subprocess.run(["node", str(HERE / "place-products.mjs")], input=json.dumps([[r[0], shelf(r[5])] for r in items]), capture_output=True, text=True, check=True).stdout)
    kinds, rows = [], []
    for item, kind in zip(items, placed):
        kind = final_place(item[0], item[5], kind)
        if not kind:
            skipped["not groceries"] += 1
            continue
        if kind not in kinds:
            kinds.append(kind)
        rows.append([*item[:5], kinds.index(kind), item[6]])
    at = max(x["scraped_at"] for x in lists[0].values())[:10] + "T12:00:00Z"
    old = json.loads(OUT.read_text()) if OUT.exists() else None
    record_history(old, {"city": "Canada", "province": "", "at": at, "rows": rows}, "T&T Supermarket", "Canada")
    pack = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":"))
    OUT.write_text(pack({"tnt": 1, "at": at, "kinds": kinds})[:-1] + ',"rows":[\n' + ",\n".join(map(pack, rows)) + "\n]}\n")
    print(f"{len(rows)} products from {at[:10]}, {sum(r[4] == 1 for r in rows)} priced per lb, skipped {dict(skipped)}")


if __name__ == "__main__":
    main(sys.argv[1])
