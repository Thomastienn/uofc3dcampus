"""Openings in a floor that no floor outline has (data/plan_manual.json, `voids`) -> tall spaces, for build_tall_spaces.py.

A void is a place where its floor has no slab. The space over it stands on the next floor down that has one, and runs up to
the next slab over it, or to one storey over the top floor: the roof's height over the voids is a GUESS. Where the floors'
openings differ the space comes in pieces of different heights, side by side: `hall` numbers those that are one open hall.
"""

import json
import math
from pathlib import Path

from shapely.geometry import LineString, MultiPoint, Point, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

VOIDS = {k: v["voids"] for k, v in json.loads((Path(__file__).resolve().parent.parent / "data" / "plan_manual.json").read_text())["floors"].items() if "voids" in v}
STOREY = 4.0
OFF = 0.25  # m: two sheets lie this far off each other at most, half the widest sliver between their openings
NEAR = 0.3  # m from an edge, still beside it
WALL, RAIL, NONE, CLEAR = 0, 1, 2, 3  # edge kinds, viewer/src/explore/indoor/tallData.ts


def floors_of(building: dict, place: dict, slab_of) -> list:
    """[{id, y, slab, void, rails}] bottom up, in world metres. slab: without its voids; a scan has no outline, so what its walls stand round."""
    out = []
    for f in building["floors"]:
        x = place.get(f["id"])
        if not x:
            continue
        c, s = math.cos(x.get("rot") or 0) * x["mpp"], math.sin(x.get("rot") or 0) * x["mpp"]
        to_world = lambda px, py: (x["origin"][0] + c * px - s * py, x["origin"][1] + s * px + c * py)  # noqa: B023, E731
        slab = slab_of(f, to_world)
        if slab is None:
            slab = MultiPoint([to_world(*p) for w in f.get("walls", []) for p in w]).convex_hull
        drawn = VOIDS.get(f["id"], [])
        void = unary_union([Polygon([to_world(*p) for p in v["ring"]]) for v in drawn])
        out.append({"id": f["id"], "y": x["y"], "slab": slab.difference(void), "void": void,
                    "rails": unary_union([LineString([to_world(*p) for p in line]) for v in drawn for line in v["rail"]])})
    return sorted(out, key=lambda f: f["y"])


def pieces(floors: list) -> list:
    """[(floor it stands on, top, polygon, floors whose void it runs through)]"""
    found = []
    for i, low in enumerate(floors[:-1]):
        rest, through = floors[i + 1]["void"].intersection(low["slab"]), [floors[i + 1]["id"]]
        for high in floors[i + 2:]:
            found.append((i, high["y"], rest.intersection(high["slab"]), through))
            rest = rest.difference(high["slab"])
            if not high["void"].is_empty:
                through = [*through, high["id"]]
        found.append((i, floors[-1]["y"] + STOREY, rest, through))
    return [(i, top, q, through) for i, top, g, through in found
            for p in getattr(g.buffer(-OFF, join_style="mitre").buffer(OFF, join_style="mitre"), "geoms", [g.buffer(-OFF, join_style="mitre").buffer(OFF, join_style="mitre")])
            if not p.is_empty for q in [orient(p.simplify(0.05))]]


def halls(found: list) -> list:
    """The number of the open hall each piece is part of."""
    of = list(range(len(found)))
    for a, (i, top, p, _) in enumerate(found):
        for b, (j, other, q, _) in enumerate(found[:a]):
            if i * STOREY < other and j * STOREY < top and p.distance(q) < NEAR:
                of = [of[b] if n == of[a] else n for n in of]
    return of


def kind(at: Point, floor: dict, inner) -> int:
    """What stands on `floor` at a point of a space's edge. inner: the other pieces open at that height."""
    if floor["rails"].distance(at) < NEAR:
        return RAIL
    if floor["slab"].boundary.distance(at) < NEAR:
        return WALL
    return CLEAR if inner.distance(at) < NEAR else NONE


def spaces(building: dict, place: dict, slab_of) -> dict:
    """{floor id: [space]} as build_tall_spaces.py writes them, with `through` (the floors whose slab the app has to cut) and `hall`."""
    if not any(f["id"] in VOIDS for f in building["floors"]):
        return {}
    floors = floors_of(building, place, slab_of)
    found, out = pieces(floors), {}
    ring = lambda r: [[round(u, 2), round(v, 2)] for u, v in r.coords[:-1]]  # noqa: E731
    for n, ((i, top, p, through), hall) in enumerate(zip(found, halls(found))):
        rings, edges = [ring(r) for r in (p.exterior, *p.interiors)], {}
        for f in floors[i + 1:]:
            if f["y"] >= top:
                break
            inner = unary_union([q for m, (j, t, q, _) in enumerate(found) if m != n and floors[j]["y"] <= f["y"] < t])
            edges[f["id"]] = list(cut(rings, lambda at: kind(at, f, inner)))  # noqa: B023
        stand = unary_union([q for j, _, q, _ in found if j == i]).buffer(0.01).intersection(floors[i]["slab"].buffer(-0.02))
        hole = [] if floors[i]["id"] in out else [ring(r) for c in getattr(stand, "geoms", [stand]) for r in (c.exterior, *c.interiors)]
        out.setdefault(floors[i]["id"], []).append({"top": top, "rings": rings, "cut": hole, "edges": edges, "through": through, "hall": hall})
    return out


def cut(rings: list, kind_at, step=0.25):
    """The ring edges in runs of one kind: [ax, az, bx, bz, kind, ring]."""
    for r, ring in enumerate(rings):
        for (ax, az), (bx, bz) in zip(ring, ring[1:] + ring[:1]):
            n = max(1, math.ceil(math.hypot(bx - ax, bz - az) / step))
            at = lambda t: (round(ax + (bx - ax) * t / n, 2), round(az + (bz - az) * t / n, 2))  # noqa: B023, E731
            kinds, start = [kind_at(Point(ax + (bx - ax) * (k + 0.5) / n, az + (bz - az) * (k + 0.5) / n)) for k in range(n)], 0
            for k in range(1, n + 1):
                if k == n or kinds[k] != kinds[start]:
                    yield [*at(start), *at(k), kinds[start], r]
                    start = k
