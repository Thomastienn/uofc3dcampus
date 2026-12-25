"""Campus graph: OSM walkways, exits snapped onto them, building links, and the climb of those edges (see build_graph.py)."""

import heapq
import itertools
import json
import math
from collections import Counter
from pathlib import Path

import shapely
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from shapely.geometry import LineString, Point

import build_layout  # lat/lon -> world metres
import nav_entrances
import nav_plazas
from nav_building import DOOR_MIN, MANUAL, Graph
from nav_osm import ramped
from nav_shafts import shared

DATA = Path(__file__).resolve().parent.parent / "data"

OUT_SEG = 20.0  # m, longest outdoor edge (exits snap to walkway nodes)
OUT_MIN = 30  # walkway pieces with fewer nodes are dropped: stubs that would strand an exit
SNAP = 60.0  # m, farthest an exit may be from a walkway
BESIDE = 15.0  # m, farthest other walkway a door is joined to besides the nearest
AROUND = 1.3  # and only when going by the nearest one makes the walk there this many times as long
JOINT = 2.5  # m, widest gap (walls, a vestibule) between two buildings' corridors on one storey that is a bridge/tunnel joint
REACH = 15.0  # m, farthest a corridor node may be from the joint it links
DEPTH = 4.0  # m, tunnel walk below the ground. shortcut: one storey, not measured per tunnel
# {floor id, floor id}: a wider gap between their corridors that the university's map draws a route across
GAPS = {frozenset(t["floors"]): t["meters"] for t in MANUAL["gaps"]}
SAME_Y = 0.5  # m, floors of two buildings this close in height are one storey for a bridge/tunnel
FLAT = 0.5  # m, most an exit or building_link edge may climb and still be step-free without a confirmed ramp
# confirmed step-free ramps (data/ramps.json, which viewer/bake/auditGround.ts also reads): {floor id, floor id} whose
# exit or building_link edges stay step-free past FLAT
RAMPS = {frozenset(r["floors"]) for r in json.loads((DATA / "ramps.json").read_text())["ramps"]}
STEP_FREE = ("yes", "designated")  # OSM wheelchair=* of an entrance that make it step-free, however far its floor's height is from the drawn ground
# the doors to outside read by eye (nav_entrances.by_hand), by where they stand. `rise`: metres from the door's floor up to the ground
# outside, where the drawn ground is not the real one: levelled round the building (fetch_terrain.py pads), or with no terrace on it
READ = {nav_entrances.stands(e): e for e in MANUAL["exits"]}
# floors linked as one storey though their layout y differ, in place of a same-y link between those floors' buildings:
# Indoor Routes map "Uneven Building Connection"s, the CHC-MFH pedway (MFH F02 is 6.0 m up, FLOOR_Y), and AD-SS: the map
# (2025-11-04) runs the 01 line from AD down a stair to SS's B1 door, and both plans draw AD 199Z ending at SS B1 16Z
UNEVEN = {frozenset(("MFH/F01", "MT/FB1")), frozenset(("AD/F01", "PF/F02")), frozenset(("AB/F04", "CHE/F02")),
          frozenset(("CHC/F02", "MFH/F02")), frozenset(("AD/F01", "SS/FB1"))}


def climb(a, b, rise):
    """Facts of an edge a -> b that climbs `rise` m: the rise, and not step-free past FLAT unless a confirmed ramp."""
    rise = float(rise)  # node points can be numpy floats, whose bools json cannot write
    ramp = frozenset(n.rsplit("/", 1)[0] for n in (a, b)) in RAMPS  # node id -> its floor id
    return {"rise": round(rise, 2), "accessible": abs(rise) <= FLAT or ramp}


def elevated(w):
    """OSM way on a bridge or raised over the ground (layer > 0), not a tunnel."""
    try:
        layer = float(w.get("layer", 0))
    except ValueError:  # "1;2" and the like
        layer = 0
    return w.get("tunnel", "no") == "no" and (w.get("bridge", "no") != "no" or layer > 0)


def underground(w):
    """OSM tunnel below the ground (tunnel=yes and the like, not a building_passage, which runs at grade under a building)."""
    return w.get("tunnel", "no") not in ("no", "building_passage")


