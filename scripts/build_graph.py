"""Indoor navigation graph per building -> data/graph/<ID>.json (schema/floorplan.ts NavGraph).

Usage: python3 scripts/build_graph.py [ID ...]   (no ids: every building in layout.json)
       python3 scripts/build_graph.py --check   (bake: names inputs changed since the last build, exit 3 if any)

Points are world metres [x east, z south] (the viewer's ground plane), so floors line up.
- corridors: medial axis (centreline) of each floor's corridor polygons
- doors: where two outlines are drawn on one line with no wall gap between (the plans' doors and
  openings): room -> corridor, and room -> room flagged `room`. Only doorways get a door leaf (rot, and w: the opening's
  width): door-wide, wall at both ends (nav_doors.py); open floor (ending at columns or more floor) gets none. Rooms the plans give no way in get the
  old guess: a door where they share the most wall with a corridor, and one to every room they touch
- steps: corridor edges across tread lines (stair_lines in a corridor, e.g. AD 199Z) are not accessible
- stairs / elevators: linked to the next floor up with any where their polygons overlap, with the `rise`
Edges hold facts only (length, rise, room, accessible); the viewer prices them per route profile (viewer/src/route/nav.ts).
- exits: OSM entrances (the plans mark no doors) joined to the nearest ground-floor corridor point; buildings
  without any use corridor dead ends at the outer wall (or, failing that, the corridor point closest to it);
  a building in data/floor_levels.json gets each door on the floor nearest the ground at it (B1 doors downhill).
  OSM entrance=exit and emergency doors are exits with `out`: they lead out of the space they stand on, never in
- locked doors: edges through doors known to need a card or key get locked (nav_access.py)
- public corridors: corridor edges along an OSM indoor=yes way, or along a line of the university's Indoor Routes map on that
  floor (data/ref/indoor_routes.json, local only: fetch_indoor_routes.py; skipped when absent), get public (nav_access.py)
- by hand: data/graph_manual.json holds what the plans draw and the parser or tracer misses (a hall drawn as a room, a
  stair or elevator with no number, a door behind furniture), each with its reason (nav_building.by_hand)
Rooms left with no edges are listed so they can be fixed by hand.

Then data/graph/campus.json joins the buildings: OSM walkways (data/osm_paths.json, from
`fetch_osm.py paths`; not indoor=yes ones, bridge nodes at deck height `y`), exit -> nearest walkway edges, and building_link edges where a corridor dead
end of one building meets a corridor of another on the same storey (bridges, tunnels). What OSM says about the walk (kerbs, steps,
crossings, surface, wheelchair; data/osm_all.json) goes along as raw tags: nav_osm.py.
"""

import hashlib
import json
import sys
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from multiprocessing import get_context
from pathlib import Path

import shapely
from shapely.geometry import LineString, Point, Polygon

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_layout  # noqa: E402  lat/lon -> world metres
import nav_building  # noqa: E402  one building's graph
import nav_campus  # noqa: E402  walkways, exits and building links between buildings
import nav_access  # noqa: E402  which doors are locked
import nav_doors  # noqa: E402  which openings are doorways
import nav_geometry  # noqa: E402  floor plan geometry
import nav_osm  # noqa: E402  what OSM says about the walk
import terrain  # noqa: E402  ground heights, as the viewer draws them
from nav_building import build  # noqa: E402
from nav_campus import campus  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
STAMP = DATA / "graph" / "inputs.json"  # {input file: sha256} the graph was last built from
DOOR_OSM = 3.0  # m, an OSM entrance this close to a footprint belongs to that building
# m, the same where the footprint is an upper floor's: the doors stand under TI's overhangs, 4.6 and 4.8 m inside it. Per
# building, as others have doors farther inside on upper floors (MSC), which would land on the ground floor
DOOR_UNDER = {"TI": 5.0}
# m, an entrance near no footprint belongs to the building up to DOOR_FAR away whose plan draws a ground-floor corridor up to
# DOOR_HALL from it: vestibules and wings the OSM footprint leaves out
DOOR_FAR, DOOR_HALL = 10.0, 1.5
JOBS = 4  # buildings built at once: HSC alone takes a quarter of the work, so more would only cost memory


def input_hashes():
    """{file name: sha256} of every file the graph is built from, this script, its nav_*.py and build_layout.py included."""
    index = json.loads((DATA / "campus.json").read_text())["buildings"]
    files = [DATA / n for n in ("layout.json", "campus.json", "osm.json", "osm_paths.json", "osm_all.json", "terrain.json", "ramps.json", "access.json", "graph_manual.json", "ref/indoor_routes.json")] + \
        [DATA / b["file"] for b in index] + [Path(__file__)] + \
        [Path(m.__file__) for m in (build_layout, terrain, nav_geometry, nav_building, nav_doors, nav_campus, nav_access, nav_osm)]
    return {f.name: hashlib.sha256(f.read_bytes()).hexdigest() if f.exists() else None for f in files}


