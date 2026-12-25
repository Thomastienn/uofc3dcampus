"""The lines people walk along in a floor's corridors, and where each door joins them (see nav_building.build_floor).

axis() is the medial axis of a corridor's outline: its centreline, but one that dips into every door recess, sends a stub into every
corner and has a junction for each side of a crossing. lay() makes the lines of it: the stubs no door needs go, junctions beside each
other become one, each hall gets one straight line down its middle, and each door joins the nearest spot of a line it sees."""

import itertools
import math

import numpy as np
import shapely
from shapely.geometry import LineString, MultiPoint, Point, Polygon

from nav_geometry import CLEAR, bends, cuts

STEP = 0.4  # m, outline sampling for the medial axis
SPUR = 1.6  # m, medial-axis branches into corners shorter than this are dropped
PILLAR = 3.0  # m, longest side of a column or planter that gets a line on its wider side only
STUB = 5.0  # m, a branch to a dead end with no door on it is dropped if shorter
RECESS = 1.5  # m past the hall's half width: a branch no longer than this whose doors all see the rest of the lines is a door recess
TAIL = 3.0  # m, a line goes on past its last door only for longer than this
KNOT = 2.5  # m, farthest apart two junctions are made one, where the hall is wide enough to see across
TURN = math.radians(40)  # a line that turns less than this at a junction goes straight on through it
AHEAD = 4.0  # m of line that gives its heading there
OFF = 0.5  # share of the hall's half width a straight line may leave the medial axis by
OFF_MIN, OFF_MAX = 0.2, 2.0  # m, and its bounds
TIGHT = 0.5  # share of the medial axis's own distance from the walls a straight line keeps
FOOT = 0.75  # m, doors this close along a line join it at one spot
BESIDE = 0.5  # m, how far from a door that is on the line itself another one joins it
SEG = 4.0  # m, longest corridor edge
FRONT = 1.0  # m, a walk over open floor to a door more than twice this far from the line starts this far in front of it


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


class Door:
    """A door or exit at q that a line of the corridor must lead to. area: where one can walk to it, prepared; steps: the step sets of
    the floor, which its way to the line should not cross."""

    def __init__(self, q, tight, steps):
        p = Point(q)
        self.q, self.steps = tuple(q), steps
        self.area = tight if tight.contains(p) else tight.union(p.buffer(tight.distance(p) + 0.05))  # off the corridor: straight across
        shapely.prepare(self.area)

    def nearest(self, spots, reach=math.inf):
        """Index of the nearest of spots (n x 2) in sight of the door and within reach of it, or None."""
        far = np.hypot(*(spots - self.q).T)
        order = np.argsort(far, kind="stable")
        order = order[far[order] <= reach]
        if not len(order):
            return None
        ways = shapely.linestrings(np.stack([np.broadcast_to(self.q, (len(order), 2)), spots[order]], 1))
        for flat in (True, False) if self.steps is not None else (False,):  # first a way that crosses no steps
            for k in range(0, len(order), 64):
                ok = shapely.contains(self.area, ways[k:k + 64]) | (far[order[k:k + 64]] < 1e-9)
                if flat:
                    ok &= ~shapely.intersects(self.steps, ways[k:k + 64])
                if ok.any():
                    return int(order[k + int(np.argmax(ok))])
        return None

    def sees(self, p):
        return self.nearest(np.array([p])) is not None


def trim(adj, room, doors):
    """Drop, in place, the branches to a dead end that no door needs: into corners, and into recesses whose doors see the lines without
    them. room: {point: m to the nearest wall}."""
    every = list(adj)
    on = [d.nearest(np.array(every)) for d in doors]
    on = [None if k is None else every[k] for k in on]
    dropped = True
    while dropped:
        dropped = False
        for c in sorted((chain(adj, v, next(iter(adj[v]))) for v in adj if len(adj[v]) == 1), key=length):
            fork, l = c[-1], length(c)
            if len(adj.get(fork, ())) < 3:
                continue
            gone = set(c[:-1])
            mine = [i for i, v in enumerate(on) if v in gone]
            if l >= (room[fork] + RECESS if mine else STUB):
                continue
            left = [v for v in adj if v not in gone]
            seen = [doors[i].nearest(np.array(left), l + 2 * room[fork]) for i in mine]
            if None in seen:
                continue
            for i, k in zip(mine, seen):
                on[i] = left[k]
            cut_out(adj, c)
            dropped = True