def bury(g, under, ground):
    """Walkway nodes inside a tunnel (under: node ids on underground() ways) go DEPTH below the ground; its portals (nodes
    also on a ground way) stay on the ground."""
    portal = {n for e in g.edges for n, o in ((e["from"], e["to"]), (e["to"], e["from"])) if n in under and o not in under}
    for v in under - portal:
        if v in g.ids:
            n = g.nodes[g.ids[v]]
            n["y"] = round(ground(*n["point"]) - DEPTH, 2)


def decks(g, deck, ground, fixed):
    """Give the walkway nodes on a bridge (deck: node ids on elevated() ways) a world `y`, never below the ground under it:
    their LiDAR deck height where known (fixed {node id: y}), else the height at the bridge's anchors (fixed nodes, and the
    ground at its abutments: deck nodes also on a ground way) inverse-weighted by the walk to each along the bridge (two
    anchors: linear along the span). Abutments themselves and a bridge with no anchor stay on the ground."""
    adj = {}
    for e in g.edges:
        if e["from"] in deck and e["to"] in deck:
            adj.setdefault(e["from"], []).append((e["to"], e["meters"])), adj.setdefault(e["to"], []).append((e["from"], e["meters"]))
    fixed = {n: y for n, y in fixed.items() if n in g.ids}
    abut = {n for e in g.edges for n, o in ((e["from"], e["to"]), (e["to"], e["from"])) if n in deck and o not in deck} | set(fixed)
    num, den = Counter(), Counter()
    for a in abut:
        h, dist, todo = fixed.get(a, ground(*g.nodes[g.ids[a]]["point"])), {a: 0.0}, [(0.0, a)]
        while todo:
            d, u = heapq.heappop(todo)
            if d > dist[u] or (u in abut and u != a):  # another anchor takes over past it
                continue
            for v, m in adj.get(u, ()):
                if d + m < dist.get(v, math.inf):
                    dist[v] = d + m
                    heapq.heappush(todo, (d + m, v))
        for v, d in dist.items():
            if v not in abut:
                num[v] += h / max(d, 0.01)  # 0.01: two OSM nodes on one spot
                den[v] += 1 / max(d, 0.01)
    for v, y in [(v, num[v] / den[v]) for v in den] + list(fixed.items()):
        n = g.nodes[g.ids[v]]
        n["y"] = round(max(y, ground(*n["point"])), 2)


def door_links(p, nodes, pts, tree, solid, walk):
    """Walkway nodes (indices) a door at p is joined to: the nearest one whose straight way there passes through no building or
    fence (solid: STRtree of them), else the nearest, and up to two more beside it that are a long way round from there
    (walk(i, j): metres between walkway nodes)."""
    def clear(i):
        line = LineString([p, pts[i]])
        return all(line.intersection(solid.geometries[k]).length < 0.5 for k in solid.query(line, predicate="intersects"))

    near = sorted(tree.query(p, predicate="dwithin", distance=SNAP), key=lambda i: p.distance(pts[i]))
    if not near:
        return []
    first = next((i for i in near[:40] if clear(i)), near[0])
    out, d = [first], p.distance(pts[first])
    if d < 0.5:  # the walkway leads to the door itself
        return out
    for i in near:
        m = p.distance(pts[i])
        if m > BESIDE or len(out) == 3:
            break
        if i != first and all(p.distance(pts[j]) + walk(j, i) > AROUND * m + 3 for j in out) and clear(i):
            out.append(i)
    return out


