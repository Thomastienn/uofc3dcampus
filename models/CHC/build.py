"""CHC (Craigie Hall Block C) exterior on archkit (models/_tools/REMODEL.md). Sources, heights and
the [seen]/[lidar]/[plan]/[inferred] tags are in refpack/REFS.md and refs/SOURCES.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CHC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: CHC.blend, CHC.glb (hi), CHC_md.glb, CHC_lo.glb, meta.json, renders/.

Frame: no OSM ring for the block (OSM way/4973053 is the whole Craigie Hall complex), so the origin
is the centroid of the CHC plan outlines (outlines.json). The plans match that way along every CHC
wall. z = 0 is the floor of F01 at the SE face / main entrance.
Entrances (osm_paths.json positions, snapped to this model's walls; no node ids, Overpass blocked):
  main  (23.1, -3.0) hinged, level 0: 3 glazed door units, silver frames, 4-light transom, ~0.3 m recess,
        level forecourt (no canopy, steps or landing), perforated screen above to the roof, fieldstone return
        wall on its W side, blank pale precast on its NE side [seen sv May-Sep 2026]; position [OSM, seen].
  wing  (13.1, 14.4) hinged, level 0: single plain grey door, flush, no canopy, wall blank [seen sv Sep 2026 sv_wing_ne_D240; position OSM].
  wing  (15.7, 13.9) double, level 1: in the short E facet of the wing [OSM; modelled as one
        leaf in the 1.7 m facet, level 1 ignored; [inferred]: no photo shows it].
  not modelled: (-11.4, -22.8) and (-18.9, -9.3) belong to CHD (party wall side).
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402
from lettering import Pen, letters  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 2                        # committable reference photos in refs/
LO_MERGE = {"cf_trim_white": "cf_stucco", "cf_sandstone": "cf_stucco", "cf_mullion_silver": "cf_stucco",
            "cf_rooftop_mech": "cf_stucco"}

PANEL, WHITE, GLASS, STONE = "cf_stucco", "cf_trim_white", "cf_glass_clear", "cf_sandstone"
MUL, ROOF, MECH = "cf_mullion_silver", "cf_roof_grey", "cf_rooftop_mech"

# Craigie Hall precast, same values in CHC and CHD [seen sv May 2026]: rib 0.32 m every half bay of 3.05 m.
BAY, RIB, RIB_D, REVEAL = 3.05, 0.32, 0.3, 0.12
CREAM = (1.0, 0.985, 0.9)       # on WHITE: ribs, coping [photo sun 238,242,208]
FOOT = (0.88, 0.87, 0.78)       # on WHITE: concrete plinth
AGG = (0.86, 0.85, 0.76)        # on PANEL: exposed aggregate, grey-beige [photo sun 176,169,131 to 211,212,179]
PANE, DARK = (0.95, 0.92, 0.84), (0.36, 0.38, 0.38)   # on GLASS: pale blinds behind the sashes; dark panes

# Heights above the F01 floor: [lidar] roofs 13.9 (coping top), 8.7 (NW strip), 5.1 (wing), 19.1
# (penthouse) over a datum that equals SE grade (+0.0); storey split [ref1 camera fit: 3 storeys].
Z1, Z2, Z3 = 4.4, 8.8, 13.5     # F02 floor, F03 floor, main roof [inferred split of the lidar total]
PAR = 0.4                       # coping band above the top windows: top 13.9 [lidar], 8.7 strip
Z_WING, WING_PAR = 4.5, 0.6     # lecture wing roof 4.5 + parapet = 5.1 [lidar 317 m2]
PH = (Z3, 19.1)                 # white penthouse top [lidar 19.1 m, 48 m2]
HEIGHT = PH[1]
GAP = 0.05                      # stand-off from the CHD wall (no coplanar faces)
PALE = (0.98, 0.975, 0.9)      # on WHITE: blank wall of the entrance block [seen sv Sep 2026, sun 224,229,206]
GREYWALL = (0.84, 0.83, 0.76)   # on PANEL: wing wall, grey-beige aggregate [seen sv Jun 2026]
SCREEN = (0.5, 0.55, 0.47)      # on PANEL: perforated grey-green screen above the main doors [seen sv May 2026, 90,102,85]
RUBBLE = (0.72, 0.72, 0.68)     # on STONE: brown fieldstone [seen sv Sep 2026, sun 130,123,96]
BOX = (0.98, 0.98, 0.95)        # on WHITE: penthouse


def shift(a, b, d):
    """Move edge a-b by d along its left normal (inward for a CCW ring)."""
    L = ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** 0.5
    n = (-(b[1] - a[1]) / L * d, (b[0] - a[0]) / L * d)
    return (a[0] + n[0], a[1] + n[1]), (b[0] + n[0], b[1] + n[1])


def meet(p, d, q, e):
    """Intersection of the lines p + t d and q + s e."""
    den = d[0] * e[1] - d[1] * e[0]
    t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / den
    return (p[0] + t * d[0], p[1] + t * d[1])


# Main bar, F02 plan outline [plan]. SW wall (shared with CHD) moved GAP inward.
S_C, W_C = shift((-8.07, -23.78), (-16.76, -8.81), -GAP)
E_C, N_C = (22.66, -6.42), (18.34, 10.31)
A_C, B_C = (21.55, -4.49), (25.67, -2.29)      # E-corner recess edge (main entrance wall A-B)
NW_SW = (-13.58, -7.02)         # where F03 widens to the full bar at the SW end [plan F03]
NE_END = [E_C, A_C, B_C, N_C, (14.28, 8.01)]
STRIP_NW = [(14.28, 8.01), (13.99, 8.51), (11.97, 7.58), NW_SW]   # NW wall under the F02 roof strip
BAR = [S_C] + NE_END + STRIP_NW[1:] + [W_C]
AX = (0.869, 0.495)             # bar long axis (SW -> NE), 29.7 deg
NW_N = (0.495, -0.869)          # normal of the NW wall pointing into the bar

# F03: SE part of the bar; a 3.3 m strip along the NW wall stays at F02 roof level [plan F03, Esri].
SET = 3.3
nw0 = (W_C[0] + NW_N[0] * SET, W_C[1] + NW_N[1] * SET)
P1 = meet(nw0, AX, (14.28, 8.01), NW_N)
P2 = meet(nw0, AX, NW_SW, NW_N)
F03 = [S_C] + NE_END + [P1, P2, NW_SW, W_C]
STRIP = STRIP_NW + [P2, P1]

# Lecture-theatre wing, F01 only [plan F01]; closing edges run inside the bar (hidden, not walled).
WG_S, WG_W = shift((-16.6, -9.4), (-25.09, 6.09), -GAP)
nwi = (W_C[0] + NW_N[0] * 0.1, W_C[1] + NW_N[1] * 0.1)
I_SW = meet(nwi, AX, S_C, (W_C[0] - S_C[0], W_C[1] - S_C[1]))
X_N = (N_C[0] - 0.503 * GAP, N_C[1] + 0.865 * GAP)
Y_IN = (17.0, 9.0)
WING = [I_SW, WG_S, WG_W, (5.41, 23.31), (13.78, 9.36), (17.31, 11.35), (16.48, 12.8), (16.75, 12.95), X_N, Y_IN]
WING_HIDDEN = [(X_N, Y_IN), (Y_IN, I_SW)]

COL0 = 2.355                    # first window column of the SE face [plan F01 saw-tooth, ref1 fit]
ROWS = [(1.5, 3.3), (5.9, 7.7), (10.3, 12.1)]       # sash sill, head [measured on sv_main_A_close, sv_main_B_close, sv_se_face_S]
LEDGES = (4.55, 8.95)           # ledge of the windowless fields, half way between two window rows [seen]
BELOW = -0.6                    # foot of the other walls, into the ground
FOOT_TOP, FOOT_Z = -0.2, -1.5   # plinth top [sv_main_B_close]; its foot covers the lidar dip (-1.4) by the E end

# Penthouse in (along, across) m from the S corner [aerial 2026, lidar 2020 (19.1 / 18.1 / 19.0), sv_east]:
# tall white box, lower box behind it, cream box against CHD's stair, small unit at the NE end.
PH_TALL, PH_LOW, PH_CREAM, PH_UNIT = (3.5, 15.5, 1.6, 6.4), (3.9, 13.0, 6.4, 9.4), (0.05, 2.9, 1.3, 3.05), (13.6, 15.4, 7.6, 10.2)

# Main entrance on wall A-B (L 4.67 m): hole u 0.7-3.97 [OSM node at u 2.1].
E0, E1, E_TOP = 0.7, 3.97, 3.0
# Wing doors: (wall a, wall b, u0, u1) found by endpoints; single leaves [OSM; inferred].
WING_DOORS = [((13.78, 9.36), (5.41, 23.31), 4.05, 5.35), ((16.48, 12.8), (17.31, 11.35), 0.2, 1.45)]


def bar_pt(along, across):
    """Point `along` m from the S corner along the SE wall, `across` m into the bar."""
    return (S_C[0] + AX[0] * along - NW_N[0] * across, S_C[1] + AX[1] * along - NW_N[1] * across)


def _between(w, a, b):
    near = lambda p, q: abs(p[0] - q[0]) < 0.05 and abs(p[1] - q[1]) < 0.05
    e = w.p(w.L, 0, 0)
    return (near(w.a, a) and near(e, b)) or (near(w.a, b) and near(e, a))


def find(ws, a, b):
    """The wall running between points a and b (either direction)."""
    for w in ws:
        if _between(w, a, b):
            return w
    raise KeyError((a, b))


WALLS = ak.walls(mk.ring(BAR))
MAIN = find(WALLS, A_C, B_C)
WING_WALLS = ak.walls(mk.ring(WING))

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# ref1_jgcab: window-column centres of the SE face (u from the S corner) at the coping and at
# grade, read on refs/ref1_jgcab.jpg (614 x 768). Coplanar, so fitted from a guess.
_U = [2.355 + 3.05 * k for k in range(5)]
_REF1_PX = [(369.5, 566.5), (404, 567.5), (436.5, 567), (475.5, 566.5), (511.5, 565.5),
            (373, 745), (411.5, 745), (452, 746.5), (491.5, 748), (537.5, 750)]
_REF1_W = [(S_C[0] + AX[0] * u, S_C[1] + AX[1] * u, z) for z in (13.4, 0.0) for u in _U]


def _ent_cam(w, u, du, out=10.0):
    return ((w.p(u + du, out, 1.7), w.p(u, 0, 1.6), 24.0), (1024, 640))


_w1, _w2 = (find(WING_WALLS, *WING_DOORS[i][:2]) for i in (0, 1))
CAMERAS = {
    "ref1_jgcab": (mk.fit_camera(_REF1_W, _REF1_PX, (614, 768), guess=((20, -66, 1.6), (-2, -35, 20), 33)), (614, 768)),
    "ent_ne": _ent_cam(MAIN, 2.3, 3.0),
    "ent_wing1": _ent_cam(_w1, 4.7, 2.5, 8.0),
    "ent_wing2": _ent_cam(_w2, 0.83, 0.3, 3.0),
}
# View-only Street View checks of the main entrance (pano positions in the model frame, SHOTS.md): renders/view_only/.
_sv = lambda x, y, h, vf: ak.sv_cam(x, y, 2.5, h, 0, vf, (1024, 462))
VIEWS = {"sv_main_B_close": _sv(34.0, -18.1, 330, 35), "sv_main_A_close": _sv(24.0, -19.2, 355, 40),
         "sv_main_C": _sv(50.5, -18.9, 300, 80),
         "sv_se_face_S": _sv(5.4, -27.2, 20, 80),
         "sv_SE": ak.sv_cam(41.0, -9.8, 1.5, 319, 12, 80, (1024, 462)),       # models/BR_CHC_MFH/refs/view_only/sv_SE.png
         "sv_east": ak.sv_cam(20.9, -36.6, 1.9, 289, 0, 80, (1024, 462)),     # models/CHD/refs/view_only/sv_east.png
         "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 280.0), (768, 768))}   # 90 m square, against the City aerial


# -------------------------------------------------------------------- BUILD ----
def bays(K, w, cols, rows, z0, top, ledges, tall=None):
    """Craigie Hall precast (CHC, CHD draw it the same): cream ribs every half bay, window fields at `cols` with a
    white-framed sash (one horizontal meeting rail) per `rows`, windowless aggregate fields with a ledge per storey
    between them. tall = (sill, head): one more dark window in every field [seen sv 2026]."""
    edges = [RIB / 2, w.L - RIB / 2]
    edges += [e for c in cols for e in (c - BAY / 4, c + BAY / 4) if 0.5 < e < w.L - 0.5]
    edges = sorted(edges)
    with K.tinted(CREAM):
        for e in edges:
            w.box(K, "lo", WHITE, e - RIB / 2, e + RIB / 2, z0, top, -REVEAL, RIB_D)
    for p, q in zip(edges, edges[1:]):
        a, b = p + RIB / 2, q - RIB / 2
        win = any(p < c < q for c in cols)
        ops = ([(*r, False) for r in rows] if win else []) + ([(*tall, True)] if tall else [])
        with K.tinted(AGG):
            for za, zb in zip([z0] + [o[1] for o in ops], [o[0] for o in ops] + [top]):
                w.quad(K, "lo", PANEL, a, b, za, zb)
            if not win:
                for z in ledges:
                    w.box(K, "md", PANEL, a, b, z, z + 0.12, 0, 0.09)
        for s, h, dark in ops:
            window(K, w, a, b, s, h, dark)


def window(K, w, a, b, s, h, dark=False):
    """Sash that fills the field a..b between two ribs (the ribs are its jambs)."""
    P, d, f, o = w.p, -REVEAL, 0.05 if dark else 0.08, 0.04 - REVEAL
    with K.tinted(DARK if dark else PANE):
        w.quad(K, "lo_only", GLASS, a, b, s, h)
        w.quad(K, "md", GLASS, a, b, s, h, o=d)
    with K.tinted(AGG):
        K.face("md", PANEL, [P(a, 0, h), P(b, 0, h), P(b, d, h), P(a, d, h)], (0, 0, -1))
    K.face("md", WHITE, [P(a, 0, s), P(b, 0, s), P(b, d, s), P(a, d, s)], (0, 0, 1))
    for u0, u1, za, zb in ((a, a + f, s, h), (b - f, b, s, h), (a + f, b - f, s, s + f), (a + f, b - f, h - f, h)):
        w.quad(K, "md", WHITE, u0, u1, za, zb, o=o)
    if not dark:
        m = (s + h) / 2
        w.box(K, "hi", WHITE, a + f, b - f, m - 0.04, m + 0.04, d, o + 0.02)
        w.box(K, "hi", WHITE, a, b, s - 0.07, s, 0, 0.05)


def plinth(K, w, z0, z1, out, wins=()):
    """Cream concrete foot, `out` m proud of the wall, with basement windows (u0, u1) under its lip [seen sv 2026]."""
    p = ak.Wall(w.p(0, out, 0)[:2], w.p(w.L, out, 0)[:2])
    with K.tinted(FOOT):
        ak.punched(K, p, z0, z1, WHITE, [(a, b, z1 - 0.75, z1 - 0.2) for a, b in wins], GLASS, depth=0.2)
        P = w.p
        K.face("lo", WHITE, [P(0, 0, z1), P(w.L, 0, z1), P(w.L, out, z1), P(0, out, z1)], (0, 0, 1))
        for u, s in ((0, -1), (w.L, 1)):
            K.face("lo", WHITE, [P(u, 0, z0), P(u, out, z0), P(u, out, z1), P(u, 0, z1)], (w.t[0] * s, w.t[1] * s, 0))


def stones(K, w, tint, u0, u1, z0, z1, n, size, seed):
    """n stones standing 3-7 cm out of a stone wall, each in its own shade; size = (min, max) width, (min, max) height."""
    rnd = random.Random(seed)
    (wa, wb), (ha, hb) = size
    for _ in range(n):
        a, b = rnd.uniform(wa, wb), rnd.uniform(ha, hb)
        u, z, s = rnd.uniform(u0, u1 - a), rnd.uniform(z0, z1 - b), rnd.uniform(0.78, 1.08)
        with K.tinted(tuple(min(1.0, c * s) for c in tint)):
            w.box(K, "hi", STONE, u, u + a, z, z + b, 0, rnd.uniform(0.03, 0.07))


def plain(K, w, z0, z1):
    """Same bays on a wall no photo shows [inferred from the SE face; plan F03 draws the same saw-tooth]."""
    n = int((w.L - 1.0) / BAY)
    cols = [w.L / 2 + (k - (n - 1) / 2) * BAY for k in range(n)]
    bays(K, w, cols, [r for r in ROWS if r[0] > z0 and r[1] < z1], z0, z1, [z for z in LEDGES if z0 + 0.5 < z < z1])


def holed(K, w, u0, u1, top, zt):
    """Wing wall z 0..zt with an empty hole u0..u1 x 0..top (entrance() fills it)."""
    w.quad(K, "lo", PANEL, 0, u0, BELOW, zt)
    w.quad(K, "lo", PANEL, u1, w.L, BELOW, zt)
    w.quad(K, "lo", PANEL, u0, u1, BELOW, 0)
    w.quad(K, "lo", PANEL, u0, u1, top, zt)


def screen_wall(K, w, top):
    """Main entrance wall: perforated screen over the doors in a thin pale frame, dark sign band with "Craigie Hall"
    [seen sv_main_B_close, May 2026]."""
    with K.tinted(SCREEN):
        w.quad(K, "lo", PANEL, 0, w.L, E_TOP, top)
    with K.tinted((0.8, 0.8, 0.8)):
        w.quad(K, "lo", MUL, 0, E0, 0, E_TOP)
        w.quad(K, "lo", MUL, E1, w.L, 0, E_TOP)
    with K.tinted(FOOT):
        w.quad(K, "lo", WHITE, 0, w.L, BELOW, 0)
    with K.tinted(PALE):
        for a, b, za, zb in ((0, 0.1, E_TOP, top), (w.L - 0.42, w.L, BELOW, top), (0.1, w.L - 0.42, top - 0.2, top),
                             (0.1, w.L - 0.42, E_TOP, E_TOP + 0.18)):
            w.box(K, "md", WHITE, a, b, za, zb, 0, 0.12)
    with K.tinted((0.25, 0.25, 0.25)):
        w.box(K, "md", MUL, 0.4, 3.6, E_TOP + 0.75, E_TOP + 1.25, 0, 0.14)
    letters(Pen(K, WHITE), "Craigie Hall", w.p(2.0, 0.18, E_TOP + 0.86), 0.28, right=w.t, max_w=2.8)


def bar(K):
    top = Z3 + PAR
    for a, b in zip(BAR, BAR[1:] + BAR[:1]):
        w = find(WALLS, a, b)
        if a == S_C:                                   # SE face
            cols = [COL0 + BAY * k for k in range(11)]
            bays(K, w, cols, ROWS, FOOT_TOP, top, LEDGES)
            plinth(K, w, FOOT_Z, FOOT_TOP, 0.4)
            with K.tinted(CREAM):
                w.box(K, "lo", WHITE, 0, w.L, top - 0.3, top - 0.01, 0, RIB_D + 0.04)
        elif w is MAIN:
            screen_wall(K, w, top)
        elif a == E_C:                                 # return wall beside the entrance: fieldstone rubble [seen]
            with K.tinted(RUBBLE):
                w.quad(K, "lo", STONE, 0, w.L, FOOT_Z, top)
            stones(K, w, RUBBLE, 0, w.L, 0, top - 0.1, 110, ((0.25, 0.65), (0.18, 0.42)), 1)
        elif a == B_C:                                 # blank NE side of the entrance block [seen sv Sep 2026]
            with K.tinted(PALE):
                w.quad(K, "lo", WHITE, 0, w.L, BELOW, top)
                with K.tinted((0.86, 0.86, 0.84)):     # board lines, one deeper joint at F02
                    w.quad(K, "md", WHITE, 0, w.L, Z1 - 0.03, Z1 + 0.03, o=0.02)
                with K.tinted((0.94, 0.94, 0.93)):
                    for k in range(1, 28):
                        if abs(k * 0.5 - Z1) > 0.2:
                            w.quad(K, "hi", WHITE, 0, w.L, k * 0.5, k * 0.5 + 0.03, o=0.015)
        elif w.L < 3.0 or a == W_C:                    # strip end, CHD party wall
            with K.tinted(AGG):
                w.quad(K, "lo", PANEL, 0, w.L, BELOW, Z2 + PAR if a in STRIP_NW[:3] else top)
        else:                                          # N end; NW wall under the F02 strip roof
            plain(K, w, BELOW, Z2 + PAR if a in STRIP_NW[:3] else top)
    # F03-only walls around the strip (from Z2) [plan F03]
    for a, b in ((NE_END[-1], P1), (P1, P2), (P2, NW_SW)):
        w = ak.walls([a, b])[0]
        if w.L > 3.4:
            plain(K, w, Z2, top)
        else:
            with K.tinted(AGG):
                w.quad(K, "lo", PANEL, 0, w.L, Z2, top)
    # NW strip parapet and gravel roof at the F02 level [plan F03, aerial 2026]
    with K.tinted(CREAM):
        for a, b in zip(STRIP_NW, STRIP_NW[1:]):
            w = ak.walls([a, b])[0]
            w.quad(K, "lo", WHITE, 0, w.L, Z2, Z2 + PAR, o=-0.3, facing=-1)
            w.box(K, "lo", WHITE, 0, w.L, Z2 + PAR, Z2 + PAR + 0.05, -0.35, RIB_D + 0.05)
    K.poly("lo", ROOF, mk.ring(STRIP), Z2)
    with K.tinted(CREAM):
        ak.parapet(K, mk.ring(F03), Z3, PAR, WHITE, WHITE, ROOF)
        w = ak.Wall(A_C, (13.95, 8.8))                 # curb between the bar's roof and the entrance block's [aerial 2026]
        w.box(K, "md", WHITE, 0.32, 13.0, Z3, Z3 + PAR + 0.03, -0.15, 0.15, back=True)


def wing(K):
    """Windowless lecture-theatre wing, precast, parapet and gravel roof [plan F01; inferred]."""
    ring = mk.ring(WING)
    top = Z_WING + WING_PAR
    with K.tinted(GREYWALL):
        for w in ak.walls(ring):
            if any(_between(w, p, q) for p, q in WING_HIDDEN):
                continue
            door = next((x for x in WING_DOORS if _between(w, x[0], x[1])), None)
            if door:
                holed(K, w, door[2], door[3], 2.4, top)
            else:
                w.quad(K, "lo", PANEL, 0, w.L, BELOW, top)
        # the wall stub at the E end is thinner than two parapets: flat cap, and the parapet ring leaves it out
        i = WING.index((17.31, 11.35))
        K.poly("lo", PANEL, WING[i:i + 4], top)
        ak.parapet(K, mk.ring(WING[:i + 1] + WING[i + 3:]), Z_WING, WING_PAR, PANEL, PANEL, ROOF)
    # Two pale air handlers on steel frames at the NW and NE corners, hatches [aerial 2026; top 8.8 lidar; NE one seen
    # sv_wing_ne_D240]
    for cx, cy, L, deg in ((-19.0, 4.9, 7.0, 73), (3.3, 17.3, 7.0, -14)):
        r = ak.rotate([(-L / 2, -1.1), (L / 2 - 1.2, -1.1), (L / 2, 0.1), (L / 2, 1.2), (-L / 2, 1.2)], deg)
        r = [(cx + x, cy + y) for x, y in r]
        assert all(ak.inside(p, ring) for p in r)
        with K.tinted((0.9, 0.92, 0.9)):
            ak.prism(K, r, 6.9, 8.8, WHITE, WHITE, tag="md")
            K.poly("md", WHITE, r, 6.9, up=False)
        with K.tinted((0.6, 0.62, 0.64)):
            for x, y in r:
                ak.rod(K, "hi", MECH, (x, y, Z_WING), (x, y, 6.9), 0.07)
            for p, q in zip(r, r[1:] + r[:1]):
                ak.rod(K, "hi", MECH, (*p, 6.75), (*q, 6.75), 0.1)
                ak.rod(K, "hi", MECH, (*p, Z_WING + 0.2), (*q, 6.7), 0.04)
    for cx, cy in ((3.4, 15.8), (-16.9, 4.6)):
        ak.prism(K, mk.rect(cx, cy, 1.3, 0.9, 30), Z_WING, Z_WING + 0.5, WHITE, WHITE, tag="hi")


def entrances(K):
    # Main: 3 glazed door units, flat forecourt, no canopy/steps, 4-light transom, 0.3 m recess [seen sv May 2026]
    ak.entrance(K, MAIN, E0, E1, z=0.0, doors=3, leaf=0.98, head=2.4, top=E_TOP, recess=0.3, glass=GLASS,
                frame=MUL, wall=(WHITE, PALE), stone=(WHITE, FOOT), opener=(E0 - 0.3, 0.8))
    for a, b, u0, u1 in WING_DOORS:
        w = find(WING_WALLS, a, b)
        ak.entrance(K, w, u0, u1, z=0.0, doors=1, leaf=0.95, head=2.2, top=2.4, recess=0.05, glass=MECH,
                    frame=MECH, wall=(PANEL, GREYWALL), stone=(WHITE, FOOT))


def penthouse(K):
    """White plant boxes on the SW half of the roof, two louvres on the tall one, rail along the parapet [seen sv_east]."""
    for (a0, a1, c0, c1), top, tint, tag in ((PH_TALL, PH[1], BOX, "lo"), (PH_LOW, 18.1, BOX, "lo"),
                                             (PH_CREAM, 18.95, (0.92, 0.9, 0.8), "lo"), (PH_UNIT, 16.0, (0.72, 0.75, 0.76), "md")):
        ring = mk.ring([bar_pt(a0, c0), bar_pt(a1, c0), bar_pt(a1, c1), bar_pt(a0, c1)])
        with K.tinted(tint):
            ak.prism(K, ring, PH[0], top, WHITE, WHITE, tag=tag)
    a0, a1, c0, _ = PH_TALL
    w = ak.Wall(bar_pt(a0, c0), bar_pt(a1, c0))
    for z0, z1 in ((14.1, 15.7), (15.95, 17.5)):
        with K.tinted((0.62, 0.62, 0.58)):
            w.quad(K, "md", MECH, 7.2, 8.7, z0, z1, o=0.02)
        for k in range(8):
            z = z0 + 0.05 + 0.19 * k
            w.box(K, "hi", WHITE, 7.2, 8.7, z, z + 0.05, 0.02, 0.09)
    with K.tinted((0.8, 0.8, 0.76)):                   # panel joints
        for u in (3.3, 6.6):
            w.quad(K, "hi", WHITE, u, u + 0.04, PH[0], PH[1], o=0.015)
        w.box(K, "md", WHITE, -0.02, w.L + 0.02, PH[1] - 0.12, PH[1] + 0.02, 0, 0.05)
    ak.railing(K, [bar_pt(0.4, 0.35), bar_pt(35.0, 0.35)], Z3 + PAR, MECH, h=0.75, post=3.05)


def build():
    K = ak.Kit()
    K.tint[ROOF] = (1.0, 0.98, 0.94)                   # grey gravel [aerial 2026]
    for r in (BAR, F03, STRIP):
        assert mk.area(r) > 0, "rings must be CCW"
    bar(K)
    wing(K)
    entrances(K)
    penthouse(K)
    return K


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, 150, 28), (640, 480)), **CAMERAS}   # from the SE: the street face
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS, name="Craigie Hall Block C",
                  osm_crosscheck="way/4973053 (Craigie Hall, whole complex)",
                  footprint="UCalgary plan outlines CHC F01-F03 placed by data/layout.json",
                  notes="Block C only; SW wall 5 cm short of CHD. MFH owns the level-02 pedway.")


if __name__ == "__main__":
    main()
