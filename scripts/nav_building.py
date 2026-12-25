"""Navigation graph of one building: corridors, rooms, doors, exits, stairs and elevators (see build_graph.py)."""

import itertools
import json
import math
import re
from collections import Counter
from pathlib import Path

import shapely
from shapely.geometry import LineString, Point

import nav_guess
from nav_access import STAFF
from nav_axis import axis, mend
from nav_doors import DOOR_MIN, OPEN, SHUT, WALK, hall_doors, openings, outlines, true_halls, walled
from nav_geometry import bends, facing, lookout, on_top, polygon, shared_wall, step_lines, treads
from nav_lines import SEG, bare, lay
from nav_shafts import SPOT, landing, shafts, usual_doors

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
MANUAL = json.loads((Path(__file__).resolve().parent.parent / "data" / "graph_manual.json").read_text())
SAME_DOOR = 3.0  # m, a guessed exit this close to a way out is that door, so no way in, and two guesses this close are one
ONE_DOOR = 1.5  # m, a door read by eye this close to one the outlines give between the same two spaces is that door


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
    whole halls the data lacks, and each floor's `doors`, `steps` and `solid` lines and rooms `linked` to the next building,
    each with where. floors: its layout entry's."""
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
        f["steps"] = {s["space"] for s in facts["steps"]}
        f["solid"] = [set(s["spaces"]) for s in facts["solid"]]
        f["linked"] = [(t["space"], t["way"][0]) for t in facts["links"]]
    return plans


def groups(g, on, more=()):
    """Union-find over the edges among node ids `on` and the pairs `more`: find(n) -> its group's root; find.root to join two roots."""
    root = {n: n for n in on}

    def find(n):
        while root[n] != n:
            root[n] = root[root[n]]
            n = root[n]
        return n

    for a, b in itertools.chain(((e["from"], e["to"]) for e in g.edges), more):
        if a in on and b in on:
            root[find(a)] = find(b)
    find.root = root
    return find


def drawn_on(floor, xf):
    """What the plan of a floor draws: its spaces, corridors and their parts (outlines()), its openings(), and the doors of its stairs
    and elevators (floor id, (kind, to a corridor?), (x, z)) but those to a shaft or closet."""
    spaces, walk, parts = outlines(floor, xf)
    gaps = list(openings(spaces, walk, walled(floor, xf)))
    rooms = [s for s, _ in spaces if s["kind"] not in WALK]
    shafts = [(floor["id"], (rooms[a]["kind"], b is None), (mid.x, mid.y)) for i, j, mid, _, _ in gaps for a, b in ((i, j), (j, i))
              if a is not None and rooms[a]["kind"] in ("stair", "elevator") and (b is None or not nav_guess.PRIVATE.search(rooms[b].get("label") or ""))]
    return spaces, walk, true_halls(spaces, parts, gaps) if floor.get("walls") else parts, gaps, shafts