def joints(a, b, joint=JOINT):
    """Points where corridors a, b ((corridors, rooms, stairs) of two buildings' floors) meet: within `joint`, no room or
    stair between, DOOR_MIN wide. One (point, floor) per joint: the point in their overlap (or the gap between them), and
    the floor that joins them there."""
    (wa, ra, sa), (wb, rb, sb) = a, b
    ra, rb = ra.union(sa), rb.union(sb)
    near = wa.buffer(joint + 0.05).intersection(wb.buffer(joint + 0.05))
    both = wa.union(wb).intersection(near.buffer(joint))  # only near the joint: closing a whole floor is slow
    gap = both.buffer(joint / 2).buffer(-joint / 2).intersection(near).difference(ra.union(rb))  # closing fills gaps <= joint
    wide = gap.buffer(-DOOR_MIN / 2 + 0.05)  # a slot narrower than DOOR_MIN closes
    out = []
    for q in getattr(wide, "geoms", [wide]):
        if q.is_empty or not (q.intersects(wa) and q.intersects(wb)):
            continue
        mid = q.intersection(wa).intersection(wb)
        mid = mid if not mid.is_empty else q.difference(wa).difference(wb)
        out.append(((mid if not mid.is_empty else q).representative_point(), q.buffer(DOOR_MIN / 2)))
    return out


def reach(nodes, walk, c, joint):
    """Nearest of corridor nodes within REACH of point c whose straight walk to c stays in its corridors (walk: corridors,
    rooms, stairs) or the joint's floor, through no room or stair. One behind a wall between two corridors only if there is no other."""
    w, rooms, stairs = walk
    inner, ways = rooms.union(stairs).buffer(-0.1), sorted((c.distance(Point(n["point"])), k) for k, n in enumerate(nodes))
    for floor, off in ((w.union(joint), 0.05), (w.buffer(JOINT / 2 + 0.05).union(joint), 0.1)):  # m off the floor, less than such a wall is thick
        for _, k in (t for t in ways if t[0] <= REACH):
            line = LineString([nodes[k]["point"], c.coords[0]])
            if line.difference(floor).length <= off and line.intersection(inner).length <= 0.1:
                return nodes[k]
    return None


