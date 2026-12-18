"""Fetch real building footprints from OpenStreetMap -> data/osm.json.

Usage: python3 scripts/fetch_osm.py          footprints -> data/osm.json
       python3 scripts/fetch_osm.py paths    walkways and entrances around them -> data/osm_paths.json (build_graph.py)
       python3 scripts/fetch_osm.py ground   typed map areas, roads, paths, trees, barriers, bus stops, stations, car park
                                             names and street furniture -> data/osm_ground.json (viewer bake.ts). Furniture
                                             comes from data/osm_all.json: run scripts/osm_all.py first
       python3 scripts/fetch_osm.py bus      Calgary Transit bus routes past the main campus -> data/osm_bus.json (bake.ts)

build_layout.py anchors every building to these footprints, so buildings the floorplans do not
link to the main campus still land in their real place. Data (c) OpenStreetMap contributors, ODbL.
A new building needs a line in OSM below; the id is on openstreetmap.org (click the building).
"""

import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

from osm_features import ROAD_NODES, barrier, element, inside, line, number, point, ref
from osm_roads import road_marks, road_tags

ROOT = Path(__file__).resolve().parent.parent
OVERPASS = "https://overpass-api.de/api/interpreter"

# Building id -> OSM element. Not listed: CHC-CHG (one OSM way covers all of Craigie Hall).
# CC, DTC, GA, GS, MF are unnamed in OSM: matched by address or location and footprint size.
OSM = {
    "AB": "way/4970205", "CC": "way/4976775", "DTC": "way/213878577", "GA": "way/307470167",
    "GS": "way/271935037", "MF": "way/652311075", "AD": "way/4973043", "BI": "way/4973054", "CCIT": "way/270493215",
    "CDC": "way/26809277", "CSB": "way/307470161", "CSSH": "way/270496858", "CWPH": "way/487856209",
    "DC": "way/25603078", "EDC": "way/4973050", "EDT": "way/4973049", "EEEL": "way/4970219",
    "ENA": "way/270493217", "ENB": "way/270493216", "ENC": "way/1174097740", "END": "way/270493218",
    "ENE": "way/270493221", "ENF": "way/270493220", "ENG": "way/452550147", "ERR": "way/23647426",
    "ES": "way/539325873", "GR": "way/271935828", "HDL": "way/307470170", "HMRB": "way/487856207",
    "HNSC": "way/990521865", "HP": "way/271935039", "HRIC": "way/487856208", "HSC": "way/487856206",
    "ICT": "way/1174102420", "KNA": "relation/18112238", "KNB": "way/816331036", "LSIH": "way/33531167",
    "MEB": "way/23647433", "MFH": "way/4976657", "MH": "way/521659157", "MS": "way/1316801140",
    "MSC": "way/4973040", "MT": "way/4973052", "MTH": "way/990520245", "OO": "way/4976471",
    "OVC": "way/4987383", "PF": "way/4976658", "PP": "way/25619408", "QB": "way/307470165",
    "RAOIC": "way/171846800", "RAOL": "way/171846799", "RC": "way/4976661", "RT": "way/25619429",
    "SA": "way/4973045", "SB": "way/539325875", "SH": "way/4973048", "SS": "way/4973042",
    "ST": "way/4976776", "TFDL": "way/539331376", "TI": "way/539325876", "TRB": "way/119876217",
    "URC": "way/23647430", "VSRS": "way/307470166",
}


def overpass(query):
    """Run an Overpass QL query, return its elements. The public server often 502s: retry."""
    req = urllib.request.Request(OVERPASS, urllib.parse.urlencode({"data": query}).encode(),
                                 headers={"User-Agent": "campus-floorplan-layout"})
    for wait in (5, 20, 60, None):
        try:
            return json.load(urllib.request.urlopen(req, timeout=90))["elements"]
        except urllib.error.HTTPError as e:
            if wait is None or e.code not in (429, 502, 503, 504):
                raise
            time.sleep(wait)