def untie(adj, room):
    """Make one, in place, of junctions close to each other: halls that cross have one on the medial axis for each side of the
    crossing. The one with more room stays."""
    took = {}  # junction -> the ones it took in
    while True:
        close = []
        for c in strands(adj):
            a, b = sorted((c[0], c[-1]), key=lambda v: (room[v], v))
            near = min(KNOT, room[b])
            if a != b and len(adj[a]) > 2 and len(adj[b]) > 2 and length(c) < near and all(math.dist(v, b) < near for v in took.get(a, ())):
                close.append((length(c), a, b, c))
        if not close:
            return
        _, a, b, c = min(close)
        cut_out(adj, c)
        for n in list(adj.get(a, ())):
            adj[a].pop(n), adj[n].pop(a)
            if n != b:
                adj[n][b] = adj[b][n] = None
        adj.pop(a, None)
        took.setdefault(b, []).extend([a, *took.pop(a, ())])


def strokes(adj):
    """The strands joined to the longest lines that go straight on at each junction, longest first."""
    every = strands(adj)
    ends = {}
    for i, c in enumerate(every):
        ends.setdefault(c[0], []).append((i, 0)), ends.setdefault(c[-1], []).append((i, 1))

    def heading(end):
        c = every[end[0]][::-1 if end[1] else 1]
        far = next((p for p, d in zip(c, itertools.accumulate([0] + [math.dist(p, q) for p, q in zip(c, c[1:])])) if d >= AHEAD), c[-1])
        return math.atan2(far[1] - c[0][1], far[0] - c[0][0])

    mate = {}
    for es in ends.values():
        way = {e: heading(e) for e in es} if len(es) > 1 else {}
        for turn, a, b in sorted((abs(math.remainder(way[a] - way[b] - math.pi, math.tau)), a, b) for a, b in itertools.combinations(way, 2)):
            if turn < TURN and a[0] != b[0] and a not in mate and b not in mate:
                mate[a], mate[b] = b, a
    out, used = [], set()
    for i in sorted(range(len(every)), key=lambda i: (i, 0) in mate and (i, 1) in mate):  # those with a loose end first
        if i in used:
            continue
        e = int((i, 0) in mate and (i, 1) not in mate)
        line, end = every[i][::-1 if e else 1], (i, 1 - e)
        used.add(i)
        while end in mate and mate[end][0] not in used:
            i, e = mate[end]
            used.add(i)
            line, end = line + every[i][::-1 if e else 1][1:], (i, 1 - e)
        if line[0] == line[-1] and len(adj[line[0]]) == 2:  # a ring: start it at a corner
            c = np.mean(line, 0)
            k = max(range(len(line) - 1), key=lambda k: math.dist(line[k], c))
            line = line[k:-1] + line[:k + 1]
        out.append(line)
    return sorted(out, key=length, reverse=True)


