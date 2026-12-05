"""Navigation graph of one building: corridors, rooms, doors, exits, stairs and elevators (see build_graph.py)."""

import math
from collections import Counter

import numpy as np
import shapely
from shapely.geometry import LineString, Point

from nav_geometry import doorway, facing, ink, polygon, shared_wall, skeleton, step_lines, treads, walls

WALK = {"corridor"}
WALL = 0.5  # m, gap between neighbouring space polygons still counted as one wall
DOOR_MIN = 0.8  # m of shared wall needed for a door
DOOR_MAX = 2.0  # m, widest opening that is a doorway (a double door); wider is open floor: no door leaf
OPEN = 0.03  # m, outlines this close share a line: no wall, a door or opening (walls leave 0.07 m or more)
EXIT_GAP = 3.0  # m, a corridor dead end this close to the outer wall is an exit
DOOR_FIT = 2.0  # m, a measured building's OSM door this close to another corridor floor's height opens on that floor
NO_EXIT = {"EDC"}  # doors are on 01, drawn as one room without corridors or stairs: entered from EDT and PF instead
DOOR_REACH = 20.0  # m, farthest corridor point an OSM entrance may lead to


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

    # step sets in a corridor, clear of any stair space (a stair's run is often drawn past its outline); the layer's
    # ramp ends and rails are not steps
    stairs = shapely.union_all([p for s, p in spaces if s["kind"] == "stair"]).buffer(WALL)
    steps = step_lines([t for t in treads(floor, xf) if walk.contains(t.interpolate(0.5, normalized=True)) and not stairs.intersects(t)])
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

    # doors and openings: where a room's outline is drawn on a corridor's or another room's, no wall gap between.
    # A door leaf (rot) only in a doorway: a break, up to DOOR_MAX wide, in a wall that goes on past both ends
    drawn = ink([p for _, p in spaces], WALL)
    leaf = lambda run, runs: run[0] <= DOOR_MAX and doorway(drawn, *run, [r for r in runs if r is not run])  # noqa: E731
    both = lambda p, q: max(walls(p, q.buffer(OPEN)), walls(q, p.buffer(OPEN)), key=lambda w: sum(t[0] for t in w))  # noqa: E731
    cor = shapely.union_all([p for s, p in spaces if s["kind"] in WALK]).buffer(OPEN)
    tree = shapely.STRtree([p for p, _ in vals])
    for i, (p, _) in enumerate(vals):
        found = walls(p, cor)
        for run in found:
            if run[0] >= DOOR_MIN:
                corridor_door(i, run[1], run[2], rot=leaf(run, found))
        for j in tree.query(p.buffer(OPEN)):
            if j <= i:
                continue
            # both ways: a room drawn inside another shares its whole outline, the outer one only a bit
            found = both(p, vals[j][0])
            for run in found:
                if run[0] >= DOOR_MIN:
                    room_door(i, j, run[1], run[2], rot=leaf(run, found))

    # corridor to corridor: a door leaf in each doorway where two corridors' outlines meet (doors across a corridor);
    # open floor between them stays open, the walk is one part either way
    cors = [p for s, p in spaces if s["kind"] in WALK]
    for a, p in enumerate(cors):
        for q in cors[a + 1:]:
            found = both(p, q) if shapely.dwithin(p, q, OPEN) else []
            for length, mid, ang in (r for r in found if r[0] >= DOOR_MIN and leaf(r, found)):
                part = next((c for c in corridor if c[0].contains(mid)), None)
                if part is not None:
                    g.edge(g.node(fid, (mid.x, mid.y), "door", rot=facing(p, mid, ang)), attach(mid, *part))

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
