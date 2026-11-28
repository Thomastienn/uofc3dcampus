"""Indoor navigation graph per building -> data/graph/<ID>.json (schema/floorplan.ts NavGraph).

Usage: python3 scripts/build_graph.py [ID ...]   (no ids: every building in layout.json)

Points are world metres [x east, z south] (the viewer's ground plane), so floors line up.
- corridors: medial axis (centreline) of each floor's corridor polygons
- doors: the plans have none, so a room gets one where it shares the most wall with a corridor
  (or, failing that, with a neighbouring room that already has a door)
- stairs / elevators: linked to the floor above where their polygons overlap
Rooms left with no edges are listed so they can be fixed by hand.
"""

import json
import math
import sys
from pathlib import Path

import numpy as np
import shapely
from shapely.geometry import LineString, MultiPoint, Point, Polygon

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

WALK = {"corridor"}
STEP = 0.4  # m, outline sampling for the medial axis
SPUR = 1.6  # m, medial-axis branches into corners shorter than this are dropped
SEG = 3.0  # m, longest corridor edge after simplification
WALL = 0.5  # m, gap between neighbouring space polygons still counted as one wall
DOOR_MIN = 0.8  # m of shared wall needed for a door
STAIR_M = 12.0  # metres-equivalent of one storey by stairs
LIFT_M = 20.0  # one storey by elevator, including the wait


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
    """Longest stretch of a's outline inside b_grown (b buffered by WALL): (length m, midpoint) or (0, None)."""
    common = a.boundary.intersection(b_grown)
    parts = [g for g in shapely.get_parts(common) if g.geom_type == "LineString"]
    if not parts:
        return 0.0, None
    best = max(parts, key=lambda g: g.length)
    return best.length, best.interpolate(0.5, normalized=True)


def polygon(xf, ring):
    p = Polygon(to_world(xf, ring))
    return p if p.is_valid else p.buffer(0)


class Graph:
    def __init__(self):
        self.nodes, self.edges, self.ids = [], [], {}

    def node(self, fid, pt, kind, space=None, nid=None):
        nid = nid or f"{fid}/n{len(self.nodes)}"
        if nid not in self.ids:
            self.ids[nid] = len(self.nodes)
            n = {"id": nid, "floorId": fid, "point": [round(pt[0], 2), round(pt[1], 2)], "kind": kind}
            if space:
                n["spaceId"] = space
            self.nodes.append(n)
        return nid

    def edge(self, a, b, kind="walk", meters=None, accessible=True):
        if meters is None:
            meters = math.dist(self.nodes[self.ids[a]]["point"], self.nodes[self.ids[b]]["point"])
        self.edges.append({"from": a, "to": b, "kind": kind, "meters": round(meters, 2), "accessible": accessible})


def build_floor(g, floor, xf):
    """Corridor centrelines, room nodes and doors of one floor. Returns {space id: (polygon, node id)}."""
    fid = floor["id"]
    spaces = [(s, polygon(xf, s["polygon"])) for s in floor["spaces"] if len(s["polygon"]) > 2]
    spaces = [(s, p) for s, p in spaces if not p.is_empty]
    walk = shapely.union_all([p.buffer(WALL / 2) for s, p in spaces if s["kind"] in WALK]).buffer(-WALL / 2)
    parts = [p for p in shapely.get_parts(walk) if p.area > 1]

    corridor = []  # per walkable part: node ids and their points
    for part in parts:
        ids = {}
        for p, q in skeleton(part):
            for c in (p, q):
                if c not in ids:
                    ids[c] = g.node(fid, c, "corridor")
            g.edge(ids[p], ids[q])
        if not ids:  # too small for a medial axis: one node in the middle
            c = part.representative_point()
            ids[(c.x, c.y)] = g.node(fid, (c.x, c.y), "corridor")
        grown = part.buffer(WALL + 0.1)
        shapely.prepare(grown)
        corridor.append((grown, list(ids.values()), np.array(list(ids.keys()))))

    def attach(door, grown, ids, pts):
        """Edge from a door to the nearest corridor node it can see."""
        for i in np.argsort(np.hypot(*(pts - [door.x, door.y]).T)):
            if grown.contains(LineString([(door.x, door.y), pts[i]])):
                return ids[i]
        return ids[int(np.argmin(np.hypot(*(pts - [door.x, door.y]).T)))]

    rooms, doored = {}, set()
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
            length, mid = shared_wall(p, grown)
            if length >= DOOR_MIN:
                d = g.node(fid, (mid.x, mid.y), "door")
                g.edge(nid, d)
                g.edge(d, attach(mid, grown, ids, pts))
                doored.add(s["id"])

    # rooms reached through another room (offices inside a suite)
    grown = [p.buffer(WALL) for p, _ in rooms.values()]
    tree = shapely.STRtree(grown)
    keys = list(rooms)
    changed = True
    while changed:
        changed = False
        for sid, (p, nid) in rooms.items():
            if sid in doored:
                continue
            best = (DOOR_MIN, None, None)
            for j in tree.query(p):
                other = keys[j]
                if other in doored and other != sid:
                    length, mid = shared_wall(p, grown[j])
                    if length >= best[0]:
                        best = (length, mid, other)
            if best[2]:
                d = g.node(fid, (best[1].x, best[1].y), "door")
                g.edge(nid, d)
                g.edge(d, rooms[best[2]][1])
                doored.add(sid)
                changed = True
    return rooms


def build(bid, d, entry):
    g = Graph()
    floors = sorted((f for f in d["floors"] if f["id"] in entry["floors"] and f["spaces"]), key=lambda f: f["order"])
    per_floor = [(f, build_floor(g, f, entry["floors"][f["id"]])) for f in floors]
    for (_, ra), (_, rb) in zip(per_floor, per_floor[1:]):
        for kind, cost, acc in (("stair", STAIR_M, False), ("elevator", LIFT_M, True)):
            lo = [(g.nodes[g.ids[n]], p, n) for p, n in ra.values() if g.nodes[g.ids[n]]["kind"] == kind]
            hi = [(g.nodes[g.ids[n]], p, n) for p, n in rb.values() if g.nodes[g.ids[n]]["kind"] == kind]
            for _, pa, na in lo:
                for _, pb, nb in hi:
                    if pa.intersection(pb).area > 0.3 * min(pa.area, pb.area):
                        g.edge(na, nb, kind, cost, acc)  # consecutive floors: one storey
    linked = {e["from"] for e in g.edges} | {e["to"] for e in g.edges}
    lonely = [n["id"] for n in g.nodes if n["id"] not in linked]
    return {"nodes": g.nodes, "edges": g.edges}, lonely


def main(ids):
    layout = json.loads((DATA / "layout.json").read_text())["buildings"]
    index = json.loads((DATA / "campus.json").read_text())["buildings"]
    (DATA / "graph").mkdir(exist_ok=True)
    for b in index:
        if b["id"] not in layout or (ids and b["id"] not in ids):
            continue
        graph, lonely = build(b["id"], json.loads((DATA / b["file"]).read_text()), layout[b["id"]])
        (DATA / "graph" / f"{b['id']}.json").write_text(json.dumps(graph, separators=(",", ":")))
        print(f"{b['id']}: {len(graph['nodes'])} nodes, {len(graph['edges'])} edges, {len(lonely)} unconnected",
              (" e.g. " + ", ".join(lonely[:5])) if lonely else "")


if __name__ == "__main__":
    main(set(sys.argv[1:]))
