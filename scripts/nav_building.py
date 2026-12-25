"""Navigation graph of one building: corridors, rooms, doors, exits, stairs and elevators (see build_graph.py)."""

import json
import math
import re
from collections import Counter
from pathlib import Path

import numpy as np
import shapely
from shapely.geometry import LineString, Point

import nav_guess
from nav_access import STAFF
from nav_doors import DOOR_MIN, OPEN, SHUT, WALK, across, openings, outlines
from nav_geometry import CLEAR, bends, cuts, facing, lookout, mend, on_top, polygon, sees, shared_wall, skeleton, step_lines, treads

WALL = 0.5  # m, gap between neighbouring space polygons still counted as one wall
THICK = 2.0  # m, the thickest wall between a room and what it opens into, for a room that would have no way in otherwise
EXIT_GAP = 3.0  # m, a corridor dead end this close to the outer wall is an exit
DOOR_FIT = 2.0  # m, a measured building's OSM door this close to another corridor floor's height opens on that floor
DOOR_REACH = 20.0  # m, farthest corridor point an OSM entrance may lead to
IN_REACH = 10.0  # m, farthest corridor or stair a way in leads to before the room it stands on: a vestibule or lobby drawn as a room
PRIVATE = re.compile(r"\d[UVW]$")  # rooms no entrance leads through: staff rooms (nav_access.STAFF) and washrooms, by their number's last letter
OUT_REACH = 5.0  # m, farthest room, stair or corridor a way out (OSM entrance=exit or emergency) may lead from
OUT_SLACK = 1.0  # m, a corridor or stair this much farther than the nearest room is still what the way out leads from
SHAFT = 3.0  # m, side of the square a hand-read stair or elevator covers (trace_raster.py SHAFT_M)
OVER = 0.3  # share of the smaller of two stairs or elevators drawn on each other that makes them one
SKIP = 1  # floors a stair or elevator may pass without being drawn there
TOUCH = 0.5  # m, stairs of two floors this close are flights of one
BESIDE = 5.0  # m, farthest stairs of the same number on two floors are drawn apart
NUMBER = re.compile(r"(\d\d)[A-Z]$")  # what a stair's numbers on every floor share: 28Y, 128Y
MANUAL = json.loads((Path(__file__).resolve().parent.parent / "data" / "graph_manual.json").read_text())
SAME_DOOR = 3.0  # m, a guessed exit this close to a way out is that door, so no way in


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


def by_hand(plans, floors, facts=MANUAL):
    """A building's plans with what was read by eye (data/graph_manual.json) in them: space kinds, stairs, elevators and
    whole halls the data lacks, and each floor's `doors` and `solid` lines. floors: its layout entry's."""
    kinds = {k["space"]: k["kind"] for k in facts["kinds"]}
    for f in (f for f in plans["floors"] if f["id"] in floors):
        xf = floors[f["id"]]
        c, s, (ox, oy) = math.cos(xf.get("rot", 0)), math.sin(xf.get("rot", 0)), xf["origin"]
        page = lambda x, z: [(c * (x - ox) + s * (z - oy)) / xf["mpp"], (c * (z - oy) - s * (x - ox)) / xf["mpp"]]  # noqa: E731
        halls = [h for h in facts["halls"] if h["floor"] == f["id"]]
        if halls:  # the plan draws the floor as one room: its corridors are the lines read
            f["spaces"] = [sp for sp in f["spaces"] if sp["id"] not in {h["instead"] for h in halls}]
            for i, (h, line) in enumerate((h, line) for h in halls for line in h["lines"]):
                run = LineString([page(*p) for p in line]).buffer(h["wide"] / 2 / xf["mpp"], cap_style="square", join_style="mitre")
                f["spaces"].append({"id": f"{f['id']}/h{i}", "label": None, "kind": "corridor", "polygon": [list(c) for c in run.exterior.coords[:-1]]})
        for sp in f["spaces"]:
            sp["kind"] = kinds.get(sp["id"], sp["kind"])
        h = SHAFT / 2 / xf["mpp"]
        for i, t in enumerate(t for t in facts["shafts"] if f["id"] in t["floors"]):
            x, y = page(*t["at"])
            f["spaces"].append({"id": f"{f['id']}/m{i}", "label": None, "kind": t["kind"],
                                "polygon": [[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]]})
        f["doors"] = [d for d in facts["doors"] if d["space"].rsplit("/", 1)[0] == f["id"]]
        f["solid"] = [set(s["spaces"]) for s in facts["solid"]]
    return plans


