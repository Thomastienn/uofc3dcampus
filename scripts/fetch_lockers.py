"""The Students' Union's rental lockers: where the banks are, what they cost and when renting opens -> data/lockers.json.

Usage: python3 scripts/fetch_lockers.py   (then fetch_places.py, which makes each bank a place of data/places.json)

Reads the SU's lockers page and the Google map it embeds, as KML: a pin a bank, named by building and floor.
- rent: who, terms (each with the day renting opens, "08-01", and the price of a large and a small locker), how, notes and cleanOut as
  the page prints them; offer: its heading with a price cut, as printed, only while there is one.
- banks: name as printed; b, floorId: our building and floor, or null with `why`; lat, lon as given; x, z: the same in world metres. The
  pins of one building stand apart so that they can be read, so a pin is a rough spot. rows: count, size, tiers, for: only what the map says.
A page or map that is worded anew stops the script, so the last good file stays.
"""

import datetime
import html
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

from shapely.geometry import Point

sys.path.insert(0, str(Path(__file__).resolve().parent))

OUT = Path(__file__).resolve().parent.parent / "data" / "lockers.json"
PAGE = "https://su.ucalgary.ca/programs-services/student-programs/lockers/"
KML = "https://www.google.com/maps/d/kml?mid={}&forcekml=1"
MAP = "https://www.google.com/maps/d/viewer?mid={}"
LEAST = 12  # banks: 24 in 2026, and fewer than half is a map that changed
NEAR = 15  # metres a pin may be outside its building
NS = {"k": "http://www.opengis.net/kml/2.2"}
ROW = re.compile(r"(?P<count>\d[\d,]*) lockers?(?:, size: (?P<size>.+?)(?:, (?P<tiers>\d+)-tier)?| for (?P<for>.+))?", re.I)
CUT = re.compile(r"price|discount|% ?off|\bfree\b|\bsale\b|\bdeal\b", re.I)


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; python-urllib)"}), timeout=60) as r:
        return r.read().decode()


def flat(text):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", text))).replace(" .", ".").replace(" ,", ",").strip()


def need(pattern, text, what):
    m = re.search(pattern, text, re.I | re.M)
    if not m:
        raise SystemExit(f"the lockers page no longer says {what}: nothing written")
    return m


def rent(page):
    """What the lockers page says of renting one."""
    page = re.sub(r"(?s)<(script|style|select)\b.*?</\1>", " ", page)
    lines = [line for part in re.split(r"</?(?:p|li|h\d|div|ul|br)\b[^>]*>", page) if (line := flat(part))]
    text = "\n".join(lines)
    opens = need(r"rentals for spring start on (\w+ \d+) and fall rentals start on (\w+ \d+)", text, "when renting opens")
    days = {name: datetime.datetime.strptime(f"2000 {d.title()}", "%Y %B %d").strftime("%m-%d")
            for name, d in (("Spring/Summer", opens[1]), ("Fall/Winter", opens[2]))}
    terms = []
    for name, day in days.items():
        m = need(rf"^{name}\n.*\((\d)\) semesters?\n\$([\d.]+) – Large locker \$([\d.]+) – Small locker$", text, f"the price for {name}")
        terms.append({"name": name, "semesters": int(m[1]), "opens": day, "large": float(m[2]), "small": float(m[3])})
    notes = need(r"please note:\n((?:.+\n)+?)locker locations", text, "its notes")[1].strip().split("\n")
    need(r"cannot hold more than one locker at a time", text, "how many each may hold")
    offer = [h for m in re.findall(r"(?s)<h\d\b[^>]*>(.*?)</h\d>", page) if re.search("locker", h := flat(m), re.I) and CUT.search(h)]
    return {
        "who": need(r"locker program to all ([\w ]+)\.", text, "who may rent")[1],
        "each": 1,
        "about": int(need(r"approximately ([\d,]+) lockers", text, "how many there are")[1].replace(",", "")),
        **({"offer": offer[0]} if offer else {}),
        "terms": terms,
        "how": need(r"lockers for all sessions can be rented through my\.ucalgary\.ca.*student centre.*locker reservation.*", text, "how to rent")[0],
        "notes": [n.rstrip(";") for n in notes],
        "cleanOut": need(r"locker must be cleared.*?donated to charity\.", text, "when to clear one out")[0],
    }


def rows_of(lines):
    """The lines under a pin -> (rows, who the bank is kept for)."""
    rows, reserved = [], None
    for line in lines:
        if m := ROW.fullmatch(line):
            rows.append({"count": int(m["count"].replace(",", "")), **({"size": m["size"]} if m["size"] else {}),
                         **({"tiers": int(m["tiers"])} if m["tiers"] else {}), **({"for": m["for"].lower()} if m["for"] else {})})
        elif m := re.fullmatch(r"reserved for (.+)", line, re.I):
            reserved = m[1].lower()
        else:
            raise SystemExit(f"a line of the locker map we cannot read, {line!r}: nothing written")
    return rows, reserved


