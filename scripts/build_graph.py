"""Indoor navigation graph per building -> data/graph/<ID>.json (schema/floorplan.ts NavGraph).

Usage: python3 scripts/build_graph.py [ID ...]   (no ids: every building in layout.json)
       python3 scripts/build_graph.py --check   (bake: names inputs changed since the last build, exit 3 if any)

Points are world metres [x east, z south] (the viewer's ground plane), so floors line up.
- corridors: medial axis (centreline) of each floor's corridor polygons
- doors: where two outlines are drawn on one line with no wall gap between (the plans' doors and
  openings): room -> corridor, and room -> room flagged `room`. Rooms the plans give no way in get the
  old guess: a door where they share the most wall with a corridor, and one to every room they touch
- steps: corridor edges across tread lines (stair_lines in a corridor, e.g. AD 199Z) are not accessible
- stairs / elevators: linked to the next floor up with any where their polygons overlap, with the `rise`
Edges hold facts only (length, rise, room, accessible); the viewer prices them per route profile (viewer/src/route/nav.ts).
- exits: OSM entrances (the plans mark no doors) joined to the nearest ground-floor corridor point; buildings
  without any use corridor dead ends at the outer wall (or, failing that, the corridor point closest to it);
  a building in data/floor_levels.json gets each door on the floor nearest the ground at it (B1 doors downhill)
Rooms left with no edges are listed so they can be fixed by hand.

Then data/graph/campus.json joins the buildings: OSM walkways (data/osm_paths.json, from
`fetch_osm.py paths`), exit -> nearest walkway edges, and building_link edges where a corridor dead
end of one building meets a corridor of another on the same storey (bridges, tunnels).
"""

import hashlib
import json
import math
import sys
from collections import Counter
from pathlib import Path

import numpy as np
import shapely
from shapely.geometry import LineString, MultiPoint, Point, Polygon

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_layout  # noqa: E402  lat/lon -> world metres
import terrain  # noqa: E402  ground heights, as the viewer draws them

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
STAMP = DATA / "graph" / "inputs.json"  # {input file: sha256} the graph was last built from

WALK = {"corridor"}
STEP = 0.4  # m, outline sampling for the medial axis
SPUR = 1.6  # m, medial-axis branches into corners shorter than this are dropped
SEG = 3.0  # m, longest corridor edge after simplification
WALL = 0.5  # m, gap between neighbouring space polygons still counted as one wall
DOOR_MIN = 0.8  # m of shared wall needed for a door
OPEN = 0.03  # m, outlines this close share a line: no wall, a door or opening (walls leave 0.07 m or more)
EXIT_GAP = 3.0  # m, a corridor dead end this close to the outer wall is an exit
OUT_SEG = 20.0  # m, longest outdoor edge (exits snap to walkway nodes)
OUT_MIN = 30  # walkway pieces with fewer nodes are dropped: stubs that would strand an exit
SNAP = 60.0  # m, farthest an exit may be from a walkway
LINK_GAP = 6.0  # m, corridor dead end to another building's corridor counted as a bridge/tunnel
SAME_Y = 0.5  # m, floors of two buildings this close in height are one storey for a bridge/tunnel
FLAT = 0.5  # m, most an exit or building_link edge may climb and still be step-free without a confirmed ramp
# confirmed step-free ramps (data/ramps.json, which viewer/bake/auditGround.ts also reads): {floor id, floor id} whose
# exit or building_link edges stay step-free past FLAT
RAMPS = {frozenset(r["floors"]) for r in json.loads((DATA / "ramps.json").read_text())["ramps"]}
# floors linked as one storey though their layout y differ, in place of a same-y link between those floors' buildings:
# Indoor Routes map "Uneven Building Connection"s, and the CHC-MFH pedway (MFH F02 is 6.0 m up, FLOOR_Y)
UNEVEN = {frozenset(("MFH/F01", "MT/FB1")), frozenset(("AD/F01", "PF/F02")), frozenset(("AB/F04", "CHE/F02")),
          frozenset(("CHC/F02", "MFH/F02"))}
