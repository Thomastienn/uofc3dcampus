"""The doors a floor plan draws, and which openings between two spaces of a floor plan get a door leaf (see nav_building.build_floor).

The plans draw no door symbols. Space outlines either touch (an opening, under OPEN apart) or stand a wall apart, so a
door is a door-wide opening with wall at both ends. Past an end, each space's outline is followed away from the opening:
- it meets more floor at once (a third space, or the same one drawn a hair apart): a seam, no wall there;
- it rounds something thick and the same two spaces touch again behind it: a column in open floor, no wall;
- anything else is wall: a jamb, a room corner, the post of a door pair, a stretch of wall with a column in it.
Rooms need wall at both ends, seen from either side. Two walkways (corridors, stairs) are often one floor drawn in two
pieces, so there both outlines must also go on along the wall line past both ends: the door is narrower than both. A stair as
wide as a single door is entered by one: its walls end the opening, and those openings measure as doors do."""

import math

import numpy as np
import shapely
from shapely.geometry import LineString, Point, Polygon

from nav_geometry import on_top, space_polygon, to_world, walls

WALK = {"corridor"}
MISFIT = 0.035  # m, half the thinnest wall: corridor outlines closer than twice this are one floor, drawn a bit apart
DOOR = (0.6, 2.2)  # m, width of a doorway: the plans draw single doors 0.95-1.1 wide and double doors 1.9-2.2
DOOR_MIN = DOOR[0]  # m of shared wall needed for a door
OPEN = 0.03  # m, outlines this close share a line: no wall, a door or opening (walls leave 0.04 m or more)
THIN = 0.035  # m, thinnest wall; outlines closer than this past an opening's end are one line drawn a bit apart
NEAR = 0.1  # m of outline past an opening's end within which its wall starts (the first cm still hug the other side)
REACH = 1.5  # m of outline followed past an opening's end
STEP = 0.02  # m, sampling of that stretch
SINGLE = 1.4  # m, widest single door
COLUMN = 0.3  # m, solid this thick with the same two spaces touching again behind it is a column, thinner is a wall
BESIDE = 0.25  # m, solid no thicker than this just past an opening's end is a wall, even if a column stands in it
STUB = 0.03  # m a walkway's outline goes on along the wall line past a doorway's end (door frames stand out 0.03-0.09)
SHUT = 0.11  # m, some plans draw the doors across a corridor shut, as a line this thin at most in a thicker wall
SLACK = 0.01  # m, how much the thickness of such a line varies
THICKER = 0.04  # m, how much thicker at least that wall is, at both ends
AHEAD = 0.5  # m of outline in which it does so: a jamb is a wall thickness deep before the outline turns along the wall
BESIDE_WALL = 0.5  # m, corridor parts this close are a wall apart (nav_building.WALL)
BESIDE_LINE = 0.35  # m, a traced outline runs this close to the line of its wall: 0.2 m past it (trace_raster.GROW_M), simplified to 0.2 m
FACADE = 1.2  # m, widest strip of a facade that tracing takes for a corridor


def side(p, made_of=None):
    """A space as doorway() takes it: its outline and the ids of the plan polygons it is (a walk: its corridors)."""
    return p.boundary, {id(q) for q in (made_of or [p])}


def stretch(line, p, reach):
    """The piece of an outline through (or nearest) point p, cut `reach` around it: short, so cheap to walk along."""
    near = shapely.line_merge(shapely.clip_by_rect(line, p.x - reach, p.y - reach, p.x + reach, p.y + reach))
    return min((g for g in shapely.get_parts(near) if g.geom_type == "LineString"), key=lambda g: g.distance(p))


def along(piece, at, k):
    """Points k m (array, signed) along a piece from at: round a closed piece, else stopping at its ends."""
    return shapely.line_interpolate_point(piece, (at + k) % piece.length if piece.is_closed else np.clip(at + k, 0, piece.length))


