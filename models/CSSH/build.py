"""CSSH: Cenovus Spo'pi Solar House exterior (Team Canada "TRTL", Solar Decathlon 2011), archkit
(models/_tools/REMODEL.md). Sources and what each part comes from: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CSSH/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Frame: metres, +X east, +Y north, origin = OSM centroid, z = 0 ground. Deck (floor) at z = 0.9.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                         # no committable photos (all view-only, see refs/SOURCES.md)
CAMERAS = {}
# View-only cameras (renders/view_only/, MK_CAMS=sw,sat): Flickr 2014 SW photo; Esri z20 3x3 mosaic.
VIEWS = {"sw": ({"loc": (-14.096, -10.869, 1.502), "euler": (1.5969, -0.075, -0.958), "lens": 45.4}, (768, 504)),
         "sat": (((-3.19, -8.301, 1000.0), (-3.19, -8.3, 0.0), 499.8), (768, 768))}
LO_MERGE = {"cf_cedar": "cf_concrete_board", "cf_trim_dark": "cf_concrete_board",
            "cf_glass_dark": "cf_glass_blue", "cf_glass_clear": "cf_glass_blue",
            "cf_mullion_silver": "cf_glass_blue"}

# -------------------------------------------------------------------- BUILD ----
DECK = 0.9                       # floor / deck level: 4 steps up in the SW photo
T = 0.25                         # shell thickness at the end rims
RIM_W, RIM_E = -5.65, 6.25       # shell end rims (sat roof x -5.6..6.2)
WALL_W, WALL_E = -4.4, 4.95      # recessed cedar end walls (floor plan)
PV_X = [-5.3 + i * (6.07 + 5.3) / 7 for i in range(8)]     # 7 PV columns (sat)
STATIONS = sorted({RIM_W, WALL_W, RIM_E, WALL_E, *PV_X})
# north foot: plan mid-house; rounded in at the end rims (SW photo, 2011 east elevation)
NX, NY = [-5.65, -4.4, -2.4, 0.2, 2.4, 4.95, 6.25], [1.2, 2.3, 3.15, 3.45, 3.05, 2.2, 1.0]
SOUTH = [(-5.58, -4.7), (-2.43, -5.92), (0.06, -6.27), (2.46, -6.19), (5.73, -5.27), (6.0, -5.19)]  # plan
EAVE_OUT = 0.3                   # shell eave past the south wall
PV_OUT = 0.2                     # PV past the eave
CEDAR_END = (0.94, 0.72, 0.35)   # recessed end walls, sampled #934E16
CEDAR_SOFFIT = (1.0, 0.86, 0.58)  # underside of the shell at the ends, #9C5E27
BOARDS = (0.85, 0.75, 0.65)      # weathered silver-brown south boards [seen flickr 2014] (texture is horizontal)
DECK_COL = (0.72, 0.68, 0.62)    # grey-weathered deck boards and skirt [seen flickr 2014]
STEP_COL = (0.8, 0.8, 0.8)       # grey steps #80817D

# Entrance review cameras, eye level (1.7 m over the deck, ~8 m out); ent_S is also the before/after pair.
_S1 = ak.walls(SOUTH)[3]
CAMERAS |= {"ent_S": ((_S1.p(2.2, 11.0, DECK + 1.7), _S1.p(2.2, 0, DECK + 1.2), 24.0), (1024, 640)),
            "ent_W": (((-14.0, -4.8, DECK + 1.7), (-4.4, -3.45, DECK + 1.0), 24.0), (1024, 640)),
            "ent_E": (((13.0, -6.5, DECK + 1.7), (4.95, -3.9, DECK + 1.0), 24.0), (1024, 640))}


def interp(x, xs, ys):
    if x <= xs[0]:
        return ys[0]
    for i in range(1, len(xs)):
        if x <= xs[i]:
            f = (x - xs[i - 1]) / (xs[i] - xs[i - 1])
            return ys[i - 1] + f * (ys[i] - ys[i - 1])
    return ys[-1]


def y_wall(x):
    return interp(x, [p[0] for p in SOUTH], [p[1] for p in SOUTH])


def y_eave(x):
    return y_wall(x) - EAVE_OUT


def y_ridge(x):                  # LiDAR ridge y -1.0 mid-house, further south at the end rims (photos)
    return -1.0 - 0.8 * ((x - 0.5) / 6) ** 2


def z_ridge(x):                  # LiDAR ridge 5.5 m mid-house, ~4.2 m at the west rim (SW photo)
    return 5.5 - 0.03 * (x - 1.0) ** 2


def z_eave(x):                   # SW photo: eave 2.34 m over the deck at the west corner
    return 3.65 - 0.012 * (x - 1.0) ** 2


def profile(x):
    """Outer shell section at x, north foot -> ridge -> south eave: [(y, z)]. North: superellipse
    (LiDAR section x = 1), south: 1 small facet + 5 PV rows easing down to the eave."""
    yn, ya, za, ye, ze = interp(x, NX, NY), y_ridge(x), z_ridge(x), y_eave(x), z_eave(x)
    y0 = min(-1.9, ya - 0.3)     # PV top edge (sat)
    pts = [(ya + (yn - ya) * s, DECK + (za - DECK) * (1 - s ** 2.75) ** (1 / 2.75)) for s in (1, .9, .72, .45, .2)]
    pts.append((ya, za))
    for i in range(6):
        y = y0 + (ye - y0) * i / 5
        pts.append((y, za - (za - ze) * ((ya - y) / (ya - ye)) ** 1.6))
    return pts


def normals(prof):
    """Outward (up) unit normals per vertex of a north -> south section."""
    seg = []
    for (y0, z0), (y1, z1) in zip(prof, prof[1:]):
        dy, dz = y1 - y0, z1 - z0
        L = math.hypot(dy, dz)
        seg.append((dz / L, -dy / L))
    out = []
    for i in range(len(prof)):
        a, b = seg[max(i - 1, 0)], seg[min(i, len(seg) - 1)]
        n = (a[0] + b[0], a[1] + b[1])
        L = math.hypot(*n)
        out.append((n[0] / L, n[1] / L))
    return out


def inner(prof):
    return [(y - T * ny, z - T * nz) for (y, z), (ny, nz) in zip(prof, normals(prof))]


def quad3(K, tag, mat, a, b, c, d, facing):
    """Possibly non-planar quad as two triangles (fixed diagonal a-c)."""
    K.face(tag, mat, [a, b, c], facing)
    K.face(tag, mat, [a, c, d], facing)


def strip(K, tag, mat, x0, p0, x1, p1, down=False):
    """Surface between sections p0 at x0 and p1 at x1 (same length), facing up/out or down/in."""
    n0 = normals(p0)
    for j in range(len(p0) - 1):
        f = (0, (n0[j][0] + n0[j + 1][0]) / 2, (n0[j][1] + n0[j + 1][1]) / 2)
        quad3(K, tag, mat, (x0, *p0[j]), (x0, *p0[j + 1]), (x1, *p1[j + 1]), (x1, *p1[j]),
              tuple(-v for v in f) if down else f)


def bar(K, tag, mat, p0, p1, w, h=None, caps=True):
    """Rectangular tube p0 -> p1 (railings, brackets, PV rails)."""
    h = h or w
    d = [b - a for a, b in zip(p0, p1)]
    L = math.sqrt(sum(v * v for v in d))
    d = [v / L for v in d]
    s = (d[1], -d[0], 0.0) if abs(d[2]) < 0.99 else (1.0, 0.0, 0.0)
    ls = math.hypot(s[0], s[1])
    s = (s[0] / ls, s[1] / ls, 0.0)
    u = (s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0])

    def c(p, i, j):
        return tuple(p[k] + s[k] * w / 2 * i + u[k] * h / 2 * j for k in range(3))
    ring = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
    for k in range(4):
        (i0, j0), (i1, j1) = ring[k], ring[(k + 1) % 4]
        f = tuple(s[m] * (i0 + i1) + u[m] * (j0 + j1) for m in range(3))
        K.face(tag, mat, [c(p0, i0, j0), c(p1, i0, j0), c(p1, i1, j1), c(p0, i1, j1)], f)
    if caps:
        K.face(tag, mat, [c(p0, i, j) for i, j in ring], tuple(-v for v in d))
        K.face(tag, mat, [c(p1, i, j) for i, j in ring], tuple(d))


def cuboid(K, tag, mat, x0, x1, y0, y1, z0, z1, skip=()):
    fs = {"-x": ([(x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)], (-1, 0, 0)),
          "+x": ([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], (1, 0, 0)),
          "-y": ([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], (0, -1, 0)),
          "+y": ([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], (0, 1, 0)),
          "-z": ([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], (0, 0, -1)),
          "+z": ([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], (0, 0, 1))}
    for k, (pts, f) in fs.items():
        if k not in skip:
            K.face(tag, mat, pts, f)


def opening(K, x, side, y0, y1, z0, z1, glass, tag="md"):
    """Window/door on an end wall (plane x, facing side = -1 west / +1 east): grey frame + glass."""
    f = (side, 0, 0)
    K.face(tag, "cf_mullion_silver", [(x + side * 0.02, y, z) for y, z in
                                      ((y0 - .06, z0), (y1 + .06, z0), (y1 + .06, z1 + .06), (y0 - .06, z1 + .06))], f)
    K.face(tag, glass, [(x + side * 0.035, y, z) for y, z in ((y0, z0), (y1, z0), (y1, z1), (y0, z1))], f)


def railing(K, base, h=1.0, gap=0.13):
    """Black railing on a 3D base polyline: posts at vertices, top + bottom rail, balusters."""
    def lift(p, dz):
        return (p[0], p[1], p[2] + dz)
    for p in base:
        bar(K, "hi", "cf_trim_dark", p, lift(p, h), 0.06)
    for a, b in zip(base, base[1:]):
        bar(K, "hi", "cf_trim_dark", lift(a, h - 0.05), lift(b, h - 0.05), 0.05)
        bar(K, "hi", "cf_trim_dark", lift(a, 0.1), lift(b, 0.1), 0.04)
        n = int(math.dist(a[:2], b[:2]) / gap)
        for i in range(1, n):
            p = tuple(a[k] + (b[k] - a[k]) * i / n for k in range(3))
            bar(K, "hi", "cf_trim_dark", lift(p, 0.12), lift(p, h - 0.07), 0.02, caps=False)


def end_wall(K, x, side, y_s, y_n, openings, door=None):
    """Recessed cedar end wall under the shell: deck up to the shell underside. door: (ya, yb, head) hole
    for ak.entrance (boards only beside and above it)."""
    prof = inner(profile(x))
    top = [p for p in prof if y_s < p[0] < y_n]
    for y in (y_n, y_s):         # clip the underside at the wall ends
        for (ya, za), (yb, zb) in zip(prof, prof[1:]):
            if (ya - y) * (yb - y) <= 0 and ya != yb:
                z = za + (zb - za) * (y - ya) / (yb - ya)
                top = [(y, z)] + top if y == y_n else top + [(y, z)]
                break

    def z_top(y):
        for (ya, za), (yb, zb) in zip(top, top[1:]):
            if min(ya, yb) <= y <= max(ya, yb) and ya != yb:
                return za + (zb - za) * (y - ya) / (yb - ya)
        return min(top, key=lambda p: abs(p[0] - y))[1]      # past the clipped ends

    def part(a, b, z0):          # wall between y a..b (a < b), z0 up to the shell underside
        pts = [(b, z_top(b))] + [p for p in top if a < p[0] < b] + [(a, z_top(a))]
        K.face("lo", "cf_cedar", [(x, a, z0), (x, b, z0)] + [(x, y, z) for y, z in pts], (side, 0, 0))
    with K.tinted(CEDAR_END):
        if door:
            part(y_s, door[0], DECK)
            part(door[1], y_n, DECK)
            part(door[0], door[1], door[2])
        else:
            part(y_s, y_n, DECK)
    for o in openings:
        opening(K, x, side, *o)


def shell(K):
    secs = {x: profile(x) for x in STATIONS}
    with K.tinted((0.96, 0.95, 0.92)):
        for x0, x1 in zip(STATIONS, STATIONS[1:]):
            strip(K, "lo", "cf_metal_white", x0, secs[x0], x1, secs[x1])
            i0, i1 = inner(secs[x0])[-1], inner(secs[x1])[-1]
            o0, o1 = secs[x0][-1], secs[x1][-1]
            # south fascia (eave edge) and dark soffit back to the wall top
            quad3(K, "md", "cf_metal_white", (x0, *i0), (x1, *i1), (x1, *o1), (x0, *o0), (0, -1, 0))
            K.face("md", "cf_trim_dark", [(x0, *i0), (x0, y_wall(x0), z_eave(x0) - 0.05),
                                          (x1, y_wall(x1), z_eave(x1) - 0.05), (x1, *i1)], (0, 0, -1))
    # rims: thick grey-white band at both ends, plus the column down to the deck at the south corner
    with K.tinted((0.95, 0.9, 0.82)):
        for x, side in ((RIM_W, -1), (RIM_E, 1)):
            o, i = secs[x], inner(secs[x])
            for j in range(len(o) - 1):
                K.face("lo", "cf_metal_white", [(x, *o[j]), (x, *o[j + 1]), (x, *i[j + 1]), (x, *i[j])], (side, 0, 0))
            yw = y_wall(x)
            xa, xb = (x, x + 0.3) if side < 0 else (x - 0.3, x)
            cuboid(K, "lo", "cf_metal_white", xa, xb, yw - 0.3, yw, DECK, i[-1][1] + 0.05, skip=("-z", "+z"))
    # cedar underside between each rim and its recessed end wall
    with K.tinted(CEDAR_SOFFIT):
        for x0, x1 in ((RIM_W, WALL_W), (WALL_E, RIM_E)):
            xs = [x for x in STATIONS if x0 <= x <= x1]
            for a, b in zip(xs, xs[1:]):
                strip(K, "md", "cf_cedar", a, inner(secs[a]), b, inner(secs[b]), down=True)


def pv(K):
    """7 x 5 modules on the south slope (sat, 2011 photos), overhanging the eave, silver rails."""
    def row_pts(x):
        p = profile(x)[6:]           # y = -1.9 .. eave, 6 points
        (y0, z0), (y1, z1) = p[-2], p[-1]
        L = math.hypot(y1 - y0, z1 - z0)
        return p[:-1] + [(y1 + (y1 - y0) / L * PV_OUT, z1 + (z1 - z0) / L * PV_OUT)]
    for x0, x1 in zip(PV_X, PV_X[1:]):
        a, b = row_pts(x0 + 0.03), row_pts(x1 - 0.03)
        for j in range(5):
            quad3(K, "lo", "cf_glass_blue", (x0 + .03, a[j][0], a[j][1] + .12), (x0 + .03, a[j + 1][0], a[j + 1][1] + .12),
                  (x1 - .03, b[j + 1][0], b[j + 1][1] + .12), (x1 - .03, b[j][0], b[j][1] + .12), (0, -0.3, 1))
    for x in PV_X:                  # silver rails between and beside the columns
        r = row_pts(x)
        for (ya, za), (yb, zb) in zip(r, r[1:]):
            bar(K, "hi", "cf_mullion_silver", (x, ya, za + .1), (x, yb, zb + .1), 0.05, 0.06, caps=False)
    for x in [PV_X[0] + 0.5 + i * 1.0 for i in range(11)]:     # white brackets under the PV overhang
        y1, z1 = profile(x)[-1]
        bar(K, "hi", "cf_metal_white", (x, y1 + 0.1, z1 - 0.1), (x, y1 - PV_OUT + 0.05, z1 - 0.02), 0.05, 0.12)


def skylights(K):
    """3 dark panes astride the ridge, x -0.55..1.8, y -0.3..-1.9 (sat)."""
    def z_at(x, y):
        p = profile(x)
        for (ya, za), (yb, zb) in zip(p, p[1:]):
            if yb <= y <= ya:
                return za + (zb - za) * (y - ya) / (yb - ya)
    for k in range(3):
        x0 = -0.55 + k * 0.8
        x1 = x0 + 0.7
        ys = (-0.3, -1.0, -1.9)
        for ya, yb in zip(ys, ys[1:]):
            K.face("md", "cf_glass_dark", [(x0, ya, z_at(x0, ya) + .08), (x0, yb, z_at(x0, yb) + .08),
                                           (x1, yb, z_at(x1, yb) + .08), (x1, ya, z_at(x1, ya) + .08)], (0, 0, 1))


# Doors [seen flickr 2014 SW photo: S pair (far right, 2 glass leaves, thin silver frame, no transom) and W door
# (grey frame, one large pane, no transom); E door [seen] in the 2011 elevation photos; no Street View exists]. No OSM entrance
# node on the house (the one 16 m away is a private staircase): positions come from the photo notes.
S_DOOR, S_DOOR_TOP = (1.3, 3.1), DECK + 2.2    # door pair at the far east end of the south wall, SOUTH segment 3 (u range, head) [seen flickr 2014]


def entrance(K, w, u0, u1, z, head, **kw):
    """Glazed door(s) in the board / cedar walls, recessed 12 cm; sill 2 cm over the deck [photo notes]."""
    ak.entrance(K, w, u0, u1, z=z, head=head, top=head, glass="cf_glass_clear", frame="cf_mullion_silver",
                wall=("cf_concrete_board", BOARDS), stone=("cf_concrete_board", DECK_COL), recess=0.12, **kw)


def south_wall(K):
    """Weathered vertical boards (plan polyline) with the glass door pair at the east end [seen flickr 2014]; no windows [seen: closed run]. Top follows the sloping eave."""
    ops = {}                 # [seen flickr 2014] long closed board run west of the pair, no windows
    for i, w in enumerate(ak.walls(SOUTH)[:-1]):
        x0, x1 = SOUTH[i][0], SOUTH[i + 1][0]
        t0, t1 = z_eave(x0) - 0.05, z_eave(x1) - 0.05
        zm = min(t0, t1)
        with K.tinted(BOARDS):
            cuts = [(0.0, w.L, DECK)]
            if i == 3:                   # hole for the door pair: boards only above it
                cuts = [(0.0, S_DOOR[0], DECK), (S_DOOR[0], S_DOOR[1], S_DOOR_TOP), (S_DOOR[1], w.L, DECK)]
            for a, b, z0 in cuts:
                ak.punched(K, w, z0, zm, "cf_concrete_board", ops.get(i, []), "cf_glass_dark", depth=0.12,
                           frame="cf_mullion_silver", u0=a, u1=b)
            K.face("lo", "cf_concrete_board", [w.p(0, 0, zm), w.p(w.L, 0, zm), w.p(w.L, 0, t1), w.p(0, 0, t0)],
                   (*w.n, 0))
    entrance(K, ak.walls(SOUTH)[3], *S_DOOR, DECK + 0.02, S_DOOR_TOP, doors=2, leaf=0.8)
    # wing walls: back faces of the south wall west of / east of the recessed end walls
    with K.tinted(CEDAR_END):
        for xa, xb in ((SOUTH[0][0], WALL_W), (WALL_E, SOUTH[-1][0])):
            ya, yb = y_wall(xa), y_wall(xb)
            K.face("md", "cf_cedar", [(xa, ya, DECK), (xb, yb, DECK), (xb, yb, z_eave(xb) - 0.3),
                                      (xa, ya, z_eave(xa) - 0.3)], (0, 1, 0))


def ends(K):
    # west: door in the recess, weathered cedar box with a high window and the grey service panels
    yw_s, yw_n = y_wall(WALL_W), interp(WALL_W, NX, NY)
    end_wall(K, WALL_W, -1, yw_s, yw_n, [], door=(-3.95, -2.95, DECK + 2.1))
    entrance(K, ak.Wall((WALL_W, yw_n), (WALL_W, yw_s)), yw_n + 2.95, yw_n + 3.95, DECK + 0.02, DECK + 2.1, doors=1, leaf=0.8)
    cuboid(K, "lo", "cf_cedar", -5.5, WALL_W, -2.45, -0.42, DECK, 3.6, skip=("+x", "-z"))
    cuboid(K, "md", "cf_metal_white", -5.53, WALL_W, -2.48, -0.39, 3.6, 3.7, skip=("+x",))
    # [seen flickr_ladyartemis_20448093651 2014] window, grey panel and meter are on the box SOUTH face (y -2.45)
    yb = -2.47
    K.face("md", "cf_mullion_silver", [(x, yb - 0.02, z) for x, z in ((-5.36, DECK + 1.62), (-4.54, DECK + 1.62), (-4.54, DECK + 1.98), (-5.36, DECK + 1.98))], (0, -1, 0))
    K.face("md", "cf_glass_dark", [(x, yb - 0.035, z) for x, z in ((-5.3, DECK + 1.67), (-4.6, DECK + 1.67), (-4.6, DECK + 1.93), (-5.3, DECK + 1.93))], (0, -1, 0))
    cuboid(K, "hi", "cf_mullion_silver", -5.0, -4.6, yb - 0.1, yb, 1.0, 1.75, skip=("+y",))       # panel
    cuboid(K, "hi", "cf_mullion_silver", -5.4, -5.2, yb - 0.08, yb, 1.2, 1.7, skip=("+y",))       # meter
    # east (2011 elevation photo): tall narrow window mid-box, square window north of it, door south of it
    ye_s, ye_n = y_wall(WALL_E), interp(WALL_E, NX, NY)
    end_wall(K, WALL_E, 1, ye_s, ye_n, [(0.3, 1.0, DECK + 1.2, DECK + 1.9, "cf_glass_dark")], door=(-4.4, -3.4, DECK + 2.1))
    entrance(K, ak.Wall((WALL_E, ye_s), (WALL_E, ye_n)), -4.4 - ye_s, -3.4 - ye_s, DECK + 0.02, DECK + 2.1, doors=1, leaf=0.8)
    cuboid(K, "lo", "cf_cedar", WALL_E, 6.05, -3.05, -0.5, DECK, 3.45, skip=("-x", "-z"))
    cuboid(K, "md", "cf_metal_white", WALL_E, 6.08, -3.08, -0.47, 3.45, 3.55, skip=("-x",))
    opening(K, 6.05, 1, -1.94, -1.66, DECK + 0.05, DECK + 2.05, "cf_glass_dark")


DECK_RING = [(-6.2, 1.6), (-6.2, -5.6), (-2.75, -6.95), (0.0, -7.36), (2.6, -7.28), (6.3, -6.25), (6.3, 2.0),
             (4.95, 2.4), (2.4, 3.05), (0.2, 3.45), (-2.4, 3.15), (-4.4, 2.75), (-5.65, 2.45)]


def deck(K):
    with K.tinted(DECK_COL):
        K.poly("lo", "cf_concrete_board", DECK_RING, DECK)
        for w in ak.walls(DECK_RING):
            w.quad(K, "lo", "cf_concrete_board", 0, w.L, 0.0, DECK)
    sw = ak.Wall((-6.2, -2.75), (-6.2, -4.15))                 # SW steps down west to the path
    with K.tinted(STEP_COL):
        ak.stairs(K, sw, 0, 1.4, 0.0, DECK - 0.18, 4, "cf_concrete_board", run=0.3, tag="hi")
    for y in (-2.78, -4.12):
        railing(K, [(-7.25, y, 0.18), (-6.2, y, DECK)])
    railing(K, [(-6.2, -4.12, DECK), (-6.17, -5.4, DECK)])
    railing(K, [(-6.17, 0.8, DECK), (-6.17, 1.6, DECK), (-5.7, 2.35, DECK)])            # NW, partly seen
    railing(K, [(5.0, -6.55, DECK), (6.27, -6.22, DECK), (6.27, -5.4, DECK)])           # SE, far right


def build():
    K = ak.Kit()
    shell(K)
    pv(K)
    skylights(K)
    south_wall(K)
    ends(K)
    deck(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  notes="Floor level in the model: deck 0.9 m above ground (z = 0).")


if __name__ == "__main__":
    main()