DOOR_FIT = 2.0  # m, a measured building's OSM door this close to another corridor floor's height opens on that floor
NO_EXIT = {"EDC"}  # doors are on 01, drawn as one room without corridors or stairs: entered from EDT and PF instead
DOOR_OSM = 3.0  # m, an OSM entrance this close to a footprint belongs to that building
DOOR_REACH = 20.0  # m, farthest corridor point an OSM entrance may lead to


def to_world(xf, pts):
    """Page points -> world metres, same as viewer/src/geometry.ts toWorld."""
    c, s = math.cos(xf.get("rot", 0)), math.sin(xf.get("rot", 0))
    p = np.asarray(pts, float)
    return np.column_stack([xf["origin"][0] + (c * p[:, 0] - s * p[:, 1]) * xf["mpp"],
                            xf["origin"][1] + (s * p[:, 0] + c * p[:, 1]) * xf["mpp"]])


def skeleton(area):
    """Centreline of a walkable area: [(p, q)] segments of the medial axis, spurs pruned, simplified."""
    pts = shapely.get_coordinates(shapely.segmentize(area.boundary, STEP))
    edges = shapely.get_parts(shapely.voronoi_polygons(MultiPoint(pts), only_edges=True))
    edges = edges[shapely.contains_properly(area, edges)]  # Voronoi edges between opposite walls
    key = lambda c: (round(c[0], 3), round(c[1], 3))
    adj = {}
    for e in edges:
        a, b = map(key, shapely.get_coordinates(e))
        if a != b:
            adj.setdefault(a, set()).add(b)
            adj.setdefault(b, set()).add(a)

    def chain(a, b):
        """Walk from a through b along degree-2 nodes; returns the node list."""
        out = [a, b]
        while len(adj[out[-1]]) == 2 and out[-1] != a:
            out.append(next(n for n in adj[out[-1]] if n != out[-2]))
        return out

    length = lambda c: sum(math.dist(p, q) for p, q in zip(c, c[1:]))
    for _ in range(2):  # pruning a spur can expose another
        # find all spurs before removing any: a dead end forks into two corner spurs, drop both
        spurs = [c for c in (chain(v, next(iter(adj[v]))) for v in adj if len(adj[v]) == 1)
                 if len(adj[c[-1]]) >= 3 and length(c) < SPUR]
        for c in spurs:
            for p, q in zip(c, c[1:]):
                adj[p].discard(q), adj[q].discard(p)
        adj = {v: n for v, n in adj.items() if n}

    segs, seen = [], set()
    # start at junctions and dead ends, then at any node left (a loop around a courtyard has neither)
    for v in [v for v in adj if len(adj[v]) != 2] + list(adj):
        for n in adj[v]:
            if frozenset((v, n)) in seen:
                continue
            c = chain(v, n)
            seen.update(frozenset(e) for e in zip(c, c[1:]))
            line = LineString(c).simplify(0.3)
            if not area.buffer(0.05).contains(line):
                line = LineString(c)
            line = shapely.segmentize(line, SEG)
            cs = [key(p) for p in shapely.get_coordinates(line)]
            segs += [(p, q) for p, q in zip(cs, cs[1:]) if p != q]
    return segs


def walls(a, b_grown):
    """Stretches of a's outline inside b_grown (b buffered by WALL or OPEN), longest first:
    [(length m, midpoint, wall angle atan2(dz, dx) at the midpoint)]."""
    out = []
    for g in shapely.get_parts(shapely.line_merge(a.boundary.intersection(b_grown))):
        if g.geom_type != "LineString" or g.is_empty:
            continue
        h = g.length / 2
        p, q = g.interpolate(max(0.0, h - 0.1)), g.interpolate(h + 0.1)
        out.append((g.length, g.interpolate(h), math.atan2(q.y - p.y, q.x - p.x)))
    return sorted(out, key=lambda t: -t[0])


