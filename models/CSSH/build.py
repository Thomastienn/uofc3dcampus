"""CSSH: Cenovus Spo'pi Solar House exterior (Team Canada "TRTL", Solar Decathlon 2011), archkit
(models/_tools/REMODEL.md). Sources and what each part comes from: refpack/REFS.md.
South: vertical weathered boards, glass door pair in the middle, two square windows east of it, under a 7 x 5 framed solar
array that stands clear of the white shell and runs past the eave. Ends: cedar walls and boarded boxes in the shell's recess.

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
from lettering import Pen, letters  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                         # no committable photos (all view-only, see refs/SOURCES.md)
CAMERAS = {}
# View-only cameras (renders/view_only/, MK_CAMS=sw,sat): Flickr 2014 SW photo; Esri z20 3x3 mosaic.
VIEWS = {"sw": ({"loc": (-14.096, -10.869, 1.502), "euler": (1.5969, -0.075, -0.958), "lens": 45.4}, (768, 504)),
         "top": (((-2.35, -3.1, 1000.0), (-2.35, -3.099, 0.0), 1778.0), (768, 683)),   # crop of the Esri tile 2024-08
         "se": (((14.0, -14.5, 4.6), (0.6, -2.6, 2.3), 36.0), (768, 504))}              # by hand, as i3/i1 of 2011
LO_MERGE = {"cf_glass_clear": "cf_glass_blue", "cf_mullion_silver": "cf_trim_white", "cf_trim_dark": "cf_glass_blue",
            "cf_concrete_board": "cf_precast_cream"}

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
CEDAR_END = (1.0, 0.92, 0.72)    # oiled boards of the end walls and boxes, sun 190,125,70 [seen flickr 2014]
CEDAR_SOFFIT = (1.0, 0.95, 0.72)  # underside of the shell at the ends [seen flickr 2014]
WOOD_LO = (0.80, 0.58, 0.42)     # the same boards on the plain material of the far tier
# vertical south boards: silver-tan, with orange-brown patches lower down [seen flickr 2014]
BOARDS = [(0.93, 0.91, 0.90), (0.86, 0.84, 0.82), (0.96, 0.92, 0.89), (0.82, 0.80, 0.78), (0.90, 0.85, 0.79)]
RUST = [(0.84, 0.73, 0.60), (0.88, 0.79, 0.68), (0.79, 0.66, 0.50)]
WARM = [(0.86, 0.74, 0.58), (0.80, 0.68, 0.52), (0.88, 0.78, 0.64), (0.76, 0.62, 0.45)]     # outer boards of the boxes, sun 178,149,116
BOARD_W = 0.14
DECK_COL = (0.90, 0.84, 0.76)    # grey-weathered deck boards [seen flickr 2014]
SLATS = [(0.80, 0.77, 0.74), (0.74, 0.71, 0.67), (0.84, 0.81, 0.78)]     # skirt slats [seen flickr 2014]
STEP_COL = (0.95, 0.90, 0.84)    # grey steps
WHITE = (0.97, 0.97, 0.96)       # shell
PV_BLUE = (0.52, 0.72, 1.0)      # blue cells [seen flickr 2014]
SMOKE = (0.45, 0.45, 0.45)       # small dark windows

# Entrance review cameras, eye level (1.7 m over the deck, ~8 m out); ent_S is also the before/after pair.
_S1 = ak.walls(SOUTH)[2]
CAMERAS |= {"ent_S": ((_S1.p(0.5, 11.0, DECK + 1.7), _S1.p(0.5, 0, DECK + 1.2), 24.0), (1024, 640)),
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
    K.face(tag, "cf_mullion_silver", [(x + side * 0.035, y, z) for y, z in
                                      ((y0 - .06, z0), (y1 + .06, z0), (y1 + .06, z1 + .06), (y0 - .06, z1 + .06))], f)
    with K.tinted(SMOKE):
        K.face(tag, glass, [(x + side * 0.05, y, z) for y, z in ((y0, z0), (y1, z0), (y1, z1), (y0, z1))], f)


def cedar(K, pts, facing):
    """Horizontal cedar boards; the far tier has no wood texture, so it gets a plain face in the same colour."""
    with K.tinted(CEDAR_END):
        K.face("md", "cf_cedar", pts, facing)
    with K.tinted(WOOD_LO):
        K.face("lo_only", "cf_precast_cream", pts, facing)


def box_end(K, x0, x1, y0, y1, z1, side):
    """Boarded box in the end recess with its thin white cap; `side` faces out (-1 west, +1 east)."""
    xo, xi = (x0, x1) if side < 0 else (x1, x0)
    outer = [(xo, y0, DECK), (xo, y1, DECK), (xo, y1, z1), (xo, y0, z1)]
    with K.tinted((0.45, 0.36, 0.27)):
        K.face("md", "cf_precast_cream", outer, (side, 0, 0))
    with K.tinted((0.80, 0.68, 0.53)):
        K.face("lo_only", "cf_precast_cream", outer, (side, 0, 0))
    n = round((z1 - DECK) / BOARD_W)                     # weathered horizontal boards [seen flickr 2014]
    for i in range(n):
        za, zb = DECK + (z1 - DECK) * i / n + 0.008, DECK + (z1 - DECK) * (i + 1) / n
        with K.tinted(WARM[(i * 3 + i // 4) % 4]):
            K.face("md", "cf_precast_cream", [(xo + 0.015 * side, y, z) for y, z in ((y0, za), (y1, za), (y1, zb), (y0, zb))], (side, 0, 0))
    for y, f in ((y0, -1), (y1, 1)):
        cedar(K, [(x0, y, DECK), (x1, y, DECK), (x1, y, z1), (x0, y, z1)], (0, f, 0))
    skip = "+x" if side < 0 else "-x"
    with K.tinted(WHITE):
        cuboid(K, "lo", "cf_trim_white", x0 - 0.03 * (side < 0), x1 + 0.03 * (side > 0), y0 - 0.03, y1 + 0.03, z1, z1 + 0.06, skip=(skip,))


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

    def part(a, b, z0):          # wall between y a..b (a < b), z0 up to the shell underside, in strips under 0.6 m
        cuts = {a, b, *(p[0] for p in top if a < p[0] < b)}
        cuts |= {a + (b - a) * i / k for k in (math.ceil((b - a) / 0.6),) for i in range(1, k)}
        cuts = sorted(cuts)
        for c, d in zip(cuts, cuts[1:]):
            if d - c > 1e-4:
                cedar(K, [(x, c, z0), (x, d, z0), (x, d, z_top(d)), (x, c, z_top(c))], (side, 0, 0))
    if door:
        part(y_s, door[0], DECK)
        part(door[1], y_n, DECK)
        part(door[0], door[1], door[2])
    else:
        part(y_s, y_n, DECK)
    for o in openings:
        opening(K, x, side, *o)


LIP = 0.45                       # share of the rim that is the grey galvanised inner lip [seen flickr 2014, ideas-be i3 2011]


def shell(K):
    secs = {x: profile(x) for x in STATIONS}
    with K.tinted(WHITE):
        for x0, x1 in zip(STATIONS, STATIONS[1:]):
            strip(K, "lo", "cf_trim_white", x0, secs[x0], x1, secs[x1])
            i0, i1 = inner(secs[x0])[-1], inner(secs[x1])[-1]
            o0, o1 = secs[x0][-1], secs[x1][-1]
            # south fascia (eave edge) and dark soffit back to the wall top
            quad3(K, "md", "cf_trim_white", (x0, *i0), (x1, *i1), (x1, *o1), (x0, *o0), (0, -1, 0))
            K.face("md", "cf_trim_dark", [(x0, *i0), (x0, y_wall(x0), z_eave(x0) - 0.05),
                                          (x1, y_wall(x1), z_eave(x1) - 0.05), (x1, *i1)], (0, 0, -1))
    # rims: slim white edge with the grey lip inside it, and the same pair down the south corner post
    for x, side in ((RIM_W, -1), (RIM_E, 1)):
        o, i = secs[x], inner(secs[x])
        m = [tuple(b + LIP * (a - b) for a, b in zip(p, q)) for p, q in zip(o, i)]
        for tag, mat, a, b in (("lo_only", "cf_trim_white", o, i), ("md", "cf_trim_white", o, m), ("md", "cf_mullion_silver", m, i)):
            with K.tinted(WHITE):
                for j in range(len(o) - 1):
                    K.face(tag, mat, [(x, *a[j]), (x, *a[j + 1]), (x, *b[j + 1]), (x, *b[j])], (side, 0, 0))
        yw = y_wall(x)
        xa, xb = (x, x + 0.12) if side < 0 else (x - 0.12, x)
        with K.tinted(WHITE):
            cuboid(K, "lo", "cf_trim_white", xa, xb, yw - 0.12, yw + 0.02, DECK, i[-1][1] + 0.05, skip=("-z", "+z"))
        cuboid(K, "md", "cf_mullion_silver", xa, xb, yw + 0.02, yw + 0.13, DECK, i[-1][1] + 0.05, skip=("-z", "+z", "-y"))
    # cedar underside between each rim and its recessed end wall
    for tag, mat, t in (("md", "cf_cedar", CEDAR_SOFFIT), ("lo_only", "cf_precast_cream", WOOD_LO)):
        with K.tinted(t):
            for x0, x1 in ((RIM_W, WALL_W), (WALL_E, RIM_E)):
                xs = [x for x in STATIONS if x0 <= x <= x1]
                for a, b in zip(xs, xs[1:]):
                    strip(K, tag, mat, a, inner(secs[a]), b, inner(secs[b]), down=True)


def pv_module(K, a, b, c, d, gap_x, gap_y, tag="lo"):
    """One framed module: silver sheet a, b (west edge top, bottom), c, d (east edge bottom, top) with blue glass inset."""
    def at(u, v, dz):            # u west to east, v top to bottom
        w = [a[k] + v * (b[k] - a[k]) for k in range(3)]
        e = [d[k] + v * (c[k] - d[k]) for k in range(3)]
        return tuple(w[k] + u * (e[k] - w[k]) + (dz if k == 2 else 0) for k in range(3))
    gu, gv = gap_x / math.dist(a, d), gap_y / math.dist(a, b)
    quad3(K, tag, "cf_mullion_silver", a, b, c, d, (0, -0.3, 1))
    with K.tinted(PV_BLUE):
        quad3(K, tag, "cf_glass_blue", at(gu, gv, .015), at(gu, 1 - gv, .015), at(1 - gu, 1 - gv, .015), at(1 - gu, gv, .015), (0, -0.3, 1))


def z_shell(x, y):
    """Shell surface at x, y (south of the north foot, north of the eave), else None."""
    p = profile(x)
    for (ya, za), (yb, zb) in zip(p, p[1:]):
        if yb <= y <= ya:
            return za + (zb - za) * (y - ya) / (yb - ya)
    return None


def pv(K):
    """7 x 5 framed modules on the south slope, clear of the shell and running past the eave
    [seen sat 2024-08, flickr 2014, ideas-be i1/i3/i4 2011]."""
    def row_pts(x):              # modules of 1 m lie on their own even slope of 21 degrees, whatever the eave does below
        c = ((x - 0.4) / 5.7) ** 2                               # 0 mid-house, 1 at the ends
        e = ((x - 1.0) / 6.3) ** 2                               # the shell is highest at x = 1
        y0, y1, z0, z1 = -2.2 + 0.4 * c, -6.65 + 0.35 * c, 5.47 - 0.8 * e, 3.85 - 1.0 * e
        return [(x, y0 + (y1 - y0) * v, z0 + (z1 - z0) * v + 0.2 * math.sin(math.pi * v)) for v in (0, .2, .4, .6, .8, 1)]
    rows = [row_pts(x) for x in PV_X]
    low = [[(x, y, z - 0.05) for x, y, z in r] for r in rows]
    for x, y, z in (p for r in low for p in r):              # the array must stay clear of the shell
        assert (h := z_shell(x, y)) is None or z > h + 0.03, (x, y, z, h)
    for a, b, la, lb in zip(rows, rows[1:], low, low[1:]):
        for j in range(5):
            pv_module(K, a[j], a[j + 1], b[j + 1], b[j], 0.045, 0.025)
            with K.tinted((0.75, 0.75, 0.75)):
                quad3(K, "md", "cf_trim_white", la[j], la[j + 1], lb[j + 1], lb[j], (0, 0, -1))
        for j, f in ((0, 1), (5, -1)):
            quad3(K, "md", "cf_mullion_silver", la[j], lb[j], b[j], a[j], (0, f, 0))
    for r, l, f in ((rows[0], low[0], -1), (rows[-1], low[-1], 1)):
        for j in range(5):
            quad3(K, "md", "cf_mullion_silver", l[j], l[j + 1], r[j + 1], r[j], (f, 0, 0))
    with K.tinted(WHITE):            # white clips under the lower edge
        for x in [PV_X[0] + 0.4 + i * 0.81 for i in range(14)]:
            _, y, z = row_pts(x)[-1]
            cuboid(K, "hi", "cf_trim_white", x - 0.04, x + 0.04, y + 0.03, y + 0.16, z - 0.13, z - 0.03)


def spare_modules(K):
    """Two loose framed modules and a narrow dark strip north of the array [seen sat 2024-08]."""
    for x0, x1 in ((-0.56, -0.24), (-0.22, 0.75), (0.77, 1.74)):
        c = [(x, y, z_shell(x, y) + 0.12) for x, y in ((x0, -0.38), (x0, -1.72), (x1, -1.72), (x1, -0.38))]
        pv_module(K, *c, 0.035, 0.035, tag="md")
        cz = [(x, y, z - 0.12) for x, y, z in c]
        for i, f in enumerate(((-1, 0, 0), (0, -1, 0), (1, 0, 0), (0, 1, 0))):
            K.face("md", "cf_trim_dark", [cz[i], cz[(i + 1) % 4], c[(i + 1) % 4], c[i]], f)


# Doors: S pair and W door [seen flickr 2014], E door [seen ideas-be i3 2011]. No Street View and no OSM entrance node on the
# house (the one 16 m away is a private staircase).
# South glazing: the plan shows a gap in the thick wall at x -1.1..1.2 (door pair, as in the 2014 photo); two square windows
# stand right of it [seen enc, ideas-be i3/i4 2011; hidden behind the curve in the 2014 photo].
S_GLASS = [(-1.0, 1.1, 0.0, 2.2), (1.32, 2.36, 0.75, 2.1), (2.56, 3.6, 0.75, 2.1)]     # x0, x1, z0, z1 over the deck


def entrance(K, w, u0, u1, z, head, wall, **kw):
    """Glazed door(s) in the board / cedar walls, recessed 12 cm; sill 2 cm over the deck [photo notes]."""
    ak.entrance(K, w, u0, u1, z=z, head=head, top=head, glass="cf_glass_clear", frame="cf_mullion_silver",
                wall=wall, stone=("cf_concrete_board", DECK_COL), recess=0.12, **kw)


def board(K, w, a, b, z0, za, zb, n):
    """One vertical board u a..b, z0 up to its sloped top; board n takes its own shade and maybe a rust patch."""
    mix = ((n * 7) % 11) / 11
    lo = DECK + 0.3 + 0.22 * math.sin(0.23 * n) + 0.35 * mix                 # rust patches run on from board to board
    hi = lo + 0.45 + 0.4 * math.sin(0.12 * n + 1) + 0.3 * mix
    cuts = [z0, lo, (lo + hi) / 2, hi] if z0 == DECK and hi - lo > 0.2 and hi < min(za, zb) - 0.05 else [z0]
    for p, q, t in zip(cuts, cuts[1:], (BOARDS[(n + 2) % 5], RUST[n % 2], RUST[n % 3])):
        with K.tinted(t):
            w.quad(K, "md", "cf_precast_cream", a, b, p, q, 0.02)
    with K.tinted(BOARDS[(n * 3) % 5]):
        K.face("md", "cf_precast_cream", [w.p(a, 0.02, cuts[-1]), w.p(b, 0.02, cuts[-1]), w.p(b, 0.02, zb), w.p(a, 0.02, za)], (*w.n, 0))


def name_sign(K):
    """The house's name and red square west of the door pair, black letters on the boards [seen flickr 2014]."""
    w0, w1 = ak.walls(SOUTH)[:2]                    # it runs round the first bend: one word on w0, the rest on w1
    with K.tinted((0.62, 0.05, 0.06)):
        w0.quad(K, "md", "cf_trim_white", 2.35, 2.48, 2.29, 2.58, 0.06)
    for text, w, u, width in (("Cenovus", w0, 2.57, 0.78), ("Spo'pi Solar House", w1, 0.04, 1.18)):
        letters(Pen(K, "cf_trim_white"), text, w.p(u, 0.06, 2.37), 0.17, right=w.t, tint=(0.08, 0.08, 0.09),
                max_w=width, align="LEFT")