def main():
    ids = {kind: [v.split("/")[1] for v in OSM.values() if v.startswith(kind + "/")] for kind in ("way", "relation")}
    elements = overpass(f"[out:json][timeout:60];(way(id:{','.join(ids['way'])});"
                        f"relation(id:{','.join(ids['relation'])}););out geom;")
    rings = {}
    for e in elements:
        if e["type"] == "way":
            rings[f"way/{e['id']}"] = [[p["lat"], p["lon"]] for p in e["geometry"]]
        else:  # outer ring = the longest outer member (good enough for a bbox and a shape fit)
            outer = [m["geometry"] for m in e["members"] if m.get("role") == "outer" and "geometry" in m]
            rings[f"relation/{e['id']}"] = [[p["lat"], p["lon"]] for p in max(outer, key=len)]
    missing = [b for b, ref in OSM.items() if ref not in rings]
    if missing:
        raise SystemExit(f"not returned by Overpass: {missing}")
    names = {f"{e['type']}/{e['id']}": e["tags"].get("name") for e in elements}
    doc = {"source": "OpenStreetMap, (c) OpenStreetMap contributors, ODbL", "fetched": date.today().isoformat(), "note": "ring: [lat, lon]",
           "buildings": {b: {"osm": ref, "name": names[ref], "ring": rings[ref]} for b, ref in sorted(OSM.items())}}
    (ROOT / "data" / "osm.json").write_text(json.dumps(doc, indent=1))
    print("wrote", len(OSM), "footprints to data/osm.json")


# walkable OSM ways; highway=corridor is indoor, the floorplans cover that
WALKWAYS = '["highway"]["highway"!~"^(motorway|motorway_link|trunk|trunk_link|construction|proposed|corridor|raceway|bus_guideway)$"]["foot"!="no"]["access"!~"^(no|private)$"]'
PATH_RADIUS = 700  # m around each building: wide enough to join main campus, Foothills and the west sites
NOTE = "ring, at: [lat, lon]; entrances: every entrance=* node with all its OSM tags (access, locked, level, wheelchair...); deck: bridge surface m a.s.l. (osm_decks.py, NRCan HRDEM LiDAR, OGL-Canada)"
# kept for build_graph: indoor ways stay off the walkways, bridges get a deck; the rest says who may walk a way, on which floor
WAY_TAGS = ("indoor", "tunnel", "bridge", "layer", "level", "access", "foot", "wheelchair", "covered", "incline", "name")


def paths():
    """OSM walkways within PATH_RADIUS of a footprint (node ids are shared at junctions), and every entrance with its
    tags: build_graph.py picks the ways in and which of them are locked (nav_access.py)."""
    rings = [d["ring"] for d in json.loads((ROOT / "data" / "osm.json").read_text())["buildings"].values()]
    at = [f"(around:{PATH_RADIUS},{sum(p[0] for p in r) / len(r):.6f},{sum(p[1] for p in r) / len(r):.6f});" for r in rings]
    near = "".join(f"way{WALKWAYS}{a}" + f'node["entrance"]{a}' for a in at)
    elements = overpass(f"[out:json][timeout:120];({near});out geom;")
    ways = [{"id": e["id"], "highway": e["tags"]["highway"], **{k: e["tags"][k] for k in WAY_TAGS if k in e["tags"]},
             "nodes": e["nodes"], "ring": [[p["lat"], p["lon"]] for p in e["geometry"]]} for e in elements if e["type"] == "way"]
    doors = [{"at": [e["lat"], e["lon"]], "tags": e["tags"]} for e in elements if e["type"] == "node"]
    import osm_decks  # needs rasterio, so only here
    osm_decks.deck(ways)
    doc = {"source": "OpenStreetMap, (c) OpenStreetMap contributors, ODbL", "fetched": date.today().isoformat(), "note": NOTE,
           "ways": ways, "entrances": doors}
    (ROOT / "data" / "osm_paths.json").write_text(json.dumps(doc, separators=(",", ":")))
    print("wrote", len(ways), "ways and", len(doors), "entrances to data/osm_paths.json")


GROUND_RADIUS = 400  # m around each building footprint
ROADS = {"motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link", "secondary", "secondary_link",
         "tertiary", "tertiary_link", "residential", "unclassified", "service", "living_street", "busway"}
PATHS = {"footway", "path", "cycleway", "pedestrian", "steps", "track", "bridleway"}


