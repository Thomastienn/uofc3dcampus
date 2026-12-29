"""Washroom, water and microwave amenities -> data/amenities.json (viewer search and map icons).

Usage: python3 scripts/fetch_amenities.py

- allGender: the Students' Union guide below, matched to Space.label in data/<b>.json. Unmatched rooms are left out.
- gendered: men's and women's washrooms from UCalgary ArcGIS layers (the Engineering floor maps, the Map For All
  washroom points) and OpenStreetMap. Their gender-neutral rooms join allGender. Covers few washrooms: no source lists all.
- water: bottle refill stations from the UCalgary sustainability map (Google My Maps KML) plus OSM drinking water,
  inside the main campus grounds (no source maps one on the other campuses), in world metres (build_layout.to_world). floorId is the ground floor of the building
  the point stands in (floorConfirmed false), or the OSM level:ref floor when that maps to exactly one floor.
- microwave: building-level only, from UCalgary News.
- points: automatic doors, benches and bike racks from data/map_layers.json (scripts/fetch_map_layers.py), which keeps
  every attribute; oid is the feature's OBJECTID there. b: the building the point stands on; near: else the building
  within NEAR_M (worked out here, not from the source). After them, the bike racks only OSM has (osm: its id there, from
  data/osm_pois.json, scripts/osm_places.py). --points writes only these and closed again, with no network.
- closed: the areas data/map_layers.json lists as closed for construction, with the source's own note. One a refetch no longer
  lists is gone here too; the source gives no end dates.
- credits: each source, with the day it was read (read) when that is known; a washroom's source is the what of its credit.
"""

import json
import math
import re
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import date
from pathlib import Path

from shapely.geometry import Point, Polygon, box

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_layout import to_world  # noqa: E402  lat/lon -> world metres, the frame of NavNodes and map places
from fetch_osm import in_core, overpass  # noqa: E402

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
ENGINEERING = "https://services5.arcgis.com/oegdSE8JU1e7fUHu/arcgis/rest/services/Engineering_0{}/FeatureServer/0/query"
MAP_FOR_ALL = "https://services2.arcgis.com/XSv3KNGfmrd1txPN/arcgis/rest/services/Washrooms/FeatureServer/0/query"
GENDER = {"WC MEN": "men", "WC WOMEN": "women", "WC EVERYONE": "all", "Men": "men", "Women": "women", "Gender-Neutral": "all"}
# Men's and women's washrooms in OSM, which has no room numbers: each node placed on our floor plans and given the nearest
# washroom space (local/washroom-gender/near.py, not committed). ES, HNSC within 6 m; DC nodes have no level, basement assumed.
OSM_GENDERED = [("ES", "163W", "men"), ("ES", "161W", "women"), ("HNSC", "111W", "men"), ("HNSC", "117W", "women"),
                ("DC", "11W", "men"), ("DC", "13W", "women"), ("MH", "208W", "women")]
