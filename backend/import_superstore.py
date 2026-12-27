"""Turn a Superstore price workbook into superstore-prices.json.

    python3 backend/import_superstore.py prices.xlsx [more.xlsx]

Each sheet named after a city below replaces that city's prices. Other cities already in the
JSON file stay. This only reads workbooks. It does not contact the store. Needs openpyxl.
"""
import json, re, sys
from datetime import datetime
from pathlib import Path
from openpyxl import load_workbook

CITIES = {"Calgary": "AB", "Edmonton": "AB", "Vancouver": "BC"}
HISTORY = Path(__file__).resolve().parent.parent / "price-history.json"
OUT = Path(__file__).resolve().parent.parent / "superstore-prices.json"
PHOTOS = "https://digital.loblaws.ca/PCX/"


def cents(value):
    try:
        amount = round(float(re.sub(r"[^\d.]", "", str(value))) * 100)
    except ValueError:
        return None
    return amount if 0 < amount <= 1_000_000 else None


def per_pound(text):
    # The store lists $999.99/kg when it has no real price.
    if "$999.99/1kg" in (text or ""):
        return None
    found = re.search(r"\$([\d.]+)/1lb", text or "")
    if found:
        return cents(found[1])
    found = re.search(r"\$([\d.]+)/(1kg|100g)", text or "")
    return found and round(cents(found[1]) * (0.45359237 if found[2] == "1kg" else 4.5359237))


def true_size(size, price, unit_price):
    """Drop a pack count that the store's own unit price rules out, such as 455x455 ml."""
    pack = re.fullmatch(r"(\d+)x([\d.]+) (kg|g|ml|l|ea)", size)
    unit = re.match(r"\$([\d.]+)/([\d.]+)(kg|g|ml|l|ea)\b", unit_price or "")
    if not pack or not unit or not float(unit[1]):
        return size
    scale = {"kg": 1000, "l": 1000}
    sold = price / 100 / float(unit[1]) * float(unit[2]) * scale.get(unit[3], 1)
    one = float(pack[2]) * scale.get(pack[3], 1)
    # Small units, such as 12x355 ml, are real packs with a wrong unit price.
    if pack[3] != "ea" and one < 400:
        return size
    if abs(sold / (one * int(pack[1])) - 1) > 0.3 and abs(sold / one - 1) < 0.1:
        print(f"  size {size} read as {pack[2]} {pack[3]}")
        return f"{pack[2]} {pack[3]}"
    return size


def full_name(brand, name):
    """Put the brand in front, unless the name already says it."""
    plain = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower())
    if not brand or plain(brand) in plain(name):
        return name
    # "PC Blue Menu" + "Blue Menu Alfredo" should not repeat "Blue Menu".
    words = brand.split()
    for i in range(1, len(words)):
        if plain(name).startswith(plain(" ".join(words[i:]))):
            return " ".join(words[:i]) + " " + name
    return f"{brand} {name}"


def clean_deal(text):
    text = text or ""
    if m := re.match(r"(\d+) FOR (\$[\d.]+)", text):
        return f"{m[1]} for {m[2]}"
    if m := re.match(r"Limit (\d+), after limit (\$[\d.]+)", text):
        return f"limit {m[1]}, then {m[2]}"
    if m := re.match(r"(\$[\d.]+) MIN (\d+)", text):
        return f"{m[1]} each if you buy {m[2]}"
    return ""


def read_date(book):
    for line in book["README"].iter_rows(values_only=True):
        if m := re.search(r"([A-Z][a-z]{2}) (?:\d+\s*-\s*)?(\d+), (\d{4})", str(line[0] or "")):
            return datetime.strptime(" ".join(m.groups()), "%b %d %Y").strftime("%Y-%m-%dT12:00:00Z")
    raise SystemExit("No collection date found on the README sheet")


