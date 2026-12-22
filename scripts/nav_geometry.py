"""Floor plan geometry for the navigation graph: page -> world points, corridor centrelines, shared walls, treads."""

import math

import numpy as np
import shapely
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from shapely.geometry import LineString, MultiPoint, Point, Polygon

from floorplan_geom import flatten

STEP = 0.4  # m, outline sampling for the medial axis
SPUR = 1.6  # m, medial-axis branches into corners shorter than this are dropped
SEG = 3.0  # m, longest corridor edge after simplification
TREAD_RUN = (0.2, 0.5)  # m, offset between neighbouring tread lines of a step set (viewer/src/interior/steps.ts RUN)
TREAD_WIDE = 3.5  # m, tread lines longer than this are a rail or ramp edge pair unless 4+ run side by side (steps.ts WIDE)
CLEAR = 0.25  # m, bends of a path inside a space keep this far off its walls where the space is wide enough
HOLE = 1.2  # m, longest side of a hole in a space left out: a pillar
CUT_SLACK = 1.15  # a walk this many times the straight line across open floor gets the straight line
CUT_SAVES = 2.0  # m, and only when that saves this much
CUT_LONG = 60.0  # m, longest straight line across open floor
LOOK = 400  # candidate spots per space when looking for one that sees all its doors


def sees(area, p, q):
    """Whether the straight line p-q stays inside area (prepared polygon)."""
    return p == q or area.contains(LineString([p, q]))


def cuts(area, pts, links, longest=CUT_LONG):
    """Straight walks across open floor that the centrelines miss: pairs (i, j) of pts in sight of each other inside area, where
    walking the links [(i, j, metres)] is over CUT_SLACK times as long. Each one taken counts for the next, so a hall gets the
    few it needs and not one per pair."""
    pts = np.asarray(pts, float).reshape(-1, 2)
    n = len(pts)
    if n < 3:
        return []
    flat = np.hypot(*(pts[:, None] - pts[None]).transpose(2, 0, 1))
    a, b, w = zip(*links) if links else ((), (), ())
    short = {}
    for i, j, m in zip(a, b, w):
        short[i, j] = min(m, short.get((i, j), math.inf))
    walk = dijkstra(csr_matrix((np.maximum(list(short.values()), 1e-6), tuple(np.array(list(short)).T)) if short else ((), ((), ())), shape=(n, n)), directed=False)
    i, j = np.nonzero(np.triu((flat <= longest) & (walk > CUT_SLACK * flat) & (walk - flat > CUT_SAVES), 1))
    if not len(i):
        return []
    shapely.prepare(area)
    seen = shapely.contains(area, shapely.linestrings(np.stack([pts[i], pts[j]], 1)))
    i, j, out, far = i[seen], j[seen], [], longest * CUT_SLACK + CUT_SAVES  # a walk longer than far is too long for any pair
    for k in np.argsort(flat[i, j], kind="stable"):  # the shortest first: later ones are then mostly made of them
        p, q = int(i[k]), int(j[k])
        d = flat[p, q]
        if walk[p, q] > CUT_SLACK * d and walk[p, q] - d > CUT_SAVES:
            out.append((p, q))
            near = np.nonzero(np.minimum(walk[p], walk[q]) < far)[0]
            a, b = walk[near, p][:, None], walk[near, q][:, None]
            walk[np.ix_(near, near)] = np.minimum(walk[np.ix_(near, near)], np.minimum(a + d + b.T, b + d + a.T))
    return out


def bends(area, a, b):
    """Shortest walk from a to b inside area: the points it turns at ([] if b is in sight), None if there is no way.
    Turns at the corners of area shrunk by CLEAR (its own corners where it is too narrow)."""
    if sees(area, a, b):
        return []
    inset = area.buffer(-CLEAR).simplify(0.1)
    corners = [tuple(c) for c in shapely.get_coordinates((inset if not inset.is_empty else area).boundary)]
    pts = [a, b] + list(dict.fromkeys(c for c in corners if area.contains(Point(c))))
    dist, prev, todo = {0: 0.0}, {}, set(range(len(pts)))
    while todo:  # Dijkstra over the visibility graph; few corners per space
        i = min((i for i in todo if i in dist), key=dist.get, default=None)
        if i is None or i == 1:
            break
        todo.discard(i)
        # only what is nearer than before, and than b: no shortest walk to b goes past it
        near = [(j, d) for j in todo if (d := dist[i] + math.dist(pts[i], pts[j])) < min(dist.get(j, math.inf), dist.get(1, math.inf))]
        if not near:
            continue
        for (j, d), clear in zip(near, area.contains(shapely.linestrings([(pts[i], pts[j]) for j, _ in near]))):  # sees(), all at once
            if clear or pts[i] == pts[j]:
                dist[j], prev[j] = d, i
    if 1 not in dist:
        return None
    out, i = [], prev[1]
    while i != 0:
        out.append(pts[i])
        i = prev[i]
    return out[::-1]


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
            chain = [c] + way + [to]
            out += list(zip(chain, chain[1:]))
            main = main + piece + way
    return out