def south_wall(K):
    """Weathered vertical boards on the curved wall, door pair in the middle, two windows east of it. Top follows the eave."""
    n = 0
    for i, w in enumerate(ak.walls(SOUTH)[:-1]):
        x0, x1 = SOUTH[i][0], SOUTH[i + 1][0]
        t0, t1 = z_eave(x0) - 0.05, z_eave(x1) - 0.05
        k = w.L / (x1 - x0)

        def top(u):
            return t0 + (t1 - t0) * u / w.L
        holes = [((a - x0) * k, (b - x0) * k, z0, z1) for a, b, z0, z1 in S_GLASS]
        holes = [(max(0.0, a), min(w.L, b), z0, z1) for a, b, z0, z1 in holes if b > 0 and a < w.L]
        us = sorted({0.0, w.L, *(u for h in holes for u in h[:2])})
        for a, b in zip(us, us[1:]):
            hole = next((h for h in holes if h[0] <= a and b <= h[1]), None)
            spans = [(DECK, None)] if hole is None else [(DECK + hole[3], None)] + [(DECK, DECK + hole[2])] * (hole[2] > 0)
            for z0, z1 in spans:
                pts = [w.p(a, 0, z0), w.p(b, 0, z0), w.p(b, 0, z1 or top(b)), w.p(a, 0, z1 or top(a))]
                with K.tinted((0.36, 0.30, 0.24)):              # dark gaps between the boards
                    K.face("md", "cf_precast_cream", pts, (*w.n, 0))
                with K.tinted((0.88, 0.81, 0.71)):
                    K.face("lo_only", "cf_precast_cream", pts, (*w.n, 0))
                m = max(1, round((b - a) / BOARD_W))
                for q in range(m):
                    ua, ub = a + (b - a) * q / m + 0.006, a + (b - a) * (q + 1) / m - 0.006
                    n += 1
                    board(K, w, ua, ub, z0, z1 or top(ua), z1 or top(ub), n)
    # glazing stands straight across the shallow bend of the wall
    for a, b, z0, z1 in S_GLASS:
        g = ak.Wall((a, y_wall(a)), (b, y_wall(b)))
        if z0 == 0:
            entrance(K, g, 0.0, g.L, DECK + 0.02, DECK + z1, ("cf_precast_cream", BOARDS[1]), doors=2, leaf=0.9)
            continue
        z0, z1 = DECK + z0, DECK + z1
        with K.tinted((0.62, 0.62, 0.62)):
            g.quad(K, "lo", "cf_glass_clear", 0, g.L, z0, z1, -0.03)
        for p, q, r0, r1 in ((-0.02, 0.09, z0, z1), (g.L - 0.09, g.L + 0.02, z0, z1), (0.09, g.L - 0.09, z0, z0 + 0.09), (0.09, g.L - 0.09, z1 - 0.09, z1)):
            g.box(K, "md", "cf_mullion_silver", p, q, r0, r1, -0.03, 0.05)
    # wing walls: back faces of the south wall west of / east of the recessed end walls
    for xa, xb in ((SOUTH[0][0], WALL_W), (WALL_E, SOUTH[-1][0])):
        ya, yb = y_wall(xa) + 0.06, y_wall(xb) + 0.06
        cedar(K, [(xa, ya, DECK), (xb, yb, DECK), (xb, yb, z_eave(xb) - 0.3), (xa, ya, z_eave(xa) - 0.3)], (0, 1, 0))