def area_kind(t):
    """OSM tags -> map area kind (viewer colours and legend), or None to drop."""
    if t.get("railway") == "platform" or t.get("public_transport") == "platform":
        return "platform"
    if t.get("natural") == "water" or t.get("waterway") == "riverbank" or t.get("landuse") in ("reservoir", "basin"):
        return "water"
    if t.get("natural") in ("wood", "scrub") or t.get("landuse") == "forest":
        return "wood"
    if t.get("leisure") == "pitch":
        return "pitch"
    if t.get("leisure") == "track":
        return "track"
    if t.get("area:highway") == "traffic_island":
        return "island"
    if t.get("amenity") in ("parking", "bicycle_parking") and t.get("parking") not in ("underground", "multi-storey"):
        return "parking"
    if t.get("highway") in PATHS or t.get("place") == "square":  # pedestrian plazas mapped as areas
        return "plaza"
    if t.get("leisure") in ("park", "garden", "golf_course", "playground", "dog_park") or t.get("natural") == "grassland" or \
            t.get("landuse") in ("grass", "meadow", "recreation_ground", "village_green", "cemetery"):
        return "grass"
    return None


def line_kind(t):
    """OSM way tags -> map line kind, or None. Tunnels and indoor corridors are left to the floorplans."""
    if t.get("tunnel") in ("yes", "building_passage") or t.get("area") == "yes" or t.get("indoor") == "yes":
        return None
    if t.get("railway") in ("light_rail", "rail"):
        return "rail"
    return "road" if t.get("highway") in ROADS else "path" if t.get("highway") in PATHS else None


def marker(e):
    """OSM element -> (list, item) for the map markers: bus stops, train stations and stop positions, named car parks; or None."""
    t = e.get("tags", {})
    if e["type"] == "node":
        at = [e["lat"], e["lon"]]
    else:  # way or relation: vertex mean of its geometry, good enough for a label
        pts = [p for m in e.get("members", [e]) for p in m.get("geometry", [])]
        if not pts:
            return None
        at = [round(sum(p["lat"] for p in pts) / len(pts), 7), round(sum(p["lon"] for p in pts) / len(pts), 7)]
    if t.get("highway") == "bus_stop":
        return "stops", {"at": at, "name": t.get("name"), "ref": t.get("ref"), "routes": t.get("route_ref"),
                         "shelter": t.get("shelter") == "yes", "bench": t.get("bench") == "yes"}
    if t.get("railway") == "station":
        return "stations", {"at": at, "name": t.get("name")}
    if t.get("railway") == "stop":  # where a train halts on the track; one per direction
        return "trainStops", {"at": at, "name": t.get("name")}
    if t.get("amenity") == "parking" and t.get("name"):
        return "lots", {"at": at, "name": t["name"]}
    return None


CAMPUS = "w4814074"  # University of Calgary grounds
# OSM tag -> street furniture kind; the viewer draws each kind as copies of models/_props/<kind>.glb
PROP_TAGS = {("highway", "street_lamp"): "lamp", ("amenity", "bench"): "bench", ("amenity", "bicycle_parking"): "bike_rack",
             ("leisure", "picnic_table"): "picnic_table", ("barrier", "bollard"): "bollard", ("amenity", "waste_basket"): "waste_basket",
             ("emergency", "fire_hydrant"): "hydrant", ("man_made", "flagpole"): "flagpole", ("leisure", "firepit"): "firepit",
             ("amenity", "bbq"): "bbq", ("amenity", "bicycle_repair_station"): "bike_repair",
             ("amenity", "drinking_water"): "drinking_water", ("emergency", "phone"): "help_phone",
             ("amenity", "grit_bin"): "grit_box"}
INFO = {"board": "info_board", "map": "info_board", "guidepost": "guidepost"}  # tourism=information by information=*
COMPASS = {d: i * 22.5 for i, d in enumerate("N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW".split())}


def in_core(lat, lon):
    """Core main campus: east of lon -114.1412 south of lat 51.0797 (keeps the athletic fields), else east of -114.1405.
    West of that is University District."""
    return lon > (-114.1412 if lat < 51.0797 else -114.1405)


def on_main(lat, lon):
    """Core main campus and its edge roads (32 Ave NW, Crowchild Trail, 24 Ave NW): in_core() less Foothills and downtown."""
    return in_core(lat, lon) and 51.0715 < lat < 51.0845 and lon < -114.1165