def lookout(area, start, targets):
    """Spot in area seeing the most targets, nearest start on a tie (start itself if it sees them all)."""
    def score(p):
        return (sum(sees(area, p, t) for t in targets), -math.dist(p, start))
    if score(start)[0] == len(targets):
        return start
    inset = area.buffer(-CLEAR)
    zone = inset if not inset.is_empty else area
    x0, y0, x1, y1 = zone.bounds
    step = max(0.25, math.sqrt((x1 - x0) * (y1 - y0) / LOOK))
    grid = [(x, y) for x in np.arange(x0 + step / 2, x1, step) for y in np.arange(y0 + step / 2, y1, step)]
    return max([start] + [p for p in grid if zone.contains(Point(p))], key=score)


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
    shapely.prepare(area)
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
        # a corner spur runs ~1.41x the half-width at its fork: wide corridors grow ones longer than SPUR
        spurs = [c for c in (chain(v, next(iter(adj[v]))) for v in adj if len(adj[v]) == 1)
                 if len(adj[c[-1]]) >= 3 and length(c) < max(SPUR, 1.5 * area.boundary.distance(Point(c[-1])))]
        for c in spurs:
            for p, q in zip(c, c[1:]):
                adj[p].discard(q), adj[q].discard(p)
        adj = {v: n for v, n in adj.items() if n}

    segs, seen = [], set()
    near = area.buffer(0.05)  # simplified centreline may graze the outline
    shapely.prepare(near)
    # start at junctions and dead ends, then at any node left (a loop around a courtyard has neither)
    for v in [v for v in adj if len(adj[v]) != 2] + list(adj):
        for n in adj[v]:
            if frozenset((v, n)) in seen:
                continue
            c = chain(v, n)
            seen.update(frozenset(e) for e in zip(c, c[1:]))
            line = LineString(c).simplify(0.3)
            if not near.contains(line):
                line = LineString(c)
            line = shapely.segmentize(line, SEG)
            cs = [key(p) for p in shapely.get_coordinates(line)]
            segs += [(p, q) for p, q in zip(cs, cs[1:]) if p != q]
    return segs


def on_top(host, ps):
    """Of polygons ps, those drawn over host (most of their area in it): the plan cuts no hole in host for them."""
    shapely.prepare(host)
    return [q for q in ps if host.contains(q.representative_point()) and host.intersection(q).area > 0.5 * q.area]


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


def step_lines(lines):
    """Segments of `lines` that are steps: tread lines with a parallel neighbour TREAD_RUN away, joined with the pieces of
    their own line, in sets of 4+ rows or spanning up to TREAD_WIDE along the treads. Lone lines (ramp ends, rails) and
    long pairs or triples (rails) are not steps. Same rule as viewer/src/interior/steps.ts stepSets."""
    segs = [LineString(s) for line in lines for s in zip(line.coords, line.coords[1:]) if LineString(s).length > 0.05]
    dirs = [((s.coords[1][0] - s.coords[0][0]) / s.length, (s.coords[1][1] - s.coords[0][1]) / s.length) for s in segs]
    root, line = list(range(len(segs))), list(range(len(segs)))  # line: pieces of one drawn line only

    def find(i, root=root):
        while root[i] != i:
            root[i] = root[root[i]]
            i = root[i]
        return i

    def piece(i):
        return find(i, line)
    pairs = []
    for i in range(len(segs)):
        for j in range(i + 1, len(segs)):
            (ux, uz), (vx, vz) = dirs[i], dirs[j]
            x = abs(ux * vz - uz * vx)
            if x < 0.5 and any(math.dist(p, q) < 1e-3 for p in segs[i].coords for q in segs[j].coords):
                root[find(i)] = find(j)  # pieces of one line
                line[piece(i)] = piece(j)
                continue
            if x > 0.17:
                continue
            (ax, az), c, d = segs[i].coords[0], segs[j].coords[0], segs[j].coords[1]
            off = abs(((c[0] + d[0]) / 2 - ax) * -uz + ((c[1] + d[1]) / 2 - az) * ux)
            s0, s1 = sorted((p[0] - ax) * ux + (p[1] - az) * uz for p in (c, d))
            if TREAD_RUN[0] <= off <= TREAD_RUN[1] and min(segs[i].length, s1) - max(0, s0) >= 0.5 * min(segs[i].length, segs[j].length):
                pairs.append((i, j))
    for i, j in pairs:
        root[find(i)] = find(j)
    sets, paired = {}, {i for p in pairs for i in p}
    for i in range(len(segs)):
        sets.setdefault(find(i), []).append(i)
    out = []
    for g in sets.values():
        if not paired & set(g):
            continue
        ux, uz = dirs[g[0]]
        # one offset per drawn line (its pieces' mean): a curve's pieces are not rows
        lines = {}
        for i in g:
            lines.setdefault(piece(i), []).append(i)
        t = sorted(sum((segs[i].coords[0][0] + segs[i].coords[1][0]) / 2 * -uz + (segs[i].coords[0][1] + segs[i].coords[1][1]) / 2 * ux
                       for i in l) / len(l) for l in lines.values())
        rows = 1 + sum(b - a > 0.15 for a, b in zip(t, t[1:]))
        along = [p[0] * ux + p[1] * uz for i in g for p in segs[i].coords]
        if rows >= 4 or max(along) - min(along) <= TREAD_WIDE:
            out += [segs[i] for i in g]
    return out


def polygon(xf, ring):
    p = Polygon(to_world(xf, ring))
    return p if p.is_valid else p.buffer(0)


def space_polygon(xf, s, prims):
    """A space as the plan draws it, holes and all: `polygon` is only the largest ring of its shape, and a block of rooms
    inside a ring corridor touches it, doors included, along another. prims: {primitive id: primitive} of its floor.
    shortcut: a second piece of a room (43 on campus) is still left out, take it in when one needs its doors."""
    p = polygon(xf, s["polygon"])
    rings = [polygon(xf, r) for i in s.get("shapeIds", ()) if i in prims for r in flatten(prims[i].get("commands", []))]
    holes = [q for q in rings if max(q.bounds[2] - q.bounds[0], q.bounds[3] - q.bounds[1]) > HOLE and q.area < 0.99 * p.area] if len(rings) > 1 else []
    return p.difference(shapely.union_all(holes)) if holes else p