def straight(line, room, rim):
    """The places in `line` (n x 2) where straight lines down its middle turn. room: the points' distances from the walls `rim`."""
    may = np.clip(OFF * room, OFF_MIN, OFF_MAX)
    keep, todo = {0, len(line) - 1}, [(0, len(line) - 1)]
    while todo:
        i, j = todo.pop()
        if j - i < 2:
            continue
        ends = LineString(line[[i, j]])
        off = shapely.distance(shapely.points(line[i + 1:j]), ends) / may[i + 1:j]
        k = int(np.argmax(off))
        if off[k] <= 1 and rim.distance(ends) >= TIGHT * room[i:j + 1].min():
            continue
        k = i + 1 + (k if off[k] > 0.1 else (j - i) // 2 - 1)
        keep.add(k)
        todo += [(i, k), (k, j)]
    return sorted(keep)


def middle(line):
    """The straight line most of the points of `line` are on: (a point, its direction), or None for a short one. Where it dips into a
    recess counts for nothing."""
    if len(line) < 5 or math.dist(line[0], line[-1]) < 2:
        return None
    step = np.hypot(*np.diff(line, axis=0).T)
    w = np.r_[step, 0] + np.r_[0, step]
    for _ in range(4):
        m = np.average(line, 0, w)
        u = np.linalg.svd((line - m) * np.sqrt(w)[:, None], full_matrices=False)[2][0]
        off = np.abs((line - m) @ (-u[1], u[0]))
        w = w * (off <= max(0.05, 2 * np.median(off[w > 0])))
    return m, u


def meet(p, a, b, reach):
    """Where lines a and b (middle()) cross within reach of p, else the nearest point of a, or of b, or p itself."""
    if a and b and abs(x := a[1][0] * b[1][1] - a[1][1] * b[1][0]) > 0.25:
        d = b[0] - a[0]
        q = a[0] + a[1] * ((d[0] * b[1][1] - d[1] * b[1][0]) / x)
        if math.dist(p, q) <= reach:
            return q
    if a or b:
        m, u = a or b
        q = m + u * ((p - m) @ u)
        if math.dist(p, q) <= reach:
            return q
    return p


def lines(adj, room, rim, inside):
    """Straight lines down the middle of a web's halls: (points [(x, z)], links [(i, j)])."""
    ways, at = [], {}  # each stroke: its points, their room, its turns and the line down each stretch; junction -> its places in them
    for s, c in enumerate(strokes(adj)):
        line, far = np.array(c), np.array([room[p] for p in c])
        keep = straight(line, far, rim)
        ways.append((line, far, keep, [middle(line[a:b + 1]) for a, b in zip(keep, keep[1:])]))
        for i, p in enumerate(c):
            if len(adj[p]) != 2:
                at.setdefault(p, []).append((s, i))

    def stretch(s, i):
        """The line down the stretch of stroke s that its point i is on."""
        keep = ways[s][2]
        return ways[s][3][min(int(np.searchsorted(keep, i, "right")) - 1, len(keep) - 2)]

    def turn(s, i):
        """Where stroke s turns at its point i, one of its turns."""
        line, far, keep, mid = ways[s]
        n, ring = keep.index(i), len(adj[tuple(line[0])]) == 2
        return meet(line[i], mid[n - 1] if n or ring else None, mid[n % len(mid)] if n < len(mid) or ring else None, far[i])

    spot = {}
    for p, on in at.items():
        on.sort(key=lambda t: (t[1] in (0, len(ways[t[0]][0]) - 1), t))  # first the lines that go on through it, the longest first
        s, i = on[0]
        spot[p] = turn(s, i) if i in ways[s][2][1:-1] else meet(np.array(p), stretch(s, i), stretch(*on[1]) if len(on) > 1 else None, room[p])
    pts, ids, links = [], {}, []

    def put(q):
        q = (round(float(q[0]), 2), round(float(q[1]), 2))
        if q not in ids:
            ids[q] = len(pts)
            pts.append(q)
        return ids[q]

    for s, (line, far, keep, _) in enumerate(ways):
        fixed = {i: spot[p] for p, on in at.items() for t, i in on if t == s}
        turns = fixed | {i: turn(s, i) for i in keep if i not in fixed}
        order = sorted(turns)
        for i in [i for i in order[1:-1] if i not in fixed]:  # a turn beside a junction, or one that is none
            n = order.index(i)
            a, b = turns[order[n - 1]], turns[order[n + 1]]
            near = min(math.dist(turns[i], a), math.dist(turns[i], b))
            if (near < FOOT or LineString([a, b]).distance(Point(turns[i])) < 0.1) and rim.distance(LineString([a, b])) >= TIGHT * far[order[n - 1]:order[n + 1] + 1].min():
                order.remove(i)
        for i, j in zip(order, order[1:]):
            way = [turns[i], turns[j]]
            if not inside.contains(LineString(way)):
                way[1:1] = bends(inside, *map(tuple, way)) or list(line[i + 1:j])
            way = [put(q) for q in way]
            links += [(a, b) for a, b in zip(way, way[1:]) if a != b]
    return pts, list(dict.fromkeys(tuple(sorted(l)) for l in links))


def feet(pts, along, q):
    """The spot of each line nearest to q: (metres off it, the share of the line's length it is at)."""
    a, b = (np.array([pts[l[e]] for l in along]) for e in (0, 1))
    share = np.clip(((np.array(q) - a) * (b - a)).sum(1) / np.maximum(((b - a) ** 2).sum(1), 1e-9), 0, 1)
    return np.hypot(*(a + share[:, None] * (b - a) - q).T), share


def put_on(pts, along, i, n):
    """Put door i, one across a corridor, on the lines themselves, in place; False if they pass beside it. n: how many of pts are doors."""
    far, share = feet(pts, along, pts[i]) if along else ([math.inf], None)
    l = int(np.argmin(far))
    if far[l] > FOOT:
        return False
    end = along[l][int(share[l] > 0.5)]
    if end >= n and math.dist(pts[end], pts[i]) < FOOT and sum(end in link for link in along) < 3:  # a turn or an end in the doorway: the door is it
        along[:] = [tuple(i if v == end else v for v in link) for link in along]
    else:
        along[l:l + 1] = [(along[l][0], i), (i, along[l][1])]
    return True


def join(pts, along, doors, n):
    """Lead each of doors {number: Door} to the nearest spot of a line it sees, else round the corners to the nearest: (the lines cut at
    those spots, the links from the doors). New points go to the end of pts, in place."""
    a, b = (np.array([pts[l[e]] for l in along]) for e in (0, 1))
    long = np.maximum(np.hypot(*(b - a).T), 1e-9)
    some = [(np.arange(max(1, int(m))) + 0.5) / max(1, int(m)) for m in long]  # spots along each line, for a door that does not see its foot
    link = np.r_[np.arange(len(along)), np.repeat(np.arange(len(along)), [len(s) for s in some])]
    on, ways = {}, []  # line -> [(m along it, door)]
    for i, door in doors.items():
        share = np.r_[feet(pts, along, door.q)[1], np.concatenate(some)]
        spots = a[link] + share[:, None] * (b - a)[link]
        k, way = door.nearest(spots), [i]
        if k is None:
            k = int(np.argmin(np.hypot(*(spots - door.q).T)))
            for q in bends(door.area, door.q, tuple(spots[k])) or []:
                way.append(len(pts))
                pts.append(tuple(round(float(c), 2) for c in q))
        on.setdefault(int(link[k]), []).append((float(share[k] * long[link[k]]), i))
        ways += [way]
    ways, out = {w[0]: w for w in ways}, []
    for l, (p, q) in enumerate(along):
        groups, stops = [], [p]
        for m, i in sorted(on.get(l, ())):
            end, off = min(((p, m), (q, long[l] - m)), key=lambda t: t[1])
            if off < FOOT and end >= n and (len(ways[i]) > 1 or doors[i].sees(pts[end])):
                ways[i].append(end)
            elif groups and m - groups[-1][0][0] <= FOOT:
                groups[-1].append((m, i))
            else:
                groups.append([(m, i)])
        for group in groups:
            m = sum(m for m, _ in group) / len(group)
            m = min(max(m, min(BESIDE, long[l] / 2)), max(long[l] - BESIDE, long[l] / 2))
            for _, i in group:
                ways[i].append(len(pts))
            stops.append(len(pts))
            pts.append(tuple(round(float(c), 2) for c in a[l] + (b[l] - a[l]) * m / long[l]))
        stops.append(q)
        out += zip(stops, stops[1:])
    return out, [e for w in ways.values() for e in zip(w, w[1:])]


def lay(part, segs, doors, tight, across=(), steps=None):
    """The lines of a walkable part with its doors on them: (points, walks, cuts). points: the doors as given, then the spots of the
    lines; walks: the straight ways [(i, j)] between them, down the lines and from each door to them, but a door `across` the corridor (their
    numbers) is on the line itself; cuts: straight ways over open floor where the lines go a long way round (nav_geometry.cuts). Those
    start in front of a door, not at it, so that no walk runs past a door as if through it. segs: the part's axis(), mended;
    tight: the part grown to its walls, prepared; steps: the floor's step sets."""
    see, n = [Door(q, tight, steps) for q in doors], len(doors)
    if segs:
        adj, rim = web(segs), part.boundary
        shapely.prepare(rim)
        room = dict(zip(adj, shapely.distance(rim, shapely.points(list(adj))).tolist()))
        trim(adj, room, see)
        untie(adj, room)
        trim(adj, room, see)
        spots, along = lines(adj, room, rim, tight)
    else:  # too small for a medial axis: one spot in the middle
        spots, along = [part.representative_point().coords[0]], []
    pts, along = [d.q for d in see] + spots, [(i + n, j + n) for i, j in along]
    ways = []
    if along:
        far = {i: feet(pts, along, pts[i])[0].min() for i in across}
        placed = {i for i in sorted(across, key=far.get) if put_on(pts, along, i, n)}
        rest = {i: d for i, d in enumerate(see) if i not in placed}
        if rest:
            along, ways = join(pts, along, rest, n)
    else:
        for i, d in enumerate(see):
            way = [i]
            for q in bends(d.area, d.q, pts[n]) or []:
                way.append(len(pts))
                pts.append(tuple(round(float(c), 2) for c in q))
            ways += zip([*way, n], [*way[1:], n])
            ways = [w for w in ways if w[0] != w[1]]
    if n:  # a line ends at its last door unless it goes on for a while
        adj = web(along + ways)
        for v in [v for v in adj if v >= n and len(adj[v]) == 1]:
            tail = [v]
            while v in adj and (len(tail) == 1 or tail[-1] >= n and len(adj[tail[-1]]) == 2):
                tail.append(next(u for u in adj[tail[-1]] if u not in tail[-2:]))
            if len(tail) > 1 and length([pts[u] for u in tail]) < TAIL:
                cut_out(adj, tail)
        along = [(i, j) for i, j in along if j in adj.get(i, ())]
    walks = []
    for i, j in along:
        k = max(1, math.ceil(math.dist(pts[i], pts[j]) / SEG - 1e-6))
        way = [i, *range(len(pts), len(pts) + k - 1), j]
        pts += [tuple(round(p + (q - p) * s / k, 2) for p, q in zip(pts[i], pts[j])) for s in range(1, k)]
        walks += zip(way, way[1:])
    front, all_ways = {}, walks + ways  # front: a spot in front of a door far from its line -> the door, and where the door leads
    for i, v in ways:
        far = math.dist(pts[i], pts[v])
        if i < n and far > 2 * FRONT:
            front[len(pts)] = i, v
            pts.append(tuple(round(p + (q - p) * FRONT / far, 2) for p, q in zip(pts[i], pts[v])))
    links = [(i, j, math.dist(pts[i], pts[j])) for i, j in all_ways + [(p, v) for p, (_, v) in front.items()]]
    short = cuts(part.buffer(-CLEAR / 2), pts, links, first=n)
    short += [e for p in sorted(front.keys() & {v for c in short for v in c}) for e in ((front[p][0], p), (p, front[p][1]))]
    used = [*range(n), *sorted({v for e in all_ways + short for v in e if v >= n} or {n})]
    num = {v: k for k, v in enumerate(used)}
    return [pts[v] for v in used], [(num[i], num[j]) for i, j in all_ways], [(num[i], num[j]) for i, j in short]
