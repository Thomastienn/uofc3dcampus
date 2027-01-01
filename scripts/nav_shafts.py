"""Which stairs and elevators drawn on two floors are one: in a building, and where two buildings share one; where their doors are on
most floors; and which doors of a stair have steps between them (see build_graph.py)."""

import math
import re

import shapely
from shapely.geometry import Point

from nav_geometry import TREAD_RUN, step_lines

OVER = 0.3  # share of the smaller of two stairs or elevators drawn on each other that makes them one
TOUCH = 0.5  # m, stairs of two floors this close are flights of one
BESIDE = 5.0  # m, farthest stairs of the same number on two floors are drawn apart
NUMBER = re.compile(r"(\d\d)[A-Z]$")  # what a stair's numbers on every floor share: 28Y, 128Y
STOREY = 2.0, 6.0  # m, a floor of one building is this much higher than the floor of another it shares a stair or elevator with
SILL = 0.3  # m, how far treads and doors are drawn past a stair's outline
SLOT = 0.5  # m, floor beside a flight narrower than this is no way past it
LANDING = 0.5  # m2, the smallest one
SPOT = 1.0  # m, doors of a stair or elevator on two floors this close are at one place


def over(p, q):
    return p.intersection(q).area > OVER * min(p.area, q.area)


def shafts(floors, flights=True, apart=()):
    """Which stairs (or elevators) of two floors are one: [(node below, node above, rise)]. floors: bottom up, each floor's
    [(polygon, node, y, number)]. One goes to those of the next floor up drawn over it. Plans that draw a flight only on the floor it starts
    or ends on put it beside the next: those left without one are joined to another left without that touches it (flights: stairs; the
    elevator car next to one is another car), or that has the same number but for the floor (28Y and 128Y) up to BESIDE away, unless the two
    nodes are a pair in `apart`. What then has no way up steps over one floor: a mezzanine with other stairs, or a floor an elevator passes."""
    out, up, down = [], set(), set()
    full = [f for f in floors if f]

    def join(a, b):
        out.append((a[1], b[1], b[2] - a[2]))
        up.add(a[1]), down.add(b[1])

    for lo, hi in zip(full, full[1:]):
        for a in lo:
            for b in (b for b in hi if over(a[0], b[0])):
                join(a, b)
    for lo, hi in zip(full, full[1:]):
        near = sorted((a[0].distance(b[0]), k, m) for k, a in enumerate(lo) for m, b in enumerate(hi) if a[0].distance(b[0]) <= BESIDE)
        for d, k, m in near:
            a, b = lo[k], hi[m]
            if a[1] not in up and b[1] not in down and {a[1], b[1]} not in apart and ((flights and d <= TOUCH) or (NUMBER.search(a[3]) and NUMBER.findall(a[3]) == NUMBER.findall(b[3]))):
                join(a, b)
    for lo, hi in zip(full, full[2:]):
        for a in (a for a in lo if a[1] not in up):
            for b in (b for b in hi if over(a[0], b[0])):
                join(a, b)
    return out


def usual_doors(floor, doors):
    """Where stairs and elevators have a door on two or more of the other floors: [(kind, (x, z))], on most floors first. doors: (floor,
    kind, (x, z)) of each the plans draw. Of the stairs with a door drawn, 76% of 657 have it at such a place; of the elevators, 89% of 592."""
    rest = [d for d in doors if d[0] != floor]
    at = [(len({f for f, k, q in rest if k == kind and math.dist(p, q) < SPOT}), kind, p) for _, kind, p in rest]
    return [t[1:] for t in sorted(at, key=lambda t: -t[0]) if t[0] > 1]


def landing(p, treads, doors):
    """Which doors of stair p (points on its outline) are on one landing with most of its `doors`: a function of a door's point.
    From the others the way goes over steps, on the same floor too. treads: the floor's tread lines (nav_geometry.treads)."""
    inside = p.buffer(SILL)
    shapely.prepare(inside)
    steps = step_lines([t for t in treads if inside.contains(t.interpolate(0.5, normalized=True))])
    flights = shapely.union_all([s.buffer(TREAD_RUN[1] / 2 + 0.05, cap_style="flat") for s in steps])
    flat = [q for q in shapely.get_parts(inside.difference(flights).buffer(-SLOT / 2).buffer(SLOT / 2)) if q.area > LANDING]
    if len(flat) < 2:
        return lambda q: True

    def on(q):
        return min(range(len(flat)), key=lambda k: flat[k].distance(Point(q)))

    of = [on(q) for q in doors]
    most = max(range(len(flat)), key=lambda k: (of.count(k), flat[k].area))
    return lambda q: on(q) == most


def shared(drawn, ys, up, down):
    """The stairs and elevators that go on in the next building: [(node below, node above)]. drawn: (kind, polygon, node, floor id) of every one
    of every building, world; ys: {floor id: m above its building's ground floor}; up, down: the nodes with a way up or down in their own building,
    which stay as they are."""
    lo, hi = ([s for s in drawn if s[2] not in on] for on in (up, down))
    tree = shapely.STRtree([s[1] for s in hi])
    return [(a[2], b[2]) for a in lo for b in (hi[i] for i in tree.query(a[1], predicate="intersects"))
            if a[0] == b[0] and a[3].split("/")[0] != b[3].split("/")[0] and STOREY[0] <= ys[b[3]] - ys[a[3]] <= STOREY[1] and over(a[1], b[1])]
