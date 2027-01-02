"""Food, shops, ATMs, recreation, vending, student services, clubs and study spots -> data/places.json.

Usage: python3 scripts/fetch_places.py

The places are curated in places_list.py; positions come from the UCalgary interactive map (ArcGIS) and OSM.
After them comes every other campus feature OSM has that people look for (osm_places.py, from data/osm_pois.json: refresh
that first), with "type" (what it is, when the kind is too broad), "osm" (its id) and all its tags in "attrs".
Study spots (kind "study") are every row of the map's Study Spaces layer open to all students; such a place keeps the
whole row in "attrs" (CAPACITY: seats, NOTES: type).
A curated place with an entry in places_list.py ABOUT has its "type" and "note" (its hours or whereabouts, as its source states them).
Rooms and hours are those its page has now, and a credit has "changed" where its page no longer says all we took from it (data/page_facts.json).
A place most people do not know something about has "tip": its text, its source and, for a student's word, the month it was written (places_tips.py).
A place the Students' Union tells how to use has "service": its hours as OpenStreetMap writes them, lines, links and its sources (places_su.py).
x, z are world metres in the viewer's frame. precision, best first:
- room: the printed room number is the Space.label of exactly one room in data/<b>.json; x, z = its centroid.
- point: a map or OSM point inside the main campus grounds or a UCalgary building. floorId only when a source states the floor.
- building: the building's centre from data/layout.json, or a residence's middle for its laundry (places_list.py LAUNDRY) or lounge.
A place with none of the three is dropped.
Then come the rooms for events (data/event_rooms.json, refresh that first): kind "venue", "type" Event room. "holds": how many people each set-up
takes, and the month of the chart that says so; a room listed as a place already (The Den) gets only that.
Last come the Students' Union's locker banks (kind "locker"), from data/lockers.json, and the printers (kind "printer"), from data/printers.json:
refresh those first (fetch_lockers.py, fetch_printers.py).
credits: each source with the day it was read; a place's "source" is the "what" of its credit.
"""

import json
import re
import sys
import unicodedata
from datetime import date
from pathlib import Path

from shapely.geometry import Point, Polygon

sys.path.insert(0, str(Path(__file__).resolve().parent))
from nav_geometry import to_world as page_to_world  # noqa: E402  page points -> world, same as the viewer
from build_layout import to_world  # noqa: E402  lat/lon -> world metres
from fetch_amenities import CAMPUS, arcgis, building_at, footprints, match_room  # noqa: E402
from fetch_lockers import places as locker_places  # noqa: E402
from fetch_osm import overpass  # noqa: E402
from fetch_printers import places as printer_places  # noqa: E402
from osm_places import osm_entries  # noqa: E402
import page_facts  # noqa: E402
from places_list import LIVE, PAGES_READ, PLACES, READ_LATER, SOURCES, STUDY, STUDY_NAMES, study_places  # noqa: E402
from places_printed import told  # noqa: E402
from places_su import SERVICES, SU_SOURCES, service  # noqa: E402
from places_tips import TIP_SOURCES, TIPS, tip  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
FEATURES = "https://services5.arcgis.com/oegdSE8JU1e7fUHu/arcgis/rest/services/{}/FeatureServer/0/query"
JOINED = ("MH", "MSC")  # one connected complex: sources and footprints mix the two codes


def floor_id(floors, level):
    """campus.json floors of one building + a level ("02", "2", "B1") -> floor id, or None."""
    if level is None:
        return None
    return next((f["id"] for f in floors if f["level"].lstrip("0") == level.lstrip("0")), None)


def slug(name, b):
    text = unicodedata.normalize("NFKD", f"{name} {b or ''}").encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def unique_ids(places):
    seen = {}
    for p in places:
        base = slug(p["name"], p["b"])
        seen[base] = seen.get(base, 0) + 1
        p["id"] = base if seen[base] == 1 else f"{base}-{seen[base]}"
    return places


def map_points(features, name, details):
    """ArcGIS features -> [(lat, lon)] of those with this exact name whose details contain `details`."""
    out = []
    for f in features:
        a = {k.lower(): v for k, v in f["attributes"].items()}
        if (a.get("name") or "").strip() == name and details in (a.get("details") or ""):
            out.append((f["geometry"]["y"], f["geometry"]["x"]))
    return out


def building_of(x, z, declared, level, shapes, plan_has):
    """Building of a world point: the declared one, the footprint it is in, or its MH/MSC twin, whichever draws
    a space there on that level; failing that the footprint, then the declared one."""
    hit = building_at(x, z, shapes)
    if level:
        for b in dict.fromkeys([declared, hit, *(JOINED if hit in JOINED else ())]):
            if b and plan_has(b, level, x, z):
                return b
    return hit or declared


