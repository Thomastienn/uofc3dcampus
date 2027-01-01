"""Indoor navigation graph per building -> data/graph/<ID>.json (schema/floorplan.ts NavGraph).

Usage: python3 scripts/build_graph.py [ID ...]   (no ids: every building in layout.json)
       python3 scripts/build_graph.py --check   (bake: names inputs changed since the last build, exit 3 if any)

Points are world metres [x east, z south] (the viewer's ground plane), so floors line up.
- corridors: one straight line down each hall, from the medial axis of the floor's corridor polygons, laid once every door on them is
  known, so that each door joins it at the nearest spot in sight and nothing leads where no door is (nav_lines.py)
- doors: where two outlines are drawn on one line with no wall gap between (the plans' doors and
  openings): room -> corridor, and room -> room flagged `room`; a room open to a hall on several sides has one on each. A floor traced
  from a scan has none along its traced `walls`. Only doorways get a door leaf (rot, and w: the opening's
  width): door-wide, wall at both ends (nav_doors.py); open floor (ending at columns or more floor) gets none. A room the plans give no way in
  gets one guessed door, the likeliest place on its walls by what the drawn doors taught (nav_guess.py)
- open floor: straight walks between points in sight of each other where the lines go a long way round, flagged `cut` (nav_geometry.cuts)
- steps: corridor edges across tread lines (stair_lines in a corridor, e.g. AD 199Z) are not accessible, nor are a stair's doors that
  are not on the landing of most of them (nav_shafts.landing)
- stairs / elevators: linked to the next floor up where their polygons overlap, or are one by touch or number, with the `rise`
  (nav_shafts.shafts). One the floor draws no door of has it where it has one on two other floors; else an elevator on each hall
  beside it, and a stair none: it passes the floor by
Edges hold facts only (length, rise, room, accessible); the viewer prices them per route profile (viewer/src/route/nav.ts).
- exits: the entrances OSM and the university's two maps mark, and those read by eye (nav_entrances.py; the plans mark no doors), joined to the
  ground-floor corridor or stair they open on; buildings without any use corridor dead ends at the outer wall (or, failing that, the corridor point
  closest to it), flagged `guess` like every door no source draws, and only where the next building gives no way in;
  a building in data/floor_levels.json gets each door on the floor nearest the ground at it (B1 doors downhill).
  OSM entrance=exit and emergency doors are exits with `out`: they lead out of the space they stand on, never in
- locked doors: edges through doors and walkway gates known to need a card or key get locked, and exits a source shows the public goes
  in by get public (nav_access.py, nav_entrances.visited)
- public corridors: corridor edges along an OSM indoor=yes way, or along a line of the university's Indoor Routes map on that
  floor (data/ref/indoor_routes.json, local only: fetch_indoor_routes.py; skipped when absent), get public (nav_access.py)
- by hand: data/graph_manual.json holds what the plans draw and the parser or tracer misses (a hall drawn as a room, a
  stair or elevator with no number, a door behind furniture, a flight into the next building), each with its reason (nav_building.by_hand)
Rooms left with no edges are listed so they can be fixed by hand.

Then data/graph/campus.json joins the buildings: OSM walkways (data/osm_paths.json, from
`fetch_osm.py paths`; not indoor=yes ones, bridge nodes at deck height `y`), plazas crossed straight (nav_plazas.py), exit -> nearest walkway edges, and building_link edges where the corridors
of two buildings meet on one storey (bridges, tunnels) or a way was read by eye, and stair and elevator edges where two buildings share one (nav_links.py). What OSM says about the walk (kerbs, steps,
crossings, surface, wheelchair; data/osm_all.json) goes along as raw tags: nav_osm.py. Walks across an area the university lists
as closed for construction (data/map_layers.json) get `closed`, and the lanes round one (data/worksites_manual.json) are walkways: nav_closed.py.
"""

import hashlib
import json
import sys
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from multiprocessing import get_context
from pathlib import Path

import shapely
from shapely.geometry import LineString, Polygon

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_layout  # noqa: E402  lat/lon -> world metres
import nav_building  # noqa: E402  one building's graph
import nav_access  # noqa: E402  which doors are locked
import nav_closed  # noqa: E402  walks across closed construction areas
import nav_entrances  # noqa: E402  where the doors to outside are
import nav_geometry  # noqa: E402  floor plan geometry
import nav_osm  # noqa: E402  what OSM says about the walk
import nav_plazas  # noqa: E402  straight walks over plazas
import terrain  # noqa: E402  ground heights, as the viewer draws them
from fetch_amenities import closed_areas, listed  # noqa: E402
from nav_building import build  # noqa: E402
from nav_campus import campus  # noqa: E402  walkways, exits and building links between buildings

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
STAMP = DATA / "graph" / "inputs.json"  # {input file: sha256} the graph was last built from
JOBS = 4  # buildings built at once: HSC alone takes a quarter of the work, so more would only cost memory