def ends(K):
    # west: glass door in the recess, boarded box with a high window, grey panel and meter on its WEST face [seen flickr 2014]
    yw_s, yw_n = y_wall(WALL_W), interp(WALL_W, NX, NY)
    jamb = ("cf_cedar", CEDAR_END)
    end_wall(K, WALL_W, -1, yw_s, yw_n, [], door=(-3.95, -2.95, DECK + 2.1))
    entrance(K, ak.Wall((WALL_W, yw_n), (WALL_W, yw_s)), yw_n + 2.95, yw_n + 3.95, DECK + 0.02, DECK + 2.1, jamb, doors=1, leaf=0.8)
    box_end(K, -5.5, WALL_W, -2.45, -0.42, 3.6, -1)
    opening(K, -5.5, -1, -2.05, -0.92, DECK + 1.76, DECK + 2.14, "cf_glass_clear")
    with K.tinted((0.86, 0.86, 0.84)):
        cuboid(K, "hi", "cf_trim_white", -5.68, -5.5, -1.45, -0.88, DECK + 0.72, DECK + 1.42, skip=("+x",))      # panel
        cuboid(K, "hi", "cf_trim_white", -5.64, -5.5, -0.78, -0.48, DECK + 0.68, DECK + 1.08, skip=("+x",))      # meter
    bar(K, "hi", "cf_trim_dark", (-4.65, -3.45, DECK + 2.32), (-4.4, -3.45, DECK + 2.42), 0.05)                  # lamp over the door
    ak.prism(K, ak.circle((-4.68, -3.45), 0.15, 8), DECK + 2.2, DECK + 2.32, "cf_trim_dark", "cf_trim_dark", tag="hi")
    # east [seen ideas-be i3 2011]: slot window mid-box, door south of it with a small window beside it; square window north [seen DOE 2011]
    ye_s, ye_n = y_wall(WALL_E), interp(WALL_E, NX, NY)
    end_wall(K, WALL_E, 1, ye_s, ye_n, [(0.3, 1.0, DECK + 1.2, DECK + 1.9, "cf_glass_clear"),
                                        (-4.98, -4.64, DECK + 1.1, DECK + 2.0, "cf_glass_clear")], door=(-4.4, -3.4, DECK + 2.1))
    entrance(K, ak.Wall((WALL_E, ye_s), (WALL_E, ye_n)), -4.4 - ye_s, -3.4 - ye_s, DECK + 0.02, DECK + 2.1, jamb, doors=1, leaf=0.8)
    box_end(K, WALL_E, 6.05, -3.05, -0.5, 3.45, 1)
    opening(K, 6.05, 1, -1.92, -1.66, DECK + 0.38, DECK + 2.1, "cf_glass_clear")


