"""Floor plan geometry for the navigation graph: page -> world points, corridor centrelines, shared walls, treads."""

import math

import numpy as np
import shapely
from shapely.geometry import LineString, MultiPoint, Point, Polygon

STEP = 0.4  # m, outline sampling for the medial axis
SPUR = 1.6  # m, medial-axis branches into corners shorter than this are dropped
SEG = 3.0  # m, longest corridor edge after simplification
COLUMN = 0.9  # m, bounding radius under which a wall gap is one piece on its own: a pier between doors or a column (MH, ICT: up to 0.8)
PIER = (0.07, 0.25)  # m, thickness of such a piece that is a wall (piers 0.14-0.22); thinner is outline misfit, thicker a column (0.32+)
TREAD_RUN = (0.2, 0.5)  # m, offset between neighbouring tread lines of a step set (viewer/src/interior/steps.ts RUN)
TREAD_WIDE = 3.5  # m, tread lines longer than this are a rail or ramp edge pair unless 4+ run side by side (steps.ts WIDE)
CLEAR = 0.25  # m, bends of a path inside a space keep this far off its walls where the space is wide enough
LOOK = 400  # candidate spots per space when looking for one that sees all its doors
JAMB = 0.08  # m past each end of an opening: a doorway's wall is there (walls are 0.07 m or more)
POST = 0.25  # m, two openings in one wall this close are a door pair: the post between them is a jamb for both


def sees(area, p, q):
    """Whether the straight line p-q stays inside area (prepared polygon)."""
    return p == q or area.contains(LineString([p, q]))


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
        for j in todo:
            d = dist[i] + math.dist(pts[i], pts[j])
            if d < dist.get(j, math.inf) and sees(area, pts[i], pts[j]):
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


def ink(spaces, close):
    """The floor's walls as drawn: gaps between its space outlines (world polygons) inside the floor, columns left out.
    close (m) bridges gaps up to twice it into the floor; prepared for contains()."""
    whole = shapely.union_all(spaces)
    shut = whole.buffer(close, join_style="mitre").buffer(-close, join_style="mitre")  # mitre: no fillets in corners
    gap = shut.difference(whole.buffer(-0.01))  # -0.01: outline points are in the gap
    def wall(p):
        return shapely.minimum_bounding_radius(p) > COLUMN or \
            PIER[0] <= 2 * shapely.maximum_inscribed_circle(p, 0.005).length < PIER[1]
    out = shapely.union_all([p for p in shapely.get_parts(gap) if wall(p)])
    shapely.prepare(out)
    return out


def doorway(walls_drawn, length, mid, ang, others=()):
    """An opening is a doorway (a break in a wall) if a drawn wall is just past both ends, or the centre post of a door
    pair: another opening of `others` (see walls()) ends within POST; open floor ends at a freestanding column or more
    floor instead."""
    ux, uz = math.cos(ang), math.sin(ang)
    ends = [Point(m.x + s * math.cos(a) * o / 2, m.y + s * math.sin(a) * o / 2) for o, m, a in others for s in (1, -1)]
    return all(walls_drawn.contains(Point(mid.x + s * ux * (length / 2 + JAMB), mid.y + s * uz * (length / 2 + JAMB))) or
               any(q.distance(Point(mid.x + s * ux * length / 2, mid.y + s * uz * length / 2)) < POST for q in ends)
               for s in (1, -1))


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
