"""University of Calgary car parks -> data/parking.json: where each lot is, who may park there, what it costs and how many stalls it has.

Usage: python3 scripts/fetch_parking.py
       python3 scripts/fetch_parking.py --offline   (only what the pages say now, data/page_facts.json, and the guesses: stalls, expect and expectRange)

Three sources, kept apart in each lot:
- attrs: the university's public Parking_Points map layer (data/map_layers.json, scripts/fetch_map_layers.py). Gives the name and the point.
- kinds: data/parking_manual.json, transcribed by hand from the university's Find Parking and Parking Rates pages, with the
  amounts the pages have now.
- osm: every OpenStreetMap amenity=parking element with the lot's name (Overpass, read on osmRead), all its tags, and its outline's area in m2.

A lot is every Parking_Points point on the main campus, plus every lot the pages list that OSM maps on the main campus (at: "osm").
stalls is OSM's capacity where every outline of the lot has one (basis "osm"). Else, for a surface lot, the outlines' area less the grass and
trees OSM maps inside them (a tree row as a TREE_ROW_M wide island), over M2_PER_STALL, rounded to 10, and never fewer than the cars seen there (basis "estimate": a guess, shown as one).
A parkade without a mapped capacity has none: its area says nothing of its floors.
seen: the cars counted on an aerial photo (data/parking_seen.json, scripts/count_parked.py), where every outline of the lot was counted.
photos: the same count on each of the City's photos (data/parking_seen_years/<year>.json and the 2026 one), as {year: cars}. The day each
was flown over campus where known, and what kind of day it shows (WHEN), sit in the document's "photos", marked where that is a guess.
expect: how full the lot likely is at midday on each kind of day, from all its photos (scripts/parking_expect.py: a guess, shown as one);
expectRange is where 80% of lots with such a guess were on past photos, for the kinds of day it held on; the document's "expectMiss" is how far off
the guesses were on average on the newest photo of each kind. The document's "terms" are the university's term and class dates, to tell the kind of day a date is.
"""

import json
import re
import sys
from datetime import date
from pathlib import Path

from shapely.geometry import LineString, Point, Polygon
from shapely.ops import polygonize, unary_union

sys.path.insert(0, str(Path(__file__).resolve().parent))
import page_facts  # noqa: E402
from build_layout import to_world  # noqa: E402  lat/lon -> world metres
from fetch_amenities import CAMPUS  # noqa: E402
from fetch_osm import overpass  # noqa: E402
from parking_expect import expect, miss, past, ranges, terms  # noqa: E402

DATA = Path(__file__).resolve().parent.parent / "data"
SEEN = DATA / "parking_seen.json"
YEARS = DATA / "parking_seen_years"
# Gross lot area a stall takes, with its share of the aisles. Checked 2026-12-10 against the 28 surface lots within 3 km that OSM
# maps with a capacity: 13 to 70 m2 a stall, median 30 (32 over the 13 lots of 20 stalls and up). So an estimate can be a third off.
# A median, a power law of area and one with the lot's width, each fitted on the other lots, guess no better at the sizes estimated
# here (tests/test_fetch_parking.py). Kerbside stalls with no aisle take 17 m2, but every such lot here has a mapped capacity.
M2_PER_STALL = 30
# OSM maps a lot's planted islands as natural=tree_row lines, no width; a guess at an island's width, in m
TREE_ROW_M = 4
# What each photo shows, by year: "term", "summer" (a weekday out of fall and winter term), "weekend", "holiday" or "closed" (COVID-19),
# why, and whether that is a guess (the City lists several flight days and no record says which was over campus)
WHEN = {
    "1995": ("summer", "flown 4-11 May or 12 July, out of term; greyscale, so the count may be low", True),
    "2006": ("weekend", "Sunday 24 September", False),
    "2007": ("weekend", "Saturday or Sunday 13-14 October", False),
    "2008": ("weekend", "flown Thursday 9 or Saturday 11 October; a fortieth of the cars of the fall class days, so the Saturday", True),
    "2010": ("term", "flown 23-28 September (Thursday to Tuesday); as many cars as a fall class day, so a weekday", True),
    "2011": ("term", "Tuesday 27 or Friday 30 September, fall term", False),
    "2012": ("weekend", "Sunday 23 September", False),
    "2013": ("term", "Thursday 12 September, fall term", False),
    "2014": ("term", "flown 2-4 October (Thursday to Saturday); as many cars as a fall class day, so the Thursday or Friday", True),
    "2015": ("summer", "Friday 22 May", False),
    "2016": ("weekend", "Sunday 1 May", False),
    "2017": ("summer", "Tuesday 30 May", False),
    "2018": ("summer", "Tuesday 15 May", False),
    "2019": ("summer", "Monday 27 May", False),
    "2020": ("closed", "Thursday 28 May, campus closed by COVID-19", False),
    "2021": ("closed", "Sunday 30 May, campus closed by COVID-19", False),
    "2022": ("summer", "flown 11, 12 or 15 July or 1 August (Heritage Day); as many cars as a weekday", True),
    "2023": ("summer", "flown 26 or 29 June, 14 August or 16 September (a Saturday); shadows far shorter than on the September 2026 photo, "
                       "so a June or August weekday", True),
    "2024": ("summer", "Thursday 29 August, before fall term", False),
    "2025": ("holiday", "flown 1 July (Canada Day), 8 July or 12 August; a seventh of the cars of the summer weekdays before, and event tents "
                        "on campus, so Canada Day", True),
    "2026": ("term", "Wednesday to Friday 16-18 September, fall term", False),
}
# OSM names that differ from the university's by more than "University of Calgary Lot 09" does
ALIASES = {"art parkade": "arts parkade", "macewan student centre parkade": "msc parkade"}
OSM_CREDIT = {"what": "Car park outlines, stall counts and tags", "source": "OpenStreetMap contributors (ODbL)", "url": "https://www.openstreetmap.org/copyright"}