def past(tree, s, opp, e, out):
    """What s's outline meets going away (unit vector `out`) from end e of its opening onto opp:
    (1 wall, 0 more floor, -1 a column; m the outline goes on along `out`)."""
    piece = stretch(s[0], e, REACH + 0.1)
    at, k = piece.project(e), np.arange(1, round(REACH / STEP) + 1) * STEP
    ways = [along(piece, at, d * k) for d in (1, -1)]
    ahead = [(shapely.get_coordinates(w) - (e.x, e.y)) @ out for w in ways]
    w = int(ahead[1][7] > ahead[0][7])  # the way that leaves the opening, not the one back into it
    pts, ext = ways[w], float(ahead[w][k <= AHEAD].max())
    local = tree.geometries[tree.query(e.buffer(REACH + COLUMN))]
    gap = np.nan_to_num(shapely.distance(pts, shapely.union_all([q for q in local if id(q) not in s[1]])), nan=9.0)
    far = np.nan_to_num(shapely.distance(pts, shapely.union_all([q for q in local if id(q) in opp[1]])), nan=9.0)
    solid = np.nonzero(gap >= THIN)[0]
    if not len(solid) or k[solid[0]] > NEAR:
        return 0, ext
    back = np.nonzero((far < OPEN) & (k > k[solid[0]]))[0]
    return (-1 if len(back) and gap[:back[0]].max() >= COLUMN and gap[k <= COLUMN + 0.01].max() > BESIDE else 1), ext


def doorway(tree, a, b, length, mid, ang, strict=False, stair=False):
    """An opening (see nav_geometry.walls()) between spaces a and b (see side()) is a doorway: door-wide, wall at
    both ends. tree: STRtree of all the floor's space polygons. strict: both are walkways;
    stair: one is a stair."""
    if not DOOR[0] <= length <= DOOR[1]:
        return False
    sides = [(x, y) for x, y in ((a, b), (b, a)) if x[0].distance(mid) < length / 2 + 0.2]  # of a room drawn on another, its own only
    piece = min((stretch(x[0], mid, length / 2 + 0.2) for x, _ in sides), key=lambda g: g.distance(mid))  # the opening was measured on it
    at = piece.project(mid)
    for s in (1, -1):
        e = along(piece, at, s * length / 2)
        d = math.hypot(e.x - mid.x, e.y - mid.y)
        out = ((e.x - mid.x) / d, (e.y - mid.y) / d) if d > 1e-6 else (s * math.cos(ang), s * math.sin(ang))
        seen = [past(tree, x, y, e, out) for x, y in sides]
        if strict and not all(w == 1 and (ext >= STUB or (stair and length <= SINGLE)) for w, ext in seen):
            return False
        if max(w for w, _ in seen) < 1 or min(w for w, _ in seen) < 0:
            return False
    return True


def outlines(floor, xf):
    """A floor's spaces [(space, its polygon)], its corridors as one shape, and the parts of that."""
    prims = {p["id"]: p for p in floor.get("primitives", [])}
    spaces = [(s, space_polygon(xf, s, prims)) for s in floor["spaces"] if len(s["polygon"]) > 2]
    spaces = [(s, p) for s, p in spaces if not p.is_empty]
    walk = shapely.union_all([p.buffer(MISFIT) for s, p in spaces if s["kind"] in WALK]).buffer(-MISFIT)
    # rooms drawn on top of a corridor (stairs, elevators, kiosks in an atrium) leave no hole in it: cut them out
    walk = walk.difference(shapely.union_all(on_top(walk, [p for s, p in spaces if s["kind"] not in WALK])))
    if floor.get("walls"):  # traced halls overlap across a thin wall and run on inside a thick one: what the cut leaves there is no hall
        cut = walk.difference(walled(floor, xf, THIN))
        walk = cut.intersection(cut.buffer(-DOOR_MIN / 2, join_style="mitre").buffer(DOOR_MIN / 2 + 0.01, join_style="mitre"))
        walk = walk.buffer(0)  # areas only: where two outlines only touch, the overlay leaves a line
    return spaces, walk, [p for p in shapely.get_parts(walk) if p.area > 1]