def shared_wall(a, b_grown):
    """Longest stretch of a's outline inside b_grown, see walls(), or (0, None, None)."""
    return (walls(a, b_grown) or [(0.0, None, None)])[0]


def facing(p, mid, ang):
    """rot of a door on p's outline at mid: local +z away from p."""
    nx, nz = -math.sin(ang), math.cos(ang)
    if p.contains(Point(mid.x + 0.3 * nx, mid.y + 0.3 * nz)):
        nx, nz = -nx, -nz
    return round(math.atan2(nx, nz), 3)


def treads(floor, xf):
    """Tread lines of a floor (its stair_lines paths) as world LineStrings."""
    prims = {p["id"]: p for p in floor.get("primitives", [])}
    out = []
    for i in (i for f in floor.get("features", []) if f["kind"] == "stair_lines" for i in f["shapeIds"]):
        run = []
        for c in prims[i]["commands"] + [["M", None, None]]:  # sentinel M flushes the last run
            if c[0] == "M":
                if len(run) > 1:
                    out.append(LineString(to_world(xf, run)))
                run = [c[1:3]]
            elif c[0] == "L":
                run.append(c[1:3])
            elif c[0] == "C":
                run.append(c[5:7])
    return out


def polygon(xf, ring):
    p = Polygon(to_world(xf, ring))
    return p if p.is_valid else p.buffer(0)


class Graph:
    def __init__(self):
        self.nodes, self.edges, self.ids = [], [], {}

    def node(self, fid, pt, kind, space=None, nid=None, **extra):
        nid = nid or f"{fid}/n{len(self.nodes)}"
        if nid not in self.ids:
            self.ids[nid] = len(self.nodes)
            n = {"id": nid, "floorId": fid, "point": [round(pt[0], 2), round(pt[1], 2)], "kind": kind, **extra}
            if space:
                n["spaceId"] = space
            self.nodes.append(n)
        return nid

    def edge(self, a, b, kind="walk", meters=None, accessible=True, **extra):
        if meters is None:
            meters = math.dist(self.nodes[self.ids[a]]["point"], self.nodes[self.ids[b]]["point"])
        self.edges.append({"from": a, "to": b, "kind": kind, "meters": round(meters, 2), "accessible": accessible, **extra})