def key(name):
    """A lot's name as both sources agree on it: "University of Calgary Lot 09" and "Lot 9" -> "lot 9"."""
    k = re.sub(r"^university of calgary ", "", " ".join((name or "").lower().split()))
    k = re.sub(r"^lot 0*(\d)", r"lot \1", k)
    return ALIASES.get(k, k)


def shape(element):
    """The ground inside an OSM way or multipolygon relation (outer rings less inner ones), world metres; empty for a node or an open way."""
    def line(geometry):
        return LineString(to_world([[p["lat"], p["lon"]] for p in geometry]))
    if element["type"] == "way":
        ring = line(element.get("geometry", [{"lat": 0, "lon": 0}] * 2))
        return Polygon(ring) if ring.is_ring else Polygon()
    if element["type"] != "relation":
        return Polygon()
    rings = {role: unary_union(list(polygonize([line(m["geometry"]) for m in element["members"] if m.get("role") == role and "geometry" in m])))
             for role in ("outer", "inner")}
    return rings["outer"].difference(rings["inner"])


def green(element):
    """The ground an OSM grass, tree or tree row element covers, world metres; a tree row is a TREE_ROW_M wide strip along its line."""
    if element["type"] == "way" and element["tags"].get("natural") == "tree_row":
        return LineString(to_world([[p["lat"], p["lon"]] for p in element["geometry"]])).buffer(TREE_ROW_M / 2, cap_style="flat")
    return shape(element).buffer(0)


def area(element):
    """m2 inside an OSM way or multipolygon relation; 0 for a node or an open way."""
    return shape(element).area


def centre(element):
    """[lat, lon] of an OSM element: a node's own, else the middle of its bounds."""
    if "lat" in element:
        return [element["lat"], element["lon"]]
    b = element["bounds"]
    return [(b["minlat"] + b["maxlat"]) / 2, (b["minlon"] + b["maxlon"]) / 2]


