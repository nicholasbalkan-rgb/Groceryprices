"""Turn Instacart price workbooks into instacart-calgary.json and instacart-vancouver.json.

    python3 backend/import_instacart.py part1.xlsx [part2.xlsx]

Each sheet is one store, named "Cal <store>" or "Van <store>". A city in the workbooks replaces
that city's file. This only reads workbooks. It does not contact Instacart. Needs openpyxl and Node.
"""
import collections, json, re, statistics, subprocess, sys
from pathlib import Path
from openpyxl import load_workbook
from import_superstore import cents, full_name, record_history

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
CITIES = {"Cal": ("Calgary", "AB"), "Van": ("Vancouver", "BC")}
# The same store has another name in the flyers.
STORES = {"Wholesale Club": "Wholesale Club and Club Entrepôt"}
# Clothes, jewellery and home goods.
NOT_FOOD = {"9929-other-goods", "9809-home-goods"}
FRESH = {"meat-and-seafood", "produce", "3089-deli", "3095-prepared-foods", "3253-prepared-foods", "9859-deli-dairy"}
PHOTOS = "https://d2lnr5mha7bycj.cloudfront.net/product-image/file/large_"
GRAMS = {"kg": 1000, "g": 1, "lb": 453.59237, "oz": 28.3495, "l": 1000, "ml": 1, "fl oz": 29.5735}
POUND = 453.59237
PACKS = (1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 16, 18, 20, 24, 28, 30, 32, 36, 40, 48)


def amount(text):
    """'355 ml' -> (355, 'ml'), as grams or millilitres."""
    m = re.fullmatch(r"(?:(\d+)\s*x\s*)?(\d+(?:\.\d+)?)\s*(kg|g|ml|l|lb|fl oz|oz)", (text or "").strip().lower())
    return (float(m[2]) * int(m[1] or 1) * GRAMS[m[3]], "ml" if m[3] in ("l", "ml", "fl oz") else "g") if m and float(m[2]) else None


def unit_rate(text):
    """'$0.02/g' -> (dollars per gram or mL, lowest, highest) after rounding to the cent."""
    m = re.fullmatch(r"(<\s*)?\$([\d.]+)\s*/\s*(\d*)\s*(kg|g|ml|l|lb|fl oz|oz)", (text or "").strip().lower())
    if not m:
        return None
    per, value = GRAMS[m[4]] * int(m[3] or 1), float(m[2])
    return value / per, 0 if m[1] else max(0, value - 0.0051) / per, (value if m[1] else value + 0.0051) / per


def pack_votes(rows):
    """Instacart lists a 24-pack as '355 ml'. The unit prices at every store tell how many are inside."""
    votes = collections.Counter()
    for x in rows:
        one, rate = amount(x["Size"]), unit_rate(x["Unit price"])
        if not one or not rate or not rate[0] or (rate[2] - rate[1]) / rate[0] > 0.08:
            continue
        for price in {x["Price (CAD)"], x["Full price"]} - {None}:
            count = price / rate[0] / one[0]
            # A rounded rate can fit 24 and 25, so take the pack size stores really sell.
            fits = [n for n in PACKS if price / rate[2] / one[0] * 0.995 <= n <= price / rate[1] / one[0] * 1.005]
            if fits or count > 0.9 and abs(count - round(count)) <= 0.04 * count:
                votes[min(fits, key=lambda n: abs(n - count)) if fits else round(count)] += 1
                break
    return votes


def pack_in_link(link, one):
    """'...-24-355ml', '...-6-x-222-ml', '...-6-ct' or '...-4260-ml' for 355 ml cans."""
    m = re.search(r"-(\d{1,2})-?(?:x-?)?(\d+(?:-\d+)?)-?(ml|g|l)(?:-|$)", link)
    if m and abs(float(m[2].replace("-", ".")) * GRAMS[m[3]] / one[0] - 1) < 0.03 and int(m[1]) > 1:
        return int(m[1])
    m = re.search(r"-(\d{1,2})-(?:ct|pack|pk|count)(?:-|$)", link)
    if m and int(m[1]) > 1:
        return int(m[1])
    m = re.search(r"-(\d{3,5})-?(?:ml|g)(?:-|$)", link)
    if m and 2 <= int(m[1]) / one[0] <= 48 and abs(int(m[1]) / one[0] % 1 - 0.5) > 0.47:
        return round(int(m[1]) / one[0])
    return None


