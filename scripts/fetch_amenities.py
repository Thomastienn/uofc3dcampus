"""Washroom, water and microwave amenities -> data/amenities.json (viewer search and map icons).

Usage: python3 scripts/fetch_amenities.py

- allGender: the Students' Union guide below, matched to Space.label in data/<b>.json. Unmatched rooms are left out.
- water: bottle refill stations from the UCalgary sustainability map (Google My Maps KML) plus OSM drinking water,
  inside the main campus grounds (no source maps one on the other campuses), in world metres (build_layout.to_world). floorId is the ground floor of the building
  the point stands in (floorConfirmed false), or the OSM level:ref floor when that maps to exactly one floor.
- microwave: building-level only, from UCalgary News.
"""

import json
import math
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

from shapely.geometry import Point, Polygon, box

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_layout import to_world  # noqa: E402  lat/lon -> world metres, the frame of NavNodes and map places
from fetch_osm import overpass  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
GUIDE = "https://su.ucalgary.ca/wp-content/uploads/2025/11/2025-2026-Gender-Inclusive-Washroom-Guide.pdf"
KML = "https://www.google.com/maps/d/kml?mid=1cxNhNEq46FyvW5MqfsnaE8X8Vdq9nmI&forcekml=1"
NEWS = "https://news.ucalgary.ca/news/food-insecurity-and-campus-resources"
CAMPUS = 4814074  # OSM way: University of Calgary main campus grounds
DUP_M = 3.0  # water points closer than this are one station

# Rooms (main campus, then Foothills) from the SU 2025-2026 Gender-Inclusive Washroom Guide (per-page "Last Updated" October or
# November 2025), as printed, spaces dropped ("1244 W"). The guide calls both MacEwan Hall and Mathison Hall
# "MH" in its contents; the detail pages call Mathison Hall "MTH", which is our MTH.
ALL_GENDER = [
    ("AD", "219W"), ("BI", "175W"), ("CHC", "CHC122W"), ("CHC", "CHC124W"), ("CHE", "CHE202W"), ("CHE", "CHE203W"),
    ("EDC", "381W"), ("EDT", "EDT03W"), ("EEEL", "118W"),
    *[("HNSC", r) for r in "113W 211W 217W 311W 313W 317W 411W 413W 417W".split()],
    ("KNA", "KNA107W"), ("KNA", "KNA108W"), ("KNA", "KNA163W"), ("KNA", "KNA165W"), ("MH", "206W"),
    ("MSC", "188W"), ("MSC", "460W"), ("MSC", "461W"),
    *[("MTH", r) for r in "112W 121W 123W 212W 312W 412W".split()],
    ("MFH", "3301W"), ("MFH", "3302W"), ("MFH", "3303W"), ("OO", "42W"), ("OO", "43W"), ("OO", "223W"),
    ("PF", "1244W"), ("PF", "2250W"), ("PF", "3240W"), ("SA", "131W"), ("SA", "133W"), ("SB", "113W"),
    ("SH", "294W"), ("SH", "393W"), ("SS", "135W"),
    ("HMRB", "G11W"), ("HMRB", "G21W"), ("HSC", "1496W"), ("HSC", "1497W"), ("HSC", "G313W"),
]
MICROWAVE = [{"b": "MSC", "note": "Exact spot not listed"}, {"b": "ICT", "note": "Exact spot not listed"}]
CREDITS = [
    {"what": "All-gender washrooms", "source": "Students' Union, UCalgary: 2025-2026 Gender-Inclusive Washroom Guide",
     "url": GUIDE},
    {"what": "Bottle refill stations", "source": "University of Calgary Sustainability: Interactive Campus Map",
     "url": "https://www.google.com/maps/d/viewer?mid=1cxNhNEq46FyvW5MqfsnaE8X8Vdq9nmI"},
    {"what": "Drinking water", "source": "© OpenStreetMap contributors, ODbL", "url": "https://www.openstreetmap.org/copyright"},
    {"what": "Microwaves", "source": "UCalgary News: Food Insecurity and Campus Resources", "url": NEWS},
]
KML_NS = "{http://www.opengis.net/kml/2.2}"


def match_room(b, room, spaces):
    """(b, printed room) + [(floor id, Space)] of building b -> its Space.label, or None.
    Tries the label as printed, then without the building prefix; the label must name one space only."""
    for label in dict.fromkeys([room, re.sub(f"^{b}", "", room)]):
        hits = [s for _, s in spaces if s["label"] == label]
        if len(hits) == 1:
            return label
    return None


def refill_placemarks(kml):
    """KML text -> [(name, lat, lon)] of point placemarks named, or filed in a folder named, '...refill...'."""
    out = []
    for folder in ET.fromstring(kml).iter(KML_NS + "Folder"):
        in_refill = "refill" in (folder.findtext(KML_NS + "name") or "").lower()
        for p in folder.iter(KML_NS + "Placemark"):
            name = " ".join((p.findtext(KML_NS + "name") or "").split())  # also folds the \xa0 the map uses
            coords = p.findtext(f"{KML_NS}Point/{KML_NS}coordinates")
            if coords and (in_refill or "refill" in name.lower()):
                lon, lat = map(float, coords.split(",")[:2])
                out.append((name, lat, lon))
    return out


