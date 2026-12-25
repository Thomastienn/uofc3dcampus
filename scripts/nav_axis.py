"""The medial axis of a floor's corridors, and the web of points and lines it is (see nav_lines.lay).

axis() is the centreline of a corridor's outline, but one that dips into every door recess, sends a stub into every corner and has a
junction for each side of a crossing: nav_straight.py makes the lines people walk along of it."""

import math

import numpy as np
import shapely
from shapely.geometry import MultiPoint, Point, Polygon

from nav_geometry import bends

STEP = 0.4  # m, outline sampling for the medial axis
SPUR = 1.6  # m, medial-axis branches into corners shorter than this are dropped
PILLAR = 3.0  # m, longest side of a column or planter that gets a line on its wider side only


def length(line):
    return sum(math.dist(p, q) for p, q in zip(line, line[1:]))


def web(segs):
    """{point: its neighbours} of segments."""
    adj = {}
    for p, q in segs:
        if p != q:
            adj.setdefault(p, {})[q] = adj.setdefault(q, {})[p] = None  # dicts, not sets: they keep their order
    return adj


def chain(adj, a, b):
    """The points from a through its neighbour b to the next junction or dead end, or round to a."""
    out = [a, b]
    while len(adj[out[-1]]) == 2 and out[-1] != a:
        out.append(next(n for n in adj[out[-1]] if n != out[-2]))
    return out


def strands(adj):
    """Every chain between junctions and dead ends once, then the loops that have neither."""
    out, seen = [], set()
    for v in [v for v in adj if len(adj[v]) != 2] + list(adj):
        for n in adj[v]:
            if frozenset((v, n)) not in seen:
                out.append(chain(adj, v, n))
                seen.update(frozenset(e) for e in zip(out[-1], out[-1][1:]))
    return out


def cut_out(adj, line):
    """Take a chain's edges out of adj, in place."""
    for p, q in zip(line, line[1:]):
        adj[p].pop(q, None), adj[q].pop(p, None)
    for p in line:
        if p in adj and not adj[p]:
            del adj[p]


def axis(area):
    """Medial axis of a walkable area: its short segments [(p, q)], without the branches into corners."""
    for h in area.interiors:  # a column: join it to the nearest wall, so that the axis passes it on one side
        hole = Polygon(h)
        if max(hole.bounds[2] - hole.bounds[0], hole.bounds[3] - hole.bounds[1]) <= PILLAR:
            others = shapely.union_all([r for r in shapely.get_rings(area) if not r.equals(h)])
            closed = area.difference(shapely.shortest_line(h, others).buffer(0.05))
            area = closed if closed.geom_type == "Polygon" else area
    pts = shapely.get_coordinates(shapely.segmentize(area.boundary, STEP))
    edges = shapely.get_parts(shapely.voronoi_polygons(MultiPoint(pts), only_edges=True))
    shapely.prepare(area)
    edges = edges[shapely.contains_properly(area, edges)]  # Voronoi edges between opposite walls
    adj = web([[tuple(c) for c in e.round(3).tolist()] for e in shapely.get_coordinates(edges).reshape(-1, 2, 2)])
    for _ in range(2):  # pruning a spur can expose another
        # find all spurs before removing any: a dead end forks into two corner spurs, drop both
        # a corner spur runs ~1.41x the half-width at its fork: wide corridors grow ones longer than SPUR
        spurs = [c for c in (chain(adj, v, next(iter(adj[v]))) for v in adj if len(adj[v]) == 1)
                 if len(adj[c[-1]]) >= 3 and length(c) < max(SPUR, 1.5 * area.boundary.distance(Point(c[-1])))]
        for c in spurs:
            cut_out(adj, c)
    return list(dict.fromkeys(tuple(sorted((p, q))) for p in adj for q in adj[p]))


def mend(area, segs):
    """Segments joining the pieces of a centreline the medial axis broke at narrow necks of area: each piece to the
    nearest node of the main one, around corners if need be. Pieces with no way across are left."""
    root = {}

    def find(c):
        root.setdefault(c, c)
        while root[c] != c:
            root[c] = root[root[c]]
            c = root[c]
        return c
    for p, q in segs:
        root[find(p)] = find(q)
    groups = {}
    for c in root:
        groups.setdefault(find(c), []).append(c)
    rest = sorted(groups.values(), key=len)
    main, out = rest.pop() if rest else [], []
    inside = area.buffer(0.05)
    shapely.prepare(inside)
    while rest:
        m = np.array(main)
        gaps = [min((float(np.min(np.hypot(*(m - c).T))), c) for c in piece) for piece in rest]
        k = min(range(len(rest)), key=lambda i: gaps[i][0])
        piece, c = rest.pop(k), gaps[k][1]
        to = tuple(main[int(np.argmin(np.hypot(*(m - c).T)))])
        way = bends(inside, c, to)
        if way is not None:
            line = [c] + way + [to]
            out += list(zip(line, line[1:]))
            main = main + piece + way
    return out