def build_floor(g, floor, xf, ground=False, doors=()):
    """Corridor centrelines, room nodes and doors of one floor; on the ground floor, exits (at `doors`,
    world points of OSM entrances, if any). Returns {space id: (polygon, node id)}."""
    fid = floor["id"]
    spaces = [(s, polygon(xf, s["polygon"])) for s in floor["spaces"] if len(s["polygon"]) > 2]
    spaces = [(s, p) for s, p in spaces if not p.is_empty]
    walk = shapely.union_all([p.buffer(WALL / 2) for s, p in spaces if s["kind"] in WALK]).buffer(-WALL / 2)
    parts = [p for p in shapely.get_parts(walk) if p.area > 1]

    # treads in a corridor, clear of any stair space (a stair's run is often drawn past its outline): steps
    stairs = shapely.union_all([p for s, p in spaces if s["kind"] == "stair"]).buffer(WALL)
    steps = [t for t in treads(floor, xf) if walk.contains(t.interpolate(0.5, normalized=True)) and not stairs.intersects(t)]
    steps = shapely.union_all(steps) if steps else None
    corridor, dead = [], []  # per walkable part: node ids and their points; dead ends (c, node id)
    for part in parts:
        ids, segs = {}, skeleton(part)
        for p, q in segs:
            for c in (p, q):
                if c not in ids:
                    ids[c] = g.node(fid, c, "corridor")
            g.edge(ids[p], ids[q], accessible=steps is None or not steps.intersects(LineString([p, q])))
        if not ids:  # too small for a medial axis: one node in the middle
            c = part.representative_point()
            ids[(c.x, c.y)] = g.node(fid, (c.x, c.y), "corridor")
        deg = Counter(c for seg in segs for c in seg)
        dead += [(c, nid) for c, nid in ids.items() if deg[c] <= 1]
        grown = part.buffer(WALL + 0.1)
        shapely.prepare(grown)
        corridor.append((grown, list(ids.values()), np.array(list(ids.keys()))))

    def attach(door, grown, ids, pts):
        """Edge from a door to the nearest corridor node it can see."""
        for i in np.argsort(np.hypot(*(pts - [door.x, door.y]).T)):
            if grown.contains(LineString([(door.x, door.y), pts[i]])):
                return ids[i]
        return ids[int(np.argmin(np.hypot(*(pts - [door.x, door.y]).T)))]

    rooms = {}
    for s, p in spaces:
        if s["kind"] in WALK:
            continue
        c = p.centroid if p.contains(p.centroid) else p.representative_point()
        kind = s["kind"] if s["kind"] in ("stair", "elevator") else "space"
        rooms[s["id"]] = (p, g.node(fid, (c.x, c.y), kind, s["id"], s["id"]))
    keys = list(rooms)
    vals = [rooms[k] for k in keys]

    def corridor_door(i, mid, ang, rot=True):
        """Door from room i to the corridor part at mid; rot (a door leaf in the viewer) only if the plan draws it."""
        part = next((c for c in corridor if c[0].contains(mid)), None)
        if part is None:
            return
        onto.add((i, id(part)))
        d = g.node(fid, (mid.x, mid.y), "door", **({"rot": facing(vals[i][0], mid, ang)} if rot else {}))
        g.edge(vals[i][1], d)
        g.edge(d, attach(mid, *part))

    onto = set()  # (room, corridor part) pairs with a door
    links = {i: set() for i in range(len(vals))}  # room -> rooms it opens into

    def room_door(i, j, mid, ang, rot=True):
        d = g.node(fid, (mid.x, mid.y), "door", **({"rot": facing(vals[i][0], mid, ang)} if rot else {}))
        for a in (i, j):
            g.edge(vals[a][1], d, room=True)  # flagged so the viewer can price routes to keep to corridors
        links[i].add(j), links[j].add(i)

    # doors and openings: where a room's outline is drawn on a corridor's or another room's, no wall gap between
    cor = shapely.union_all([p for s, p in spaces if s["kind"] in WALK]).buffer(OPEN)
    tree = shapely.STRtree([p for p, _ in vals])
    for i, (p, _) in enumerate(vals):
        for length, mid, ang in walls(p, cor):
            if length >= DOOR_MIN:
                corridor_door(i, mid, ang)
        for j in tree.query(p.buffer(OPEN)):
            if j <= i:
                continue
            q = vals[j][0]
            # both ways: a room drawn inside another shares its whole outline, the outer one only a bit
            found = max(walls(p, q.buffer(OPEN)), walls(q, p.buffer(OPEN)), key=lambda w: sum(t[0] for t in w))
            for length, mid, ang in found:
                if length >= DOOR_MIN:
                    room_door(i, j, mid, ang)

    # rooms the plans give no way in: cut off, through drawn doors, from the floor's main part. Guess for them (no rot: no door leaf drawn): a door on the longest wall shared with
    # each corridor part, and one to every room they touch
    on = {n["id"] for n in g.nodes if n["floorId"] == fid}
    root = {n: n for n in on}

    def find(n):
        while root[n] != n:
            root[n] = root[root[n]]
            n = root[n]
        return n

    for e in g.edges:
        if e["from"] in on:
            root[find(e["from"])] = find(e["to"])
    size = Counter(find(n) for n in on)
    main = size.most_common(1)[0][0]
    seen = {i for i, (_, n) in enumerate(vals) if find(n) == main}
    grown = [p.buffer(WALL) for p, _ in vals]
    for i in (i for i in range(len(vals)) if i not in seen):
        p = vals[i][0]
        for part in corridor:
            if (i, id(part)) not in onto and part[0].intersects(p):
                length, mid, ang = shared_wall(p, part[0])
                if length >= DOOR_MIN:
                    corridor_door(i, mid, ang, rot=False)
        for j in tree.query(grown[i]):
            if j != i and j not in links[i]:
                length, mid, ang = max(shared_wall(p, grown[j]), shared_wall(vals[j][0], grown[i]), key=lambda t: t[0])
                if length >= DOOR_MIN:
                    room_door(i, j, mid, ang, rot=False)

    if ground and corridor:
        cs = [(tuple(c), nid) for _, ids, pts in corridor for c, nid in zip(pts, ids)]
        ends = []
        for q in doors:
            c, nid = min(cs, key=lambda t: math.dist(t[0], q))
            if math.dist(c, q) < DOOR_REACH:
                ends.append((nid, q))
        if not ends:  # no OSM entrance: guess
            outline = shapely.union_all([p.buffer(WALL) for _, p in spaces]).buffer(-WALL)
            rim = shapely.union_all([q.exterior for q in shapely.get_parts(outline)])  # outer walls; courtyards ignored
            near = [(c, nid) for c, nid in dead if rim.distance(Point(c)) < EXIT_GAP]
            near = near or [min(cs, key=lambda t: rim.distance(Point(t[0])))]  # no corridor reaches an outer wall
            ends = [(nid, shapely.get_coordinates(shapely.shortest_line(rim, Point(c)))[0]) for c, nid in near]
        for nid, q in ends:
            g.edge(nid, g.node(fid, q, "exit"))
    return rooms