def ground_floor(floors):
    """campus.json floors of one building -> its ground floor id: G1 (order 0) if any, else 01 (order 1)."""
    by_order = {f["order"]: f["id"] for f in floors}
    return by_order.get(0, by_order.get(1))


def osm_water(e):
    """Overpass drinking-water node -> (name, lat, lon, level:ref or None)."""
    t = e["tags"]
    name = ("Bottle refill station" if t.get("bottle") == "yes" or "bottle_refill" in t.get("fountain", "")
            else "Water tap" if t.get("man_made") == "water_tap" and t.get("amenity") != "drinking_water" else "Water fountain")
    return name, e["lat"], e["lon"], t.get("level:ref")  # level is 0-based in OSM here, level:ref is the printed floor


def dedupe(points):
    """Water points (dicts with x, z, source, floorConfirmed) -> without later points within DUP_M of an earlier one,
    except a confirmed-floor OSM point replaces the earlier one it duplicates."""
    out = []
    for p in points:
        near = next((q for q in out if math.hypot(p["x"] - q["x"], p["z"] - q["z"]) < DUP_M), None)
        if near is None:
            out.append(p)
        elif p["source"] == "osm" and p["floorConfirmed"] and not near["floorConfirmed"]:
            out[out.index(near)] = p
    return out


def footprints(campus):
    """Building id -> (shapely shape in world metres, its floors). OSM rings (data/osm.json); the Craigie Hall blocks
    have no ring of their own there, so they use their data/layout.json box."""
    rings = json.loads((DATA / "osm.json").read_text())["buildings"]
    layout = json.loads((DATA / "layout.json").read_text())["buildings"]
    out = {}
    for b in campus:
        if b["id"] in rings:
            shape = Polygon(to_world(rings[b["id"]]["ring"]))
        elif layout.get(b["id"], {}).get("status") == "placed":
            (cx, cz), (w, h) = layout[b["id"]]["center"], layout[b["id"]]["size"]
            shape = box(cx - w / 2, cz - h / 2, cx + w / 2, cz + h / 2)
        else:
            continue
        out[b["id"]] = (shape, b["floors"])
    return out


def building_at(x, z, shapes):
    """World point -> id of the building it stands in (nearest centre when shapes overlap), or None."""
    hits = [b for b, (s, _) in shapes.items() if s.contains(Point(x, z))]
    return min(hits, key=lambda b: shapes[b][0].centroid.distance(Point(x, z)), default=None)


def water_point(name, lat, lon, source, level_ref, shapes):
    (x, z), = to_world([[lat, lon]])
    b = building_at(x, z, shapes)
    floor, confirmed = None, False
    if b:
        floors = shapes[b][1]
        floor = ground_floor(floors)
        same = [f["id"] for f in floors if level_ref and f["level"].lstrip("0") == level_ref.lstrip("0")]
        if len(same) == 1:
            floor, confirmed = same[0], True
    return {"name": name, "floorId": floor, "x": round(float(x), 1), "z": round(float(z), 1),
            "floorConfirmed": confirmed, "source": source}


def main():
    campus = json.loads((DATA / "campus.json").read_text())["buildings"]
    all_gender, missed = [], []
    for b, room in ALL_GENDER:
        spaces = [(f["id"], s) for f in json.loads((DATA / f"{b}.json").read_text())["floors"] for s in f["spaces"]]
        label = match_room(b, room, spaces)
        if label is None:
            missed.append(f"{b} {room}")
            continue
        kind = next(s["kind"] for _, s in spaces if s["label"] == label)
        if kind != "washroom":
            print(f"  {b} {label}: kind {kind}, not washroom")
        all_gender.append({"b": b, "room": label})

    elements = overpass(f"[out:json][timeout:60];way({CAMPUS});out geom;map_to_area->.c;"
                        "(node[amenity=drinking_water](area.c);node[man_made=water_tap][drinking_water=yes](area.c););out;")
    grounds = Polygon([(p["lon"], p["lat"]) for e in elements if e["type"] == "way" for p in e["geometry"]])
    req = urllib.request.Request(KML, headers={"User-Agent": "campus-floorplan-layout"})
    kml = urllib.request.urlopen(req, timeout=60).read()
    shapes = footprints(campus)
    raw = [("Bottle refill station", la, lo, "ucalgary", None) for _, la, lo in refill_placemarks(kml)]
    raw += [(n, la, lo, "osm", ref) for e in elements if e["type"] == "node" for n, la, lo, ref in [osm_water(e)]]
    inside = [r for r in raw if grounds.contains(Point(r[2], r[1]))]
    water = dedupe([water_point(n, la, lo, src, ref, shapes) for n, la, lo, src, ref in inside])

    doc = {"formatVersion": 1, "credits": CREDITS, "allGender": all_gender, "water": water, "microwave": MICROWAVE}
    (DATA / "amenities.json").write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    print(f"all-gender: {len(all_gender)} matched, {len(missed)} unmatched: {', '.join(missed)}")
    print(f"water: {len(raw)} fetched, {len(raw) - len(inside)} off campus, {len(inside) - len(water)} duplicates, "
          f"{len(water)} kept ({sum(w['source'] == 'osm' for w in water)} osm), "
          f"{sum(w['floorId'] is not None for w in water)} in a building, {sum(w['floorConfirmed'] for w in water)} floor confirmed")


if __name__ == "__main__":
    main()