def building(printed, x, z, campus):
    """Our building of a pin's printed name: each printed word starts one of its name's, a block's letter is its own; the nearest such -> (id, why not)."""
    words = re.findall(r"[a-z]+", printed.lower())

    def named(name):
        have = re.findall(r"[a-z]+", name.lower())
        return all(any(h == w if len(w) == 1 else h.startswith(w) for h in have) for w in words)

    far = sorted((campus.shapes[b][0].distance(Point(x, z)), b) for b, e in campus.buildings.items() if b in campus.shapes and any(map(named, e["names"])))
    if not far:
        return None, "no building of ours has this name"
    return (far[0][1], None) if far[0][0] <= NEAR else (None, f"the pin is {far[0][0]:.0f} m from {far[0][1]}")


def level(printed):
    """"Basement", "Main floor", "6th Floor" -> the floor's name on our plans, or None."""
    if re.fullmatch(r"basement", printed, re.I):
        return "B1"
    if re.fullmatch(r"main floor", printed, re.I):
        return "1"
    m = re.fullmatch(r"(\d+)(?:st|nd|rd|th) floor", printed, re.I)
    return m and m[1]


def banks(kml, campus):
    """The map's pins, each on our plans or with why not."""
    from build_layout import to_world
    from fetch_places import floor_id, slug
    out = []
    for pin in ET.fromstring(kml).iterfind(".//k:Placemark", NS):
        name = flat(pin.findtext("k:name", "", NS))
        lon, lat, *_ = map(float, pin.findtext(".//k:coordinates", "", NS).strip().split(","))
        rows, reserved = rows_of([t for part in re.split(r"<br ?/?>|\n", pin.findtext("k:description", "", NS)) if (t := flat(part))])
        where, _, floor = name.rpartition(" - ")
        (x, z), = to_world([[lat, lon]])
        b, why = building(where, x, z, campus)
        fid = floor_id([f for f in campus.buildings[b]["floors"] if f["id"] in campus.layout[b]["floors"]], level(floor)) if b else None
        if b and not fid:
            why = f"{b} has no {floor} on our plans"
        called = f"{campus.buildings[b]['names'][0] if b else where.title()}, {floor.lower()}"
        out.append({"id": slug(f"lockers {called}", None), "name": name, "title": f"Lockers ({called})", "b": b, "floorId": fid, "lat": lat, "lon": lon,
                    "x": round(float(x), 1), "z": round(float(z), 1), "rows": rows, **({"reserved": reserved} if reserved else {}), **({"why": why} if why else {})})
    if len(out) < LEAST or len({b["id"] for b in out}) < len(out):
        raise SystemExit(f"{len(out)} pins, or two with one name, on the locker map: nothing written")
    return out


def note(bank):
    """A bank in a few words, for its row: "665 small", "210 for sculpture, 95 for portfolio"."""
    says = [" ".join(filter(None, [str(r["count"]), (r.get("size") or "").split(",")[0], r.get("for") and f"for {r['for']}"])) for r in bank["rows"]]
    return ", ".join([*says, *([f"for {bank['reserved']}"] if bank.get("reserved") else [])])


def places():
    """-> (the banks as places of data/places.json, their credit), for fetch_places.py. One in no building of ours is no place."""
    doc = json.loads(OUT.read_text())
    credit = next(c for c in doc["credits"] if c["what"] == "Locker banks")
    return [{"id": b["id"], "name": b["title"], "kind": "locker", "b": b["b"], "floorId": b["floorId"], "room": None, "x": b["x"], "z": b["z"],
             "precision": "point", "source": credit["what"], **({"note": note(b)} if b["rows"] else {})} for b in doc["banks"] if b["b"]], credit


def main():
    from fetch_places import Campus
    page = get(PAGE)
    mid = need(r"google\.com/maps/d/[^\"]*?mid=([\w-]+)", page, "where its map is")[1]
    today = datetime.date.today().isoformat()
    doc = {"formatVersion": 1, "read": today, "credits": [
        {"what": "Locker banks", "source": "Students' Union, UCalgary: locker map", "url": MAP.format(mid), "read": today},
        {"what": "Locker prices, dates and rules", "source": "Students' Union, UCalgary: Lockers", "url": PAGE, "read": today},
    ], "rent": rent(page), "banks": banks(get(KML.format(mid)), Campus())}
    OUT.write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    for b in doc["banks"]:
        if b.get("why"):
            print(f"not placed: {b['name']}: {b['why']}")
    print(f"{len(doc['banks'])} banks, {sum(r['count'] for b in doc['banks'] for r in b['rows'])} lockers; offer: {doc['rent'].get('offer', 'none')}")


if __name__ == "__main__":
    main()