def build(bid, d, entry, doors=(), heights=None):
    """Graph of one building. heights (world {floor id: y}, ground(x, z)): its floor 01 height is measured, so an
    OSM door opens on the floor with corridors nearest the ground there if within DOOR_FIT (B1 doors downhill)."""
    g = Graph()
    xf = entry["floors"]
    floors = sorted((f for f in d["floors"] if f["id"] in xf and f["spaces"]), key=lambda f: f["order"])
    # exits on the lowest floor from the ground up with corridors (SS, AB: floor 01 is a sliver with none)
    walk = [f["id"] for f in floors if any(s["kind"] in WALK for s in f["spaces"])]
    ground = min([y for y in (xf[f]["y"] for f in walk) if y >= 0] or [xf[f]["y"] for f in walk] or [0])
    on = {f["id"]: doors for f in floors if xf[f["id"]]["y"] == ground}
    if heights and doors and walk:
        world, y = heights
        home, on = next(iter(on)), {}
        near = {f["id"]: shapely.union_all([polygon(xf[f["id"]], s["polygon"]) for s in f["spaces"]
                                            if s["kind"] in WALK and len(s["polygon"]) > 2]) for f in floors}
        for q in doors:  # half DOOR_REACH from a corridor's outline: its centreline is then within DOOR_REACH
            fit = [f for f in walk if abs(world[f] - y(*q)) <= DOOR_FIT and near[f].distance(Point(q)) < DOOR_REACH / 2]
            on.setdefault(min(fit, key=lambda f: abs(world[f] - y(*q))) if fit else home, []).append(q)
    if bid in NO_EXIT:
        on = {}
    per_floor = [(f, build_floor(g, f, xf[f["id"]], f["id"] in on, on.get(f["id"], ()))) for f in floors]
    for kind, acc in (("stair", False), ("elevator", True)):
        # each floor to the next one up that has any: a mezzanine without stairs doesn't break the shaft
        shafts = [[(p, n, xf[f["id"]]["y"]) for p, n in rooms.values() if g.nodes[g.ids[n]]["kind"] == kind]
                  for f, rooms in per_floor]
        shafts = [s for s in shafts if s]
        for lo, hi in zip(shafts, shafts[1:]):
            for pa, na, ya in lo:
                for pb, nb, yb in hi:
                    if pa.intersection(pb).area > 0.3 * min(pa.area, pb.area):
                        g.edge(na, nb, kind, accessible=acc, rise=round(yb - ya, 2))
    linked = {e["from"] for e in g.edges} | {e["to"] for e in g.edges}
    lonely = [n["id"] for n in g.nodes if n["id"] not in linked]
    return {"nodes": g.nodes, "edges": g.edges}, lonely