def input_hashes():
    """{file name: sha256} of every file the graph is built from, this script, its nav_*.py and build_layout.py included."""
    index = json.loads((DATA / "campus.json").read_text())["buildings"]
    files = [DATA / n for n in ("layout.json", "campus.json", "osm.json", "osm_paths.json", "osm_all.json", "terrain.json", "ramps.json", "access.json", "graph_manual.json", "map_layers.json", "worksites_manual.json", "ref/indoor_routes.json")] + \
        [DATA / b["file"] for b in index] + [Path(m) for m in (__file__, build_layout.__file__, terrain.__file__)] + \
        sorted(Path(__file__).parent.glob("nav_*.py"))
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
    ways_in, ways_out = nav_entrances.osm_doors(osm["entrances"], build_layout.to_world)
    tags_at, shut_at, open_at = nav_entrances.tagged(ways_in + ways_out, nav_building.MANUAL["exits"])
    indoor = {}  # OSM level -> the indoor ways on it, world
    for w in osm["ways"]:
        if w.get("indoor") == "yes" and len(w["ring"]) > 1:
            for lv in nav_access.levels(w):
                indoor.setdefault(lv, []).append(LineString(build_layout.to_world(w["ring"])))
    indoor = {lv: shapely.union_all(ls) for lv, ls in indoor.items()}
    ref = DATA / "ref" / "indoor_routes.json"  # the university's own map of the corridors between buildings, by floor
    routes = json.loads(ref.read_text()) if ref.exists() else {}
    official = {}
    for r in routes.get("routes", []):
        official.setdefault(r["floor"], []).append(LineString(r["line"]))
    official = {f: shapely.union_all(ls) for f, ls in official.items()}
    secured = set(json.loads((DATA / "access.json").read_text())["secured"])
    rims = {b: Polygon(build_layout.to_world(f["ring"])).exterior
            for b, f in json.loads((DATA / "osm.json").read_text())["buildings"].items()}
    low, halls = {}, {}  # nav_entrances.low_floors() of every building; its corridors on the ground floor
    for b in (b for b in index if b["id"] in layout):
        plans, xf = json.loads((DATA / b["file"]).read_text()), layout[b["id"]]["floors"]
        mine = nav_entrances.low_floors(plans, xf)
        low |= mine
        zero = [f for f in plans["floors"] if f["id"] in xf and xf[f["id"]]["y"] == 0]
        halls[b["id"]] = shapely.union_all([nav_geometry.polygon(xf[f["id"]], s["polygon"]) for f in zero
                                            for s in f["spaces"] if s["kind"] in nav_building.WALK and len(s["polygon"]) > 2])
        if b["id"] not in rims and zero and zero[0]["id"] in mine:  # OSM draws Craigie Hall's blocks as one: go by their plans
            rims[b["id"]] = mine[zero[0]["id"]][0].boundary
    points = [p for p, _ in ways_in]
    mapped = {b: nav_entrances.doors_of(b, points, rims, h) for b, h in halls.items()}
    marks = nav_entrances.university(routes, json.loads((DATA / "map_layers.json").read_text())["layers"])
    more = nav_entrances.assign(marks, [points[i] for i in {i for l in mapped.values() for i in l}], low)
    print("doors only the university maps:", ", ".join(f"{b} {len(d)}" for b, d in sorted(more.items())))
    entrances = {b: [(points[i].x, points[i].y) for i in m] + more.get(b, []) for b, m in mapped.items()}
    nav_entrances.by_hand(entrances, nav_building.MANUAL["exits"])
    open_at |= nav_entrances.visited({b: ds for b, ds in entrances.items() if b not in secured}, marks, shut_at, tags_at)
    keyed = {r["space"] for r in nav_building.MANUAL["locked"]}

    def one(b):
        """Building b's graph, written to its file, and the line to print about it."""
        plans = nav_building.by_hand(json.loads((DATA / b["file"]).read_text()), layout[b["id"]]["floors"])
        xf = layout[b["id"]]["floors"]
        out =[(ways_out[i][0].x, ways_out[i][0].y, ways_out[i][1]["entrance"]) for i in nav_entrances.doors_of(b["id"], [p for p, _ in ways_out], rims, halls[b["id"]])]
        graph, lonely = build(b["id"], plans, layout[b["id"]], entrances[b["id"]], (world, ground) if b["id"] in measured else None, out)
        for n in graph["nodes"]:
            if n["kind"] == "exit" and tuple(n["point"]) in tags_at:
                n["osm"] = tags_at[tuple(n["point"])]
            if n["kind"] == "exit" and tuple(n["point"]) in open_at and "out" not in n and b["id"] not in secured:
                n["public"] = True
        locked = nav_access.lock(graph, plans, b["id"] in secured, shut_at, keyed)
        order = [f["id"] for f in sorted(plans["floors"], key=lambda f: f["order"])]
        home = Counter(n["floorId"] for n in graph["nodes"] if n["kind"] == "exit").most_common(1)
        shown = nav_access.public(graph, order, order.index(home[0][0]) if home else 0, indoor)
        shown += nav_access.routed(graph, {f["id"]: f["level"] for f in plans["floors"]}, official)
        nav_access.open_floor(graph)
        (DATA / "graph" / f"{b['id']}.json").write_text(json.dumps(graph, separators=(",", ":")))
        doors = [n for n in graph["nodes"] if n["kind"] == "door"]
        return graph, (f"{b['id']}: {len(graph['nodes'])} nodes, {len(graph['edges'])} edges, "
                       f"{sum('guess' in n for n in doors)}/{len(doors)} doors guessed, {len(lonely)} unconnected, {locked} locked edges, {shown} m public "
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
    listing = json.loads((DATA / "map_layers.json").read_text())["layers"]
    sites = [s for s in json.loads((DATA / "worksites_manual.json").read_text())["sites"] if listed(listing, s)]
    lanes, kerbs = nav_closed.lanes(sites, osm["ways"])
    ways = osm["ways"] + lanes
    every = json.loads((DATA / "osm_all.json").read_text())
    prints = [Polygon(r) for r in rims.values() if r.geom_type == "LinearRing"] + nav_plazas.houses(every["elements"], build_layout.to_world)
    ys = {fid: f["y"] for e in layout.values() for fid, f in e["floors"].items()}
    walks, shafts = {}, []  # floor id -> (its corridors, rooms, stairs), world: building links join where corridors meet; and nav_shafts.shared()'s
    walled = {t["spaces"][0]: frozenset(s.rsplit("/", 1)[0] for s in t["spaces"]) for t in nav_building.MANUAL["solid"]}
    apart = {}  # the two floors of such a pair -> the area of its first space
    for b in (b for b in index if b["id"] in placed):
        xf = layout[b["id"]]["floors"]
        for f in nav_building.by_hand(json.loads((DATA / b["file"]).read_text()), xf)["floors"]:
            if f["id"] in xf:
                walks[f["id"]] = areas(f, xf[f["id"]])
                apart |= {walled[s["id"]]: nav_geometry.polygon(xf[f["id"]], s["polygon"]) for s in f["spaces"] if s["id"] in walled}
                shafts += [(s["kind"], nav_geometry.polygon(xf[f["id"]], s["polygon"]), s["id"], f["id"]) for s in f["spaces"] if s["kind"] in ("stair", "elevator") and len(s["polygon"]) > 2]
    way_tags, node_tags = nav_osm.facts(ways, every["elements"])
    was = {b: len(g["nodes"]) for b, g in placed.items()}
    graph, snapped, exits = campus(placed, ys, ways, world, ground, t["datumM"] if t else None, walks, (way_tags, node_tags | kerbs),
                                   nav_plazas.plazas(every["elements"], build_layout.to_world, prints), [p.buffer(-0.5) for p in prints] + nav_plazas.fences(every["elements"], build_layout.to_world), shafts, apart)
    graph["osmDay"] = every["fetched"]
    for e in graph["edges"]:  # a link into a secured building is one of its ways in
        if "toBuildingId" in e and {e["from"].split("/")[0], e["toBuildingId"]} & secured:
            e["locked"] = True
    nav_access.gates(graph["edges"], {f"osm/{e['osm'][1:]}" for e in every["elements"] if e["osm"][0] == "n" and "gate" in e["tags"].get("barrier", "") and nav_access.shut(e["tags"])})
    nav_closed.mark(graph["edges"], {n["id"]: n["point"] for g in (graph, *placed.values()) for n in g["nodes"] if n["kind"] in ("outdoor", "exit")}, closed_areas(listing, sites))
    for b, n in was.items():
        if len(placed[b]["nodes"]) != n:
            (DATA / "graph" / f"{b}.json").write_text(json.dumps(placed[b], separators=(",", ":")))
    (DATA / "graph" / "campus.json").write_text(json.dumps(graph, separators=(",", ":")))
    links = Counter(frozenset((e["from"].split("/")[0], e["toBuildingId"])) for e in graph["edges"] if "toBuildingId" in e)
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