def groups(g, on):
    """Union-find over the edges among node ids `on`: find(n) -> its group's root; find.root to join two roots."""
    root = {n: n for n in on}

    def find(n):
        while root[n] != n:
            root[n] = root[root[n]]
            n = root[n]
        return n

    for e in g.edges:
        if e["from"] in on and e["to"] in on:
            root[find(e["from"])] = find(e["to"])
    find.root = root
    return find


def build_floor(g, floor, xf, guess=False, doors=(), outs=()):
    """Corridor centrelines, room nodes and doors of one floor, and its exits at `doors`, world points (x, z) of the entrances
    mapped on it; guess: no source maps a door of this building, so guess them here; outs: its doors that only let people out,
    (x, z, "exit" | "emergency"). Every door and exit no source draws is marked `guess`.
    Returns {space id: (polygon, node id)}."""
    fid = floor["id"]
    spaces, walk, parts = outlines(floor, xf)

    # step sets in a corridor, clear of any stair space (a stair's run is often drawn past its outline); the layer's
    # ramp ends and rails are not steps
    stairs = shapely.union_all([p for s, p in spaces if s["kind"] == "stair"]).buffer(WALL)
    steps = step_lines([t for t in treads(floor, xf) if walk.contains(t.interpolate(0.5, normalized=True)) and not stairs.intersects(t)])
    steps = shapely.union_all(steps) if steps else None
    first, solid = len(g.edges), []  # this floor's edges start here; the walkable parts, as in corridor
    corridor, dead = [], []  # per walkable part: node ids and their points; dead ends (c, node id)
    for part in parts:
        ids, segs = {}, skeleton(part)
        segs += mend(part, segs)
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
        grown, tight = part.buffer(WALL + 0.1), part.buffer(OPEN + 0.02)  # grown: finds a room's corridor; tight: walls
        shapely.prepare(grown), shapely.prepare(tight)
        corridor.append((grown, tight, list(ids.values()), np.array(list(ids.keys()))))
        solid.append(part)

    joined = {}  # id() of a corridor part's node ids -> the doors and exits on it

    def attach(door, d, grown, tight, ids, pts):
        """Edge from door node d to the nearest corridor node it can see, else around the corridor's corners to the nearest.
        A guessed door off the corridor (through a wall) reaches it straight across."""
        q = (door.x, door.y)
        area = tight if tight.contains(door) else tight.union(door.buffer(tight.distance(door) + 0.05))
        shapely.prepare(area)
        near = np.argsort(np.hypot(*(pts - q).T))
        to = next((i for i in near if sees(area, q, tuple(pts[i]))), None)
        way = [] if to is not None else bends(area, q, tuple(pts[near[0]])) or []
        joined.setdefault(id(ids), []).append(d)
        via(d, way, ids[near[0] if to is None else to], "corridor")

    def via(a, way, b, kind, **extra):
        """Edges a -> b through new nodes at the bends `way`."""
        chain = [a] + [g.node(fid, w, kind) for w in way] + [b]
        for x, y in zip(chain, chain[1:]):
            g.edge(x, y, **extra)

    labels = {s["id"]: s.get("label") or "" for s, _ in spaces}
    rooms, free = {}, {}  # free: node id -> its room less the rooms drawn on top of it (offices in a suite)
    others = [p for s, p in spaces if s["kind"] not in WALK]
    within = shapely.STRtree(others)
    for s, p in spaces:
        if s["kind"] in WALK:
            continue
        cut = p.difference(shapely.union_all(on_top(p, [q for q in within.geometries[within.query(p)] if q.area < p.area])))
        cut = p if cut.is_empty else cut
        c = cut.centroid if cut.contains(cut.centroid) else cut.representative_point()
        kind = s["kind"] if s["kind"] in ("stair", "elevator") else "space"
        rooms[s["id"]] = (p, g.node(fid, (c.x, c.y), kind, s["id"], s["id"]))
        free[rooms[s["id"]][1]] = cut
    keys = list(rooms)
    vals = [rooms[k] for k in keys]

    def leaf(p, mid, ang, wide):
        """rot and w of a door node on p's outline: a door leaf in the viewer, only for a doorway `wide` m wide."""
        return {"rot": facing(p, mid, ang), "w": round(wide, 2)} if wide else {}

    def corridor_door(i, mid, ang, wide=0, **said):
        """Door from room i to the corridor part at mid; wide: the doorway's width if the plan draws one."""
        part = next((c for c in corridor if c[0].contains(mid)), None)
        if part is None:
            return
        onto.add((i, id(part)))
        d = g.node(fid, (mid.x, mid.y), "door", **leaf(vals[i][0], mid, ang, wide), **said)
        g.edge(vals[i][1], d)
        attach(mid, d, *part)

    onto = set()  # (room, corridor part) pairs with a door
    links = {i: set() for i in range(len(vals))}  # room -> rooms it opens into

    def room_door(i, j, mid, ang, wide=0, **said):
        d = g.node(fid, (mid.x, mid.y), "door", **leaf(vals[i][0], mid, ang, wide), **said)
        for a in (i, j):
            g.edge(vals[a][1], d, **({} if stair[i] and stair[j] else {"room": True}))  # flagged so the viewer can price routes to keep to corridors
        links[i].add(j), links[j].add(i)

    cors = [p for s, p in spaces if s["kind"] in WALK]
    plan = shapely.STRtree([p for _, p in spaces])
    stair = [g.nodes[g.ids[n]]["kind"] == "stair" for _, n in vals]
    tree = shapely.STRtree([p for p, _ in vals])
    drawn = []  # (space, space, x, z) of each door the plan draws: rooms by their place in vals, then the corridor parts
    for i, j, mid, ang, wide in openings(spaces, walk):
        if j is None:
            corridor_door(i, mid, ang, wide)
            k = next((k for k, c in enumerate(corridor) if c[0].contains(mid)), None)
            drawn += [] if k is None else [(i, len(vals) + k, mid.x, mid.y)]
        elif {keys[i], keys[j]} not in floor.get("solid", ()):
            room_door(i, j, mid, ang, wide)
            drawn.append((i, int(j), mid.x, mid.y))

    for t in floor.get("doors", ()):  # read by eye, off the traced outlines: straight across to the nearest corridor
        q = Point(t["at"])
        d = g.node(fid, t["at"], "door")
        g.edge(rooms[t["space"]][1], d)
        attach(q, d, *min(corridor, key=lambda c: c[1].distance(q)))

    # corridor to corridor: a door leaf in each doorway where two corridors' outlines meet (doors across a corridor);
    # open floor between them stays open, the walk is one part either way
    for a, p in enumerate(cors):
        for q in cors[a + 1:]:
            for length, mid, ang in across(plan, p, q, shut="walls" not in floor):
                on = [c for c, part in zip(corridor, solid) if shapely.dwithin(part, mid, SHUT)]  # both corridors, where they are two parts
                if on:
                    d = g.node(fid, (mid.x, mid.y), "door", **leaf(p, mid, ang, length))
                    for part in on:
                        attach(mid, d, *part)

    # corridor pieces a wall apart with no way between them on this floor (the wall is a threshold or glazing line the plan
    # draws, or its door is not drawn): guess an opening on their longest close stretch. Their centrelines stay apart
    find = groups(g, {n["id"] for n in g.nodes if n["floorId"] == fid})
    close = sorted((parts[a].distance(parts[b]), a, b) for a in range(len(parts)) for b in range(a + 1, len(parts))
                   if parts[a].distance(parts[b]) < WALL)
    for _, a, b in close:
        ra, rb = find(corridor[a][2][0]), find(corridor[b][2][0])
        if ra != rb:
            length, mid, _ = max(shared_wall(parts[a], parts[b].buffer(WALL)), shared_wall(parts[b], parts[a].buffer(WALL)),
                                 key=lambda t: t[0])
            if length >= DOOR_MIN:
                d = g.node(fid, (mid.x, mid.y), "door", guess=True)
                attach(mid, d, *corridor[a]), attach(mid, d, *corridor[b])
                find.root[ra] = rb

    # rooms the plans give no way in: cut off, through drawn doors, from the floor's main part. Guess for them (no rot: no door leaf
    # drawn). A stair or elevator: a door on the longest wall shared with each corridor part, or without any, to every room it touches
    on = {n["id"] for n in g.nodes if n["floorId"] == fid}
    if not on:  # no space with a usable outline
        return rooms

    def main(without=frozenset()):
        """groups() of this floor as linked by now, less the nodes `without`, and the root of the largest."""
        find = groups(g, {n["id"] for n in g.nodes if n["floorId"] == fid} - without)
        return find, max(Counter(map(find, on - without)).items(), key=lambda t: t[1], default=(None,))[0]

    find, most = main()
    grown = [p.buffer(WALL) for p, _ in vals]
    for i, (p, n) in enumerate(vals):
        if g.nodes[g.ids[n]]["kind"] == "space" or find(n) == most:
            continue
        for part in (c for c in corridor if (i, id(c)) not in onto and c[0].intersects(p)):
            length, mid, ang = shared_wall(p, part[0])
            if length >= DOOR_MIN:
                corridor_door(i, mid, ang, guess=True)
        for j in tree.query(grown[i]) if not any(a == i for a, _ in onto) else ():
            if j != i and j not in links[i]:
                length, mid, ang = max(shared_wall(p, grown[j]), shared_wall(vals[j][0], grown[i]), key=lambda t: t[0])
                if length >= DOOR_MIN:
                    room_door(i, j, mid, ang, guess=True)

    # a room, or rooms joined by drawn doors: the one likeliest door (nav_guess), to the rest or to others cut off, which then ask
    # together. One whose walls lead only to its own corridor asks the rooms beyond it
    seen = nav_guess.Plan([p for p, _ in vals] + parts, [False] * len(vals) + [True] * len(parts), [labels[k] for k in keys] + [""] * len(parts), drawn)
    space = [n for _, n in vals] + [c[2][0] for c in corridor]
    ask = [i for i, (_, n) in enumerate(vals) if g.nodes[g.ids[n]]["kind"] == "space"]
    locked = {i for i in ask if STAFF.search(labels[keys[i]])}  # staff-only rooms

    def join(of, staff=False, without=frozenset()):
        """A guessed door for each part still cut off that a room `of` is in; staff: also by a door of a staff-only room, which is
        locked; without: nodes that count as no way."""
        find, most = main(without)
        for i in [i for i in of if find(space[i]) != most]:
            while find(space[i]) != most:
                own = {k for k, n in enumerate(space) if n not in without and find(n) == find(space[i])}
                shut = set() if staff or own & set(ask) <= locked else locked
                near = {int(k) for o in own for k in seen.tree.query(seen.outlines[o], predicate="dwithin", distance=nav_guess.REACH)}
                mine, rest = ([k for k in ask if k in ks - shut] for ks in (own, near - own))
                found = nav_guess.door(seen, mine, set(range(len(space))) - own - shut) or nav_guess.door(seen, rest, own - shut)
                if found is None:
                    break
                k, j, x, z = found
                q = vals[k][0].boundary.interpolate(vals[k][0].boundary.project(Point(x, z)))
                if j < len(vals):
                    room_door(k, j, q, 0, guess=True)
                else:
                    door = g.node(fid, (q.x, q.y), "door", guess=True)
                    g.edge(vals[k][1], door)
                    attach(q, door, *corridor[j - len(vals)])
                find.root[find(space[i])] = find(space[j if k in own else k])

    # first the rooms whose drawn doors lead only through a staff-only room that is cut off with them
    find, most = main()
    join([i for i in ask if i not in locked and find(space[i]) != most], without=frozenset(space[i] for i in locked))
    join(ask)
    # rooms still cut off: the walls drawn or traced around them are thicker than WALL. A guessed door to what is nearest, a
    # corridor before a room; those with a stair or elevator among them are left to the floors above and below
    while True:
        find = groups(g, {n["id"] for n in g.nodes if n["floorId"] == fid})
        shaft = {find(n) for _, n in vals if g.nodes[g.ids[n]]["kind"] != "space"}
        halls = {find(c[2][0]) for c in corridor}
        best = None
        for i in (i for i, (_, n) in enumerate(vals) if find(n) not in shaft | halls):
            p, own = vals[i][0], find(vals[i][1])
            near = [(0, p.distance(c[1]), k) for k, c in enumerate(corridor)] + \
                [(1, p.distance(vals[j][0]), int(j)) for j in tree.query(p, predicate="dwithin", distance=THICK) if find(vals[j][1]) != own]
            near = [(room, d, i, k) for room, d, k in near if d <= THICK]
            best = min(near + [best] if best else near, default=None)
        if best is None:
            break
        room, _, i, k = best
        if room:
            room_door(i, k, shapely.shortest_line(vals[i][0], vals[k][0]).interpolate(0.5, normalized=True), 0, guess=True)
        else:
            q = shapely.shortest_line(corridor[k][1], vals[i][0]).interpolate(0)
            door = g.node(fid, (q.x, q.y), "door", guess=True)
            g.edge(vals[i][1], door)
            attach(q, door, *corridor[k])
    join(ask, staff=True)

    # each room's node where it sees its doors (the centre unless it is L- or U-shaped); doors still out of sight around corners
    out = {}
    for e in g.edges:
        out.setdefault(e["from"], []).append(e)
    for p, nid in vals:
        es = [e for e in out.get(nid, []) if g.nodes[g.ids[e["to"]]]["kind"] == "door"]
        if not es:
            continue
        area = free[nid].buffer(OPEN + 0.02)
        shapely.prepare(area)
        node = g.nodes[g.ids[nid]]
        ways = [tuple(g.nodes[g.ids[e["to"]]]["point"]) for e in es]  # not `doors`: those are the OSM entrances, used below
        spot = lookout(area, tuple(node["point"]), ways)
        node["point"] = [round(spot[0], 2), round(spot[1], 2)]
        kind = "space" if node["kind"] == "space" else "corridor"  # bends in a room are priced as the room
        for e, q in zip(es, ways):
            way = bends(area, spot, q) or []
            if way:
                g.edges.remove(e)
                via(nid, way, e["to"], kind, **{k: v for k, v in e.items() if k in ("accessible", "room")})
            else:
                e["meters"] = round(math.dist(spot, q), 2)

    def stands_on(q, reach, rooms_too):
        """What a door at q opens into: the corridor or stair nearest to it, or a room when it is clearly nearer (rooms_too)
        or there is no other. No way in leads through a washroom or a staff-only room. A corridor part (tuple), a node id, or None
        when nothing is within reach."""
        near = [(q.distance(c[1]), 0, c) for c in corridor] + [(q.distance(p), int(g.nodes[g.ids[n]]["kind"] != "stair"), n) for p, n in vals]
        near = [t for t in near if t[0] <= reach]
        if not rooms_too:
            near = [t for t in near if not t[1]] or [t for t in near if not PRIVATE.search(labels[t[2]])]
        if not near:
            return None
        least = min(t[0] for t in near)
        return min((t for t in near if t[0] <= least + OUT_SLACK), key=lambda t: (t[1], t[0]))[2]

    def way_out(q, to, **said):
        """Exit node at q, joined to what it opens into, stands_on()."""
        d = g.node(fid, (q.x, q.y), "exit", **said)
        if isinstance(to, tuple):
            attach(q, d, *to)
        else:
            g.edge(to, d)
        return d

    cs = [(tuple(c), nid) for _, _, ids, pts in corridor for c, nid in zip(pts, ids)]
    find = groups(g, {n["id"] for n in g.nodes if n["floorId"] == fid and n["kind"] != "space"})
    halls = {find(nid) for _, nid in cs}
    for q in map(Point, doors):
        to, d = stands_on(q, IN_REACH, False), None
        if to is not None:
            d = way_out(q, to)
        # its vestibule is not on the plan, or the stair it opens on is drawn with no door to the hall: straight to the nearest corridor
        if cs and (to is None or (not isinstance(to, tuple) and g.nodes[g.ids[to]]["kind"] == "stair" and find(to) not in halls)):
            c, nid = min(cs, key=lambda t: q.distance(Point(t[0])))
            if q.distance(Point(c)) < DOOR_REACH:
                g.edge(nid, d or g.node(fid, (q.x, q.y), "exit"))
    if guess and corridor:
        outline = shapely.union_all([p.buffer(WALL) for _, p in spaces]).buffer(-WALL)
        rim = shapely.union_all([q.exterior for q in shapely.get_parts(outline)])  # outer walls; courtyards ignored
        near = [(c, nid) for c, nid in dead if rim.distance(Point(c)) < EXIT_GAP]
        near = near or [min(cs, key=lambda t: rim.distance(Point(t[0])))]  # no corridor reaches an outer wall
        ends = [(nid, shapely.get_coordinates(shapely.shortest_line(rim, Point(c)))[0]) for c, nid in near]
        for nid, q in [(nid, q) for nid, q in ends if all(math.dist(q, o[:2]) > SAME_DOOR for o in outs)] or ends:
            g.edge(nid, g.node(fid, q, "exit", guess=True))
    for x, z, kind in outs:  # from the space it stands on, not the nearest corridor: a gym's door is no way out of the hall behind it
        to = stands_on(Point(x, z), OUT_REACH, True)
        if to is not None:
            way_out(Point(x, z), to, out=kind)
    for part, (_, tight, ids, _) in zip(solid, corridor):
        doors = joined.get(id(ids), [])
        at = [tuple(g.nodes[g.ids[n]]["point"]) for n in ids + doors]
        num = {n: i for i, n in enumerate(ids + doors)}
        links = [(num[e["from"]], num[e["to"]], e["meters"]) for e in g.edges[first:] if e["from"] in num and e["to"] in num]
        # clear of the walls, but for the last metre to a door
        clear = shapely.union_all([part.buffer(-CLEAR / 2), *(Point(p).buffer(1).intersection(tight) for p in at[len(ids):])])
        for i, j in cuts(clear, at, links):
            g.edge((ids + doors)[i], (ids + doors)[j], accessible=steps is None or not steps.intersects(LineString([at[i], at[j]])), cut=True)
    return rooms