def stalls(osm, cars=0):
    """{"n", "accessible"?, "basis"} from a lot's OSM elements and the cars seen there, or None when nothing says."""
    if not osm:
        return None
    counts = [e["tags"].get("capacity", "") for e in osm]
    if all(c.isdigit() for c in counts):
        out = {"n": sum(map(int, counts)), "basis": "osm"}
        disabled = [e["tags"].get("capacity:disabled", "") for e in osm]
        if all(d.isdigit() for d in disabled):
            out["accessible"] = sum(map(int, disabled))
        return out
    total = sum(e["area"] - e.get("green", 0) for e in osm)
    if total > 0 and all(e["tags"].get("parking", "surface") in ("surface", "street_side") for e in osm):
        return {"n": max(10, round(total / M2_PER_STALL / 10) * 10, -(-cars // 10) * 10), "basis": "estimate"}
    return None


def kinds_of(name, manual):
    """The lot's kinds from the pages, each with its rate where one is listed: the lot's own rate before its kind's."""
    out = []
    for k in manual["kinds"]:
        if name not in k["lots"]:
            continue
        rates = [r for r in manual["rates"] if r["kind"] == k["id"]]
        rate = next((r for r in rates if name in r.get("lots", [])), None) or next((r for r in rates if "lots" not in r), None)
        out.append({"id": k["id"], "label": k["label"], "detail": k["detail"], "public": k["public"], "rate": rate and rate["text"]})
    return out


def told(manual, facts):
    """The hand-made file with the amounts its pages have now, and the day both pages were last confirmed."""
    url = manual["sources"]["rates"]

    def rate(r):
        amounts = iter([page_facts.now(facts, url, c) or c.text for c in map(page_facts.claim, r["printed"])])
        return {**r, "text": re.sub(r"\$[\d.]*\d", lambda _: next(amounts), r["text"])}

    pages = [page_facts.seen(facts, u, manual["checked"]) for u in manual["sources"].values()]
    changed = [p["changed"] for p in pages if "changed" in p]
    return {**manual, "ratesYear": page_facts.now(facts, url, page_facts.claim(manual["ratesYear"])) or manual["ratesYear"],
            "rates": [rate(r) for r in manual["rates"]], "checked": min(p["read"] for p in pages), **({"changed": min(changed)} if changed else {})}


def rates_credit(manual):
    return {"what": f"Car park kinds, payment and {manual['ratesYear']} rates", "source": "University of Calgary Parking Services", "url": manual["sources"]["find"],
            "read": manual["checked"], **({"changed": manual["changed"]} if "changed" in manual else {})}


def seen_of(osm, seen):
    """{"cars": n} counted in all of a lot's outlines, or None when one was not counted."""
    counts = [seen.get(e["id"]) for e in osm]
    if not counts or None in counts:
        return None
    return {"cars": sum(len(c["cars"]) for c in counts)}


def years_credits(years):
    """One credit for the yearly photos and one per source of their flight days, in place of one each a year."""
    if not years:
        return []
    span = f"{years[0]['photo']['taken'][0][:4]}-{years[-1]['photo']['taken'][0][:4]}"
    days = {c["source"]: c["url"] for d in years for c in d["credits"] if c["what"].startswith("Day")}
    return [{"what": f"Aerial photos of {span} the parked cars were also counted on", "source": "The City of Calgary",
             "url": "https://data.calgary.ca/"},
            *({"what": "Days the photos were flown over campus", "source": k, "url": v} for k, v in days.items())]


def photo_list(photos):
    """What each count file's photo shows: year, flight days, the day over campus where known, and WHEN's kind of day, why and guess."""
    out = []
    for d in photos:
        year = d["photo"]["taken"][0][:4]
        when, why, guess = WHEN[year]
        out.append({"year": year, "taken": d["photo"]["taken"], "day": d["photo"]["campus"], "when": when, "why": why, "guess": guess})
    return out


def build(points, manual, elements, grounds, greens=Polygon(), seen=None, photos=()):
    """points: Parking_Points features of data/map_layers.json; elements: OSM amenity=parking; grounds: the main campus (lon/lat);
    greens: OSM grass and trees (world metres); seen: data/parking_seen.json's counts by OSM id; photos: every count file, oldest first."""
    by_key = {}
    for e in elements:
        if e.get("tags", {}).get("name"):
            by_key.setdefault(key(e["tags"]["name"]), []).append(e)

    def lot(name, at, lat, lon, attrs):
        osm = [{"id": f"{e['type']}/{e['id']}", "tags": e["tags"], "area": round(shape(e).area), "green": round(shape(e).intersection(greens).area)}
               for e in by_key.get(key(name), [])]
        counted = seen_of(osm, seen or {})
        shots = {d["photo"]["taken"][0][:4]: c["cars"] for d in photos if (c := seen_of(osm, d["lots"]))}
        (x, z), = to_world([[lat, lon]])
        return {"name": name, "label": manual["names"].get(name), "at": at, "x": round(float(x), 1), "z": round(float(z), 1), "lat": lat, "lon": lon,
                "kinds": kinds_of(name, manual), "stalls": None, "seen": counted,
                "photos": shots, "expect": None,
                "attrs": attrs, "osm": osm}

    lots = [lot(f["attrs"]["NAME"], "ucalgary", f["lat"], f["lon"], f["attrs"]) for f in points
            if f["attrs"].get("NAME") and grounds.contains(Point(f["lon"], f["lat"]))]
    have = {key(l["name"]) for l in lots}
    for name in dict.fromkeys(n for k in manual["kinds"] for n in k["lots"]):  # the pages' lots with no point: where OSM has them
        found = [e for e in by_key.get(key(name), []) if grounds.contains(Point(*centre(e)[::-1]))]
        if key(name) not in have and found:
            lots.append(lot(name, "osm", *centre(max(found, key=area)), None))
    lots.sort(key=lambda l: [int(t) if t.isdigit() else t for t in re.split(r"(\d+)", l["name"])])
    guess(lots)
    return lots


def guess(lots):
    """Sets what is worked out from each lot's outlines and counts: stalls, expect and expectRange. Returns expect's miss()."""
    when = {y: w[0] for y, w in WHEN.items()}
    for l in lots:
        l["stalls"] = stalls(l["osm"], l["seen"]["cars"] if l["seen"] else 0)
        l["expect"] = expect(l["photos"], when, l["stalls"] and l["stalls"]["n"], max(l["photos"])) if l["photos"] else None
    asked = past({l["name"]: (l["stalls"]["n"], l["photos"]) for l in lots if l["stalls"] and l["photos"]}, when)
    for l in lots:
        l.pop("expectRange", None)
        if l["expect"] and (r := ranges(l["expect"], asked)):
            l["expectRange"] = r
    return miss(asked)


def held_terms():
    """The terms of the last run, for a checkout without the local copy terms() reads; they run to 2030."""
    return json.loads((DATA / "parking.json").read_text())["terms"]


def write(doc):
    (DATA / "parking.json").write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")


def pages_now():
    return told(json.loads((DATA / "parking_manual.json").read_text()), page_facts.load())


def offline():
    doc, manual = json.loads((DATA / "parking.json").read_text()), pages_now()
    for l in doc["lots"]:
        l["kinds"] = kinds_of(l["name"], manual)
    write({**doc, "checked": manual["checked"], "ratesYear": manual["ratesYear"], "expectMiss": guess(doc["lots"]),
           "credits": [rates_credit(manual) if "Parking Services" in c["source"] else c for c in doc["credits"]]})


def main():
    manual = pages_now()
    layers = json.loads((DATA / "map_layers.json").read_text())
    points = layers["layers"]["parkingPoints"]
    elements = overpass(f"[out:json][timeout:90];way({CAMPUS});out geom;map_to_area->.c;nwr[amenity=parking](area.c);out geom;"
                        "(way[landuse=grass](area.c);way[natural](area.c););out geom;")
    grounds = Polygon([(p["lon"], p["lat"]) for p in elements[0]["geometry"]])
    parks = [e for e in elements[1:] if e.get("tags", {}).get("amenity") == "parking"]
    greens = unary_union([green(e) for e in elements[1:] if e.get("tags", {}).get("amenity") != "parking"])
    seen_doc = json.loads(SEEN.read_text()) if SEEN.exists() else {"lots": {}, "credits": []}
    years = [json.loads(f.read_text()) for f in sorted(YEARS.glob("*.json"))]
    photos = years + ([seen_doc] if SEEN.exists() else [])
    lots = build(points["features"], manual, parks, grounds, greens, seen_doc["lots"], photos)
    credits = [c for c in layers["credits"] if c["url"] == points["source"]] + [
        rates_credit(manual), OSM_CREDIT, *seen_doc["credits"], *years_credits(years),
        {"what": "Term and class dates", "source": "University of Calgary academic calendar (Coursedog)", "url": "https://calendar.ucalgary.ca/"}]
    doc = {"formatVersion": 1, "checked": manual["checked"], "osmRead": date.today().isoformat(), "ratesYear": manual["ratesYear"], "sources": manual["sources"], "credits": credits,
           "publicAfter": manual["publicAfter"]["hour"], "payment": manual["payment"], "photos": photo_list(photos), "terms": terms() or held_terms(), "lots": lots, "expectMiss": guess(lots)}
    write(doc)
    for l in lots:
        s = l["stalls"]
        print(f"{l['name']:14} {l['at']:8} {','.join(k['id'] for k in l['kinds']) or '-':40} {f'{s['n']} ({s['basis']})' if s else '-':16} {len(l['osm'])} osm"
              f"{f'  {l['seen']['cars']} cars seen' if l['seen'] else ''}")
    listed = {n for k in manual["kinds"] for n in k["lots"]}
    print(f"{len(lots)} lots; listed on the pages but not found on the main campus: {sorted(listed - {l['name'] for l in lots})}")
    print(f"on the map but on no list of the pages: {[l['name'] for l in lots if not l['kinds']]}")


if __name__ == "__main__":
    offline() if "--offline" in sys.argv else main()
