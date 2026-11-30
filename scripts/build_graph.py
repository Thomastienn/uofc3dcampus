"""Indoor navigation graph per building -> data/graph/<ID>.json (schema/floorplan.ts NavGraph).

Usage: python3 scripts/build_graph.py [ID ...]   (no ids: every building in layout.json)

Points are world metres [x east, z south] (the viewer's ground plane), so floors line up.
- corridors: medial axis (centreline) of each floor's corridor polygons
- doors: the plans have none, so a room gets one where it shares the most wall with a corridor, and one
  to every room or stair it touches (the line between them is a door or an opening), costed ROOM_X
- stairs / elevators: linked to the next floor up with any where their polygons overlap
- exits: OSM entrances (the plans mark no doors) joined to the nearest ground-floor corridor point; buildings
  without any use corridor dead ends at the outer wall (or, failing that, the corridor point closest to it)
Rooms left with no edges are listed so they can be fixed by hand.

Then data/graph/campus.json joins the buildings: OSM walkways (data/osm_paths.json, from
`fetch_osm.py paths`), exit -> nearest walkway edges, and building_link edges where a corridor dead
end of one building meets a corridor of another on the same storey (bridges, tunnels).
"""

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

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

WALK = {"corridor"}
STEP = 0.4  # m, outline sampling for the medial axis
SPUR = 1.6  # m, medial-axis branches into corners shorter than this are dropped
SEG = 3.0  # m, longest corridor edge after simplification
WALL = 0.5  # m, gap between neighbouring space polygons still counted as one wall
DOOR_MIN = 0.8  # m of shared wall needed for a door
ROOM_X = 3.0  # cost per metre walked through a room, relative to a corridor
STAIR_M = 12.0  # metres-equivalent of one storey by stairs
LIFT_M = 20.0  # one storey by elevator, including the wait
EXIT_GAP = 3.0  # m, a corridor dead end this close to the outer wall is an exit
OUT_SEG = 20.0  # m, longest outdoor edge (exits snap to walkway nodes)
OUT_MIN = 30  # walkway pieces with fewer nodes are dropped: stubs that would strand an exit
SNAP = 60.0  # m, farthest an exit may be from a walkway
LINK_GAP = 6.0  # m, corridor dead end to another building's corridor counted as a bridge/tunnel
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


def shared_wall(a, b_grown):
    """Longest stretch of a's outline inside b_grown (b buffered by WALL): (length m, midpoint, wall angle
    atan2(dz, dx) at the midpoint) or (0, None, None)."""
    common = a.boundary.intersection(b_grown)
    parts = [g for g in shapely.get_parts(common) if g.geom_type == "LineString" and not g.is_empty]
    if not parts:
        return 0.0, None, None
    best = max(parts, key=lambda g: g.length)
    h = best.length / 2
    p, q = best.interpolate(max(0.0, h - 0.1)), best.interpolate(h + 0.1)
    return best.length, best.interpolate(h), math.atan2(q.y - p.y, q.x - p.x)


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

    corridor, dead = [], []  # per walkable part: node ids and their points; dead ends (c, node id)
    for part in parts:
        ids, segs = {}, skeleton(part)
        for p, q in segs:
            for c in (p, q):
                if c not in ids:
                    ids[c] = g.node(fid, c, "corridor")
            g.edge(ids[p], ids[q])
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
        nid = g.node(fid, (c.x, c.y), kind, s["id"], s["id"])
        rooms[s["id"]] = (p, nid)
        for grown, ids, pts in corridor:  # one door per corridor part it touches
            if not grown.intersects(p):
                continue
            length, mid, ang = shared_wall(p, grown)
            if length >= DOOR_MIN:
                nx, nz = -math.sin(ang), math.cos(ang)  # wall normal; flipped below to point out of the room
                if p.contains(Point(mid.x + 0.3 * nx, mid.y + 0.3 * nz)):
                    nx, nz = -nx, -nz
                d = g.node(fid, (mid.x, mid.y), "door", rot=round(math.atan2(nx, nz), 3))
                g.edge(nid, d)
                g.edge(d, attach(mid, grown, ids, pts))

    # the line between two rooms (or a room and a stair) is a door or an opening, the plans don't say
    # which: every touching pair is linked, at ROOM_X the length so routes keep to corridors when they can
    vals = list(rooms.values())
    grown = [p.buffer(WALL) for p, _ in vals]
    tree = shapely.STRtree(grown)
    for i, (p, nid) in enumerate(vals):
        for j in tree.query(p):
            if j <= i:
                continue
            # both ways: a room drawn inside another shares its whole outline, the outer one only a bit
            length, mid, _ = max(shared_wall(p, grown[j]), shared_wall(vals[j][0], grown[i]), key=lambda t: t[0])
            if length >= DOOR_MIN:
                d = g.node(fid, (mid.x, mid.y), "door")
                for a in (nid, vals[j][1]):
                    g.edge(a, d, meters=ROOM_X * math.dist(g.nodes[g.ids[a]]["point"], (mid.x, mid.y)))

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


