"""The lines people walk along in a floor's corridors, with its doors on them (see nav_building.build_floor).

lay() makes them of the corridor's medial axis (nav_axis.py): one straight line down each hall (nav_straight.py), which each door joins
at the nearest spot it sees."""

import math

import numpy as np
import shapely
from shapely.geometry import Point

from nav_axis import cut_out, length, web
from nav_geometry import CLEAR, bends, cuts
from nav_straight import lines, trim, untie

TAIL = 3.0  # m, a line goes on past its last door only for longer than this
FOOT = 0.75  # m, doors this close along a line join it at one spot
BESIDE = 0.5  # m, how far from a door that is on the line itself another one joins it
SEG = 4.0  # m, longest corridor edge
FRONT = 1.0  # m, a walk over open floor to a door more than twice this far from the line starts this far in front of it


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


def bare(part, segs, doors=()):
    """A walkable part's axis(), mended, without the stubs none of `doors` needs: (its web, {point: m to the nearest wall}, the walls)."""
    adj, rim = web(segs), part.boundary
    shapely.prepare(rim)
    room = dict(zip(adj, shapely.distance(rim, shapely.points(list(adj))).tolist()))
    trim(adj, room, doors)
    untie(adj, room)
    trim(adj, room, doors)
    return adj, room, rim


def lay(part, segs, doors, tight, across=(), steps=None):
    """The lines of a walkable part with its doors on them: (points, walks, cuts). points: the doors as given, then the spots of the
    lines; walks: the straight ways [(i, j)] between them, down the lines and from each door to them, but a door `across` the corridor (their
    numbers) is on the line itself; cuts: straight ways over open floor where the lines go a long way round (nav_geometry.cuts). Those
    start in front of a door, not at it, so that no walk runs past a door as if through it. segs: the part's axis(), mended;
    tight: the part grown to its walls, prepared; steps: the floor's step sets."""
    see, n = [Door(q, tight, steps) for q in doors], len(doors)
    if segs:
        spots, along = lines(*bare(part, segs, see), tight)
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