def bearing(t):
    """direction or orientation tag -> degrees clockwise from north, or None (missing or not a single bearing)."""
    v = (t.get("direction") or t.get("orientation") or "").split(";")[0].strip().upper()
    if v in COMPASS:
        return COMPASS[v]
    try:
        return float(v) % 360
    except ValueError:
        return None


def prop(e):
    """OSM element (node, or way/relation with out center) -> street furniture {kind, at, dir}, or None.
    dir is the bearing the front faces (a sitter on a bench, a lamp arm), None to face the nearest path."""
    t = e.get("tags", {})
    if t.get("indoor") == "yes" or t.get("location") == "indoor" or "building" in t:
        return None  # indoor fountains and phones, bike sheds
    if t.get("tourism") == "information":
        kind = INFO.get(t.get("information"))
    else:
        kind = next((v for (k, val), v in PROP_TAGS.items() if t.get(k) == val), None)
    if kind == "lamp" and t.get("lamp_mount") == "bent_mast":
        kind = "road_lamp"  # tall arm over a road, not the campus post-top lamp
    if kind == "bench" and t.get("backrest") == "no":
        kind = "bench_backless"
    if kind is None:
        return None
    c = e.get("center", e)
    return {"kind": kind, "at": [c["lat"], c["lon"]], "dir": bearing(t)}


def stitch(parts):
    """Way geometries ([[lat, lon]...]) -> closed rings, joining ways that share end points."""
    parts, rings = [list(p) for p in parts], []
    while parts:
        r = parts.pop()
        while r[0] != r[-1]:
            nxt = next((p for p in parts if p[0] == r[-1] or p[-1] == r[-1]), None)
            if nxt is None:
                break  # unclosed (clipped by Overpass): drop
            parts.remove(nxt)
            r += (nxt if nxt[0] == r[-1] else nxt[::-1])[1:]
        if r[0] == r[-1] and len(r) >= 4:
            rings.append(r)
    return rings