def shafts(floors, flights=True):
    """Which stairs (or elevators) of two floors are one: [(node below, node above, rise)]. floors: bottom up, each floor's
    [(polygon, node, y, number)]. One goes to the next floor up, at most SKIP further, where one is drawn over it: a
    mezzanine with other stairs, or a floor an elevator passes, is stepped over. Plans that draw a flight only on the floor it starts
    or ends on put it beside the next: those left without one are joined to another left without that touches it (flights: stairs; the elevator car next
    to one is another car), or that has the same number but for the floor (28Y and 128Y) up to BESIDE away."""
    out, up, down = [], set(), set()

    def join(a, b):
        out.append((a[1], b[1], b[2] - a[2]))
        up.add(a[1]), down.add(b[1])

    for i, lo in enumerate(floors):
        for a in lo:
            for hi in [f for f in floors[i + 1:] if f][:1 + SKIP]:
                over = [b for b in hi if a[0].intersection(b[0]).area > OVER * min(a[0].area, b[0].area)]
                for b in over:
                    join(a, b)
                if over:
                    break
    full = [f for f in floors if f]
    for lo, hi in zip(full, full[1:]):
        near = sorted((a[0].distance(b[0]), k, m) for k, a in enumerate(lo) for m, b in enumerate(hi) if a[0].distance(b[0]) <= BESIDE)
        for d, k, m in near:
            a, b = lo[k], hi[m]
            if a[1] not in up and b[1] not in down and ((flights and d <= TOUCH) or (NUMBER.search(a[3]) and NUMBER.findall(a[3]) == NUMBER.findall(b[3]))):
                join(a, b)
    return out