# square south corners [seen flickr 2014, sat 2024-08]; the north side follows the shell
DECK_RING = [(-6.2, 1.6), (-6.2, -7.4), (6.3, -7.4), (6.3, 2.0),
             (4.95, 2.4), (2.4, 3.05), (0.2, 3.45), (-2.4, 3.15), (-4.4, 2.75), (-5.65, 2.45)]
SLAT = 0.062                     # pitch of the skirt slats [seen flickr 2014, about 14 on the deck height]


def deck(K):
    with K.tinted(DECK_COL):
        K.poly("lo", "cf_concrete_board", DECK_RING, DECK)
    for w in ak.walls(DECK_RING):
        with K.tinted((0.36, 0.31, 0.26)):
            w.quad(K, "md", "cf_precast_cream", 0, w.L, 0.0, DECK)
        with K.tinted(SLATS[1]):
            w.quad(K, "lo_only", "cf_precast_cream", 0, w.L, 0.0, DECK)
        for i in range(14):
            with K.tinted(SLATS[(i * 2 + (i > 6)) % 3]):
                w.quad(K, "md", "cf_precast_cream", 0, w.L, DECK - (i + 1) * SLAT + 0.012, DECK - i * SLAT, 0.015)
    sw = ak.Wall((-6.2, -2.75), (-6.2, -4.15))                 # SW steps down west to the path
    with K.tinted(STEP_COL):
        ak.stairs(K, sw, 0, 1.4, 0.0, DECK - 0.18, 4, "cf_concrete_board", run=0.3, tag="hi")
    for y in (-2.78, -4.12):
        railing(K, [(-7.25, y, 0.18), (-6.2, y, DECK)])
    railing(K, [(-6.2, -4.12, DECK), (-6.17, -5.5, DECK)])
    railing(K, [(-6.17, 0.8, DECK), (-6.17, 1.6, DECK), (-5.7, 2.35, DECK)])            # NW, partly seen
    railing(K, [(4.4, -7.35, DECK), (6.25, -7.35, DECK), (6.25, -5.4, DECK)])           # SE, far right


def build():
    K = ak.Kit()
    shell(K)
    pv(K)
    spare_modules(K)
    south_wall(K)
    name_sign(K)
    ends(K)
    deck(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  notes="Floor level in the model: deck 0.9 m above ground (z = 0).")


if __name__ == "__main__":
    main()
