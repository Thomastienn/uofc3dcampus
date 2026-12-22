"""MEB (Mechanical Engineering Building, ex Petro-Canada, 1978, renovated 2018) on archkit (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/MEB/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: MEB.blend, MEB.glb (hi), MEB_md.glb, MEB_lo.glb, meta.json, renders/.

Facts, sources and tags: refpack/REFS.md. z = 0 = L1 floor (E loading yard, 1109.33 m); L2 (z 4) is at grade at
the S main entrance and on the N of the west block.
Heights: LiDAR 2020 + 0.25 m. Bar L1-L5 (roof 20.4), stair towers 24.45, plant storeys over the west block to
28.35 with a roof sloping down to 24 on the N, lab wing 6.55.
Facade rhythm: measured from uc_hero with a camera fitted to 47 points of the OSM ring (rms 2.7 px).
Entrances (no OSM node): S main [seen uc_hero], N and the two E loading doors [inferred].
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                         # committable reference photos in refs/ (KartaView 28332540)

PRE, GLASS, TRIM, ROOF_M = "cf_precast_cream", "cf_glass_dark", "cf_trim_dark", "cf_roof_grey"
CONC, MECH, WHITE, RIBS = "cf_concrete_grey", "cf_rooftop_mech", "cf_trim_white", "cf_ribbed_dark"
LO_MERGE = {TRIM: ROOF_M, CONC: PRE, MECH: ROOF_M, WHITE: PRE, RIBS: ROOF_M}
RED = (0.97, 0.03, 0.0)         # canopy, sunlit (222, 21, 2) [seen uc_hero]
LGREY, DGREY = (0.80, 0.82, 0.82), (0.36, 0.38, 0.42)      # entrance cladding panels [seen uc_hero]
BROWN = (0.86, 0.76, 0.78)       # fluted panels, on RIBS [seen uc_hero (82, 79, 86)]
LO_DARK = (0.40, 0.38, 0.39)     # the dark bands and panels on ROOF_M in lo

STOREY, N_BAR = 4.0, 5
HEAD, SILL, BAND1, BAND0 = 2.05, 0.70, 0.28, -0.07         # above each floor [seen uc_hero, camera fit]
Z_BAR, TOP = 20.35, 20.45        # bar roof, top of its coping [lidar]
Z_TW = 24.45                     # W and E stair towers [lidar]
Z_UP, Z_UPN = 28.35, 24.0        # plant storeys on the west block: flat roof, N eave of the slope [lidar]
Z_ST = 29.3                      # middle stair tower [lidar]
Z_WING, TOPW = 6.2, 6.55         # lab wing [lidar 6.3]
GRADE = 3.55                     # ground around the L2 entrances [lidar]

CAMERAS = {
    "ref1_kv_ne": (((72.4, 56.8, 1.5), (70.1, 27.5, 7.6), 27.1), (768, 432)),     # KartaView 28332540, fitted (4 px)
    "ent_S": (((-28.0, -17.0, 5.7), (-20.5, -3.7, 5.9), 24.0), (1024, 640)),
    "ent_N": (((-14.0, 28.0, 5.7), (-14.0, 13.9, 5.5), 20.0), (1024, 640)),
    "ent_Eload": (((60.0, 5.0, 1.7), (45.6, 12.0, 2.0), 24.0), (1024, 640)),
    "aer_NE": (((75.0, 60.0, 60.0), (3.0, -2.0, 9.0), 40.0), (1024, 640)),
}
VIEWS = {   # view-only: UCalgary hero (S face, from the SW), City aerial Sep 2026 (straight down)
    "vo_hero": (((-40.0, -22.12, 4.58), (-19.42, -1.0, 10.12), 28.56), (1000, 400)),
    "vo_top": (((6.0, 5.0, 700.0), (6.0, 5.01, 0.0), 280.0), (900, 720)),
}

# Bar L1-L5: OSM way/23647433 without its micro-steps; E end (v 25-29) from F03, over the wing [plan]. CCW.
BAR = [(27.02, -2.33), (9.67, -2.39), (9.66, 5.06), (-2.91, 5.04), (-2.93, 7.48), (-5.95, 7.48), (-5.86, 13.8),
       (-24.1, 13.91), (-24.27, 9.82), (-30.2, 9.73), (-30.26, 6.38), (-27.41, 6.36), (-27.35, 3.92), (-24.52, 3.8),
       (-24.52, -3.77), (-9.39, -3.6), (-9.45, -6.5), (-6.61, -6.49), (-6.53, -11.12), (8.56, -11.12), (8.6, -13.94),
       (11.4, -13.96), (11.41, -18.54), (27.41, -18.63), (27.43, -15.79), (32.75, -15.67), (32.75, -12.5),
       (31.0, -12.5), (31.0, -6.5), (27.03, -6.5)]
# What each wall is: "long" ribbon face, "ret" short return with the ribbon wrapped round its outer corner, "bay"
# small corner bay, "edge" return with only the corner panel [seen ref1], None blank stair tower.
KIND = ["long", "ret", "long", None, None, "ret", "long", "ret", None, None, None, "bay", "bay", "ret", "long",
        "bay", "bay", "ret", "long", "bay", "bay", "ret", "long", "ret", None, None, None, None, None, "edge"]
W_RET, W_MAIN, W_N = 13, 14, 6   # entrance zone (W return, S face), N entrance face
TOWERS = [([(-24.27, 9.82), (-30.2, 9.73), (-30.26, 6.38), (-27.41, 6.36), (-24.3, 6.36)], Z_TW),       # W [lidar + F06]
          ([(-2.91, 5.04), (-2.93, 7.48), (-5.95, 7.48), (-8.2, 7.48), (-8.2, 4.6), (-2.91, 4.6)], Z_ST),  # middle [F07]
          ([(27.43, -15.79), (32.75, -15.67), (32.75, -12.5), (31.0, -12.5), (31.0, -6.5), (27.03, -6.5)], Z_TW)]  # E [F06]
WING = [(28.0, -15.6), (32.76, -15.6), (32.76, -18.52), (45.53, -18.51), (45.6, 39.4), (29.22, 39.29),
        (29.25, -3.03), (26.5, -3.03)]                     # OSM; the edges at the bar run inside it


def convex(a, b):
    return a.t[0] * b.t[1] - a.t[1] * b.t[0] > 0


def offset(ring, ds):
    """Ring vertices with edge i moved out by ds[i]: mitred bands, 0 where a band stops against a wall."""
    ws, out = ak.walls(ring), []
    for i, w in enumerate(ws):
        v, d0, d1 = ws[i - 1], ds[i - 1], ds[i]
        c = v.n[0] * w.n[1] - v.n[1] * w.n[0]
        if abs(c) < 0.05:                                  # near-collinear
            out.append((w.a[0] + w.n[0] * d1, w.a[1] + w.n[1] * d1))
        else:
            out.append((w.a[0] + (d0 * w.n[1] - d1 * v.n[1]) / c, w.a[1] + (d1 * v.n[0] - d0 * w.n[0]) / c))
    return out


def band(K, tag, mat, ring, ds, z0, z1, caps=True):
    """Mitred band round the edges with ds > 0; caps: top and underside too."""
    out = offset(ring, ds)
    for i, d in enumerate(ds):
        if d <= 0:
            continue
        j = (i + 1) % len(ring)
        a, b, p, q = out[i], out[j], ring[i], ring[j]
        f = ak.walls(ring)[i].n
        K.face(tag, mat, [(*a, z0), (*b, z0), (*b, z1), (*a, z1)], (*f, 0))
        if caps:
            K.face(tag, mat, [(*p, z1), (*q, z1), (*b, z1), (*a, z1)], (0, 0, 1))
            K.face(tag, mat, [(*p, z0), (*q, z0), (*b, z0), (*a, z0)], (0, 0, -1))


def dark_band(K, ring, ds, z0, z1, caps=True):
    band(K, "md", TRIM, ring, ds, z0, z1, caps)
    with K.tinted(LO_DARK):
        band(K, "lo_only", ROOF_M, ring, ds, z0, z1, False)


def coping(K, ring, ds, zt, h, zr):
    """Dark coping h deep, top at zt, and the roof at zr inside it."""
    dark_band(K, ring, ds, zt - h, zt)
    inner = ak.offset_ring(ring, -0.3)
    for i, d in enumerate(ds):
        if d > 0:
            j = (i + 1) % len(ring)
            n = ak.walls(ring)[i].n
            K.face("md", TRIM, [(*ring[i], zt), (*ring[j], zt), (*inner[j], zt), (*inner[i], zt)], (0, 0, 1))
            K.face("md", TRIM, [(*inner[i], zr), (*inner[j], zr), (*inner[j], zt), (*inner[i], zt)], (-n[0], -n[1], 0))
    K.poly("lo", ROOF_M, ring, zr)


def joints(K, w, z0, z1, mat=PRE, pitch=3.75):
    """Vertical panel joints of a spandrel [seen uc_hero: one per 3.75 m]."""
    n = round(w.L / pitch)
    with K.tinted((0.62, 0.60, 0.58)):
        for i in range(1, n):
            w.quad(K, "hi", mat, i * w.L / n - 0.015, i * w.L / n + 0.015, z0, z1, 0.015)


def segments(kind, L, sc, ec):
    """Ribbon of one wall: [(u0, u1, glass?)]; sc/ec: the wall starts/ends at an outer corner, where the ribbon
    turns with a fluted panel on both sides [seen uc_hero]."""
    if kind == "edge":
        return [(L - 0.5, L, False)]
    if kind == "bay":
        return [(0, 0.45, False), (0.45, L - 0.25, True)] if sc else [(0.25, L - 0.6, True), (L - 0.6, L, False)]
    if kind == "ret":
        g = min(2.15, L - 0.8)
        s = [(0, 0.5, False), (0.5, 0.5 + g, True)] if sc else []
        return s + ([(L - 0.5 - g, L - 0.5, True), (L - 0.5, L, False)] if ec else [])
    a, b = 1.3 if sc else 0.75, L - (1.3 if ec else 0.75)
    m = (a + b) / 2
    return ([(0, a, False)] if sc else []) + [(a, m - 0.75, True), (m - 0.75, m + 0.75, False), (m + 0.75, b, True)] \
        + ([(b, L, False)] if ec else [])


def pane_bars(K, w, u0, u1, z0, z1, pitch=0.74):
    """Mullions of one glass run: the front in md, the sides in hi."""
    n = max(1, round((u1 - u0) / pitch))
    for i in range(n + 1):
        u = min(max(u0 + i * (u1 - u0) / n, u0 + 0.03), u1 - 0.03)
        w.quad(K, "md", TRIM, u - 0.03, u + 0.03, z0, z1, -0.05)
        for e, s in ((u - 0.03, -1), (u + 0.03, 1)):
            K.face("hi", TRIM, [w.p(e, -0.12, z0), w.p(e, -0.05, z0), w.p(e, -0.05, z1), w.p(e, -0.12, z1)],
                   (w.t[0] * s, w.t[1] * s, 0))


def ribbon(K, w, segs, z0, z1, mat, gaps=()):
    """One ribbon row z0..z1: glass 0.12 m back, fluted panels 0.03 m back, wall `mat` beside them.
    gaps: (u0, u1) cut out of the row (an entrance)."""
    cut = []
    for a, b, g in segs:                                   # split runs at an entrance
        for ga, gb in gaps:
            if a < gb and b > ga:
                cut += [(p, q, g) for p, q in ((a, ga - 0.3), (gb + 0.3, b)) if q - p > 0.4]
                break
        else:
            cut.append((a, b, g))
    u = 0.0
    edges = [(a, b) for a, b, _ in cut] + list(gaps)
    for a, b in sorted(edges) + [(w.L, w.L)]:
        if a - u > 0.01:
            w.quad(K, "lo", mat, u, a, z0, z1)
        u = max(u, b)
    P, t = w.p, (*w.t, 0)
    ends = {round(a, 3) for a, _, _ in cut} & {round(b, 3) for _, b, _ in cut}
    for a, b, glass in cut:
        d = -0.12 if glass else -0.03
        a1, b1 = a + (0.03 if a == 0 else 0), b - (0.03 if b == w.L else 0)
        if glass:
            w.quad(K, "md", GLASS, a, b, z0, z1, d)
            w.quad(K, "lo_only", GLASS, a, b, z0, z1)
            pane_bars(K, w, a, b, z0, z1)
        else:
            with K.tinted(BROWN):
                w.quad(K, "md", RIBS, a1, b1, z0, z1, d)
                for e, s in ((a, -1), (b, 1)):             # panel edge against the deeper glass
                    if round(e, 3) in ends:
                        K.face("md", RIBS, [P(e, d, z0), P(e, -0.12, z0), P(e, -0.12, z1), P(e, d, z1)], (t[0] * s, t[1] * s, 0))
            with K.tinted((0.5, 0.48, 0.52)):
                w.quad(K, "lo_only", ROOF_M, a, b, z0, z1)
        for z, s in ((z0, 1), (z1, -1)):                   # sill and head
            K.face("md", mat, [P(a, 0, z), P(b, 0, z), P(b, d, z), P(a, d, z)], (0, 0, s))
        for e, s in ((a, 1), (b, -1)):                     # jambs at the free ends
            if round(e, 3) not in ends and 0 < e < w.L:
                K.face("md", mat, [P(e, 0, z0), P(e, d, z0), P(e, d, z1), P(e, 0, z1)], (t[0] * s, t[1] * s, 0))


def facade(K, w, kind, sc, ec, k0=2, z=0.0, hole=None, white=False):
    """Precast wall from z to the roof with ribbons on L<k0>-L5 [seen uc_hero; other faces inferred]. L1 is blank
    [seen uc_hero, E of the entrance]. hole: (u0, u1) of an L2 door; white: metal panels up to the L3 ribbon."""
    segs = segments(kind, w.L, sc, ec)
    if white and kind == "ret":                            # W return: slit window at the inner corner [seen uc_hero]
        segs = [(0.3, 1.65, True)] + segs
    for k in range(k0, N_BAR + 1):
        f = (k - 1) * STOREY
        z0, z1 = f + (BAND1 if kind == "bay" else SILL), f + HEAD
        gaps = [hole] if hole and k == 2 else []
        mat = WHITE if white and k == k0 else PRE
        if gaps:
            w.quad(K, "lo", mat, 0, w.L, z, f)
            w.quad(K, "lo", mat, 0, hole[0], f, z0)
            w.quad(K, "lo", mat, hole[1], w.L, f, z0)
        else:
            w.quad(K, "lo", mat, 0, w.L, z, z0)
            if k > k0:
                joints(K, w, z, f + BAND0)
            elif white:
                joints(K, w, z, z0, WHITE, 1.9)
        ribbon(K, w, segs, z0, z1, mat, gaps)
        z = z1
    w.quad(K, "lo", PRE, 0, w.L, z, TOP)
    joints(K, w, z, TOP - 0.5)


ZC = 7.45                        # canopy top = foot of the white panels [seen uc_hero]
ZS = 6.72                        # canopy soffit


def cladding(K, w, u0, u1, ops):
    """Light grey panels z 4..ZC under the canopy with windows ops."""
    with K.tinted(LGREY):
        ak.punched(K, w, STOREY, ZC, WHITE, ops, GLASS, depth=0.12, mullion=1.1, frame=TRIM, u0=u0, u1=u1)


def main_entrance(K, ret, w):
    """L2 at the SW corner: red wedge canopy that turns the corner, white soffit, grey cladding, door near the
    corner, red leg at its E end [seen uc_hero (2018); canopy plan F02 + aerial Sep 2026]. u = x + 24.52."""
    d0, d1, wz = 1.45, 3.75, (4.55, 6.1)
    for q in (ret, w):
        q.quad(K, "lo", PRE, 0, q.L, 0, STOREY)
    cladding(K, ret, 0, ret.L, [(0.3, 1.65, *wz), (5.05, 6.95, *wz)])
    cladding(K, w, 0, d0, [])
    cladding(K, w, d1, 12.1, [(3.9, 7.05, *wz), (8.72, 12.0, *wz)])
    with K.tinted(LGREY):
        w.quad(K, "lo", WHITE, d0, d1, 6.1, ZC)
    w.quad(K, "lo", WHITE, 12.1, w.L, STOREY, ZC)                                # white strip E of the leg
    with K.tinted(DGREY):
        w.box(K, "md", WHITE, 7.1, 8.67, STOREY, ZS - 0.01, 0, 0.05)
        ret.box(K, "md", WHITE, 6.97, ret.L + 0.04, STOREY, ZS - 0.01, 0, 0.04)
    ak.entrance(K, w, d0, d1, z=STOREY, doors=2, leaf=0.95, head=6.0, top=6.1, recess=0.6, glass=GLASS, frame=TRIM,
                wall=(WHITE, LGREY), stone=CONC, opener=(5.6, 2.6))
    # canopy
    A, B, C = (-25.2, 3.82), (-26.5, -6.2), w.p(13.12, 0.68, 0)[:2]
    ring = [A, B, C, w.p(13.12, 0, 0)[:2], w.a, ret.a]
    with K.tinted(RED):
        for p, q in ((A, B), (B, C), (C, ring[3])):
            ak.Wall(p, q).quad(K, "lo", WHITE, 0, ak.Wall(p, q).L, ZS, ZC)
        w.box(K, "lo", WHITE, 12.12, 13.12, STOREY - 0.1, ZS, 0, 0.68)
    K.poly("lo", ROOF_M, ring, ZC - 0.02)
    K.poly("lo", WHITE, ring, ZS, up=False)
    # paved forecourt, level with the door, curved edge to the lawn [aerial Sep 2026], smaller than the real one: the app
    # digs the ground down to the L1 floor round the building, so it stands there as a block
    ak.prism(K, [(-24.52, -3.77), (-24.52, 3.8), (-27.6, 3.8), (-27.6, -6.9), (-24.0, -7.3), (-20.7, -7.5), (-17.6, -7.0),
                 (-15.4, -5.6), (-14.6, -3.66)], 0, STOREY - 0.02, CONC, CONC)


def north_entrance(K, w, h0, h1):
    """L2 door on the parking side [inferred: no photo, no OSM node]."""
    w.box(K, "lo", CONC, 0.0, 11.0, 0.0, GRADE, 0.0, 4.0)     # parking level; the app's ground lies at L1 here
    ak.entrance(K, w, h0, h1, z=STOREY, doors=2, leaf=0.95, head=5.95, top=STOREY + HEAD, recess=0.4, glass=GLASS,
                frame=TRIM, wall=PRE, stone=CONC, canopy=dict(out=1.8, z=6.6, thick=0.2, fascia=0.3, mat=TRIM, soffit=TRIM),
                steps=dict(ground=GRADE, n=3, run=0.33, landing=1.5, u=(h0 - 0.4, h1 + 0.4)))


def plant_storeys(K):
    """L6-L7 over the west block: precast box, flat roof on the S 9 m, dark roof sloping N [lidar, F06, F07, aerial]."""
    sw, se, ne, nw = (-24.52, -3.77), (-5.9, -3.56), (-5.88, 13.8), (-24.1, 13.91)
    er, wr = (-5.89, 5.3), (-24.46, 5.3)                    # ridge ends
    ak.Wall(sw, se).quad(K, "lo", PRE, 0, ak.Wall(sw, se).L, TOP, Z_UP)
    ak.Wall(ne, nw).quad(K, "lo", PRE, 0, ak.Wall(ne, nw).L, TOP, Z_UPN)
    for s, r, n, f in ((se, er, ne, (1, 0, 0)), (sw, wr, nw, (-1, 0, 0))):
        K.face("lo", PRE, [(*s, Z_BAR), (*r, Z_BAR), (*r, Z_UP), (*s, Z_UP)], f)
        K.face("lo", PRE, [(*r, Z_BAR), (*n, Z_BAR), (*n, Z_UPN), (*r, Z_UP)], f)
    flat = [sw, se, er, wr]
    coping(K, flat, [0.1, 0.1, 0, 0.1], Z_UP, 0.45, Z_UP - 0.1)
    lerp = lambda p, q, t: tuple(a + (b - a) * t for a, b in zip(p, q))
    E0, E1, W0, W1 = (*er, Z_UP), (*ne, Z_UPN), (*wr, Z_UP), (*nw, Z_UPN)
    e, w_ = 0.35 / 18.4, 1 - 0.4 / 9.6                      # light verge at the sides and the eave
    i0, i1, j0, j1 = lerp(E0, W0, e), lerp(E1, W1, e), lerp(E0, W0, 1 - e), lerp(E1, W1, 1 - e)
    i2, j2 = lerp(i0, i1, w_), lerp(j0, j1, w_)
    with K.tinted((0.36, 0.37, 0.40)):
        K.face("lo", ROOF_M, [i0, i2, j2, j0], (0, 0, 1))
    for q in ([E0, E1, i1, i0], [j0, j1, W1, W0], [i2, i1, j1, j2]):
        K.face("lo", ROOF_M, q, (0, 0, 1))


def box(K, tag, x0, x1, y0, y1, z0, z1, side, top=None):
    ak.prism(K, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z0, z1, side, top or side, tag)


def roof_plant(K):
    """Positions from the aerial of Sep 2026 (lean corrected), heights LiDAR 2020."""
    for x0, x1, y0, y1 in ((-5.9, 9.2, -3.3, -0.8), (12.3, 27.1, -10.5, -8.0)):   # duct corridors, dark sides [seen ref1]
        for tag, m, tint in (("md", TRIM, (1, 1, 1)), ("lo_only", ROOF_M, LO_DARK)):
            with K.tinted(tint):
                for w in ak.walls([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]):
                    w.quad(K, tag, m, 0, w.L, Z_BAR, 22.6)
        K.poly("lo", ROOF_M, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], 22.6)
    for x, y in ((1.7, -5.4), (17.7, -13.3)):               # fan units with two round stacks each
        box(K, "md", x, x + 3.4, y, y + 2.1, Z_BAR, 22.0, MECH)
        for cx in (x + 0.75, x + 2.45):
            ak.loft_stack(K, "md", MECH, [(ak.circle((cx, y + 3.4), r, 10), z) for r, z in
                                          ((0.5, 22.6), (0.5, 24.8), (0.8, 25.1), (0.62, 26.2))])
    for x in (-0.9, 4.3):                                    # chillers
        box(K, "md", x, x + 2.8, 0.9, 2.7, Z_BAR + 0.2, 22.3, MECH)
    box(K, "md", 31.35, 33.6, -10.3, -4.0, Z_WING, 8.7, MECH)       # air handler on the wing, beside the E tower


def lab_wing(K):
    """Single tall storey, grey coping 0.7 m deep [seen ref1]; loading doors on the E, windows on the S [inferred]."""
    for i, w in enumerate(ak.walls(WING)):
        if i in (0, 6, 7):                                    # inside the bar
            continue
        if i == 2:
            ak.punched(K, w, 0, TOPW, PRE, ak.grid(ak.spaced(w.L, 2.6, 4.2, 0.8), [(2.6, 4.0)]), GLASS,
                       depth=0.12, mullion=0.87, frame=TRIM)
        elif i == 3:
            doors = [(u, u + 4.0, 0.0, 4.5, TRIM) for u in (14.0, 30.0)]
            ak.punched(K, w, 0, TOPW, PRE, doors, GLASS, depth=0.3)
        else:
            w.quad(K, "lo", PRE, 0, w.L, 0, TOPW)
    ds = [0, 0.06, 0.06, 0.06, 0.06, 0.06, 0, 0]
    with K.tinted((0.62, 0.60, 0.57)):
        band(K, "lo", ROOF_M, WING, ds, TOPW - 0.7, TOPW, caps=False)
        inner = ak.offset_ring(WING, -0.3)
        out = offset(WING, ds)
        for i, d in enumerate(ds):
            if d:
                j = i + 1
                K.face("lo", ROOF_M, [(*out[i], TOPW), (*out[j], TOPW), (*inner[j], TOPW), (*inner[i], TOPW)], (0, 0, 1))
    for i, w in enumerate(ak.walls(inner)):
        if ds[i]:
            w.quad(K, "md", PRE, 0, w.L, Z_WING, TOPW, facing=-1)
    K.poly("lo", ROOF_M, WING, Z_WING)


def build():
    K = ak.Kit()
    ws = ak.walls(BAR)
    for i, (w, kind) in enumerate(zip(ws, KIND)):
        sc, ec = convex(ws[i - 1], w), convex(w, ws[(i + 1) % len(ws)])
        if i in (W_RET, W_MAIN):
            facade(K, w, kind, sc, ec, k0=3, z=ZC, white=True)
        elif i == W_N:
            facade(K, w, kind, sc, ec, hole=(4.0, 7.0))
            north_entrance(K, w, 4.0, 7.0)
        elif kind:
            facade(K, w, kind, sc, ec)
        elif i == 27:                                         # E stair: a small window per storey [seen ref1, aerial]
            ak.punched(K, w, 0, Z_BAR, PRE, [(0.35, 1.45, z + 0.1, z + HEAD) for z in (8, 12, 16)], GLASS, depth=0.15, frame=TRIM)
        else:
            w.quad(K, "lo", PRE, 0, w.L, 0, Z_BAR)
    main_entrance(K, ws[W_RET], ws[W_MAIN])
    for k in range(2, N_BAR + 1):                             # dark band under every ribbon, round every corner
        skip = {2: (W_RET, W_MAIN, W_N), 3: (W_RET, W_MAIN)}.get(k, ())
        f = (k - 1) * STOREY
        on = [bool(kd) and i not in skip for i, kd in enumerate(KIND)]
        dark_band(K, BAR, [0.07 * o for o in on], f + BAND0, f + BAND1)
        for z in (0.0, 0.13, 0.26):                           # its three ridges
            band(K, "hi", TRIM, BAR, [0.10 * o for o in on], f + BAND0 + z + 0.02, f + BAND0 + z + 0.07)
    coping(K, BAR, [0.1 if kd else 0 for kd in KIND], TOP, 0.5, Z_BAR)
    plant_storeys(K)
    for ring, zt in TOWERS:
        for w in ak.walls(ring):
            w.quad(K, "lo", PRE, 0, w.L, Z_BAR, zt)
        coping(K, ring, [0.06] * len(ring), zt, 0.3, zt - 0.1)
    for i, w in enumerate(ws):                                # floor-height panel joints of the blank towers [seen uc_hero, ref1]
        if KIND[i] is None and i != 27:
            with K.tinted((0.62, 0.60, 0.58)):
                for k in range(1, 6):
                    for z in (k * STOREY + BAND0, k * STOREY + BAND1):
                        w.quad(K, "hi", PRE, 0, w.L, z - 0.015, z + 0.015, 0.015)
    roof_plant(K)
    lab_wing(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  osm="way/23647433", name="Mechanical Engineering Building", storeys=N_BAR,
                  notes="OSM ring, E end from F03. Heights LiDAR 2020: bar L1-L5 20.45 m, stair towers 24.45 m, plant "
                        "storeys L6-L7 over the west block 28.35 m with a roof sloping N, lab wing 6.55 m. Ribbon "
                        "facade measured from the UCalgary photo of the 2018 renovation; roof from the City aerial of "
                        "Sep 2026. L1 is blank and exposed on the E. S entrance [seen]; N entrance, ribbons on faces "
                        "without a photo, loading doors, wing S windows [inferred].")


if __name__ == "__main__":
    main()
