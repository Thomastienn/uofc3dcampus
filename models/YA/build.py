"""YA (Yamnuska Hall) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Sources and [seen]/[lidar]/[inferred] tags: refpack/REFS.md. OSM way/165680964 (ODbL).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/YA/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).

Frame: z = 0 is the floor of the ground storey on the south (low) side [lidar: ground S +0.0, N +1.7].
Look [seen Street View Jul-Aug 2026]: panel facades of ~1.44 m cells, window units on a rule that repeats every 8 cells (RULE),
over a ground storey set back behind piers; blank cream end walls with one glazed stair strip; dark glazed notch beside each
end wall on the N side; the link banded glass. Roof [seen City aerial Sep 2026].
Entrances (OSM node ids not queried; positions from osm_doors.py / osm_paths.json):
  S main   (-3.6, -31.9) entrance=main, covered=yes, wheelchair=yes: one glazed door pair behind the piers [sv_S_main_zoom]
  wing N   (-5.9, 48.0) entrance=main, level 1: porch under the wing roof, 2 round columns, red portal with 2 double doors
           4.8 m behind the fascia (depth inferred), 6 risers between stepped seats [sv_wingN_zoom]
  E end    (32.2, 15.2) entrance=yes, level 0: glazed double door at the foot of the stair strip, grey steel door just N [sv_E_end_zoom]
  no OSM node: grey steel doors at the E end of the S bar [sv_E_end], the W end of the N bar (up a 4-riser side
           stair with a railing) [sv_W_end] and the W end of the
           S front, beside a red wall [yamnuska_wall]
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
from lettering import Pen, letters  # noqa: E402
import modelkit as mk  # noqa: E402


from footing import drop_fn, foot  # noqa: E402  exposed foundation down to the drawn ground [lidar]

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
DROP = drop_fn(O["centroid_latlon"])
REFS = 0

PANEL, GLASS, MUL, TRIM = "cf_trim_white", "cf_glass_clear", "cf_mullion_silver", "cf_trim_dark"
CONC, ROOFM, MECH = "cf_concrete_grey", "cf_roof_grey", "cf_rooftop_mech"
LO_MERGE = {MUL: PANEL, TRIM: PANEL, CONC: ROOFM, MECH: PANEL}   # lo: panel, glass, roof

Z_ROOF = 21.1                       # [lidar] DSM roof peak 21.1 m over the S ground (1947 m2)
SOFFIT = 3.2                        # underside of the panel storeys over the setback [seen sv_S_west, rectified]
Z1 = 3.75                           # bottom of the first row of window units [seen sv_S_west, rectified]
N = 6                               # storeys above the ground floor (7 in all) [OSM levels=7, seen]
STOREY = (20.95 - Z1) / N
PAR = 0.6                           # parapet [inferred]
TOP_WALL = Z_ROOF + PAR
END_T, END_UP = 1.0, 0.3            # end walls: thickness, rise over the parapet [seen sv_S_west]
WING_H = 7.1                        # [lidar] 7.1 m (234 m2)
PEN_H = 2.4                         # [lidar] 23.5 m peak (92 m2) = the plant blocks
Z_PORCH = 2.7                       # wing floor: 6 risers over the drawn ground (1.6) [seen sv_wingN_zoom, OSM level 1]
Z_EAVE = Z_PORCH + 3.05             # underside of the wing's thin eave slab [seen sv_wingN_zoom]

PANEL_T = (0.90, 0.91, 0.91)        # light grey-white flat panels [seen sv 2026-07/08]
JOINT_T = (0.60, 0.61, 0.61)        # panel joints
CREAM_T = (0.97, 0.94, 0.82)        # bar ends: flat pale cream, no readable joints [seen sv 2026-08]
BLIND = (0.63, 0.71, 0.63)          # pale green-grey blinds behind the panes [seen sv_S_main_zoom]
UNIT_DARK = (0.50, 0.50, 0.50)      # smoked glass and spandrels of the window units
UNIT_LO = (0.47, 0.51, 0.48)        # mean colour of a unit (lo tier)
WALL_DARK = (0.34, 0.36, 0.39)      # dark grey undercroft wall [seen sv_E_end]
PAVER = (0.56, 0.45, 0.41)          # brown walkway pavers [seen aerial]
RED_T = (0.78, 0.13, 0.17)          # red squares and entrance portal [seen sv 2026-07/08]
GREY = (0.45, 0.47, 0.50)           # solid grey steel service doors [seen sv]

# OSM way/165680964 without the low north wing (outlines.json osm_footprint, simplified)
MAIN = [(-53.9, 22.7), (-53.8, 6.5), (-6.45, 6.6), (-6.6, -18.1), (-32.9, -18.0), (-33.0, -19.1),
        (-36.0, -19.1), (-35.6, -35.2), (46.8, -35.3), (46.7, -19.1), (44.0, -19.1),
        (44.0, -18.0), (2.7, -18.1), (2.85, 6.5), (32.2, 6.6), (32.15, 22.8), (29.0, 22.8),
        (29.0, 23.75), (-50.6, 23.75), (-50.6, 22.7)]
WING = [(-11.85, 23.75), (0.6, 23.75), (0.4, 48.2), (-12.0, 48.2)]     # roof fascia
WING_GLASS_Y = 43.4                 # the wing's glazed end stands 4.8 m behind the fascia [seen sv_wingN_zoom; depth inferred]
PORTAL = (-0.4, -6.1)               # red door portal, x east to west [seen sv_wingN_zoom]
REC = 2.5                           # ground storey set back behind the piers [seen sv; depth inferred 2-3 m]

# The facade rule, read off the rectified photos sv_S_west (28 cells), sv_E_end and sv_wingN: every panel face is a row of
# ~1.436 m cells counted from its left end; the units repeat every 8 cells. cell -> side of the narrow vent.
MODULE = 1.436
_A, _B = {1: "L", 2: "R", 5: "L", 7: "L"}, {3: "L", 4: "R", 6: "R", 0: "R"}
RULE = [_A, _B, {7: "L", 0: "R", 2: "R", 4: "R"}, _B, {1: "L", 2: "R", 5: "L", 6: "R"}, _A]   # storeys 1-6


def at(w, x, y):
    """u of the point (x, y) projected on wall w."""
    return (x - w.a[0]) * w.t[0] + (y - w.a[1]) * w.t[1]


def inset(w, d):
    """Wall w moved d into the building."""
    return ak.Wall((w.a[0] - w.n[0] * d, w.a[1] - w.n[1] * d),
                   (w.a[0] + w.t[0] * w.L - w.n[0] * d, w.a[1] + w.t[1] * w.L - w.n[1] * d))


def ground(w, u, o=0.0):
    """Drawn ground at u on wall w."""
    return -DROP(*w.p(u, o, 0)[:2])


def low(w):
    """Where a wall starts: z = 0 (foot() goes on down from there), or the lowest ground along it if that is higher."""
    return max(0.0, min(ground(w, w.L * i / 8) for i in range(9)) - 0.1)


def cream(K, w, *a, box=False):
    """End-wall cladding."""
    with K.tinted(CREAM_T):
        (w.box if box else w.quad)(K, "lo", PANEL, *a)


def is_end(x):
    """x lies on the outer face of an end wall."""
    return min(abs(x - e) for e in (-53.85, 32.2, -35.8, 46.75)) < 0.3


def ground_storey(K, w, u0, u1, hole=None, shop=False, solid=None):
    """Ground storey set back REC behind slim square piers every 4 cells, under a flat soffit [seen S 2026-07, S bar N face
    and N face 2026-08; other faces inferred]. shop: dark shopfront glass (S), else a dark grey wall.
    hole = the entrance bay; solid = (a, b) where the wing stands against the wall."""
    w2, m = inset(w, REC), (u1 - u0) / round((u1 - u0) / MODULE)
    e0, e1 = u0 / 2, (u1 + w.L) / 2                                     # stop inside the end walls, not flush with their outer face
    segs = [(e0, e1)] if hole is None else [(e0, hole[0]), (hole[1], e1)]
    for a, b in segs:
        if shop:
            with K.tinted((0.42, 0.44, 0.45)):
                ak.curtain(K, w2, 0, SOFFIT, GLASS, MUL, a, b, mullion=2.9)
        else:
            with K.tinted(WALL_DARK):                                   # from 1.2 m: the ground N of the bars is higher
                w2.quad(K, "lo", PANEL, a, b, 1.2, SOFFIT)
                foot(K, w2, PANEL, DROP, a, b, z=1.2, step=8.0, tag="lo")
    with K.tinted((0.62, 0.64, 0.66)):
        if shop:
            foot(K, w2, CONC, DROP, e0, e1, step=6.0)                           # base and piers reach the sloping ground [lidar]
        w.box(K, "md", CONC, e0, e1, SOFFIT, SOFFIT + 0.1, -REC, -0.01)
    with K.tinted((0.80, 0.80, 0.78)):
        for k in range(4, round((u1 - u0) / m), 4):
            u = u0 + k * m
            if not (hole and hole[0] - 0.3 < u < hole[1] + 0.3) and not (solid and solid[0] < u < solid[1]):
                w.box(K, "md", CONC, u - 0.22, u + 0.22, ground(w, u, -0.2) - 0.1, SOFFIT, -0.45, 0, True)
    with K.tinted(WALL_DARK):
        for a, b in ([] if u0 else [(0.02, 0.3)]) + ([] if u1 < w.L else [(w.L - 0.3, w.L - 0.02)]) + ([solid] if solid else []):
            w.box(K, "lo", PANEL, a, b, min(ground(w, a), ground(w, b)) - 0.1, SOFFIT, -REC, -0.02)         # closes the setback at the corners and at the wing


def unit(K, w, a, m, side, z, rng):
    """One window unit in the cell a..a+m: a wide pane with a blind over a dark spandrel, and a narrow vent over a dark, a red
    and a dark square on `side` [seen sv_S_main_zoom]. All flat on the back of the recess (dark smoked glass)."""
    def q(tag, mat, tint, x0, x1, z0, z1, o):
        x0, x1 = (a + x0, a + x1) if side == "L" else (a + m - x1, a + m - x0)
        with K.tinted(tint):
            w.quad(K, tag, mat, x0, x1, z + z0, z + z1, o)
    drop = rng.choice((0.4, 0.9, 1.1, 1.1, 1.3, 1.3, 1.74))            # blinds hang at any height
    if rng.random() > 0.12:
        q("md", PANEL, BLIND, 0.52, m - 0.13, 2.68 - drop, 2.68, -0.09)
    q("md", GLASS, (0.95, 0.98, 0.95), 0.07, 0.45, 1.40, 2.68, -0.09)
    q("md", PANEL, RED_T, 0.07, 0.45, 0.47, 0.88, -0.09)
    for x0, x1, z0, z1 in ((0.45, 0.52, 0, 2.72), (0.52, m - 0.12, 0.88, 0.94), (0, 0.45, 1.33, 1.40)):   # pale frames
        q("hi", PANEL, PANEL_T, x0, x1, z0, z1, -0.075)


def panel_face(K, w, rng, skip=lambda u, z: False, **base):
    """Panel facade: smooth panels in 3 courses per storey, window units on the 8-cell RULE."""
    u0, u1 = (END_T if is_end(w.a[0]) else 0.0), w.L - (END_T if is_end(w.p(w.L, 0, 0)[0]) else 0.0)
    ground_storey(K, w, u0, u1, **base)
    for a, b in [(0, u0)] * (u0 > 0) + [(u1, w.L)] * (u1 < w.L):        # edge of the thick end wall, 12 cm proud
        cream(K, w, a, b, ground(w, a) - 0.1, TOP_WALL + END_UP, 0, 0.12, box=True)
        cream(K, w, max(a, 0.05), min(b, w.L - 0.05), ground(w, a) - 0.1, SOFFIT, -REC, 0, box=True)    # seen from the setback
    n = round((u1 - u0) / MODULE)
    m = (u1 - u0) / n
    with K.tinted(PANEL_T):
        w.quad(K, "lo", PANEL, u0, u1, SOFFIT, Z1)
        w.quad(K, "lo", PANEL, u0, u1, Z1 + N * STOREY, TOP_WALL)
    for s in range(N):
        z, zt = Z1 + s * STOREY, Z1 + s * STOREY + 2.72
        cells = {k: RULE[s][k % 8] for k in range(n) if k % 8 in RULE[s] and not skip(u0 + k * m, z)}
        runs = []
        for k in cells:
            if runs and runs[-1][1] == k and cells[k - 1] == "L" and cells[k] == "R":
                runs[-1][1] = k + 1
            else:
                runs.append([k, k + 1])
        ops = [(u0 + a * m, u0 + b * m) for a, b in runs]
        with K.tinted(PANEL_T):
            w.quad(K, "lo", PANEL, u0, u1, zt, z + STOREY)
            w.quad(K, "lo_only", PANEL, u0, u1, z, zt)
            edge = u0
            for a, b in ops + [(u1, u1)]:
                if a - edge > 0.01:
                    w.quad(K, "md", PANEL, edge, a, z, zt)
                edge = b
            P, t = w.p, (*w.t, 0)
            for a, b in ops:
                K.face("md", PANEL, [P(a, 0, z), P(a, -0.1, z), P(a, -0.1, zt), P(a, 0, zt)], t)
                K.face("md", PANEL, [P(b, 0, z), P(b, -0.1, z), P(b, -0.1, zt), P(b, 0, zt)], tuple(-c for c in t))
                K.face("md", PANEL, [P(a, 0, z), P(b, 0, z), P(b, -0.1, z), P(a, -0.1, z)], (0, 0, 1))
                K.face("hi", PANEL, [P(a, 0, zt), P(b, 0, zt), P(b, -0.1, zt), P(a, -0.1, zt)], (0, 0, -1))
        for a, b in ops:
            with K.tinted(UNIT_DARK):
                w.quad(K, "md", GLASS, a, b, z, zt, -0.1)
            with K.tinted(UNIT_LO):
                w.quad(K, "lo_only", PANEL, a, b, z + 0.05, zt, 0.03)
            if b - a > 1.5 * m:                                         # pale post with a dark slit between a pair
                c = (a + b) / 2
                with K.tinted(PANEL_T):
                    w.quad(K, "hi", PANEL, c - 0.13, c - 0.05, z, zt, -0.075)
                    w.quad(K, "hi", PANEL, c + 0.05, c + 0.13, z, zt, -0.075)
        for k, side in cells.items():
            unit(K, w, u0 + k * m, m, side, z, rng)
        with K.tinted(JOINT_T):
            w.quad(K, "md", PANEL, u0, u1, z - 0.09, z - 0.03, 0.012)   # storey joint, right round the building
            edge = u0
            for a, b in ops + [(u1, u1)]:
                if a - edge > 0.01:
                    for zz in (z + 0.91, z + 1.83):
                        w.quad(K, "hi", PANEL, edge, a, zz, zz + 0.035, 0.01)
                    for i in range(1, round((a - edge) / m)):
                        w.quad(K, "hi", PANEL, edge + i * m - 0.015, edge + i * m + 0.015, z, zt, 0.008)
                edge = b


def link_face(K, w):
    """The link between the bars: pale window bands over dark spandrels, one per storey [E face seen sv_E_end 2026-08 over the
    trees; W face inferred], glazed ground storey behind columns [inferred]."""
    with K.tinted((0.5, 0.53, 0.55)):
        ak.curtain(K, w, 0, Z1, GLASS, MUL, mullion=3.0)
    ak.curtain(K, w, Z1, Z_ROOF, GLASS, MUL, mullion=3.0)
    with K.tinted((0.33, 0.37, 0.42)):
        for s in range(N):
            ak.band(K, w, Z1 + s * STOREY - 0.1, Z1 + s * STOREY + 0.95, 0.04, PANEL)
            w.quad(K, "lo_only", PANEL, 0, w.L, Z1 + s * STOREY - 0.1, Z1 + s * STOREY + 0.95, 0.04)
        w.quad(K, "lo", PANEL, 0, w.L, Z_ROOF, TOP_WALL)
    for u in ak.spaced(w.L, 0.4, 6.0, 1.0):
        w.box(K, "md", CONC, u[0], u[1], 0.0, Z1 - 0.2, 0.0, 0.45)


def stair_glass(K, w, a, b, hole=None):
    """Glazed strip a..b of the stairs: per storey a grey spandrel, a low transom row and tall panes [seen sv_E_end_zoom]."""
    cols = max(1, round((b - a) / 1.0))
    with K.tinted((0.64, 0.66, 0.67)):
        if hole:
            w.quad(K, "lo", GLASS, a, b, hole[2], Z1)
        else:
            w.quad(K, "lo", GLASS, a, b, low(w), Z1)
        w.quad(K, "lo", GLASS, a, b, Z1, TOP_WALL)
    with K.tinted((0.50, 0.53, 0.56)):
        for s in range(N + 1):
            w.quad(K, "md", PANEL, a, b, Z1 + s * STOREY - 0.30, min(TOP_WALL, Z1 + s * STOREY + 0.05), 0.03)
    with K.tinted((0.80, 0.82, 0.84)):
        for i in range(cols + 1):
            u = a + (b - a) * i / cols
            w.box(K, "hi", MUL, max(a, u - 0.03), min(b, u + 0.03), hole[2] if hole else low(w), TOP_WALL - 0.05, 0, 0.08)
        for s in range(N):
            w.quad(K, "hi", MUL, a, b, Z1 + s * STOREY + 0.6, Z1 + s * STOREY + 0.65, 0.05)


def end_face(K, w, hole=None, door=None, rise=0.0):
    """Bar end: blank pale cream wall, a 3 m glazed stair strip in the middle, a grey steel door beside it
    [seen sv_E_end (both E ends), sv_W_end 2026-08; W end of the S bar inferred]. No other windows.
    rise: door sill over the ground."""
    a, b, z = w.L / 2 - 1.5, w.L / 2 + 1.5, low(w)
    for x0, x1 in ((0, a), (b, w.L)):
        if door is not None and x0 < door < x1:
            d0, d1 = max(z, ground(w, door + 0.5)) + rise, door + 1.1
            cream(K, w, x0, door, z, d0 + 2.2)
            cream(K, w, d1, x1, z, d0 + 2.2)
            cream(K, w, door, d1, z, d0)
            cream(K, w, x0, x1, d0 + 2.2, TOP_WALL)
            with K.tinted(GREY):
                w.quad(K, "lo", PANEL, door, d1, d0, d0 + 2.2)
            with K.tinted((0.6, 0.6, 0.6)):
                for q in ((door, door + 0.06, d0, d0 + 2.2), (d1 - 0.06, d1, d0, d0 + 2.2), (door, d1, d0 + 2.14, d0 + 2.2)):
                    w.box(K, "hi", TRIM, *q, 0, 0.03)
        else:
            cream(K, w, x0, x1, z, TOP_WALL)
    cream(K, w, 0, w.L, TOP_WALL, TOP_WALL + END_UP, -END_T, 0, box=True)
    stair_glass(K, w, a, b, hole)


def side_stair(K, w, u0, u1, z, rise, out=1.4):
    """Concrete landing u0..u1 at z with 4 risers down along the wall towards u = 0, and a dark picket railing on the open
    sides [seen sv_W_end 2026-08; sizes from the fitted camera]."""
    r, run, base = rise / 4, 0.3, z - rise - 0.1
    with K.tinted((0.80, 0.80, 0.78)):
        w.box(K, "md", CONC, u0, u1, z - 0.15, z, 0, out)
        w.box(K, "md", CONC, u0, u1 - 0.05, base, z - 0.15, 0, out - 0.05)
        for i in range(1, 4):
            w.box(K, "md", CONC, u0 - run * i, u0 - run * (i - 1), base, z - r * i, 0, out)
    o, foot_u = out - 0.08, u0 - run * 3 + 0.05
    top, end = w.p(u0 + 0.05, o, z + 1.0), w.p(foot_u, o, z - r * 3 + 1.0)
    with K.tinted(GREY):
        corner = w.p(u1 - 0.08, o, 0)[:2]
        ak.railing(K, [w.p(u0 + 0.05, o, 0)[:2], corner, w.p(u1 - 0.08, 0.05, 0)[:2]], z, MUL, h=1.0, post=0.2)
        ak.rod(K, "hi", MUL, top, end)
        for i in range(1, 4):                             # one picket per tread
            u = u0 + 0.05 - run * i + (0.05 if i == 3 else 0)
            ak.rod(K, "hi", MUL, w.p(u, o, z - r * i), w.p(u, o, z - r * i + 1.0), 0.02)


def notch_face(K, w):
    """Short wall set back beside an end wall: its cream edge, then dark glass between grey spandrels [seen sv_E_end, sv_W_end]."""
    first = is_end(w.a[0])
    a, b = (END_T, w.L) if first else (0.0, w.L - END_T)
    cream(K, w, 0 if first else b, a if first else w.L, low(w), TOP_WALL)
    with K.tinted(WALL_DARK):
        foot(K, w, PANEL, DROP)
    stair_glass(K, w, a, b)


def shop_names(K, w):
    """Tenants' fixed names on the shopfront of the S face: Starbucks Coffee west of the entrance, Domino's and its
    tile east of it [seen sv_S_main_zoom, Jul 2026; the tile's left half is behind a pole there]."""
    w2, at_x = inset(w, REC), lambda x: at(w, x, w.a[1])
    letters(Pen(K, PANEL), "STARBUCKS COFFEE", w2.p(at_x(-15.2), 0.16, 2.5), 0.34, right=w2.t, max_w=4.4)
    letters(Pen(K, PANEL), "Domino's", w2.p(at_x(2.95), 0.16, 2.45), 0.32, right=w2.t, max_w=1.6, align="LEFT")
    u, z, r = at_x(2.45), 2.62, 0.38
    for tint, s in (((0.75, 0.08, 0.08), 1), ((0.05, 0.25, 0.55), -1)):       # red over blue, on its corner
        with K.tinted(tint):
            K.face("md", PANEL, [w2.p(u - r, 0.16, z), w2.p(u, 0.16, z + s * r), w2.p(u + r, 0.16, z)], (*w2.n, 0))


def entrance_S(K, w, hole):
    """Main entrance [OSM node (-3.6, -31.9) entrance=main, covered=yes, wheelchair=yes; look seen sv_S_main_zoom]:
    one glazed door pair (2 leaves), flush, no steps, on the shopfront line behind the piers."""
    ak.entrance(K, inset(w, REC), hole[0], hole[1], z=0.0, doors=2, leaf=1.0, head=2.4, top=SOFFIT, recess=0.15,
                glass=(GLASS, (0.42, 0.44, 0.45)), frame=(MUL, (0.45, 0.45, 0.45)), wall=PANEL, stone=CONC)
    w2 = inset(w, REC - 0.02)                             # W end: red wall and a wide grey door [seen yamnuska_wall 2026-07]
    with K.tinted(RED_T):
        w2.quad(K, "md", PANEL, END_T, 2.6, 0, SOFFIT)
    with K.tinted(GREY):
        w2.quad(K, "md", PANEL, 2.7, 4.3, 0, 2.6)


def wing(K):
    """Low north wing [end seen sv_wingN_zoom 2026-08; roof and eave seen aerial 2026-09; long sides inferred]: a flat roof with a
    panel fascia and a thin eave runs 4.8 m past the glazed end and makes the porch: 2 round columns, a red portal with 2
    double doors [OSM node (-5.9, 48.0) entrance=main], dark glass to its W, 6 risers in front of the doors between
    stepped concrete seats."""
    gy, z = WING_GLASS_Y, Z_PORCH
    body = mk.ring([WING[0], WING[1], (0.44, gy), (-11.97, gy)])
    for w in ak.walls(body):
        if w.n[1] < -0.7:
            continue
        with K.tinted((0.78, 0.77, 0.74)):
            w.quad(K, "lo", CONC, 0, w.L, low(w), z)
        if w.n[1] < 0.7:
            with K.tinted((0.5, 0.53, 0.55)):
                ak.curtain(K, w, z, Z_EAVE, GLASS, MUL, mullion=3.0)
            continue
        u0, u1 = at(w, PORTAL[0], gy), at(w, PORTAL[1], gy)
        mid, top = (u0 + u1) / 2, z + 2.8
        with K.tinted((0.42, 0.44, 0.45)):
            ak.curtain(K, w, z, Z_EAVE, GLASS, TRIM, u1, w.L, mullion=1.4)
            w.quad(K, "lo", GLASS, 0, u0, z, Z_EAVE)
        with K.tinted((0.35, 0.33, 0.33)):
            w.quad(K, "lo", PANEL, u0, u1, top, Z_EAVE)
        for a, b in ((u0 + 0.4, mid - 0.15), (mid + 0.15, u1 - 0.4)):
            ak.entrance(K, w, a, b, z=z, doors=2, leaf=0.95, head=z + 2.4, top=top - 0.4, recess=0.3,
                        glass=(GLASS, (0.45, 0.46, 0.46)), frame=(MUL, (0.4, 0.4, 0.4)), wall=PANEL, stone=CONC)
        with K.tinted(RED_T):                             # portal: posts and lintel, 0.25 m proud
            for a, b in ((u0, u0 + 0.4), (mid - 0.15, mid + 0.15), (u1 - 0.4, u1)):
                w.box(K, "lo", PANEL, a, b, z, top - 0.4, 0, 0.25)
            w.box(K, "lo", PANEL, u0, u1, top - 0.4, top, 0, 0.25)
        front = 48.2 - gy
        fw = (u0 - 0.1, u1 + 0.1)                         # the flight, a little wider than the portal
        # platform and two seats, 2 risers each, then the risers between them: pale treads over grey risers [seen sv_wingN_zoom]
        for tag, a, b, zt, o0, o1 in (
                *(("lo", 0.4 - 0.9 * i, w.L - 0.4 + 0.9 * i, z - 0.36 * i, 0, front - 0.3 + 0.7 * i) for i in range(3)),
                *(("md", *fw, z - 0.18 - 0.36 * i, front - 0.4, front + 0.05 + 0.7 * i) for i in range(3))):
            with K.tinted((0.72, 0.72, 0.70)):
                w.box(K, tag, CONC, a, b, 1.35, zt - 0.05, o0, o1)
            with K.tinted((0.82, 0.81, 0.77)):
                w.box(K, tag, PANEL, a, b, zt - 0.05, zt, o0, o1 + 0.02)
        for u in fw:
            hi, lo = w.p(u, front - 0.45, z + 0.9), w.p(u, front + 1.5, z - 1.08 + 0.9)
            with K.tinted((0.9, 0.9, 0.9)):
                ak.rod(K, "hi", MUL, hi, lo)
                ak.rod(K, "hi", MUL, w.p(u, front - 0.45, z), hi)
                ak.rod(K, "hi", MUL, w.p(u, front + 1.5, z - 1.08), lo)
        with K.tinted((0.88, 0.86, 0.80)):
            for u in (0.5, w.L - 0.5):                    # round concrete columns
                ak.cylinder(K, w.p(u, front - 0.7, 0)[:2], 0.26, z, Z_EAVE, CONC, n=10, tag="md")
    x0, x1, y1 = WING[3][0], WING[1][0], WING[2][1]
    with K.tinted((0.92, 0.92, 0.90)):
        ak.slab(K, mk.rect((x0 + x1) / 2, (23.77 + y1 + 1.0) / 2, x1 - x0 + 2.0, y1 + 1.0 - 23.77), Z_EAVE, Z_EAVE + 0.25,
                CONC, CONC)
    for w in ak.walls(mk.ring(WING)):
        if w.n[1] > -0.7:
            with K.tinted(PANEL_T):
                w.quad(K, "lo", PANEL, 0, w.L, Z_EAVE + 0.25, WING_H)
    ak.parapet(K, mk.ring(WING), WING_H - 0.3, 0.3, PANEL, PANEL, ROOFM, t=0.3)


def build():
    K = ak.Kit()
    K.tint[ROOFM] = (1.0, 0.99, 0.95)                    # grey membrane [seen aerial 2026-09]
    rng = random.Random(3)
    ring = mk.ring(MAIN)
    for w in ak.walls(ring):
        nx, ny = w.n
        mid = w.p(w.L / 2, 0, 0)
        if abs(nx) > 0.7 and 20 < w.L < 30:
            link_face(K, w)
        elif abs(nx) > 0.7 and w.L > 8:
            with K.tinted(CREAM_T):
                foot(K, w, PANEL, DROP, step=8.0)         # wall down to the sloping ground [lidar]
            side = w.L / 2 + 1.5 + 0.35                   # the door just N of the strip on the E ends [seen sv_E_end_zoom]
            if abs(mid[0] - 32.2) < 0.3:                  # east end with the OSM entrance (32.2, 15.2)
                c = w.L / 2
                hole = (c - 1.25, c + 1.25, 3.0)
                ak.entrance(K, w, hole[0], hole[1], z=0.0, doors=2, leaf=0.95, head=2.4, top=3.0, recess=0.3,
                            glass=(GLASS, (0.6, 0.62, 0.64)), frame=(MUL, (0.6, 0.62, 0.64)), wall=PANEL, stone=CONC,
                            opener=(c + 1.6, 0.8))
                with K.tinted(GREY):
                    for a, b in ((c - 1.5, hole[0]), (hole[1], c + 1.5)):
                        w.quad(K, "lo", PANEL, a, b, 0, 3.0)
                end_face(K, w, hole, door=side)
            elif mid[0] > 40:
                end_face(K, w, door=side)
            elif mid[0] < -50:                            # N bar W end: door 1.85 m from the N corner, up 4 risers [seen sv_W_end]
                end_face(K, w, door=1.85, rise=0.72)
                side_stair(K, w, 1.2, 3.1, max(low(w), ground(w, 2.35)) + 0.72, 0.72)
            else:
                end_face(K, w)
        elif abs(nx) > 0.7:                               # the 1 m returns beside the notches
            with K.tinted(PANEL_T):
                w.quad(K, "lo", PANEL, 0, w.L, SOFFIT, TOP_WALL)
            with K.tinted(WALL_DARK):
                w.quad(K, "lo", PANEL, 0, w.L, low(w), SOFFIT)
                foot(K, w, PANEL, DROP)
        elif w.L < 4:
            notch_face(K, w)
        elif abs(mid[1] + 35.25) < 0.3:                   # south face with the main entrance
            u = at(w, -3.6, -35.2)
            hole = (u - 1.6, u + 1.6)
            panel_face(K, w, rng, hole=hole, shop=True)
            entrance_S(K, w, hole)
            shop_names(K, w)
        elif abs(mid[1] - 23.75) < 0.3:                   # north face, behind the wing
            wu = (at(w, 0.6, 23.75), at(w, -11.85, 23.75))
            panel_face(K, w, rng, lambda u, z: z < WING_H and wu[0] - 2.4 < u < wu[1] + 1.0, solid=wu)
        else:
            panel_face(K, w, rng)
    ak.parapet(K, ring, Z_ROOF, PAR, PANEL, PANEL, ROOFM, t=0.35)
    for cx, cy, w_, d in ((-11.0, 14.8, 78.0, 10.4), (5.4, -26.6, 75.4, 10.4)):   # pavers round each bar roof [seen aerial 2026-09]
        for sx, sy, sw, sd in ((0, d / 2, w_, 0.8), (0, -d / 2, w_, 0.8),
                               (-w_ / 2, 0, 0.8, d - 0.8), (w_ / 2, 0, 0.8, d - 0.8)):
            with K.tinted(PAVER):
                K.poly("md", CONC, mk.rect(cx + sx, cy + sy, sw, sd), Z_ROOF + 0.06)
    # plant and the ducts between the units [plan seen aerial 2026-09; 2.4 m lidar, other heights inferred]
    for cx, cy, w_, d, h in ((-5.5, 15.2, 7.4, 2.8, 1.8), (0.8, 11.4, 2.8, 9.0, PEN_H), (-5.7, 18.2, 15.9, 1.1, 1.0),
                             (-2.2, -19.8, 2.6, 10.0, PEN_H), (-2.6, -27.6, 6.2, 2.6, 1.6),
                             (-1.6, -25.4, 9.0, 1.1, 1.0), (3.6, -22.6, 1.2, 9.0, 1.0), (7.9, -26.3, 7.2, 1.0, 1.0)):
        ak.prism(K, mk.rect(cx, cy, w_, d), Z_ROOF + 0.08, Z_ROOF + h, MECH, MECH, tag="hi")
    wing(K)
    return K


def _cam(w, u, du, out, z):
    return ((w.p(u + du, out, z + 1.7), w.p(u, 0, z + 1.6), 24.0), (1024, 640))


_w = ak.walls(mk.ring(MAIN))
_S = next(w for w in _w if w.n[1] < -0.7 and abs(w.a[1] + 35.25) < 0.3)
_E = next(w for w in _w if w.n[0] > 0.7 and abs(w.a[0] - 32.2) < 0.3)
_G = next(w for w in ak.walls(mk.ring(WING)) if w.n[1] > 0.7)
CAMERAS = {
    "ent_S": _cam(_S, at(_S, -3.6, -35.2), 4.0, 12.0, 0.0),
    "ent_E": _cam(_E, _E.L / 2, 3.0, 11.0, 0.0),
    "ent_wing": _cam(_G, at(_G, -3.3, 48.2), 3.0, 9.0, 1.6),
}
# Street View, view-only (renders/view_only/); 1280x577 shots, vfov from the URL `y`. Positions are fitted to the
# photos (building corners, window module), up to 4 m from the pano's own coordinates.
VIEWS = {
    "sv_S_main": ak.sv_cam(-1.2, -64.4, 2.5, 0, 0, 35, (1280, 577)),
    "sv_S_west": ak.sv_cam(-1.2, -64.4, 2.5, 330, 0, 80, (1280, 577)),
    "sv_wingN": ak.sv_cam(-6.1, 68.0, 3.3, 180, 0, 40, (1280, 577)),
    "sv_E_end": ak.sv_cam(66.7, 11.05, 2.5, 270, 0, 28, (1280, 577)),
    "sv_E_wide": ak.sv_cam(66.7, 11.05, 2.5, 270, 0, 80, (1280, 577)),
    "sv_W_end": ak.sv_cam(-73.4, 34.8, 3.0, 90, 0, 80, (1280, 577)),
}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Yamnuska Hall",
                  storeys=7,
                  notes="OSM way/165680964, 7 levels, 18 m tag; LiDAR: roof 21.1 m, wing 7.1 m, plant 23.5 m over the south "
                        "ground. Facade rule (8-cell window rhythm), end walls and entrances from Street View Jul-Aug 2026, roof "
                        "from the City aerial of Sep 2026 (view-only). Inferred: the link's W face, the W end of the S bar, the "
                        "wing's long sides, depth of the setbacks. z=0 is the south ground floor; the wing floor sits at z=2.7.")


if __name__ == "__main__":
    main()