def ground():
    """Map areas (grass, water, parking...), road and path centre lines, barriers, trees and markers around the footprints, and
    street furniture on the core main campus -> data/osm_ground.json. Each keeps its OSM id and all its tags."""
    ids = {kind: [v.split("/")[1] for v in OSM.values() if v.startswith(kind + "/")] for kind in ("way", "relation")}
    a = f"(around.b:{GROUND_RADIUS})"
    q = (f"[out:json][timeout:180];(way(id:{','.join(ids['way'])});relation(id:{','.join(ids['relation'])});)->.b;("
         f"way[landuse]{a};way[leisure]{a};way[natural]{a};way[amenity~\"parking\"]{a};way[highway]{a};way[railway]{a};"
         f"way[place=square]{a};way[waterway=riverbank]{a};"
         f"way[barrier]{a};way[\"area:highway\"=traffic_island]{a};node[barrier]{a};node[traffic_calming]{a};"
         f"relation[type=multipolygon][~\"^(landuse|leisure|natural|amenity|highway|place|area:highway)$\"~\".\"]{a};"
         f"node[natural=tree]{a};node[highway=bus_stop]{a};node[railway~\"^(station|stop)$\"]{a};node[amenity=parking][name]{a};"
         f"node[highway~\"^(crossing|traffic_signals|stop|give_way|{'|'.join(ROAD_NODES)})$\"]{a};);out geom;")
    areas, lines, trees, barriers, rows, stands, points = [], [], [], [], [], [], []
    marks = {"stops": [], "stations": [], "trainStops": [], "lots": []}
    road_nodes, ways = {}, []
    for e in overpass(q):
        t = e.get("tags", {})
        whole = {"osm": ref(e), "tags": t}
        if m := marker(e):
            marks[m[0]].append({**m[1], **whole})
        if p := point(e):
            points.append(p)
        if e["type"] == "node":
            if t.get("highway") in ("crossing", "traffic_signals", "stop", "give_way"):
                road_nodes[e["id"]] = e
            if t.get("natural") == "tree":
                trees.append({"at": [e["lat"], e["lon"]], **whole})
            continue
        if e["type"] == "relation":
            k = area_kind(t)
            parts = [[[p["lat"], p["lon"]] for p in m["geometry"]] for m in e["members"]
                     if m["type"] == "way" and m.get("role") in ("outer", "inner") and "geometry" in m]
            rings = stitch(parts)
            if k and rings:
                areas.append({"kind": k, "rings": rings, **whole})
            continue
        ways.append(e)
        g = line(e)
        if b := barrier(e):
            barriers.append(b)
        if t.get("natural") == "tree_row":
            rows.append({"line": g, **whole})
        closed = g[0] == g[-1] and len(g) >= 4
        if closed and t.get("leisure") == "bleachers":
            stands.append({"rings": [g], **whole})
        k = area_kind(t) if closed and (t.get("highway") is None or t.get("area") == "yes") else None
        if k:
            areas.append({"kind": k, "rings": [g], **whole})
        elif lk := line_kind(t):
            wide = number(t, "width")
            lines.append({"kind": lk, "highway": t.get("highway"), "line": g, **({"width": wide} if wide else {}),
                          **(road_tags(t) if lk == "road" else {}),
                          **({"crossing": True} if t.get("footway") == "crossing" else {}), **whole})
    crossings, signals, signs = road_marks(road_nodes, ways, on_main, ROADS)
    campus = json.loads((ROOT / "data" / "osm_all.json").read_text())
    grounds = next(r["line"] for r in campus["elements"] if r["osm"] == CAMPUS)
    props = [{**p, "osm": ref(e), "tags": e["tags"]} for e in map(element, campus["elements"]) if (p := prop(e))
             and (on_main(*p["at"]) or in_core(*p["at"]) and inside(p["at"], grounds))]
    doc = {"source": "OpenStreetMap, (c) OpenStreetMap contributors, ODbL", "fetched": date.today().isoformat(),
           "propsFetched": campus["fetched"],
           "note": "[lat, lon]; tags: all of the element's OSM tags; areas: rings (outer and inner, even-odd), lines: centre "
                   "lines, width in m when tagged; trees: points; rows: tree rows; barriers: fences, walls, hedges... as lines; "
                   "points: gates, bollards, kerbs, bumps and turning circles on a way; stands: bleachers; "
                   "stops, stations, trainStops, lots: markers at a point; props: street furniture on the core main campus and its "
                   "edge roads, from data/osm_all.json of propsFetched (dir: bearing it faces, or null); "
                   "crossings, signals, signs: on core main campus roads (scripts/osm_roads.py)",
           "areas": areas, "lines": lines, "trees": trees, **marks, "props": props,
           "barriers": barriers, "rows": rows, "points": points, "stands": stands, "crossings": crossings, "signals": signals, "signs": signs}
    (ROOT / "data" / "osm_ground.json").write_text(json.dumps(doc, separators=(",", ":")))
    print("wrote", len(areas), "areas,", len(lines), "lines,", len(trees), "trees,",
          ", ".join(f"{len(v)} {k}" for k, v in marks.items()), len(props), "props,", len(barriers), "barriers,", len(rows), "tree rows,",
          len(points), "points,", len(stands), "bleachers,",
          len(crossings), "crossings,", len(signals), "signals and", len(signs), "signs to data/osm_ground.json")


BUS_RADIUS = 1500  # m round the world origin (51.078, -114.13; viewer lines.ts ROADS_R): routes on any road in it


def bus():
    """route=bus relations on the roads near the main campus, stitched in travel order -> data/osm_bus.json."""
    from osm_bus import routes
    q = (f"[out:json][timeout:120];(way(around:{BUS_RADIUS},51.078,-114.13)"
         f"[highway~\"^(trunk|primary|secondary|tertiary|unclassified|service)$\"];)->.w;rel(bw.w)[route=bus];out geom;")
    rs = routes(overpass(q))
    doc = {"source": "OpenStreetMap, (c) OpenStreetMap contributors, ODbL", "fetched": date.today().isoformat(),
           "note": "[lat, lon]; one route per direction: ways (OSM way ids) and line in travel order, stops: platforms in "
                   "order; gaps: members that did not join end to end (scripts/osm_bus.py)", "routes": rs}
    (ROOT / "data" / "osm_bus.json").write_text(json.dumps(doc, separators=(",", ":")))
    print("wrote", len(rs), "routes to data/osm_bus.json;", [r["ref"] for r in rs if r["gaps"]] or "none", "with gaps")


if __name__ == "__main__":
    {"paths": paths, "ground": ground, "bus": bus}.get(sys.argv[1] if sys.argv[1:] else "", main)()
