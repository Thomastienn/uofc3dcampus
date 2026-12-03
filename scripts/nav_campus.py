"""Campus graph: OSM walkways, exits snapped onto them, building links, and the climb of those edges (see build_graph.py)."""

import json
import math
from collections import Counter
from pathlib import Path

import shapely
from shapely.geometry import Point

import build_layout  # lat/lon -> world metres
from nav_building import Graph

DATA = Path(__file__).resolve().parent.parent / "data"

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
