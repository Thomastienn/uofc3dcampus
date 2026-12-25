"""Ways between two buildings: where their corridors meet on one storey (bridges, tunnels), those read by eye, and the stairs and
elevators they share (see build_graph.py)."""

import itertools
import json
import math
from pathlib import Path

import shapely
from shapely.geometry import LineString, Point

from nav_building import DOOR_MIN, MANUAL, Graph
from nav_shafts import shared

JOINT = 2.5  # m, widest gap (walls, a vestibule) between two buildings' corridors on one storey that is a bridge/tunnel joint
REACH = 15.0  # m, farthest a corridor node may be from the joint it links
SAME = 0.3  # m, a point of a way this close to the node it starts or ends at is that node
# {floor id, floor id}: a wider gap between their corridors that the university's map draws a route across
GAPS = {frozenset(t["floors"]): t["meters"] for t in MANUAL["gaps"]}
SAME_Y = 0.5  # m, floors of two buildings this close in height are one storey for a bridge/tunnel
FLAT = 0.5  # m, most an exit or building_link edge may climb and still be step-free without a confirmed ramp
# confirmed step-free ramps (data/ramps.json, which viewer/bake/auditGround.ts also reads): {floor id, floor id} whose
# exit or building_link edges stay step-free past FLAT
RAMPS = {frozenset(r["floors"]) for r in json.loads((Path(__file__).resolve().parent.parent / "data" / "ramps.json").read_text())["ramps"]}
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


def links(graphs, ys, world, walks=None, shafts=(), apart=None):
    """Graph of the ways between placed buildings ({id: NavGraph}): between corridors on one storey (floor heights ys {floor id: m
    above its building's ground floor} within SAME_Y) where they meet (joints(); walks {floor id: (its corridors, rooms, stairs),
    world}; no walks: none; apart {the two floors: a corridor of one that does not lead to the other, however close}), the `links`
    read by eye, and stair and elevator edges where two buildings share one (nav_shafts.shared(); shafts: every one drawn).
    A way is straight from a node of one graph to one of the other, or bends at `connector` nodes, which are in this Graph only. Its
    edge from floor to floor is the building_link, with its climb(): world {floor id: world y}."""
    g = Graph()
    partner = {(f, o.split("/")[0]) for p in UNEVEN for f, o in (tuple(p), tuple(p)[::-1])}

    def storey(a, b):
        """Floors a, b of two buildings are linked: an UNEVEN pair, else within SAME_Y unless UNEVEN pairs them otherwise."""
        if frozenset((a, b)) in UNEVEN:
            return True
        return abs(ys[a] - ys[b]) <= SAME_Y and (a, b.split("/")[0]) not in partner and (b, a.split("/")[0]) not in partner

    def join(a, way, b, **facts):
        """The way from node a by the points `way`, the last of them on the floor of node b, to b."""
        k = len(g.nodes)
        for p, end in zip(way, [a] * (len(way) - 1) + [b]):
            if min(math.dist(p, a["point"]), math.dist(p, b["point"])) > SAME:
                g.node(end["floorId"], p, "connector", nid=f"{end['floorId']}/j{len(g.nodes)}")
        for u, v in itertools.pairwise([a, *g.nodes[k:], b]):
            over = {"kind": "building_link", "toBuildingId": b["floorId"].split("/")[0], **facts} if u["floorId"] != v["floorId"] else {}
            g.edge(u["id"], v["id"], meters=math.dist(u["point"], v["point"]), **over)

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
                off = LineString([na["point"], nb["point"]]).difference(wa[0]).difference(wb[0]).difference(q)
                join(na, [c.coords[0]] if off.length > 0.1 else [], nb, **climb(na["id"], nb["id"], world[fb] - world[fa]))
    climbs = [e for bg in graphs.values() for e in bg["edges"] if e["kind"] in ("stair", "elevator")]
    at = {s[2]: s for s in shafts}
    for a, b in shared(shafts, ys, {e["from"] for e in climbs}, {e["to"] for e in climbs}):
        (kind, p, _, fa), (_, q, _, fb) = at[a], at[b]
        g.edge(a, b, kind, p.centroid.distance(q.centroid), kind == "elevator", toBuildingId=fb.split("/")[0], rise=round(world[fb] - world[fa], 2))
    for t in MANUAL["links"]:  # read by eye: from a room, stair or hall, over steps or not, to a hall of the next building
        fa, fb, way = t["space"].rsplit("/", 1)[0], t["to"], t["way"]
        if fb not in by_floor or fa.split("/")[0] not in graphs:
            continue
        a = [n for n in graphs[fa.split("/")[0]]["nodes"] if n["floorId"] == fa and n["kind"] == "door" and n["point"] == way[0]] or by_floor[fa]  # a hall gets no door for it
        a, b = (min(near, key=lambda n: math.dist(n["point"], p)) for near, p in ((a, way[0]), (by_floor[fb], way[-1])))
        join(a, way, b, accessible=not t["steps"], rise=round(world[fb] - world[fa], 2))
    return g