def hall_doors(tree, p, q, shut=True):
    """The doorways between two corridors: [(width m, midpoint, wall angle)]. Drawn open, where their outlines are one line, or shut,
    where they run closer than the wall does past both ends. Elsewhere a thin line between corridors is a wall like others.
    shut: False for a traced floor, whose outlines are too rough to tell."""
    door = lambda r: doorway(tree, side(p), side(q), *r, strict=True)  # noqa: E731
    touch = both(p, q) if shapely.dwithin(p, q, OPEN) else []
    out = [r for r in touch if door(r)]
    for length, mid, ang in both(p, q, near=SHUT) if shut and shapely.dwithin(p, q, SHUT) else ():
        gap, way = max(mid.distance(p), mid.distance(q)), np.array([math.cos(ang), math.sin(ang)])
        if gap <= OPEN or any(t[1].distance(mid) < length / 2 for t in touch):  # found above
            continue
        ends = [[Point(shapely.get_coordinates(mid)[0] + s * (length / 2 + k) * way) for k in (0.1, 0.2)] for s in (1, -1)]
        if any(max(e.distance(p) + e.distance(q) for e in end) < gap + THICKER for end in ends):
            continue
        run = min(both(p, q, near=gap + SLACK), key=lambda r: r[1].distance(mid))  # without the corners of the thicker wall
        out += [run] if door(run) else []
    return out


def walled(floor, xf, wide=BESIDE_LINE):
    """The walls of a traced floor's scan, `wide` m to each side: the outlines beside a wall run there, and overlap where it is
    thin. Empty for other plans, whose outlines keep off their walls."""
    return shapely.union_all([LineString(to_world(xf, w)).buffer(wide, cap_style="flat") for w in floor.get("walls", ())])


def true_halls(spaces, parts, gaps):
    """Of a traced floor's corridor parts, those that are one: tracing takes the strip outside a facade and the landing of a stair for
    a corridor too. Such a part has no number and no opening the plan draws (`gaps`, openings()) onto it; one a wall apart from another
    part is left, unless it is as thin as a facade."""
    named = [p for s, p in spaces if s["kind"] in WALK and s.get("label")]
    onto = [mid for _, j, mid, _, _ in gaps if j is None]
    grown = [p.buffer(BESIDE_WALL) for p in parts]
    return [p for k, p in enumerate(parts)
            if any(p.intersection(q).area > 0.5 * q.area for q in named) or any(grown[k].contains(m) for m in onto)
            or (not p.buffer(-FACADE / 2).is_empty and any(grown[k].intersects(q) for m, q in enumerate(parts) if m != k))]


def both(p, q, solid=Polygon(), near=OPEN):
    """The stretches where the outlines of p and q are one line (`near` m apart at most), walls() of the one that shares the more of
    it: a room drawn inside another shares its whole outline, the outer one only a bit. solid: walled(), left out."""
    return max(walls(p, q.buffer(near).difference(solid)), walls(q, p.buffer(near).difference(solid)), key=lambda w: sum(t[0] for t in w))


def openings(spaces, walk, solid=Polygon()):
    """The doors and openings a floor's plan draws, where a room's outline is on a corridor's or another room's with no wall gap
    between: (i, j, midpoint, wall angle, width m of a doorway (nav_doors) else False). i, j: places among the spaces that are no
    corridor; j is None for a corridor. solid: walled(), where there is none; the square of a traced floor's elevator lies over the
    walls round it, so it opens on corridors only."""
    cors = [p for s, p in spaces if s["kind"] in WALK]
    rooms = [p for s, p in spaces if s["kind"] not in WALK]
    stair, lift = ([s["kind"] == kind for s, _ in spaces if s["kind"] not in WALK] for kind in ("stair", "elevator"))
    plan, floor_walk = shapely.STRtree([p for _, p in spaces]), side(walk, cors)
    cor, tree = walk.buffer(OPEN).difference(solid), shapely.STRtree(rooms)
    for i, p in enumerate(rooms):
        for run in walls(p, cor, apart=not (stair[i] or lift[i])):  # a room open to the hall on several sides is entered from each
            if run[0] >= DOOR_MIN:
                yield i, None, run[1], run[2], doorway(plan, side(p), floor_walk, *run, strict=stair[i], stair=stair[i]) and run[0]
        for j in tree.query(p.buffer(OPEN)):
            for run in both(p, rooms[j], solid) if j > i and (solid.is_empty or not (lift[i] or lift[j])) else ():
                if run[0] >= DOOR_MIN:
                    yield i, j, run[1], run[2], doorway(plan, side(p), side(rooms[j]), *run, strict=stair[i] and stair[j]) and run[0]