class Campus:
    """The floor plans and layout the places are put on."""

    def __init__(self):
        self.buildings = {b["id"]: b for b in json.loads((DATA / "campus.json").read_text())["buildings"]}
        self.layout = json.loads((DATA / "layout.json").read_text())["buildings"]
        self.shapes = footprints(list(self.buildings.values()))
        self.cache = {}

    def spaces(self, b):
        """[(floor id, Space)] of the placed floors of b."""
        if b not in self.cache:
            placed = self.layout.get(b, {}).get("floors", {})
            doc = json.loads((DATA / self.buildings[b]["file"]).read_text())
            self.cache[b] = [(f["id"], s) for f in doc["floors"] if f["id"] in placed for s in f["spaces"]]
        return self.cache[b]

    def world(self, b, fid, points):
        return page_to_world(self.layout[b]["floors"][fid], points)

    def floor(self, b, level):
        return floor_id(self.buildings[b]["floors"], level) if b else None

    def plan_has(self, b, level, x, z):
        want = self.floor(b, level)
        return any(fid == want and len(s["polygon"]) > 2 and Polygon(self.world(b, fid, s["polygon"])).contains(Point(x, z))
                   for fid, s in self.spaces(b))

    def room(self, b, number):
        """Printed room number -> (floor id, label, x, z) of the one space carrying it, or None."""
        spaces = self.spaces(b)
        label = match_room(b, number, spaces)
        if label is None:
            return None
        fid, space = next((f, s) for f, s in spaces if s["label"] == label)
        (x, z), = self.world(b, fid, [space["centroid"]])
        return fid, label, x, z


def locate(entry, campus, latlons, on_campus):
    """A places_list entry + its fetched positions [(lat, lon, source key)] -> places (without ids)."""
    name, kind, b, level, number, _, source = entry

    def place(b, fid, label, x, z, precision, src):
        return {"name": name, "kind": kind, "b": b, "floorId": fid, "room": label, "x": round(float(x), 1),
                "z": round(float(z), 1), "precision": precision, "source": SOURCES[src][0]}

    if number and (hit := campus.room(b, number)):
        fid, label, x, z = hit
        return [place(b, fid, label, x, z, "room", source)]
    points = []
    for lat, lon, src in latlons:
        if not on_campus(lat, lon):
            continue
        (x, z), = to_world([[lat, lon]])
        at = building_of(x, z, b, level, campus.shapes, campus.plan_has)
        points.append(place(at, campus.floor(at, level), None, x, z, "building" if src in ("laundry", "tip-firstyear") else "point", src))
    if points:
        return points
    if campus.layout.get(b, {}).get("status") == "placed":
        x, z = campus.layout[b]["center"]
        return [place(b, campus.floor(b, level), None, x, z, "building", source)]
    return []


def osm_place(name, kind, what, poi, campus):
    """An osm_places.py entry -> a place: in the building whose footprint it is in, its floor only from level:ref (the
    floor's own name; OSM's level counts from 0)."""
    (x, z), = to_world([poi["at"]])
    level = poi["tags"].get("level:ref")
    b = building_of(x, z, None, level, campus.shapes, campus.plan_has)
    return {"name": name, "kind": kind, "b": b, "floorId": campus.floor(b, level), "room": None, "x": round(float(x), 1),
            "z": round(float(z), 1), "precision": "point", "source": SOURCES["osm"][0], **({"type": what} if what else {}),
            "osm": poi["osm"], "attrs": poi["tags"]}


def event_rooms(doc, places, campus):
    """data/event_rooms.json -> places of the rooms that hold people. One that is in `places` gets its "holds" there instead."""
    known = {(p["b"], p["name"].removeprefix("The ")): p for p in places if p["kind"] != "study"}
    out = []
    for r in doc["rooms"]:
        if not r["seats"]:  # the performers' own rooms
            continue
        holds = {"made": doc["made"], **({"fixed": True} if r.get("fixed") else {}), "seats": r["seats"]}
        if twin := known.get((r["b"], r["name"].removeprefix("The "))):
            twin["holds"] = holds
            continue
        fid, label, x, z = campus.room(r["b"], r["rooms"][0])
        out.append({"name": r["name"], "kind": "venue", "b": r["b"], "floorId": fid, "room": label, "x": round(float(x), 1), "z": round(float(z), 1),
                    "precision": "room", "source": doc["credits"][0]["what"], "type": "Event room", "holds": holds,
                    **({"note": f"Rooms {' and '.join(r['rooms'])}"} if len(r["rooms"]) > 1 else {})})
    return out


def on_campus(lat, lon, grounds, shapes):
    """Inside the main campus grounds (lon/lat), or, on the other campuses, inside one of our building footprints."""
    (x, z), = to_world([[lat, lon]])
    return grounds.contains(Point(lon, lat)) or building_at(x, z, shapes) is not None