MICROWAVE = [{"b": "MSC", "note": "Exact spot not listed"}, {"b": "ICT", "note": "Exact spot not listed"}]
# The "what" of each washroom credit, which a washroom row names as its "source".
WC_GUIDE, WC_ENG = "All-gender washrooms", "Men's and women's washrooms, Engineering"
WC_MAP, WC_OSM = "Men's and women's washrooms, Map For All", "Men's and women's washrooms, OpenStreetMap"
OSM_RACKS = "Bike racks, OpenStreetMap"
# Credits read again on each run. The others are copied in above by hand, on a day nobody noted, so they get no "read".
LIVE = {WC_ENG, WC_MAP, "Bottle refill stations", "Drinking water"}
CREDITS = [
    {"what": WC_GUIDE, "source": "Students' Union, UCalgary: 2025-2026 Gender-Inclusive Washroom Guide",
     "url": GUIDE},
    {"what": WC_ENG,
     "source": "University of Calgary: Engineering floor maps (ArcGIS)",
     "url": "https://www.ucalgary.ca/about-ucalgary/our-campuses/campus-maps-and-room-finder"},
    {"what": WC_MAP, "source": "UCalgary Map For All: Washrooms layer",
     "url": "https://experience.arcgis.com/experience/145d88923cec4723894a39aff41f147e"},
    {"what": WC_OSM, "source": "© OpenStreetMap contributors, ODbL",
     "url": "https://www.openstreetmap.org/copyright"},
    {"what": "Bottle refill stations", "source": "University of Calgary Sustainability: Interactive Campus Map",
     "url": "https://www.google.com/maps/d/viewer?mid=1cxNhNEq46FyvW5MqfsnaE8X8Vdq9nmI"},
    {"what": "Drinking water", "source": "© OpenStreetMap contributors, ODbL", "url": "https://www.openstreetmap.org/copyright"},
    {"what": "Microwaves", "source": "UCalgary News: Food Insecurity and Campus Resources", "url": NEWS},
    *[{"what": what, "source": "UCalgary Map For All (ArcGIS)",
       "url": f"https://services2.arcgis.com/XSv3KNGfmrd1txPN/arcgis/rest/services/{layer}"}
      for what, layer in [("Automatic doors", "entrance/FeatureServer/1"), ("Benches", "bench/FeatureServer/0"),
                          ("Bike racks", "stations/FeatureServer/6")]],
    {"what": OSM_RACKS, "source": "© OpenStreetMap contributors, ODbL", "url": "https://www.openstreetmap.org/copyright"},
    {"what": "Construction areas", "source": "University of Calgary Geospatial Services (ArcGIS)",
     "url": "https://services5.arcgis.com/oegdSE8JU1e7fUHu/arcgis/rest/services/Construction_Area/FeatureServer/0"},
]
# map_layers.json layer -> (kind, the attrs of a feature to keep): automatic doors only (not the ones the source
# remarks "No door" on), bicycle stations only
POINT_LAYERS = {"automaticDoors": ("door", lambda a: a["Door_Type"] == 1 and (a.get("Description") or a.get("Discription") or "").strip() != "No door"),
                "benches": ("bench", lambda a: True),
                "transitStations": ("bike", lambda a: a["Station_Type"] == 1)}
RACK_M = 12.0  # an OSM bike rack this close to one of the Map For All is the same one
NEAR_M = 10.0  # a point this close to a building's outline is "near" it
KML_NS = "{http://www.opengis.net/kml/2.2}"


def match_room(b, room, spaces):
    """(b, printed room) + [(floor id, Space)] of building b -> its Space.label, or None.
    Tries the label as printed, then without the building prefix, then without its block letter (CHE "E101W");
    the label must name one space only."""
    for label in dict.fromkeys([room, re.sub(f"^{b}", "", room), re.sub(f"^{b[-1]}(?=\\d)", "", room)]):
        hits = [s for _, s in spaces if s["label"] == label]
        if len(hits) == 1:
            return label
    return None


def arcgis(url, where, **params):
    """ArcGIS FeatureServer layer query URL -> its features. Errors come with HTTP 200; no layer asked for here is empty."""
    q = urllib.parse.urlencode({"where": where, "outFields": "*", "f": "json", **params})
    req = urllib.request.Request(f"{url}?{q}", headers={"User-Agent": "campus-floorplan-layout"})
    doc = json.load(urllib.request.urlopen(req, timeout=60))
    if not doc.get("features") or doc.get("exceededTransferLimit"):
        raise RuntimeError(f"{url}: {doc.get('error') or 'no features, or more than one answer holds: page it'}")
    return doc["features"]