def climb(a, b, rise):
    """Facts of an edge a -> b that climbs `rise` m: the rise, and not step-free past FLAT unless a confirmed ramp."""
    rise = float(rise)  # node points can be numpy floats, whose bools json cannot write
    ramp = frozenset(n.rsplit("/", 1)[0] for n in (a, b)) in RAMPS  # node id -> its floor id
    return {"rise": round(rise, 2), "accessible": abs(rise) <= FLAT or ramp}


def campus(graphs, ys, ways, world, ground):
    """Graph joining placed buildings ({id: NavGraph}): outdoor walkways (OSM ways in world metres),
    exit -> nearest walkway edges, building_link edges between corridors of two buildings on one storey
    (floor heights ys {floor id: m above its building's ground floor} within SAME_Y). Exit and building_link edges
    get their climb(): world {floor id: world y} on the building side, ground(x, z) at the walkway."""
    g = Graph()
    partner = {(f, o.split("/")[0]) for p in UNEVEN for f, o in (tuple(p), tuple(p)[::-1])}

    def storey(a, b):
        """Floors a, b of two buildings are linked: an UNEVEN pair, else within SAME_Y unless UNEVEN pairs them otherwise."""
        if frozenset((a, b)) in UNEVEN:
            return True
        return abs(ys[a] - ys[b]) <= SAME_Y and (a, b.split("/")[0]) not in partner and (b, a.split("/")[0]) not in partner

    for w in ways:
        pts = build_layout.to_world(w["ring"])
        prev = g.node("outdoor", pts[0], "outdoor", nid=f"osm/{w['nodes'][0]}")
        for i in range(1, len(pts)):
            k = max(1, math.ceil(math.dist(pts[i - 1], pts[i]) / OUT_SEG - 1e-6))
            for j in range(1, k + 1):
                nid = f"osm/{w['nodes'][i]}" if j == k else f"osm/{w['id']}/{i}.{j}"
                cur = g.node("outdoor", pts[i - 1] + (pts[i] - pts[i - 1]) * j / k, "outdoor", nid=nid)
                if cur != prev:
                    g.edge(prev, cur, accessible=w["highway"] != "steps")
                prev = cur
    adj = {}
    for e in g.edges:
        adj.setdefault(e["from"], set()).add(e["to"]), adj.setdefault(e["to"], set()).add(e["from"])
    keep, seen = set(), set()
    for n in g.nodes:
        if n["id"] in seen:
            continue
        piece, todo = {n["id"]}, [n["id"]]
        while todo:
            for v in adj.get(todo.pop(), ()):
                if v not in piece:
                    piece.add(v), todo.append(v)
        seen |= piece
        if len(piece) >= OUT_MIN:
            keep |= piece
    g.nodes = [n for n in g.nodes if n["id"] in keep]
    g.edges = [e for e in g.edges if e["from"] in keep]
    g.ids = {n["id"]: i for i, n in enumerate(g.nodes)}

    out = [Point(n["point"]) for n in g.nodes]
    tree = shapely.STRtree(out)
    exits = [n for bg in graphs.values() for n in bg["nodes"] if n["kind"] == "exit"]
    snapped = 0
    for n in exits:
        j = tree.query_nearest(Point(n["point"]), max_distance=SNAP) if out else []
        if len(j):
            w = g.nodes[j[0]]
            g.edge(n["id"], w["id"], meters=out[j[0]].distance(Point(n["point"])),
                   **climb(n["id"], w["id"], ground(*w["point"]) - world[n["floorId"]]))
            snapped += 1

    corr = []  # (building, node, corridor-only degree)
    for bid, bg in graphs.items():
        deg = Counter()
        kind = {n["id"]: n["kind"] for n in bg["nodes"]}
        for e in bg["edges"]:
            if kind[e["from"]] == kind[e["to"]] == "corridor":
                deg.update((e["from"], e["to"]))
        corr += [(bid, n, deg[n["id"]]) for n in bg["nodes"] if n["kind"] == "corridor"]
    ctree = shapely.STRtree([Point(n["point"]) for _, n, _ in corr])
    linked = set()
    for bid, n, d in corr:
        if d > 1:
            continue
        p = Point(n["point"])
        near = [corr[j] for j in ctree.query(p, predicate="dwithin", distance=LINK_GAP)]
        near = [(o, m) for o, m, _ in near if o != bid and storey(n["floorId"], m["floorId"])]
        if not near:
            continue
        o, m = min(near, key=lambda t: p.distance(Point(t[1]["point"])))
        if frozenset((n["id"], m["id"])) not in linked:
            linked.add(frozenset((n["id"], m["id"])))
            g.edge(n["id"], m["id"], "building_link", p.distance(Point(m["point"])), toBuildingId=o,
                   **climb(n["id"], m["id"], world[m["floorId"]] - world[n["floorId"]]))
    return {"nodes": g.nodes, "edges": g.edges}, snapped, len(exits)