def stale():
    """Why data/graph/ may not match its inputs: files whose content changed since the build, missing outputs."""
    if not STAMP.exists():
        return ["no build stamp"]
    old, new = json.loads(STAMP.read_text()), input_hashes()
    layout = json.loads((DATA / "layout.json").read_text())["buildings"]
    ids = [b["id"] for b in json.loads((DATA / "campus.json").read_text())["buildings"] if b["id"] in layout]
    return sorted(k for k in new.keys() | old.keys() if new.get(k) != old.get(k)) + \
        [f"graph/{i}.json missing" for i in ids + ["campus"] if not (DATA / "graph" / f"{i}.json").exists()]


def doors_of(b, points, rims, halls):
    """Indices of the entrances (world Points) of building b. rims: {building: footprint outline}; halls: b's ground-floor corridors."""
    if b not in rims:
        return []
    return [i for i, p in enumerate(points) if rims[b].distance(p) < DOOR_UNDER.get(b, DOOR_OSM) or (
        rims[b].distance(p) < DOOR_FAR and halls.distance(p) < DOOR_HALL and all(r.distance(p) >= DOOR_OSM for r in rims.values()))]


def areas(floor, xf):
    """A floor's (corridors, rooms, stairs), world, as campus() wants them."""
    ps = [("walk" if s["kind"] in nav_building.WALK else s["kind"] == "stair", nav_geometry.polygon(xf, s["polygon"]))
          for s in floor["spaces"] if len(s["polygon"]) > 2]
    return tuple(shapely.union_all([p for k, p in ps if k == key]) for key in ("walk", False, True))


def share(f):
    """Pool initializer: main()'s inner function, which a forked worker inherits but no queue could carry."""
    global one
    one = f


def run(b):
    return one(b)