def layer_washrooms(shapes):
    """Building shapes (footprints) -> [(b, printed room, gender, credit)] from the Engineering floor layers (floors 1 and 2
    only) and the Map For All points, whose building is the one the point stands in."""
    out = []
    for n in (1, 2):
        for f in arcgis(ENGINEERING.format(n), "Category='Washrooms'", returnGeometry="false"):
            a = f["attributes"]  # values end in a stray \r; the category also holds unnumbered shafts
            if (a["RoomFunctionality"] or "").startswith("WC"):
                out.append((a["Block_Code"].strip(), a["RoomNumber"].strip(), GENDER[a["RoomFunctionality"].strip()], WC_ENG))
    for f in arcgis(MAP_FOR_ALL, "1=1", outSR=4326):
        (x, z), = to_world([[f["geometry"]["y"], f["geometry"]["x"]]])
        b, a = building_at(x, z, shapes), f["attributes"]
        if b is None:
            print(f"  Map For All {a['Description']}: in no building")
        out += [(b, r.strip(), GENDER[a["Gender"]], WC_MAP) for r in a["Description"].split(",")] if b else []
    return out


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


def near_building(x, z, shapes):
    """{near: the building within NEAR_M}, or {} when there is none."""
    d, b = min(((s.distance(Point(x, z)), b) for b, (s, _) in shapes.items()), default=(NEAR_M + 1, None))
    return {"near": b} if d <= NEAR_M else {}


def osm_racks(pois, points, shapes):
    """The core campus bike racks of osm_pois.json that are not among points -> [{kind, x, z, osm, b? | near?}]."""
    racks = [(p["x"], p["z"]) for p in points if p["kind"] == "bike"]
    out = []
    for p in pois:
        (x, z), = to_world([p["at"]])
        if p["tags"].get("amenity") != "bicycle_parking" or not in_core(*p["at"]) or any(math.dist((x, z), r) <= RACK_M for r in racks):
            continue
        b = building_at(x, z, shapes)
        out.append({"kind": "bike", "x": round(float(x), 1), "z": round(float(z), 1), "osm": p["osm"],
                    **({"b": b} if b else near_building(x, z, shapes))})
    return out


def map_points(layers, shapes):
    """map_layers.json layers + footprints -> [{kind, x, z, oid, b? | near?, note?}]. note: the source's own remark."""
    out = []
    for key, (kind, keep) in POINT_LAYERS.items():
        for f in layers[key]["features"]:
            a = f["attrs"]
            if not keep(a):
                continue
            p = {"kind": kind, "x": f["x"], "z": f["z"], "oid": a["OBJECTID"]}
            p.update({"b": f["b"]} if "b" in f else near_building(f["x"], f["z"], shapes))
            note = (a.get("Description") or a.get("Discription") or "").strip()  # the layers spell it both ways
            out.append({**p, "note": note} if note else p)
    return out


def listed(layers, site):
    """Whether the university still lists a site of worksites_manual.json by the outline its fences were drawn against."""
    return any(f["attrs"]["Note"].strip() == site["note"] and f["path"] == site.get("listed") for f in layers["constructionAreas"]["features"])


def closed_areas(layers, sites=()):
    """map_layers.json layers -> [{note, ring}], world metres. One whose fences are known (worksites_manual.json sites) is given by
    them, a row for each fenced piece, with the university's own outline as `listed` and the month they were seen."""
    out = []
    for f in layers["constructionAreas"]["features"]:
        note, ring = f["attrs"]["Note"].strip(), f["path"]
        site = next((s for s in sites if s["note"] == note and s.get("listed") == ring), None)
        out += [{"note": note, "ring": [[round(float(v), 1) for v in p] for p in to_world(r)], "listed": ring, "seen": site["seen"]} for r in site["fenced"]] if site else [{"note": note, "ring": ring}]
    return out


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


def dated(read, layers_read, osm_read):
    """CREDITS, each with the day it was read: read(what), layers_read for the points of map_layers.json or osm_read for osm_pois.json's; left out when not known."""
    days = {c["what"]: layers_read if c["what"] in ("Automatic doors", "Benches", "Bike racks", "Construction areas") else osm_read if c["what"] == OSM_RACKS else read(c["what"])
            for c in CREDITS}
    return [{**c, **({"read": days[c["what"]]} if days[c["what"]] else {})} for c in CREDITS]