def input_hashes():
    """{file name: sha256} of every file the graph is built from, this script and build_layout.py included."""
    index = json.loads((DATA / "campus.json").read_text())["buildings"]
    files = [DATA / n for n in ("layout.json", "campus.json", "osm.json", "osm_paths.json", "terrain.json", "ramps.json")] + \
        [DATA / b["file"] for b in index] + [Path(__file__), Path(build_layout.__file__), Path(terrain.__file__)]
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
    entrances = [Point(p) for p in build_layout.to_world(osm["entrances"])] if osm["entrances"] else []
    rims = {b: Polygon(build_layout.to_world(f["ring"])).exterior
            for b, f in json.loads((DATA / "osm.json").read_text())["buildings"].items()}
    graphs = {}
    for b in index:
        if b["id"] not in layout:
            continue
        path = DATA / "graph" / f"{b['id']}.json"
        if ids and b["id"] not in ids:
            if path.exists():
                graphs[b["id"]] = json.loads(path.read_text())
            continue
        doors = [(p.x, p.y) for p in entrances if b["id"] in rims and rims[b["id"]].distance(p) < DOOR_OSM]
        graph, lonely = build(b["id"], json.loads((DATA / b["file"]).read_text()), layout[b["id"]], doors,
                              (world, ground) if b["id"] in measured else None)
        graphs[b["id"]] = graph
        path.write_text(json.dumps(graph, separators=(",", ":")))
        doors = [n for n in graph["nodes"] if n["kind"] == "door"]
        print(f"{b['id']}: {len(graph['nodes'])} nodes, {len(graph['edges'])} edges, "
              f"{sum('rot' not in n for n in doors)}/{len(doors)} doors guessed, {len(lonely)} unconnected",
              (" e.g. " + ", ".join(lonely[:5])) if lonely else "")
    # buildings beside the main campus are not at their real place: keep them off the walkways
    placed = {b: g for b, g in graphs.items() if layout[b]["status"] == "placed"}
    ways = osm["ways"]
    ys = {fid: f["y"] for e in layout.values() for fid, f in e["floors"].items()}
    graph, snapped, exits = campus(placed, ys, ways, world, ground)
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
              "[ID ...], 4-7 min for all) if the change can move rooms, corridors, doors or links" if why else "data/graph/ is up to date")
        sys.exit(3 if why else 0)
    main(set(sys.argv[1:]))
