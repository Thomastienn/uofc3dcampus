"""Floor plan geometry for the navigation graph: page -> world points, corridor centrelines, shared walls, treads."""

import math

import numpy as np
import shapely
from shapely.geometry import LineString, MultiPoint, Point, Polygon

STEP = 0.4  # m, outline sampling for the medial axis
SPUR = 1.6  # m, medial-axis branches into corners shorter than this are dropped
SEG = 3.0  # m, longest corridor edge after simplification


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