def main():
    campus = json.loads((DATA / "campus.json").read_text())["buildings"]
    shapes = footprints(campus)
    map_layers = json.loads((DATA / "map_layers.json").read_text())
    points, closed = map_points(map_layers["layers"], shapes), closed_areas(map_layers["layers"], json.loads((DATA / "worksites_manual.json").read_text())["sites"])
    osm = json.loads((DATA / "osm_pois.json").read_text())
    points += osm_racks(osm["pois"], points, shapes)
    if "--points" in sys.argv:
        old = json.loads((DATA / "amenities.json").read_text())
        read = {c["what"]: c.get("read") for c in old["credits"]}
        doc = {**old, "credits": dated(lambda what: read.get(what), map_layers["fetched"], osm["fetched"]), "points": points, "closed": closed}
        (DATA / "amenities.json").write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
        return print(f"points: {len(points)}")
    gender, missed = {}, []  # (b, label) -> ("all" | "men" | "women", credit); the SU guide first, so it wins a disagreement
    listed = [(b, r, "all", WC_GUIDE) for b, r in ALL_GENDER] + [(*row, WC_OSM) for row in OSM_GENDERED]
    for b, room, g, source in listed + layer_washrooms(shapes):
        spaces = [(f["id"], s) for f in json.loads((DATA / f"{b}.json").read_text())["floors"] for s in f["spaces"]]
        label = match_room(b, room, spaces)
        if label is None:
            missed.append(f"{b} {room}")
            continue
        kind = next(s["kind"] for _, s in spaces if s["label"] == label)
        if kind != "washroom":
            print(f"  {b} {label}: kind {kind}, not washroom")
        if gender.setdefault((b, label), (g, source))[0] != g:
            print(f"  {b} {label}: {g} disagrees with {gender[(b, label)][0]}, kept")
    all_gender = [{"b": b, "room": r, "source": s} for (b, r), (g, s) in gender.items() if g == "all"]
    gendered = [{"b": b, "room": r, "gender": g, "source": s} for (b, r), (g, s) in gender.items() if g != "all"]

    elements = overpass(f"[out:json][timeout:60];way({CAMPUS});out geom;map_to_area->.c;"
                        "(node[amenity=drinking_water](area.c);node[man_made=water_tap][drinking_water=yes](area.c););out;")
    grounds = Polygon([(p["lon"], p["lat"]) for e in elements if e["type"] == "way" for p in e["geometry"]])
    req = urllib.request.Request(KML, headers={"User-Agent": "campus-floorplan-layout"})
    kml = urllib.request.urlopen(req, timeout=60).read()
    raw = [("Bottle refill station", la, lo, "ucalgary", None) for _, la, lo in refill_placemarks(kml)]
    raw += [(n, la, lo, "osm", ref) for e in elements if e["type"] == "node" for n, la, lo, ref in [osm_water(e)]]
    inside = [r for r in raw if grounds.contains(Point(r[2], r[1]))]
    water = dedupe([water_point(n, la, lo, src, ref, shapes) for n, la, lo, src, ref in inside])

    today = date.today().isoformat()
    doc = {"formatVersion": 1, "credits": dated(lambda what: today if what in LIVE else None, map_layers["fetched"], osm["fetched"]),
           "allGender": all_gender, "gendered": gendered, "water": water, "microwave": MICROWAVE, "points": points, "closed": closed}
    (DATA / "amenities.json").write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    print(f"all-gender: {len(all_gender)}, men's/women's: {len(gendered)}; {len(missed)} unmatched: {', '.join(missed)}")
    print(f"water: {len(raw)} fetched, {len(raw) - len(inside)} off campus, {len(inside) - len(water)} duplicates, "
          f"{len(water)} kept ({sum(w['source'] == 'osm' for w in water)} osm), "
          f"{sum(w['floorId'] is not None for w in water)} in a building, {sum(w['floorConfirmed'] for w in water)} floor confirmed")


if __name__ == "__main__":
    main()