def main(ids):
    layout = json.loads((DATA / "layout.json").read_text())["buildings"]
    index = json.loads((DATA / "campus.json").read_text())["buildings"]
    stamp = input_hashes()
    if ids:  # only the rebuilt buildings' files are current; shared inputs keep their old hash until a full build
        old = json.loads(STAMP.read_text()) if STAMP.exists() else {}
        stamp = {**old, **{(DATA / b["file"]).name: stamp[(DATA / b["file"]).name] for b in index if b["id"] in ids}}
    STAMP.unlink(missing_ok=True)  # a crashed build leaves no stamp, so --check reports it
    (DATA / "graph").mkdir(exist_ok=True)
    tf = DATA / "terrain.json"
    t = json.loads(tf.read_text()) if tf.exists() else None
    world, ground = terrain.floor_heights(t, layout), terrain.ground(t)
    measured = json.loads((DATA / "floor_levels.json").read_text())["buildings"]
    paths = DATA / "osm_paths.json"
    osm = json.loads(paths.read_text()) if paths.exists() else {"ways": [], "entrances": []}
    ways_in = [e for e in osm["entrances"] if e["tags"]["entrance"] not in nav_access.NO_WAY_IN]
    entrances = [Point(p) for p in build_layout.to_world([e["at"] for e in ways_in])] if ways_in else []
    ways_out = [e for e in osm["entrances"] if e["tags"]["entrance"] in nav_access.OUT]
    outs = [(Point(p), e["tags"]["entrance"]) for p, e in zip(build_layout.to_world([e["at"] for e in ways_out]), ways_out)] if ways_out else []
    shut_at = {(round(p.x, 2), round(p.y, 2)) for p, e in zip(entrances, ways_in) if nav_access.shut(e["tags"])}
    tags_at = {(round(p.x, 2), round(p.y, 2)): nav_osm.pick(e["tags"]) for p, e in zip([*entrances, *(p for p, _ in outs)], ways_in + ways_out)}
    indoor = {}  # OSM level -> the indoor ways on it, world
    for w in osm["ways"]:
        if w.get("indoor") == "yes" and len(w["ring"]) > 1:
            for lv in nav_access.levels(w):
                indoor.setdefault(lv, []).append(LineString(build_layout.to_world(w["ring"])))
    indoor = {lv: shapely.union_all(ls) for lv, ls in indoor.items()}
    ref = DATA / "ref" / "indoor_routes.json"  # the university's own map of the corridors between buildings, by floor
    official = {}
    for r in json.loads(ref.read_text())["routes"] if ref.exists() else []:
        official.setdefault(r["floor"], []).append(LineString(r["line"]))
    official = {f: shapely.union_all(ls) for f, ls in official.items()}
    secured = set(json.loads((DATA / "access.json").read_text())["secured"])
    rims = {b: Polygon(build_layout.to_world(f["ring"])).exterior
            for b, f in json.loads((DATA / "osm.json").read_text())["buildings"].items()}

    def one(b):
        """Building b's graph, written to its file, and the line to print about it."""
        plans = nav_building.by_hand(json.loads((DATA / b["file"]).read_text()), layout[b["id"]]["floors"])
        xf = layout[b["id"]]["floors"]
        halls = shapely.union_all([nav_geometry.polygon(xf[f["id"]], s["polygon"]) for f in plans["floors"] if f["id"] in xf and xf[f["id"]]["y"] == 0
                                   for s in f["spaces"] if s["kind"] in nav_building.WALK and len(s["polygon"]) > 2])
        doors = [(entrances[i].x, entrances[i].y) for i in doors_of(b["id"], entrances, rims, halls)]
        out = [(outs[i][0].x, outs[i][0].y, outs[i][1]) for i in doors_of(b["id"], [p for p, _ in outs], rims, halls)]
        graph, lonely = build(b["id"], plans, layout[b["id"]], doors, (world, ground) if b["id"] in measured else None, out)
        for n in graph["nodes"]:
            if n["kind"] == "exit" and tuple(n["point"]) in tags_at:
                n["osm"] = tags_at[tuple(n["point"])]
        locked = nav_access.lock(graph, plans, b["id"] in secured, shut_at)
        order = [f["id"] for f in sorted(plans["floors"], key=lambda f: f["order"])]
        home = Counter(n["floorId"] for n in graph["nodes"] if n["kind"] == "exit").most_common(1)
        shown = nav_access.public(graph, order, order.index(home[0][0]) if home else 0, indoor)
        shown += nav_access.routed(graph, {f["id"]: f["level"] for f in plans["floors"]}, official)
        (DATA / "graph" / f"{b['id']}.json").write_text(json.dumps(graph, separators=(",", ":")))
        doors = [n for n in graph["nodes"] if n["kind"] == "door"]
        return graph, (f"{b['id']}: {len(graph['nodes'])} nodes, {len(graph['edges'])} edges, "
                       f"{sum('rot' not in n for n in doors)}/{len(doors)} doors guessed, {len(lonely)} unconnected, {locked} locked edges, {shown} m public "
                       + (" e.g. " + ", ".join(lonely[:5]) if lonely else ""))

    todo = sorted((b for b in index if b["id"] in layout and (not ids or b["id"] in ids)), key=lambda b: -(DATA / b["file"]).stat().st_size)
    with ProcessPoolExecutor(JOBS, get_context("fork"), share, (one,)) as pool:  # the largest first, so none is left running alone
        built = dict(zip([b["id"] for b in todo], pool.map(run, todo)))
    graphs = {}
    for b in index:
        path = DATA / "graph" / f"{b['id']}.json"
        if b["id"] in built:
            graphs[b["id"]], line = built[b["id"]]
            print(line)
        elif b["id"] in layout and path.exists():
            graphs[b["id"]] = json.loads(path.read_text())
    # buildings beside the main campus are not at their real place: keep them off the walkways
    placed = {b: g for b, g in graphs.items() if layout[b]["status"] == "placed"}
    ways = osm["ways"]
    every = json.loads((DATA / "osm_all.json").read_text())
    ys = {fid: f["y"] for e in layout.values() for fid, f in e["floors"].items()}
    walks = {}  # floor id -> (its corridors, rooms, stairs), world: building links join where corridors meet
    for b in (b for b in index if b["id"] in placed):
        xf = layout[b["id"]]["floors"]
        for f in nav_building.by_hand(json.loads((DATA / b["file"]).read_text()), xf)["floors"]:
            if f["id"] in xf:
                walks[f["id"]] = areas(f, xf[f["id"]])
    graph, snapped, exits = campus(placed, ys, ways, world, ground, t["datumM"] if t else None, walks, nav_osm.facts(ways, every["elements"]))
    graph["osmDay"] = every["fetched"]
    for e in graph["edges"]:  # a link into a secured building is one of its ways in
        if e["kind"] == "building_link" and {e["from"].split("/")[0], e["toBuildingId"]} & secured:
            e["locked"] = True
    (DATA / "graph" / "campus.json").write_text(json.dumps(graph, separators=(",", ":")))
    links = Counter(frozenset((e["from"].split("/")[0], e["toBuildingId"])) for e in graph["edges"] if e["kind"] == "building_link")
    no_exit = sorted(b for b, bg in placed.items() if not any(n["kind"] == "exit" for n in bg["nodes"]))
    print(f"campus: {len(ways)} OSM ways, {snapped}/{exits} exits on a walkway, {sum(links.values())} building links: "
          + ", ".join("-".join(sorted(k)) + (f" x{v}" if v > 1 else "") for k, v in sorted(links.items(), key=lambda t: sorted(t[0]))))
    if no_exit:
        print("no exit (ground floor has no corridors):", ", ".join(no_exit))
    STAMP.write_text(json.dumps(stamp, indent=0, sort_keys=True))


if __name__ == "__main__":
    if sys.argv[1:] == ["--check"]:
        why = stale()
        print(f"data/graph/ is stale, changed since its last build: {', '.join(why)}. Rebuild (python3 scripts/build_graph.py "
              "[ID ...], 2-3 min for all) if the change can move rooms, corridors, doors or links" if why else "data/graph/ is up to date")
        sys.exit(3 if why else 0)
    main(set(sys.argv[1:]))