def believed_pack(rows, one, linked):
    """A link's '4-ct' can mean four 113 g sticks in a 454 g box, so the rough unit prices must agree with it."""
    if not linked:
        return None
    agree = lambda n: sum(rate[1] * 0.95 <= x["Price (CAD)"] / one[0] / n <= rate[2] * 1.05 for x in rows if (rate := unit_rate(x["Unit price"])))
    pack, single = agree(linked), agree(1)
    can = rows[0]["Collection"] == "beverages" and one[1] == "ml" and one[0] <= 600
    return linked if pack > single or can and pack == single else None


def too_cheap(one, count, price, usual):
    """Many full-size packages for far less than that aisle's usual price is one package."""
    return bool(one and one[1] == "g" and one[0] >= 180 and (count or 1) > 2 and price / one[0] / count < usual * 0.4)


def size_name(value, unit):
    big = value >= 1000
    return f"{value / 1000 if big else value:.2f}".rstrip("0").rstrip(".") + {"g": " kg" if big else " g", "ml": " L" if big else " mL"}[unit]


def sold_as(x, count):
    """The size to show and, for food sold by weight, the price per pound. No size when it cannot be told."""
    price, size, rate = x["Price (CAD)"], (x["Size"] or "").strip().lower(), unit_rate(x["Unit price"])
    # "About $1.70 each" is the price of one piece. Instacart does not say what the piece weighs.
    if "about" in (x["Unit price"] or "").lower():
        return "", None
    if x["Collection"] in FRESH and size in ("per kg", "1 kg", "per lb", "1 lb", "per g"):
        fits = [w for w in (1000, POUND) if rate and rate[1] <= price / w <= rate[2]]
        return ("", price * POUND / fits[0]) if len(fits) == 1 else ("", None)
    one = amount(size)
    if one:
        # A single small drink never costs this much, so it is a case of unknown size.
        if x["Collection"] == "beverages" and one[1] == "ml" and one[0] <= 600 and price / one[0] / (count or 1) > 0.025:
            return "", None
        if count is None:
            # No clear unit price anywhere: keep the size only if the rough one agrees with it.
            if rate and not rate[1] * 0.95 <= price / one[0] <= rate[2] * 1.05:
                return "", None
            if not rate and one[1] == "ml" and one[0] <= 500 and price > 8 and x["Collection"] == "beverages":
                return "", None
        return (f"{count}x" if count and count > 1 else "") + size_name(*one), None
    m = re.fullmatch(r"(\d+) ct", size)
    return (f"{m[1]} ct", None) if m and int(m[1]) > 1 else ("", None)


def read_books(paths):
    cities = collections.defaultdict(list)
    at = None
    for path in paths:
        book = load_workbook(path, read_only=True)
        # The workbook has no collection date, so use the day it was made.
        at = max(at or "", book.properties.created.strftime("%Y-%m-%dT12:00:00Z"))
        for sheet in book:
            short, _, store = sheet.title.partition(" ")
            if short not in CITIES:
                continue
            lines = sheet.iter_rows(values_only=True)
            names = next(lines)
            for line in lines:
                x = dict(zip(names, line))
                x["store"] = STORES.get(store, store)
                x["id"] = str(x["Item ID"] or "").split("-")[-1]
                if x["id"].isdigit() and x["Name"] and (cents(x["Price (CAD)"]) or 0) >= 10 and x["Collection"] not in NOT_FOOD:
                    x["Price (CAD)"] = float(x["Price (CAD)"])
                    x["Full price"] = float(x["Full price"]) if x["Full price"] else None
                    x["link"] = str(x["Product URL"] or "").split("/")[-1]
                    cities[short].append(x)
    return cities, at


def plain(name):
    return " ".join(sorted(set(re.sub(r"[^a-z0-9% ]", "", name.lower().replace("-", " ")).split())))