def build(bid, d, entry, doors=(), heights=None, outs=()):
    """Graph of one building. doors: the entrances mapped, (x, z), or (x, z, floor id) where the source names the floor. heights (world {floor id: y}, ground(x, z)): its floor 01 height is measured, so an
    OSM door opens on the floor with corridors nearest the ground there if within DOOR_FIT (B1 doors downhill).
    outs: the doors that only let people out, (x, z, "exit" | "emergency"); they are no way in, so do not stand in for one."""
    g = Graph()
    xf = entry["floors"]
    floors = sorted((f for f in d["floors"] if f["id"] in xf and f["spaces"]), key=lambda f: f["order"])
    # exits on the lowest floor from the ground up with corridors (SS, AB: floor 01 is a sliver with none)
    walk = [f["id"] for f in floors if any(s["kind"] in WALK for s in f["spaces"])]
    ground = min([y for y in (xf[f]["y"] for f in walk) if y >= 0] or [xf[f]["y"] for f in walk] or [0])
    home = next((f["id"] for f in floors if xf[f["id"]]["y"] == ground), None)
    named = [q for q in doors if len(q) > 2 and q[2]]
    doors = [q[:2] for q in doors if not (len(q) > 2 and q[2])]
    guess = not doors and not named
    on, out_on = {home: list(doors)}, {home: list(outs)}
    if heights and (doors or outs) and walk:
        world, y = heights
        near = {f["id"]: shapely.union_all([polygon(xf[f["id"]], s["polygon"]) for s in f["spaces"]
                                            if s["kind"] in (*WALK, "stair") and len(s["polygon"]) > 2]) for f in floors}

        def opens_on(q):  # half DOOR_REACH from a corridor's or stair's outline: its centreline is then within DOOR_REACH
            fit = [f for f in near if abs(world[f] - y(*q)) <= DOOR_FIT and near[f].distance(Point(q)) < DOOR_REACH / 2]
            return min(fit, key=lambda f: abs(world[f] - y(*q))) if fit else home

        on, out_on = {}, {}
        for q in doors:
            on.setdefault(opens_on(q), []).append(q)
        for q in outs:
            out_on.setdefault(opens_on(q[:2]), []).append(q)
    for x, z, f in named:
        on.setdefault(f, []).append((x, z))
    per_floor = [(f, build_floor(g, f, xf[f["id"]], guess and f["id"] == home, on.get(f["id"], ()), out_on.get(f["id"], ()))) for f in floors]
    label = {s["id"]: s.get("label") or "" for f in floors for s in f["spaces"]}
    for kind, acc in (("stair", False), ("elevator", True)):
        for na, nb, rise in shafts([[(p, n, xf[f["id"]]["y"], label[sid]) for sid, (p, n) in rooms.items() if g.nodes[g.ids[n]]["kind"] == kind]
                                    for f, rooms in per_floor], flights=kind == "stair"):
            g.edge(na, nb, kind, accessible=acc, rise=round(rise, 2))
    linked = {e["from"] for e in g.edges} | {e["to"] for e in g.edges}
    lonely = [n["id"] for n in g.nodes if n["id"] not in linked]
    return {"nodes": g.nodes, "edges": g.edges}, lonely