def build(bid, d, entry, doors=()):
    g = Graph()
    floors = sorted((f for f in d["floors"] if f["id"] in entry["floors"] and f["spaces"]), key=lambda f: f["order"])
    ground = 0 if any(f["order"] == 0 for f in d["floors"] if f["id"] in entry["floors"]) else 1  # as the viewer stacks them
    # exits on the lowest floor from the ground up with corridors (SS, AB: floor 01 is a sliver with none)
    walk = [f["order"] for f in floors if any(s["kind"] in WALK for s in f["spaces"])]
    ground = min([o for o in walk if o >= ground] or walk or [ground])
    per_floor = [(f, build_floor(g, f, entry["floors"][f["id"]], f["order"] == ground, doors)) for f in floors]
    for kind, cost, acc in (("stair", STAIR_M, False), ("elevator", LIFT_M, True)):
        # each floor to the next one up that has any: a mezzanine without stairs doesn't break the shaft
        shafts = [[(p, n) for p, n in rooms.values() if g.nodes[g.ids[n]]["kind"] == kind] for _, rooms in per_floor]
        shafts = [s for s in shafts if s]
        for lo, hi in zip(shafts, shafts[1:]):
            for pa, na in lo:
                for pb, nb in hi:
                    if pa.intersection(pb).area > 0.3 * min(pa.area, pb.area):
                        g.edge(na, nb, kind, cost, acc)  # consecutive floors: one storey
    linked = {e["from"] for e in g.edges} | {e["to"] for e in g.edges}
    lonely = [n["id"] for n in g.nodes if n["id"] not in linked]
    return {"nodes": g.nodes, "edges": g.edges}, lonely


def storeys(index, layout):
    """Floor id -> storeys above the ground floor, as the viewer stacks them (building.ts levelIndex)."""
    out = {}
    for b in index:
        fl = [f for f in b["floors"] if b["id"] in layout and f["id"] in layout[b["id"]]["floors"]]
        has_g = any(f["order"] == 0 for f in fl)
        out |= {f["id"]: f["order"] - 1 if f["order"] >= 1 and not has_g else f["order"] for f in fl}
    return out


def campus(graphs, level, ways):
    """Graph joining placed buildings ({id: NavGraph}): outdoor walkways (OSM ways in world metres),
    exit -> nearest walkway edges, building_link edges between corridors of two buildings on one storey."""
    g = Graph()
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
            g.edge(n["id"], g.nodes[j[0]]["id"], meters=out[j[0]].distance(Point(n["point"])))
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
        near = [(o, m) for o, m, _ in near if o != bid and level.get(m["floorId"]) == level.get(n["floorId"])]
        if not near:
            continue
        o, m = min(near, key=lambda t: p.distance(Point(t[1]["point"])))
        if frozenset((n["id"], m["id"])) not in linked:
            linked.add(frozenset((n["id"], m["id"])))
            g.edge(n["id"], m["id"], "building_link", p.distance(Point(m["point"])), toBuildingId=o)
    return {"nodes": g.nodes, "edges": g.edges}, snapped, len(exits)


def main(ids):
    layout = json.loads((DATA / "layout.json").read_text())["buildings"]
    index = json.loads((DATA / "campus.json").read_text())["buildings"]
    (DATA / "graph").mkdir(exist_ok=True)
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
        graph, lonely = build(b["id"], json.loads((DATA / b["file"]).read_text()), layout[b["id"]], doors)
        graphs[b["id"]] = graph
        path.write_text(json.dumps(graph, separators=(",", ":")))
        print(f"{b['id']}: {len(graph['nodes'])} nodes, {len(graph['edges'])} edges, {len(lonely)} unconnected",
              (" e.g. " + ", ".join(lonely[:5])) if lonely else "")
    # buildings beside the main campus are not at their real place: keep them off the walkways
    placed = {b: g for b, g in graphs.items() if layout[b]["status"] == "placed"}
    ways = osm["ways"]
    graph, snapped, exits = campus(placed, storeys(index, layout), ways)
    (DATA / "graph" / "campus.json").write_text(json.dumps(graph, separators=(",", ":")))
    links = Counter(frozenset((e["from"].split("/")[0], e["toBuildingId"])) for e in graph["edges"] if e["kind"] == "building_link")
    no_exit = sorted(b for b, bg in placed.items() if not any(n["kind"] == "exit" for n in bg["nodes"]))
    print(f"campus: {len(ways)} OSM ways, {snapped}/{exits} exits on a walkway, {sum(links.values())} building links: "
          + ", ".join("-".join(sorted(k)) + (f" x{v}" if v > 1 else "") for k, v in sorted(links.items(), key=lambda t: sorted(t[0]))))
    if no_exit:
        print("no exit (ground floor has no corridors):", ", ".join(no_exit))


if __name__ == "__main__":
    main(set(sys.argv[1:]))
