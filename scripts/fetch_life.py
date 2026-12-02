"""What the map's decorative street life is anchored to (viewer/src/map/streetLife.ts) -> data/osm_life.json.

Usage: python3 scripts/fetch_life.py

From OpenStreetMap, inside the University of Calgary grounds on the core main campus: the grounds ring, building rings
(props stay out of them), outdoor seating areas, and ATMs and vending machines not tagged as indoors. Parking ticket
machines are not vending machines here. Whether a point is inside a building is decided by the viewer's bake.

The same for the Foothills campus. OSM draws no UCalgary grounds there (only the hospital's), so its ground is the
strip within SITE_M of the UCalgary footprints (data/osm.json). Spy Hill, Downtown and Rothney get none: no mapped
walkways, benches or seating on UCalgary ground to anchor it to.
"""

import json
import math
from pathlib import Path

from shapely.geometry import Polygon
from shapely.ops import unary_union

from fetch_osm import CAMPUS, in_core, overpass, stitch

DATA = Path(__file__).resolve().parent.parent / "data"
OUT = DATA / "osm_life.json"
FOOTHILLS = ("HSC", "HMRB", "HRIC", "CWPH")
SITE_M = 40  # m of ground around a site's UCalgary buildings
LAT_M = 111195  # m per degree of latitude


def anchor(e):
    """OSM element (with geometry) -> ("seating" | "atms" | "vending", [lat, lon]) or None."""
    t = e.get("tags", {})
    if t.get("indoor") == "yes" or t.get("location") == "indoor":
        return None
    if t.get("leisure") == "outdoor_seating":
        if t.get("outdoor_seating") == "roof":
            return None
        kind = "seating"
    elif t.get("amenity") == "atm":
        kind = "atms"
    elif t.get("amenity") == "vending_machine" and t.get("vending") != "parking_tickets":
        kind = "vending"
    else:
        return None
    if "geometry" in e:  # a way: its vertex mean
        ring = e["geometry"][:-1] or e["geometry"]
        return kind, [round(sum(p[k] for p in ring) / len(ring), 7) for k in ("lat", "lon")]
    return kind, [e["lat"], e["lon"]]


def rings(e):
    """Building way or multipolygon relation -> its rings [[lat, lon]...]."""
    line = lambda g: [[p["lat"], p["lon"]] for p in g]
    if e["type"] == "way":
        return [line(e["geometry"])]
    return stitch([line(m["geometry"]) for m in e["members"] if m["type"] == "way" and "geometry" in m])


def site_rings(footprints, margin=SITE_M):
    """Building rings [[lat, lon]...] -> the outer rings of the ground within `margin` metres of them."""
    k = math.cos(math.radians(footprints[0][0][0]))  # a degree of longitude is this much shorter
    near = unary_union([Polygon([(lon * k * LAT_M, lat * LAT_M) for lat, lon in r]).buffer(margin) for r in footprints])
    return [[[round(y / LAT_M, 7), round(x / (k * LAT_M), 7)] for x, y in part.exterior.coords]
            for part in getattr(near, "geoms", [near])]


def main():
    footprints = json.loads((DATA / "osm.json").read_text())["buildings"]
    sites = site_rings([footprints[b]["ring"] for b in FOOTHILLS])
    lats, lons = zip(*(p for r in sites for p in r))
    wanted = ("way[building]", "relation[building]", "nwr[leisure=outdoor_seating]", 'nwr[amenity~"^(atm|vending_machine)$"]')
    areas = ("(area.c)", f"({min(lats)},{min(lons)},{max(lats)},{max(lons)})")
    q = (f"[out:json][timeout:90];way({CAMPUS})->.g;.g map_to_area->.c;(.g;"
         + "".join(f"{w}{a};" for a in areas for w in wanted) + ");out geom;")
    doc = {"source": "OpenStreetMap, (c) OpenStreetMap contributors, ODbL",
           "note": "[lat, lon]; grounds: the campus ring, sites: other campuses' rings, buildings: rings, "
                   "seating, atms, vending: points not tagged indoors",
           "grounds": [], "sites": sites, "buildings": [], "seating": [], "atms": [], "vending": []}
    for e in overpass(q):
        if e["type"] == "way" and e["id"] == CAMPUS:
            doc["grounds"] = [[p["lat"], p["lon"]] for p in e["geometry"]]
        elif "building" in e.get("tags", {}):
            doc["buildings"] += rings(e)
        elif (a := anchor(e)) and in_core(*a[1]):
            doc[a[0]].append(a[1])
    if not doc["grounds"] or not doc["buildings"]:
        raise SystemExit("incomplete answer from Overpass: nothing written")
    OUT.write_text(json.dumps(doc, separators=(",", ":")))
    print("wrote", ", ".join(f"{len(doc[k])} {k}" for k in ("buildings", "seating", "atms", "vending")), "to", OUT)


if __name__ == "__main__":
    main()