def read_city(sheet, city, at):
    lines = sheet.iter_rows(values_only=True)
    names = next(lines)
    kinds, rows, skipped = [], [], 0
    for line in lines:
        x = dict(zip(names, line))
        name, sku, price = str(x["Name"] or "").strip(), x["Product ID"], cents(x["Price (CAD)"])
        size = true_size((x["Package size"] or "").strip(), price or 0, x["Unit price"])
        size = re.sub(r"(\d)\.0(?=\D)", r"\1", size).replace(" ea", " each")
        size = re.sub(r" (m?)l$", r" \1L", size)
        weighed = not size
        if weighed:
            price = per_pound(x["Unit price"]) or None
        if not name or not sku or not price:
            skipped += 1
            continue
        name = full_name((x["Brand"] or "").strip(), name)
        was = None if weighed else cents(x["Was price"]) if x["Was price"] else None
        kind = x["Categories"].split("; ")[0]
        if kind not in kinds:
            kinds.append(kind)
        photo = x["Photo URL"] or ""
        photo = photo[len(PHOTOS):] if photo.startswith(PHOTOS) else ""
        photo = photo.replace(sku, "*", 1)
        out = "out" if x["Inventory"] == "Out of Stock" else ""
        rows.append([name[:200], sku, price, was if was and was > price else 0, size, kinds.index(kind),
                     photo, clean_deal(x["Deal"]) or (x["Display price"] + " each" if weighed and "about" in x["Display price"] else ""), out])
    for row in rows:
        while row[-1] in ("", 0) and len(row) > 6:
            row.pop()
    rows.sort(key=lambda r: (r[0].lower(), r[1]))
    print(f"{city}: {len(rows)} products, {skipped} skipped, collected {at[:10]}")
    return {"city": city, "province": CITIES[city], "at": at, "kinds": kinds, "rows": rows}


def record_history(old, new, name="Real Canadian Superstore", area=""):
    """Note prices that moved since the last file. Same rules as backend/history.mjs."""
    history = json.loads(HISTORY.read_text())
    source = history["sources"].setdefault(f"{name}|{area or new['city'] + ', ' + new['province']}", {"days": [], "changed": {}})
    day, before = new["at"][:10], {r[1]: r[2] for r in old["rows"]} if old else {}
    if source["days"] and day < source["days"][-1]:
        raise SystemExit(f"{new['city']} already has newer prices from {source['days'][-1]}")
    if day not in source["days"]:
        source["days"].append(day)
    for row in new["rows"]:
        sku, price, points = row[1], row[2], source["changed"].get(row[1])
        last = points[-1][1] if points else before.get(sku)
        if last == price or (last is None and not old):
            continue
        points = points or ([[source["days"][0], last]] if last is not None else [])
        if points and points[-1][0] == day:
            points[-1][1] = price
        else:
            points.append([day, price])
        source["changed"][sku] = points
    pack = lambda x: json.dumps(x, separators=(",", ":"))
    HISTORY.write_text('{"history":1,"sources":{\n' + ",\n".join(
        json.dumps(k) + ':{"days":' + pack(s["days"]) + ',"changed":{\n' + ",\n".join(json.dumps(i) + ":" + pack(p) for i, p in s["changed"].items()) + "}}"
        for k, s in history["sources"].items()) + "\n}}\n")


def main(paths):
    kept = {s["city"]: s for s in json.loads(OUT.read_text())["stores"]} if OUT.exists() else {}
    for path in paths:
        book = load_workbook(path, read_only=True)
        for city in CITIES:
            if city in book.sheetnames:
                store = read_city(book[city], city, read_date(book))
                if len(store["rows"]) < 2000:
                    raise SystemExit(f"{city} looks incomplete: {len(store['rows'])} products")
                record_history(kept.get(city), store)
                kept[city] = store
    parts = []
    for store in kept.values():
        rows = ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in store.pop("rows"))
        parts.append(json.dumps(store, ensure_ascii=False)[:-1] + ',"rows":[\n' + rows + "\n]}")
    OUT.write_text('{"superstore":1,"stores":[\n' + ",\n".join(parts) + "\n]}\n")


if __name__ == "__main__":
    main(sys.argv[1:])