def fetch():
    """-> (ArcGIS layer name -> features, OSM ref -> (lat, lon), campus grounds polygon in lon/lat)."""
    refs = [p[5] for p in PLACES if p[5]]
    layers = {STUDY: None, **{r[1]: None for r in refs if r[0] == "map"}}
    for layer in layers:
        layers[layer] = arcgis(FEATURES.format(layer), "1=1", outSR=4326)
    ids = {t: ",".join(r[1][1:] for r in refs if r[0] == "osm" and r[1][0] == t) for t in "nw"}
    elements = overpass(f"[out:json][timeout:60];way({CAMPUS});out geom;(node(id:{ids['n']});way(id:{ids['w']}););out center;")
    grounds = next(e for e in elements if e["id"] == CAMPUS)
    points = {f"{e['type'][0]}{e['id']}": (c["lat"], c["lon"]) for e in elements if e["id"] != CAMPUS
              for c in [e.get("center", e)]}
    return layers, points, Polygon([(p["lon"], p["lat"]) for p in grounds["geometry"]])


def positions(ref, layers, osm):
    """A places_list position -> [(lat, lon, source key)]; empty when the source no longer has it."""
    if ref is None:
        return []
    if ref[0] == "map":
        return [(la, lo, "map") for la, lo in map_points(layers[ref[1]], ref[2], ref[3])]
    if ref[0] == "osm":
        return [(*osm[ref[1]], "osm")] if ref[1] in osm else []
    return [ref[1:]]


def main():
    campus = Campus()
    layers, osm, grounds = fetch()
    facts = page_facts.load()
    places, notes = [], []
    for entry, attrs in [(e, None) for e in PLACES] + study_places(layers[STUDY], campus.buildings):
        about = {}
        if not attrs:
            entry, about = told(entry, lambda c, url=SOURCES[entry[-1]][2]: page_facts.now(facts, url, c))
        name, _, b, _, number, ref, _ = entry
        latlons = positions(ref, layers, osm)
        if ref and not latlons:
            notes.append(f"position gone from source: {name} {ref}")
        got = locate(entry, campus, latlons, lambda la, lo: on_campus(la, lo, grounds, campus.shapes))
        if number and not any(p["precision"] == "room" for p in got):
            notes.append(f"room not on the plans: {name} {b} {number}")
        if not got:
            notes.append(f"dropped, nowhere to put it: {name}")
        # picked: named by hand in places_list.py, so worth a tag on the map; the rest are named by their type
        places += [{**p, "attrs": attrs, "picked": (attrs["ROOM"] or "").strip() in STUDY_NAMES} for p in got] if attrs else [{**p, **about} for p in got]
    used = {p[5][1] for p in PLACES if p[5] and p[5][0] == "osm"}
    pois = json.loads((DATA / "osm_pois.json").read_text())["pois"]
    found, skipped = osm_entries(pois, [p for p in places if p["kind"] != "study"], used)
    places += [osm_place(*e, campus) for e in found]  # last, so the ids of the others stay (data/interiors names them)
    notes += skipped
    chart = json.loads((DATA / "event_rooms.json").read_text())
    places += event_rooms(chart, places, campus)
    today = date.today().isoformat()
    credits = [{"what": w, "source": s, "url": u, **({"read": today} if k in LIVE else (page_facts.seen_own if k in TIP_SOURCES else page_facts.seen)(facts, u, READ_LATER.get(k, PAGES_READ)))}
               for k, (w, s, u) in SOURCES.items()]  # position and fact sources
    credits += chart["credits"]
    for p in unique_ids(places):
        if said := tip(p["id"], p["name"]):
            p["tip"] = said
        if does := service(p["id"], lambda key, c: page_facts.now(facts, SU_SOURCES[key][2], c)):
            p["service"] = does
    notes += [f"tip with no place: {pid}" for pid in TIPS.keys() - {p["id"] for p in places}] + [f"service with no place: {pid}" for pid in SERVICES.keys() - {p["id"] for p in places}]
    for more, credit in (locker_places(), printer_places(campus)):  # with their own ids
        places += more
        credits.append(credit)
    keys = ("id", "name", "kind", "b", "floorId", "room", "x", "z", "precision", "source")
    doc = {"formatVersion": 1, "credits": credits, "places": [{k: p[k] for k in (*keys, "type", "note", "holds", "tip", "service", "osm", "picked", "attrs") if k in p} for p in places]}
    (DATA / "places.json").write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")

    listed = {(r[1], r[2]) for r in (p[5] for p in PLACES) if r and r[0] == "map"}
    for layer in ("Food_Services_Points", "Retail_Services", "University_Services_Points"):
        names = sorted({n for f in layers[layer] for k, n in f["attributes"].items() if k.lower() == "name"
                        and (layer, n.strip()) not in listed})
        notes.append(f"on the map layer {layer} but not listed: {', '.join(names)}")
    print("\n".join(notes))
    for key in ("kind", "precision"):
        counts = {v: sum(p[key] == v for p in places) for v in sorted({p[key] for p in places})}
        print(f"{len(places)} places by {key}: {counts}")


if __name__ == "__main__":
    main()