def campus(graphs, ys, ways, world, ground, datum=None, walks=None, osm=({}, {}), plazas=None, solid=(), shafts=(), apart=None):
    """Graph joining placed buildings ({id: NavGraph}): outdoor walkways (OSM ways in world metres, but not indoor ones:
    the floor plans route those), exit -> nearest walkway edges, building_link edges between corridors of two buildings
    on one storey (floor heights ys {floor id: m above its building's ground floor} within SAME_Y) where their corridors
    meet (joints(); walks {floor id: (its corridors, rooms, stairs), world}; no walks: no links; apart {the two floors: a
    corridor of one that does not lead to the other, however close}) and by the `links` read by eye, stair and elevator edges
    where two buildings share one (nav_shafts.shared(); shafts: every one drawn). Walkway nodes on a
    bridge get their deck's world y (decks(); a way's LiDAR "deck" in m a.s.l. less datum, if datum is given), those in a
    tunnel go below the ground (bury()). Exit and
    building_link edges get their climb(): world {floor id: world y} on the building side, the walkway node's y (else
    ground(x, z)) at the walkway. osm: nav_osm.facts(); each walkway edge names its `way`, whose tags are in the graph's `ways`,
    and walkway nodes with tags keep them. Steps are not step-free unless OSM gives them a wheelchair ramp. plazas: nav_plazas.plazas(), crossed straight. solid: what no
    way from a door goes through, polygons in world metres (buildings, fences). Guessed exits of buildings linked to another are
    taken out of graphs."""
    g = Graph()
    partner = {(f, o.split("/")[0]) for p in UNEVEN for f, o in (tuple(p), tuple(p)[::-1])}

    def storey(a, b):
        """Floors a, b of two buildings are linked: an UNEVEN pair, else within SAME_Y unless UNEVEN pairs them otherwise."""
        if frozenset((a, b)) in UNEVEN:
            return True
        return abs(ys[a] - ys[b]) <= SAME_Y and (a, b.split("/")[0]) not in partner and (b, a.split("/")[0]) not in partner

    deck, dsm, under = set(), {}, set()
    way_tags, node_tags = osm
    for w in ways:
        if w.get("indoor") == "yes":
            continue
        pts = build_layout.to_world(w["ring"])
        prev = g.node("outdoor", pts[0], "outdoor", nid=f"osm/{w['nodes'][0]}")
        on = [prev]
        for i in range(1, len(pts)):
            k = max(1, math.ceil(math.dist(pts[i - 1], pts[i]) / OUT_SEG - 1e-6))
            for j in range(1, k + 1):
                nid = f"osm/{w['nodes'][i]}" if j == k else f"osm/{w['id']}/{i}.{j}"
                cur = g.node("outdoor", pts[i - 1] + (pts[i] - pts[i - 1]) * j / k, "outdoor", nid=nid)
                if cur != prev:
                    g.edge(prev, cur, accessible=w["highway"] != "steps" or ramped(way_tags.get(w["id"], {})), way=w["id"])
                prev = cur
                on.append(cur)
        if underground(w):
            under.update(on)
        if elevated(w):
            deck.update(on)
            if datum is not None and w.get("deck"):  # LiDAR profile (osm_decks.py): each node reads its share of the way
                run = [0.0] + [math.dist(g.nodes[g.ids[a]]["point"], g.nodes[g.ids[b]]["point"]) for a, b in zip(on, on[1:])]
                run = list(itertools.accumulate(run))
                for nid, r in zip(on, run):
                    h = w["deck"][round(r / max(run[-1], 1e-9) * (len(w["deck"]) - 1))]
                    if h is not None:
                        dsm[nid] = h - datum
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
    for n in g.nodes:
        if n["id"] in node_tags:
            n["osm"] = node_tags[n["id"]]
    used = {e["way"] for e in g.edges}
    decks(g, deck, ground, dsm)
    bury(g, under, ground)

    by_floor = {}  # floor id -> its corridor nodes
    for bg in graphs.values():
        for n in bg["nodes"]:
            if n["kind"] == "corridor":
                by_floor.setdefault(n["floorId"], []).append(n)
    fids = [f for f in (walks or {}) if f in by_floor]
    ftree = shapely.STRtree([walks[f][0] for f in fids])
    linked = set()
    for i, j in zip(*ftree.query([walks[f][0] for f in fids], predicate="dwithin", distance=max([JOINT, *GAPS.values()]))) if fids else ():
        fa, fb = fids[i], fids[j]
        if i >= j or fa.split("/")[0] == fb.split("/")[0] or not storey(fa, fb):
            continue
        wa, wb = walks[fa], walks[fb]
        if frozenset((fa, fb)) in UNEVEN:  # its climb is often a stair between the corridors (AD-PF): walk the stairs
            wa, wb = ((w.union(st), r, shapely.Polygon()) for w, r, st in (wa, wb))
        meet, pair = (wa, wb), frozenset((fa, fb))
        if apart and pair in apart:
            meet = ((w.difference(apart[pair]), r, st) for w, r, st in meet)
        for c, q in joints(*meet, GAPS.get(pair, JOINT)):
            na, nb = reach(by_floor[fa], wa, c, q), reach(by_floor[fb], wb, c, q)
            if na and nb and frozenset((na["id"], nb["id"])) not in linked:
                linked.add(frozenset((na["id"], nb["id"])))
                g.edge(na["id"], nb["id"], "building_link", c.distance(Point(na["point"])) + c.distance(Point(nb["point"])),
                       toBuildingId=fb.split("/")[0], **climb(na["id"], nb["id"], world[fb] - world[fa]))
    climbs = [e for bg in graphs.values() for e in bg["edges"] if e["kind"] in ("stair", "elevator")]
    at = {s[2]: s for s in shafts}
    for a, b in shared(shafts, ys, {e["from"] for e in climbs}, {e["to"] for e in climbs}):
        linked.add(frozenset((a, b)))
        (kind, p, _, fa), (_, q, _, fb) = at[a], at[b]
        g.edge(a, b, kind, p.centroid.distance(q.centroid), kind == "elevator", toBuildingId=fb.split("/")[0], rise=round(world[fb] - world[fa], 2))
    for t in MANUAL["links"]:  # read by eye: from a room, stair or hall, over steps or not, to a hall of the next building
        fa, fb, way = t["space"].rsplit("/", 1)[0], t["to"], LineString(t["way"])
        if fb not in by_floor or fa.split("/")[0] not in graphs:
            continue
        a = [n for n in graphs[fa.split("/")[0]]["nodes"] if n["floorId"] == fa and n["kind"] == "door" and n["point"] == t["way"][0]] or by_floor[fa]  # a hall gets no door for it
        a, b = (min(near, key=lambda n: math.dist(n["point"], p)) for near, p in ((a, t["way"][0]), (by_floor[fb], t["way"][-1])))
        linked.add(frozenset((a["id"], b["id"])))
        g.edge(a["id"], b["id"], "building_link", math.dist(a["point"], t["way"][0]) + way.length + math.dist(t["way"][-1], b["point"]),
               not t["steps"], toBuildingId=fb.split("/")[0], rise=round(world[fb] - world[fa], 2))
    # a door no source maps stands in only where a building could not be entered otherwise
    for b in {v.split("/")[0] for pair in linked for v in pair}:
        made = {n["id"] for n in graphs[b]["nodes"] if n["kind"] == "exit" and n.get("guess")}
        graphs[b]["nodes"] = [n for n in graphs[b]["nodes"] if n["id"] not in made]
        graphs[b]["edges"] = [e for e in graphs[b]["edges"] if e["from"] not in made and e["to"] not in made]
    exits = [n for bg in graphs.values() for n in bg["nodes"] if n["kind"] == "exit"]
    door = {n["id"]: n for n in exits}
    on_foot = [n for n in g.nodes]

    def leave(a, b, meters=None, **more):
        """Edge between an exit and a walkway node, or two walkway nodes."""
        a, b = (b, a) if b in door else (a, b)
        if a in door:
            w = g.nodes[g.ids[b]]
            more |= climb(a, b, w.get("y", ground(*w["point"])) - world[door[a]["floorId"]])
            more["accessible"] |= door[a].get("osm", {}).get("wheelchair") in STEP_FREE
        g.edge(a, b, meters=meters, **more)

    if plazas:
        way_tags = way_tags | nav_plazas.tags(plazas[1])
        doors = {n["id"]: tuple(n["point"]) for n in exits}
        low = {n["id"] for n in g.nodes if abs(n.get("y", ground(*n["point"])) - ground(*n["point"])) > 1.5}  # bridges over it, tunnels under it

        def over(a, b, **more):
            at = [doors.get(v) or g.nodes[g.ids[v]]["point"] for v in (a, b)]
            leave(a, b, math.dist(*at), **more)

        nav_plazas.cross(g, *plazas, doors, low, over)
        used |= {e["way"] for e in g.edges if "way" in e}
    out = [Point(n["point"]) for n in on_foot]
    tree, blocks = shapely.STRtree(out), shapely.STRtree(list(solid))
    num = {n["id"]: i for i, n in enumerate(g.nodes)}
    ways_on = [e for e in g.edges if e["from"] in num and e["to"] in num]
    net = csr_matrix(([max(e["meters"], 1e-6) for e in ways_on], ([num[e["from"]] for e in ways_on], [num[e["to"]] for e in ways_on])), shape=(len(num), len(num)))
    reached = {}

    def walk(i, j):
        if i not in reached:
            reached[i] = dijkstra(net, directed=False, indices=i, limit=5 * BESIDE)
        return reached[i][j]

    snapped, joined = 0, set()
    for n in exits:
        read = READ.get(tuple(n["point"]), {})
        p = Point(read.get("at", n["point"]))  # a walkway ends where its map has the door
        reached.clear()
        links = door_links(p, on_foot, out, tree, blocks, walk) if out else []
        for i in links:
            if "rise" in read:
                on_foot[i]["y"] = round(world[n["floorId"]] + read["rise"], 2)
            leave(n["id"], on_foot[i]["id"], out[i].distance(Point(n["point"])))
            joined.add((n["id"], on_foot[i]["id"]))
        snapped += bool(links)
    g.edges = [e for e in g.edges if not (e.get("cut") and (e["from"], e["to"]) in joined)]  # the same walk over a plaza

    return {"nodes": g.nodes, "edges": g.edges, "ways": {i: t for i, t in way_tags.items() if i in used}}, snapped, len(exits)