def main(paths):
    cities, at = read_books(paths)
    listings = collections.defaultdict(list)
    for rows in cities.values():
        for x in rows:
            listings[x["id"]].append(x)
    packs = {}
    for key, rows in listings.items():
        votes, one = pack_votes(rows).most_common(), amount(rows[0]["Size"])
        linked = one and next((n for x in rows if (n := pack_in_link(x["link"], one))), None)
        if votes:
            tied = [n for n, v in votes if v == votes[0][1]]
            packs[key] = linked if linked in tied else min(tied)
        else:
            packs[key] = believed_pack(rows, one, linked)
    # Instacart sometimes multiplies a whole box by the pieces in it: "8 x 264 g" of oatmeal for $4.99.
    usual = collections.defaultdict(list)
    for key, rows in listings.items():
        one = amount(rows[0]["Size"])
        if one and one[1] == "g" and packs[key] in (None, 1):
            usual[rows[0]["Collection"]].append(rows[0]["Price (CAD)"] / one[0])
    usual = {k: statistics.median(v) for k, v in usual.items()}
    for key, rows in listings.items():
        if too_cheap(amount(rows[0]["Size"]), packs[key], min(x["Price (CAD)"] for x in rows), usual.get(rows[0]["Collection"], 0)):
            packs[key] = 1
    # Walmart's own site already gives these, without Instacart's markup.
    walmart = {plain(r[1]) for r in json.loads((ROOT / "shelf-prices.json").read_text())["rows"] if r[0] == "Walmart"}
    tnt = (ROOT / "tnt-prices.json").exists()
    superstore = {s["city"] for s in json.loads((ROOT / "superstore-prices.json").read_text())["stores"]}
    for short, rows in cities.items():
        city, province = CITIES[short]
        stores, products, photos, dropped, skipped = [], {}, {}, collections.Counter(), []
        for x in rows:
            own = None
            if x["store"] == "Real Canadian Superstore" and city in superstore:
                own = "Superstore has its own shelf prices here"
            if x["store"] == "T&T Supermarket" and tnt:
                own = "T&T has its own prices"
            size, pound = sold_as(x, packs[x["id"]])
            name = full_name((x["Brand"] or "").strip(), re.sub(r"\s+", " ", x["Name"]).strip())
            name = (name[0].upper() + name[1:])[:200]
            said = re.sub(r"\s", "", name.lower())
            if size and not said.endswith(re.sub(r"\s", "", size.lower())):
                name += f", {size}"
            if x["store"] == "Walmart" and plain(name) in walmart:
                own = "Walmart's own price is listed"
            price, was = cents(pound or x["Price (CAD)"]), None if pound else cents(x["Full price"]) if x["Full price"] else None
            sold = 1 if pound else 2 if "about" in (x["Unit price"] or "").lower() else 0
            if own:
                dropped[own] += 1
                skipped.append([x["store"], name, x["Collection"], price, sold])
                continue
            if x["store"] not in stores:
                stores.append(x["store"])
            p = products.setdefault((x["id"], name, sold), {"name": name, "id": x["id"], "sold": sold, "dept": x["Collection"], "prices": []})
            p["prices"] += [stores.index(x["store"]), [price, was] if was and was > price else price]
            if (x["Photo URL"] or "").startswith(PHOTOS):
                photos[x["id"]] = x["Photo URL"][len(PHOTOS):]
        table = sorted(products.values(), key=lambda p: (p["name"].lower(), p["id"]))
        # The page's own rules choose the aisle, so searches and filters agree.
        placed = json.loads(subprocess.run(["node", str(HERE / "place-products.mjs")], input=json.dumps([[p["name"], p["dept"]] for p in table]), capture_output=True, text=True, check=True).stdout)
        kinds, out = [], []
        for p, kind in zip(table, placed):
            if not kind:
                dropped["not groceries"] += len(p["prices"]) // 2
                continue
            if kind not in kinds:
                kinds.append(kind)
            out.append([p["name"], p["id"], kinds.index(kind), p["sold"], *p["prices"]])
        path = ROOT / f"instacart-{city.lower()}.json"
        before = collections.defaultdict(list)
        if path.exists():
            old = json.loads(path.read_text())
            for r in old["rows"]:
                for i, price in zip(r[4::2], r[5::2]):
                    before[old["stores"][i]].append([None, r[1], price[0] if isinstance(price, list) else price])
        now = collections.defaultdict(list)
        for r in out:
            for i, price in zip(r[4::2], r[5::2]):
                now[stores[i]].append([None, r[1], price[0] if isinstance(price, list) else price])
        for store, prices in now.items():
            record_history({"rows": before[store]} if before[store] else None, {"city": city, "province": province, "at": at, "rows": prices}, f"{store} (Instacart)")
        pack = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":"))
        # What Instacart asks where the store's own price is used, for the comparison on the home screen.
        also = json.loads(subprocess.run(["node", str(HERE / "compared-items.mjs")], input=json.dumps(skipped), capture_output=True, text=True, check=True).stdout)
        head = {"instacart": 1, "city": city, "province": province, "at": at, "stores": stores, "kinds": kinds, "also": also}
        path.write_text(pack(head)[:-1] + ',"rows":[\n' + ",\n".join(map(pack, out)) + "\n]}\n")
        kept = {r[1] for r in out}
        (ROOT / f"instacart-{city.lower()}-photos.json").write_text("{\n" + ",\n".join(f"{pack(k)}:{pack(v)}" for k, v in sorted(photos.items()) if k in kept) + "\n}\n")
        print(f"{city}: {len(out)} products, {sum(len(v) for v in now.values())} prices at {len(now)} stores, {dict(dropped)}")


if __name__ == "__main__":
    main(sys.argv[1:])