def build_floor(g, floor, xf, plan, usual, onward, guess=False, doors=(), outs=()):
    """Corridor centrelines, room nodes and doors of one floor, and its exits at `doors`, world points (x, z) of the entrances
    mapped on it. plan: drawn_on() of it; usual: usual_doors() for it; onward: the stairs and elevators that go on to other floors;
    guess: no source maps a door of this building, so guess them here; outs: its doors that only let people out,
    (x, z, "exit" | "emergency"). Every door and exit no source draws is marked `guess`."""
    fid = floor["id"]
    spaces, walk, parts, gaps, _ = plan

    # step sets in a corridor, clear of any stair space (a stair's run is often drawn past its outline); the layer's
    # ramp ends and rails are not steps
    stairs = shapely.union_all([p for s, p in spaces if s["kind"] == "stair"]).buffer(WALL)
    lines = treads(floor, xf)
    steps = step_lines([t for t in lines if walk.contains(t.interpolate(0.5, normalized=True)) and not stairs.intersects(t)])
    steps = shapely.union_all(steps) if steps else None
    # a walkable part goes by its number, among the node ids too, until every door on it is known: only then are its lines laid
    every, joined = range(len(parts)), [[] for _ in parts]  # joined: the doors and exits on each
    about, tight = ([p.buffer(r) for p in parts] for r in (WALL + 0.1, OPEN + 0.02))  # about: finds a room's corridor; tight: walls
    for p in about + tight:
        shapely.prepare(p)
    axes = [segs + mend(p, segs) for p, segs in ((p, axis(p)) for p in parts)]
    met = [Counter(c for seg in segs for c in seg) or {p.representative_point().coords[0]: 0} for p, segs in zip(parts, axes)]

    def hall(mid):
        """The walkable part at mid, or None."""
        return next((k for k in every if about[k].contains(mid)), None)

    def linked(on, without=frozenset()):
        """groups() of the nodes `on` and the walkable parts as joined by now, less those in `without`. A room `linked` to the
        next building is not cut off: it counts as joined to the largest part."""
        away = {(rooms[s][1], max(every, key=lambda k: parts[k].area)) for s, _ in floor.get("linked", ()) if s in rooms}
        return groups(g, ({n["id"] for n in on} | set(every)) - without, itertools.chain(((d, k) for k in every for d in joined[k]), away))

    def via(a, way, b, kind, **extra):
        """Edges a -> b through new nodes at the bends `way`."""
        chain = [a] + [g.node(fid, w, kind) for w in way] + [b]
        for x, y in zip(chain, chain[1:]):
            g.edge(x, y, **extra)

    labels = {s["id"]: s.get("label") or {"stair": "0Y", "elevator": "0X"}.get(s["kind"], "") for s, _ in spaces}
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

    space = [n for _, n in vals] + list(every)  # a door joins two of these: the rooms by their place in vals, then the corridor parts
    leads = {k: set() for k in range(len(space))}  # each -> those it has a door to

    def door(i, k, mid, **said):
        """A door at mid from room i to a room or corridor part k."""
        d = g.node(fid, (mid.x, mid.y), "door", **said)
        if k < len(vals):
            for a in (i, k):
                g.edge(vals[a][1], d, **({} if stair[i] and stair[k] else {"room": True}))  # flagged so the viewer can price routes to keep to corridors
        else:
            joined[k - len(vals)].append(d)
            g.edge(vals[i][1], d)
        leads[i].add(k), leads[k].add(i)

    cors = [p for s, p in spaces if s["kind"] in WALK]
    all_of = shapely.STRtree([p for _, p in spaces])
    kinds = [g.nodes[g.ids[n]]["kind"] for _, n in vals]
    stair = [k == "stair" for k in kinds]
    tree = shapely.STRtree([p for p, _ in vals])
    drawn = []  # (space, space, x, z) of each door the plan draws
    for i, j, mid, ang, wide in gaps:
        k = j if j is not None else None if hall(mid) is None else len(vals) + hall(mid)
        if k is not None and (j is None or {keys[i], keys[j]} not in floor.get("solid", ())):
            door(i, int(k), mid, **leaf(vals[i][0], mid, ang, wide))
            drawn.append((i, int(k), mid.x, mid.y))

    closed = {keys.index(t["space"]) for t in floor.get("doors", ()) if t["at"] is None}  # a stair the plan gives no door on this floor
    for t in floor.get("doors", ()):  # read by eye, off the traced outlines: to the room it names, else to the nearest corridor
        i, j = keys.index(t["space"]), keys.index(t["to"]) if "to" in t else None
        if i in closed or any(i in (a, b) and (b >= len(vals) if j is None else j in (a, b)) and math.dist(at, t["at"]) < ONE_DOOR for a, b, *at in drawn):
            continue  # the outlines give it too: which gaps a trace of a scan leaves open changes with its other lines
        door(i, j if j is not None else len(vals) + min(every, key=lambda k: tight[k].distance(Point(t["at"]))), Point(t["at"]), **({"guess": True} if t.get("guess") else {}))
    for s, at in floor.get("linked", ()):
        if s in rooms:  # its door to the next building: nav_campus joins it to the hall there
            g.edge(rooms[s][1], g.node(fid, at, "door"))

    # corridor to corridor: a door leaf in each doorway where two corridors' outlines meet (doors across a corridor);
    # open floor between them stays open, the walk is one part either way
    across = set()
    for a, p in enumerate(cors):
        for q in cors[a + 1:]:
            for wide, mid, ang in hall_doors(all_of, p, q, shut=not floor.get("walls")):
                on = [k for k in every if shapely.dwithin(parts[k], mid, SHUT)] or [k for k in [hall(mid)] if k is not None]  # both, where they are two parts
                if on:
                    d = g.node(fid, (mid.x, mid.y), "door", **leaf(p, mid, ang, wide))
                    across.add(d)
                    for k in on:
                        joined[k].append(d)

    # corridor pieces a wall apart with no way between them on this floor (the wall is a threshold or glazing line the plan
    # draws, or its door is not drawn): guess an opening on their longest close stretch. Their centrelines stay apart
    here = lambda: (n for n in g.nodes if n["floorId"] == fid)  # noqa: E731
    find = linked(here())
    close = sorted((parts[a].distance(parts[b]), a, b) for a, b in itertools.combinations(every, 2) if parts[a].distance(parts[b]) < WALL)
    part_of = {s["id"]: hall(p.representative_point()) for s, p in spaces if s["kind"] in WALK}
    shut = [{part_of.get(s) for s in pair} for pair in floor.get("solid", ())]
    for _, a, b in close:
        if find(a) != find(b) and {a, b} not in shut:
            length, mid, _ = max(shared_wall(parts[a], parts[b].buffer(WALL)), shared_wall(parts[b], parts[a].buffer(WALL)),
                                 key=lambda t: t[0])
            if length >= DOOR_MIN:
                d = g.node(fid, (mid.x, mid.y), "door", guess=True)
                joined[a].append(d), joined[b].append(d)
                find.root[find(a)] = find(b)

    # what the plans give no way in gets a guess (no rot: no door leaf drawn)
    size = {n["id"]: 1 for n in here()} | {k: 1 + sum(math.dist(*seg) for seg in axes[k]) / SEG for k in every}
    if not size:  # no space with a usable outline
        return

    def main(without=frozenset()):
        """This floor's groups as linked by now, less the nodes `without`, and the root of the largest: by its rooms, its doors
        and the length of its corridors."""
        find, sizes = linked(here(), without), Counter()
        for n in size:
            if n not in without:
                sizes[find(n)] += size[n]
        return find, max(sizes, key=sizes.get, default=None)

    seen = nav_guess.Plan([p for p, _ in vals] + parts, [False] * len(vals) + [True] * len(parts), [labels[k] for k in keys] + [""] * len(parts), drawn)
    hidden = {i for i, k in enumerate(keys) if nav_guess.PRIVATE.search(labels[k])}

    def likeliest(of, beyond):
        """The door nav_guess finds from a room `of` to a space `beyond`, made: (that room, that space), or None."""
        found = nav_guess.door(seen, of, beyond)
        if found:
            i, k, x, z = found
            rim = vals[i][0].boundary
            door(i, k, rim.interpolate(rim.project(Point(x, z))), guess=True)
        return found and found[:2]

    # a stair or elevator with no door but to a shaft or closet: where it has one on other floors. If they show none, an elevator (its doors
    # are drawn shut) has one in its longest wall on each corridor part, else to a room. A stair passes this floor by or opens outside
    for i, (p, n) in enumerate(vals):
        if n not in onward or i in closed or leads[i] - hidden:
            continue
        beyond = set(range(len(space))) - hidden - {i}
        spots = [(to_hall, shapely.shortest_line(p.boundary, Point(q)).interpolate(0)) for (kind, to_hall), q in usual
                 if kind == kinds[i] and p.boundary.distance(Point(q)) < SPOT]
        behind = ((to_hall, *min((seen.outlines[k].distance(q), k) for k in beyond), q) for to_hall, q in spots if beyond)
        near = next(((k, q) for to_hall, d, k, q in behind if d <= nav_guess.REACH and to_hall == (k >= len(vals))), None)
        if near:
            door(i, *near, guess=True)
        elif kinds[i] == "elevator":
            for k in (k for k in every if about[k].intersects(p)):
                length, mid, _ = shared_wall(p, about[k])
                if length >= DOOR_MIN:
                    door(i, len(vals) + k, mid, guess=True)
            if not leads[i] - hidden:
                likeliest([i], beyond)

    # a room (or a stair that leads nowhere else), or rooms joined by drawn doors: the one likeliest door (nav_guess), to the rest or to
    # others cut off, which then ask together. One whose walls lead only to its own corridor asks the rooms beyond it
    ask = [i for i, (_, n) in enumerate(vals) if n not in onward]
    locked = {i for i in ask if STAFF.search(labels[keys[i]])}  # staff-only rooms

    def join(of, staff=False, without=frozenset()):
        """A guessed door for each part still cut off that a room `of` is in; staff: also by a door of a staff-only room, which is
        locked; without: nodes that count as no way."""
        find, most = main(without)
        for i in [i for i in of if find(space[i]) != most]:
            while find(space[i]) != most:
                own = {k for k, n in enumerate(space) if n not in without and find(n) == find(space[i])}
                if own <= hidden and not own <= set(ask):  # closets on a stair or elevator the floor has no door to
                    break
                shut = set() if staff or own & set(ask) <= locked else locked
                near = {int(k) for o in own for k in seen.tree.query(seen.outlines[o], predicate="dwithin", distance=nav_guess.REACH)}
                mine, rest = ([k for k in ask if k in ks - shut] for ks in (own, near - own))
                found = likeliest(mine, set(range(len(space))) - own - shut) or likeliest(rest, own - shut)
                if found is None:
                    break
                k, j = found
                find.root[find(space[i])] = find(space[j if k in own else k])

    # first the rooms whose drawn doors lead only through a staff-only room that is cut off with them
    find, most = main()
    join([i for i in ask if i not in locked and find(space[i]) != most], without=frozenset(space[i] for i in locked))
    join(ask)
    # rooms still cut off: the walls drawn or traced around them are thicker than WALL. A guessed door to what is nearest, a
    # corridor before a room; those with a stair or elevator among them are left to the floors above and below
    while True:
        find = linked(here())
        shaft = {find(n) for _, n in vals if n in onward}
        halls = {find(k) for k in every}
        best = None
        for i in (i for i, (_, n) in enumerate(vals) if find(n) not in shaft | halls):
            p, own = vals[i][0], find(vals[i][1])
            near = [(0, p.distance(tight[k]), k) for k in every] + \
                [(1, p.distance(vals[j][0]), int(j)) for j in tree.query(p, predicate="dwithin", distance=THICK) if find(vals[j][1]) != own]
            near = [(room, d, i, k) for room, d, k in near if d <= THICK]
            best = min(near + [best] if best else near, default=None)
        if best is None:
            break
        room, _, i, k = best
        if room:
            door(i, k, shapely.shortest_line(vals[i][0], vals[k][0]).interpolate(0.5, normalized=True), guess=True)
        else:
            door(i, len(vals) + k, shapely.shortest_line(tight[k], vals[i][0]).interpolate(0), guess=True)
    join(ask, staff=True)
    find, most = main()
    if any(stair) and all(find(space[i]) != most for i, k in enumerate(stair) if k):  # none has a door: this floor's way up or down
        likeliest([i for i, k in enumerate(stair) if k and i not in closed], {k for k, n in enumerate(space) if find(n) == most})

    # each room's node where it sees its doors (the centre unless it is L- or U-shaped); doors still out of sight around corners
    out, flat = {}, {}  # flat: a stair's node id -> landing() of it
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
        if node["kind"] == "stair":
            flat[nid] = landing(p, lines, ways) if nid not in floor.get("steps", ()) else lambda q: False
            for e, q in zip(es, ways):
                e["accessible"] = flat[nid](q)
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
        or there is no other. No way in leads through a washroom or a staff-only room. The number of a walkable part, a node id, or
        None when nothing is within reach."""
        near = [(q.distance(tight[k]), 0, k) for k in every] + [(q.distance(p), int(g.nodes[g.ids[n]]["kind"] != "stair"), n) for p, n in vals]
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
        if isinstance(to, int):
            joined[to].append(d)
        else:
            g.edge(to, d, accessible=to not in flat or flat[to]((q.x, q.y)))
        return d

    cs = [(c, k) for k in every for c in met[k]]
    find = linked(here())
    halls = {find(k) for k in every} | {find(space[i]) for i in closed}
    for q in map(Point, doors):
        to, d = stands_on(q, IN_REACH, False), None
        if to is not None:
            d = way_out(q, to)
        # its vestibule is not on the plan, or the stair it opens on is drawn with no way to the hall: straight to the nearest corridor
        if cs and (to is None or (not isinstance(to, int) and g.nodes[g.ids[to]]["kind"] == "stair" and find(to) not in halls)):
            c, k = min(cs, key=lambda t: math.dist((q.x, q.y), t[0]))
            if math.dist((q.x, q.y), c) < DOOR_REACH:
                joined[k].append(d or g.node(fid, (q.x, q.y), "exit"))
    if guess and cs:
        outline = shapely.union_all([p.buffer(WALL) for _, p in spaces]).buffer(-WALL)
        rim = shapely.union_all([q.exterior for q in shapely.get_parts(outline)])  # outer walls; courtyards ignored
        webs = [bare(p, segs)[0] if segs else dict.fromkeys(met[k], ()) for k, (p, segs) in enumerate(zip(parts, axes))]
        near = [(c, k) for k in every for c in webs[k] if len(webs[k][c]) < 2 and rim.distance(Point(c)) < EXIT_GAP]  # the corridors' dead ends
        near = near or [min(cs, key=lambda t: rim.distance(Point(t[0])))]  # no corridor reaches an outer wall
        ends = []
        for c, k in near:
            q = shapely.get_coordinates(shapely.shortest_line(rim, Point(c)))[0]
            if all(math.dist(q, o) > SAME_DOOR for _, o in ends):
                ends.append((k, q))
        for k, q in [(k, q) for k, q in ends if all(math.dist(q, o[:2]) > SAME_DOOR for o in outs)] or ends:
            joined[k].append(g.node(fid, q, "exit", guess=True))
    for x, z, kind in outs:  # from the space it stands on, not the nearest corridor: a gym's door is no way out of the hall behind it
        to = stands_on(Point(x, z), OUT_REACH, True)
        if to is not None:
            way_out(Point(x, z), to, out=kind)
    level = lambda p, q: {"accessible": steps is None or not steps.intersects(LineString([p, q]))}  # noqa: E731
    for k, part in enumerate(parts):
        at, walks, short = lay(part, axes[k], [g.nodes[g.ids[d]]["point"] for d in joined[k]], tight[k], [i for i, d in enumerate(joined[k]) if d in across], steps)
        ids = joined[k] + [g.node(fid, p, "corridor") for p in at[len(joined[k]):]]
        for i, j in walks:
            g.edge(ids[i], ids[j], **level(at[i], at[j]))
        for i, j in short:
            g.edge(ids[i], ids[j], cut=True, **level(at[i], at[j]))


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
    plans = {f["id"]: drawn_on(f, xf[f["id"]]) for f in floors}
    flights = [(kind, *t) for kind in ("stair", "elevator") for t in shafts([[(p, s["id"], xf[f["id"]]["y"], s.get("label") or "")
               for s, p in plans[f["id"]][0] if s["kind"] == kind] for f in floors], flights=kind == "stair")]  # (kind, below, above, rise)
    onward = {n for _, a, b, _ in flights for n in (a, b)}
    shaft_doors = [d for *_, ds in plans.values() for d in ds]
    for f in floors:
        build_floor(g, f, xf[f["id"]], plans[f["id"]], usual_doors(f["id"], shaft_doors), onward, guess and f["id"] == home, on.get(f["id"], ()), out_on.get(f["id"], ()))
    for kind, a, b, rise in flights:
        g.edge(a, b, kind, accessible=kind == "elevator", rise=round(rise, 2))
    linked = {e["from"] for e in g.edges} | {e["to"] for e in g.edges}
    lonely = [n["id"] for n in g.nodes if n["id"] not in linked]
    return {"nodes": g.nodes, "edges": g.edges}, lonely
