"""Straight lines down the middle of a floor's halls, out of their medial axis (nav_axis.py; put together by nav_lines.lay).

trim() drops the stubs no door needs, untie() makes one of the junctions beside each other, lines() gives each hall one straight
line, which turns where its walls do."""

import itertools
import math

import numpy as np
import shapely
from shapely.geometry import LineString, Point

from nav_axis import chain, cut_out, length, strands
from nav_geometry import bends

STUB = 5.0  # m, a branch to a dead end with no door on it is dropped if shorter
RECESS = 1.5  # m past the hall's half width: a branch no longer than this whose doors all see the rest of the lines is a door recess
KNOT = 2.5  # m, farthest apart two junctions are made one, where the hall is wide enough to see across
TURN = math.radians(40)  # a line that turns less than this at a junction goes straight on through it
AHEAD = 4.0  # m of line that gives its heading there
OFF = 0.5  # share of the hall's half width a straight line may leave the medial axis by
OFF_MIN, OFF_MAX = 0.2, 2.0  # m, and its bounds
TIGHT = 0.5  # share of the medial axis's own distance from the walls a straight line keeps
NEAR = 0.75  # m, a turn this close to a junction or another turn is left out


def trim(adj, room, doors):
    """Drop, in place, the branches to a dead end that no door needs: into corners, and into recesses whose doors see the lines without
    them. room: {point: m to the nearest wall}; doors: nav_lines.Door."""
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


def turns(line, room, rim):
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
    """Straight lines down the middle of a web's halls: (points [(x, z)], links [(i, j)]). room: {point: m to the walls `rim`}; inside:
    the hall grown to its walls, prepared."""
    ways, at = [], {}  # each stroke: its points, their room, its turns and the line down each stretch; junction -> its places in them
    for s, c in enumerate(strokes(adj)):
        line, far = np.array(c), np.array([room[p] for p in c])
        keep = turns(line, far, rim)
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
        places = fixed | {i: turn(s, i) for i in keep if i not in fixed}
        order = sorted(places)
        for i in [i for i in order[1:-1] if i not in fixed]:  # a turn beside a junction, or one that is none
            n = order.index(i)
            a, b = places[order[n - 1]], places[order[n + 1]]
            near = min(math.dist(places[i], a), math.dist(places[i], b))
            if (near < NEAR or LineString([a, b]).distance(Point(places[i])) < 0.1) and \
                    rim.distance(LineString([a, b])) >= TIGHT * far[order[n - 1]:order[n + 1] + 1].min():
                order.remove(i)
        for i, j in zip(order, order[1:]):
            way = [places[i], places[j]]
            if not inside.contains(LineString(way)):
                way[1:1] = bends(inside, *map(tuple, way)) or list(line[i + 1:j])
            way = [put(q) for q in way]
            links += [(a, b) for a, b in zip(way, way[1:]) if a != b]
    return pts, list(dict.fromkeys(tuple(sorted(l)) for l in links))
