"""SA (Science A) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Matches the 2025-26 envelope restoration (Street View, June-July 2026; City aerial, September 2026):
smooth white precast piers with panel joints, recessed grey-green columns split by a pale post, white
windows with one opening sash, a cream soffit rising to a thin dark eave, an open entrance porch with
two door pairs under a glass mosaic, and the roof as it lies now (monitor, glass ranges, lean-to, duct).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/SA/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: SA.blend, SA.glb (hi), SA_md.glb, SA_lo.glb, meta.json, renders/.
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
REFS = 1                         # committable reference photos in refs/

# building frame: u from the S corner along the long axis (NE), v across (NW)
S, A = (-40.62, -41.27), math.radians(29.7)
D, N = (math.cos(A), math.sin(A)), (-math.sin(A), math.cos(A))


def uv(u, v):
    return (S[0] + D[0] * u + N[0] * v, S[1] + D[1] * u + N[1] * v)


def box(u0, u1, v0, v1):
    """CCW ring of a building-aligned rectangle."""
    return [uv(u0, v0), uv(u1, v0), uv(u1, v1), uv(u0, v1)]


# 20 bays along both long faces. Pitch and start: Street View sv_sw, sv_main, sv_main2 (Jul 2026) and the
# plan notches of both porches (u 13.6 and 81.8); the 3rd-storey block (u 74.4-89.1) spans exactly 3 bays.
PITCH = 4.9


def bay(i):
    return 3.2 + PITCH * i


# ref1 (614x768, pre-restoration but same massing): from an upper floor of Earth Sciences, NNW.
# Points: 3rd-storey block top corners, NW roof line and lower sills at bays 18, 14, 10, 7, roof ridges.
REF1_SIZE = (614, 768)
REF1_PTS = [((*uv(89.1, 44.0), 13.0), (98.2, 628.9)), ((*uv(74.4, 44.0), 13.0), (230.2, 628.9)),
            *(((*uv(bay(i), 45.4), z), (x, y)) for i, x, z, y in (
                (18, 76.7, 9.0, 663.2), (14, 246.8, 9.0, 663.2), (10, 431.0, 9.0, 663.2), (7, 577.1, 9.0, 663.2),
                (18, 76.7, 0.8, 745.5), (7, 577.1, 0.8, 745.5), (14, 246.8, 0.8, 745.5))),
            # ridges of the two glass ranges and the penthouse top: depth, so the fit keeps its height
            ((*uv(67.0, 23.5), 13.9), (327.0, 586.0)), ((*uv(48.5, 23.5), 13.9), (443.0, 587.0)),
            ((*uv(74.3, 39.65), 13.8), (243.0, 614.0)), ((*uv(35.4, 39.65), 13.8), (597.0, 617.0)),
            ((*uv(88.2, 29.6), 15.3), (157.0, 577.0)), ((*uv(83.2, 29.6), 15.3), (193.0, 577.0))]
CAMERAS = {"ref1_jgcab_ms": (mk.fit_camera([w for w, _ in REF1_PTS], [p for _, p in REF1_PTS], REF1_SIZE,
                                           guess=((-62.0, 114.0, 28.0), (-7.5, 30.1, 35.3), 56.0)), REF1_SIZE)}
# Street View (UC Geospatial panos, Jun-Jul 2026), 1280x800 screenshots; z = ground + 2.5 m
VIEWS = {"vo_sv_se": ak.sv_cam(10.5, -41.3, 2.5, 318, 8, 55, (1280, 800)),
         "vo_sv_ne": ak.sv_cam(10.5, -41.3, 2.5, 20, 8, 60, (1280, 800)),
         "vo_sv_ent": ak.sv_cam(-18.6, -53.2, 2.5, 340, 0, 80, (1280, 800)),   # sv_sw @51.0786257,-114.1283436,80y,340h
         "vo_sv_main": ak.sv_cam(-25.8, -50.0, 2.5, 331, 0, 80, (1280, 800)),   # @51.0786577,-114.1284471,80y,331h
         "vo_sv_main2": ak.sv_cam(-9.6, -40.9, 2.5, 325, 0, 60, (1280, 800)),   # @51.0787374,-114.1282154,60y,325h
         "vo_sv_main3": ak.sv_cam(-9.6, -40.9, 2.5, 292, 0, 45, (1280, 800)),   # same pano, 45y,292h
         "vo_nw": (((-75.0, 75.0, 45.0), (-8.0, 14.0, 4.0), 38.0), (1024, 640)),   # NW face and roof, no photo
         "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 210.0), (768, 768))}   # vs the 2026 aerial, 120 m
LO_MERGE = {"cf_mullion_silver": "cf_trim_white", "cf_trim_dark": "cf_roof_white",
            "cf_rooftop_mech": "cf_roof_white", "cf_glass_skylight": "cf_glass_dark"}

# -------------------------------------------------------------------- BUILD ----
# z = 0: storey 01 floor = SE grade at the main entrance (NRCan LiDAR datum + 3.6 m). The NW
# side (parking) lies ~3.6-4.0 m lower, so the basement storey is exposed there [lidar].
ZB = -4.1                        # NW grade = bottom of the walls; lidar NW ground -3.6..-3.97 (FB1 floor -4.0 in layout.json)
ZW = 8.5                         # top of the facade, where the soffit starts
Z_LIP = 8.7                      # outer edge of the rising soffit [seen sv_main2, Jul 2026]
Z_ROOF = 8.9                     # eave top / main roof [lidar 8.8-8.9]
EAVE = 0.9                       # eave overhang [seen sv Jun 2026]
COL, PORCH = 2.35, 3.7           # width of a window column and of the porch and mosaic [seen sv_sw, Jul 2026]
DEPTH = 0.15                     # column recess behind the white panels
ROWS = [(0.7, 3.0), (5.2, 7.4)]  # window sill/head per storey [seen sv_main2, Jul 2026]
B1_ROW = (-2.8, -0.7)            # basement windows, NW face only [inferred from lidar grade]
JOINTS = (2.7, 4.25, 5.7, 7.1)   # horizontal panel joints [seen sv_sw, sv_main2, Jul 2026]
Z_PORCH = 3.15                   # porch ceiling and canopy underside [seen sv_main, sv_main3]
WHITE, GLASS, FRAME = "cf_trim_white", "cf_glass_dark", "cf_mullion_silver"
MECH, ROOF, TRIM, SKY = "cf_rooftop_mech", "cf_roof_white", "cf_trim_dark", "cf_glass_skylight"
# tints of the white, from sunlit and shaded samples of sv_sw and sv_main2 (Jul 2026)
SPANDREL, TOP_PANEL, POST = (0.81, 0.835, 0.79), (0.74, 0.78, 0.76), (0.84, 0.86, 0.86)
SOFFIT, JOINT, PORCH_WALL, DOOR = (1.0, 0.97, 0.87), (0.7, 0.7, 0.68), (0.84, 0.81, 0.75), (0.76, 0.76, 0.73)
FASCIA = (0.4, 0.43, 0.5)        # on the tinted roof material, so lo keeps the dark line


def window(K, w, a, b, za, zb, sash):
    """Two units left and right of the post: white frame, bar at a third, one opening sash [seen sv_main2]."""
    c, g, f, t = (a + b) / 2, -DEPTH + 0.03, -DEPTH + 0.08, za + 0.36 * (zb - za)
    for k, (u0, u1) in enumerate(((a, c - 0.1), (c + 0.1, b))):
        w.quad(K, "md", GLASS, u0, u1, za, zb, g)
        w.quad(K, "lo_only", GLASS, u0, u1, za, zb, 0.05)
        for x0, x1, z0, z1 in ((u0, u0 + 0.07, za, zb), (u1 - 0.07, u1, za, zb), (u0 + 0.07, u1 - 0.07, za, za + 0.07),
                               (u0 + 0.07, u1 - 0.07, t - 0.035, t + 0.035), (u0 + 0.07, u1 - 0.07, zb - 0.07, zb)):
            w.quad(K, "md", WHITE, x0, x1, z0, z1, f)
        w.quad(K, "hi", WHITE, u0 + 0.07, u1 - 0.07, zb - 0.4, zb - 0.37, f)
        if k == sash:
            for x0, x1, z0, z1 in ((u0 + 0.05, u0 + 0.15, za + 0.05, t), (u1 - 0.15, u1 - 0.05, za + 0.05, t),
                                   (u0 + 0.15, u1 - 0.15, za + 0.05, za + 0.15), (u0 + 0.15, u1 - 0.15, t - 0.1, t)):
                w.quad(K, "hi", WHITE, x0, x1, z0, z1, f + 0.03)
    w.box(K, "hi", WHITE, a, b, za - 0.07, za, -DEPTH, 0.03)


def tall(K, w, a, b, z0, z1):
    """Stair window beside the main porch: 2 x 6 panes from sill to eave panel [seen sv_main2, sv_main3, Jul 2026]."""
    c, g = (a + b) / 2, -DEPTH + 0.03
    for u0, u1 in ((a, c - 0.1), (c + 0.1, b)):
        w.quad(K, "md", GLASS, u0, u1, z0, z1, g)
        w.quad(K, "lo_only", GLASS, u0, u1, z0, z1, 0.05)
        for x in (u0, u1 - 0.06):
            w.quad(K, "md", WHITE, x, x + 0.06, z0, z1, g + 0.05)
        for k in range(7):
            z = z0 + 0.03 + k * (z1 - z0 - 0.06) / 6
            w.quad(K, "md", WHITE, u0 + 0.06, u1 - 0.06, z - 0.03, z + 0.03, g + 0.05)


def pier(K, w, a, b, zb):
    """White precast pier with its panel joints: horizontals, and one vertical down the middle."""
    w.quad(K, "md", WHITE, a, b, ZB, ZW)
    if b - a < 1.0:
        return
    with K.tinted(JOINT):
        for z in JOINTS:
            w.quad(K, "hi", WHITE, a + 0.01, b - 0.01, z - 0.012, z + 0.012, 0.012)
        if b - a < 4.0:
            w.quad(K, "hi", WHITE, (a + b) / 2 - 0.012, (a + b) / 2 + 0.012, max(zb, ZB) + 0.02, ZW - 0.02, 0.014)


def facade(K, w, cols, rows, special=None):
    """White wall ZB..ZW with recessed columns [(u0, u1, z_bottom)]: grey panels, windows, a post from
    z_bottom to the eave. special: {column index: "tall" | "porch" (mosaic above) | "porch2" (window above)}."""
    special = special or {}
    w.quad(K, "lo_only", WHITE, 0, w.L, ZB, ZW)
    u, P, t, d = 0, w.p, (*w.t, 0), -DEPTH
    for i, (a, b, zb) in enumerate(cols):
        kind = special.get(i)
        c = (a + b) / 2
        if kind in ("porch", "porch2"):
            pa, pb = c - PORCH / 2, c + PORCH / 2
            pier(K, w, u, pa, 0.0)
            porch(K, w, pa, pb)
            u = pb
            if kind == "porch":
                w.quad(K, "md", WHITE, pa, pb, Z_PORCH, ZW)
                mosaic(K, w, pa, pb)
                continue
            zb = 4.3
            w.quad(K, "md", WHITE, pa, a, Z_PORCH, ZW)
            w.quad(K, "md", WHITE, b, pb, Z_PORCH, ZW)
            w.quad(K, "md", WHITE, a, b, Z_PORCH, zb)
        else:
            pier(K, w, u, a, zb)
            w.quad(K, "md", WHITE, a, b, ZB, zb)
            u = b
        K.face("md", WHITE, [P(a, 0, zb), P(a, d, zb), P(a, d, ZW), P(a, 0, ZW)], t)
        K.face("md", WHITE, [P(b, 0, zb), P(b, d, zb), P(b, d, ZW), P(b, 0, ZW)], tuple(-x for x in t))
        K.face("md", WHITE, [P(a, 0, zb), P(b, 0, zb), P(b, d, zb), P(a, d, zb)], (0, 0, 1))
        zt = ROWS[-1][1]
        for z0, z1, tint in ((zb, zt, SPANDREL), (zt, ZW, TOP_PANEL)):
            with K.tinted(tint):
                w.quad(K, "md", WHITE, a, b, z0, z1, d)
                w.quad(K, "lo_only", WHITE, a, b, z0, z1, 0.02)
        with K.tinted(POST):
            w.box(K, "md", WHITE, c - 0.1, c + 0.1, zb, ZW, d, d + 0.13)
        if kind == "tall":
            tall(K, w, a + 0.03, b - 0.03, 0.9, zt)
            continue
        for za, zz in rows:
            if za >= zb:
                window(K, w, a + 0.03, b - 0.03, za, zz, 1 - i % 2)
    pier(K, w, u, w.L, 0.0)


def porch(K, w, a, b):
    """Open porch: 2.4 m deep, plain beige walls, white slab out 1.5 m, two round lights. Two door pairs fill the
    back wall under dark transoms: sv_main3 (from the NE) shows the left pair, sv_main (from the SW) the right
    one [seen, Jun-Jul 2026]. Depth: plan notch and the angles of the side walls in both photos."""
    dp, P = 2.4, w.p
    back = ak.Wall(P(a, -dp, 0), P(b, -dp, 0))
    w.quad(K, "md", WHITE, a, b, ZB, 0.0)
    with K.tinted((0.42, 0.41, 0.39)):                     # lo: the porch reads as a dark opening
        w.quad(K, "lo_only", WHITE, a, b, 0.0, Z_PORCH, 0.03)
    with K.tinted(PORCH_WALL):
        for u, n in ((a, w.t), (b, (-w.t[0], -w.t[1]))):
            K.face("md", WHITE, [P(u, 0, 0), P(u, -dp, 0), P(u, -dp, Z_PORCH), P(u, 0, Z_PORCH)], (*n, 0))
        K.face("md", WHITE, [P(a, 0, 0), P(b, 0, 0), P(b, -dp, 0), P(a, -dp, 0)], (0, 0, 1))
        back.quad(K, "md", WHITE, 0, b - a, 3.05, Z_PORCH)
    with K.tinted(SOFFIT):
        K.face("md", WHITE, [P(a, 0, Z_PORCH), P(b, 0, Z_PORCH), P(b, -dp, Z_PORCH), P(a, -dp, Z_PORCH)], (0, 0, -1))
    w.box(K, "lo", WHITE, a - 0.05, b + 0.05, Z_PORCH, 3.5, 0.0, 1.5)
    ak.entrance(K, back, 0, b - a, doors=4, leaf=0.85, head=2.5, top=3.05, recess=0.06, glass=GLASS,
                frame=(WHITE, DOOR), wall=(WHITE, DOOR), stone=(WHITE, PORCH_WALL))
    m = (b - a) / 2
    with K.tinted(DOOR):                                     # solid parts of the leaves: two dark panes stay open
        for k in range(4):
            x = m + (k - 2) * 0.85 + (0.05 if k > 1 else -0.05)
            for z0, z1 in ((0.02, 0.45), (1.3, 1.5), (2.2, 2.48)):
                back.quad(K, "hi", WHITE, x + 0.03, x + 0.82, z0, z1, 0.035)
            for x0 in (x + 0.03, x + 0.66):
                back.quad(K, "hi", WHITE, x0, x0 + 0.16, 0.45, 2.2, 0.035)
    for u in (a + 1.0, b - 0.7):                             # ceiling lights
        ring = ak.circle(P(u, 0.45, 0)[:2], 0.2, 10)
        ak.prism(K, ring, Z_PORCH - 0.12, Z_PORCH - 0.001, TRIM, None, tag="hi")
        K.poly("hi", WHITE, ring, Z_PORCH - 0.12, up=False)


# glass mosaic over the porch, 11 columns, read from sv_main3, sv_main and sv_sw (Jun-Jul 2026)
TILES = {"Y": (1.0, 0.92, 0.12), "O": (0.99, 0.62, 0.1), "R": (0.9, 0.2, 0.17), "M": (0.86, 0.14, 0.37),
         "d": (0.42, 0.2, 0.22), "o": (0.86, 0.38, 0.15), "b": (0.72, 0.66, 0.5)}
MOSAIC = [(3.97, 4.76, "OMYROMYROMY"), (4.8, 5.59, "RORYMYRORYO"), (6.3, 6.86, "d.b.o.d.o.d"), (7.56, 8.3, "OMYORYMORYO")]


def mosaic(K, w, a, b):
    n, p = 11, (b - a - 0.05) / 11
    with K.tinted(POST):                                     # frame: backing sheet, so every tier has the bars
        w.quad(K, "lo", WHITE, a, b, 3.92, 8.35, 0.04)
        for i in range(n + 1):
            w.box(K, "hi", WHITE, a + i * p, a + i * p + 0.05, 3.92, 8.35, 0.04, 0.12)
    for i in range(n):
        u0, u1 = a + i * p + 0.05, a + (i + 1) * p
        for z0, z1 in ((5.63, 6.26), (6.9, 7.52)) if i % 2 == 0 else ((5.63, 7.52),):
            w.quad(K, "lo", GLASS, u0, u1, z0, z1, 0.07)
        for z0, z1, row in MOSAIC:
            if row[i] != ".":
                with K.tinted(TILES[row[i]]):
                    w.quad(K, "lo", WHITE, u0, u1, z0, z1, 0.07)


def even_bays(L):
    n = max(1, round(L / 4.75))
    return [((i + 0.5) * L / n - COL / 2, (i + 0.5) * L / n + COL / 2) for i in range(n)]


def glass_bars(K, a, b, c, d, n):
    """Pane grid on a roof slope a-b (low) to d-c (high): n bays along, one purlin [seen ref1, aerial Sep 2026]."""
    mix = lambda p, q, k: tuple(x + (y - x) * k + (0.05 if i == 2 else 0) for i, (x, y) in enumerate(zip(p, q)))
    for i in range(n + 1):
        ak.rod(K, "hi", WHITE, mix(a, b, i / n), mix(d, c, i / n), 0.03)
    ak.rod(K, "hi", WHITE, mix(a, d, 0.5), mix(b, c, 0.5), 0.03)


def greenhouse(K, u0, u1, v0, v1, eave, rise, shade=None):
    """Glass range: glazed walls with bars, gable glass roof along u with its pane grid. shade = u from where
    dark shade panels cover the roof."""
    for w in ak.walls(box(u0, u1, v0, v1)):
        ak.curtain(K, w, Z_ROOF, eave, SKY, FRAME, mullion=1.5, bar=(0.06, 0.08))
    for a, b, tint in ((u0, shade or u1, (1.0, 1.0, 1.0)), (shade, u1, (0.4, 0.42, 0.44))):
        if a is not None:
            with K.tinted(tint):
                ak.pitched(K, box(a, b, v0, v1), eave, rise, SKY, end=SKY)
    vm, n = (v0 + v1) / 2, round((u1 - u0) / 1.5)
    for va in (v0, v1):
        glass_bars(K, (*uv(u0, va), eave), (*uv(u1, va), eave), (*uv(u1, vm), eave + rise), (*uv(u0, vm), eave + rise), n)
    ridge = ak.Wall(uv(u0, vm), uv(u1, vm))
    ridge.box(K, "hi", FRAME, 0, ridge.L, eave + rise, eave + rise + 0.12, -0.08, 0.08, back=True)


def eye(w, u, out, du=0.0, z=1.7, tz=1.6):
    """Eye-level camera `out` m in front of wall w, looking at u."""
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


def shell():
    """Outer ring: the OSM corners. The nodes between them (entrances, stairs) lie within 0.25 m of these lines;
    the SE face steps out 0.5 m at u 74.4, where the 3rd-storey block starts."""
    r = mk.ring(O["osm_footprint"])
    at = lambda u, v: min(r, key=lambda p: math.dist(p, uv(u, v)))
    return [at(0, 0), at(74.4, -0.07), at(74.4, -0.6), at(100.3, -1.0), at(100.1, 45.3), at(-0.15, 45.2)]


def ent_cams():
    ws = ak.walls(shell())
    return {"ent_main": eye(ws[0], bay(2), 10.0, 2.5), "ent_SE2": eye(ws[2], bay(16) - 74.4, 9.0, 2.5)}


def roof(K):
    """Roof as in the City aerial of Sep 2026 (refs/view_only/aerial_2026.jpg), heights from the 2020 LiDAR."""
    # 3rd-storey block (F03 rooms 301-317) [plan, lidar 12.5]; its S end is a glass lean-to [aerial, lidar 12.2-10]
    blk = box(74.4, 89.1, 13.2, 44.0)
    for i, w in enumerate(ak.walls(blk)):
        if i in (0, 2):                                       # NW face blank [seen ref1]; SE face behind the lean-to
            w.quad(K, "lo", WHITE, 0, w.L, Z_ROOF, 12.9)
        else:                                                 # punched windows [inferred]
            win = ak.grid(ak.spaced(w.L, 1.6, 3.2, 1.0), [(9.9, 11.9)])
            ak.punched(K, w, Z_ROOF, 12.9, WHITE, win, GLASS, depth=0.15, mullion=0.8, frame=FRAME)
    with K.tinted((0.8, 0.81, 0.84)):
        ak.parapet(K, blk, 12.5, 0.4, WHITE, TRIM, ROOF, t=0.25)
    lo, hi = 10.0, 12.2
    a, b, c, d = (*uv(74.4, 8.7), lo), (*uv(89.1, 8.7), lo), (*uv(89.1, 13.18), hi), (*uv(74.4, 13.18), hi)
    K.face("lo", SKY, [a, b, c, d], (0, 0, 1))
    glass_bars(K, a, b, c, d, 10)
    ak.walls(box(74.4, 89.1, 8.7, 13.2))[0].quad(K, "lo", WHITE, 0, 14.7, Z_ROOF, lo)
    for u in (74.4, 89.1):
        K.face("lo", WHITE, [(*uv(u, 8.7), Z_ROOF), (*uv(u, 13.18), Z_ROOF), (*uv(u, 13.18), hi), (*uv(u, 8.7), lo)],
               (D[0] * (u - 80), D[1] * (u - 80), 0))
    # penthouse and the bright metal duct that turns along it and out over the NE roof [aerial, lidar 15-15.6]
    ak.prism(K, box(83.2, 88.2, 26.0, 29.6), 12.5, 15.3, MECH, ROOF)
    with K.tinted((0.77, 0.8, 0.8)):
        ak.prism(K, box(74.8, 77.2, 25.21, 30.5), 12.9, 15.1, WHITE, WHITE)
        ak.prism(K, box(74.8, 94.4, 22.8, 25.2), 13.2, 15.5, WHITE, WHITE)
        K.poly("md", WHITE, box(74.8, 94.4, 22.8, 25.2), 13.2, up=False)
    for u, v, a, b, z in ((79.0, 31.0, 2.6, 2.0, 14.0), (81.6, 31.8, 1.6, 1.6, 14.6), (80.3, 27.6, 2.4, 2.0, 14.0)):
        ak.prism(K, box(u - a / 2, u + a / 2, v - b / 2, v + b / 2), 12.5, z, MECH, MECH, tag="hi")   # fans, pipes
    # NE plant: ribbed pale metal roofs [aerial], louvre bands [inferred], deck beside them [aerial, lidar 11.3]
    ne = box(89.4, 95.0, 6.0, 22.7)
    for ring, z in ((ne, 13.8), (box(95.01, 97.4, 10.0, 15.5), 13.6)):
        ak.prism(K, ring, Z_ROOF, z, MECH, None)
        with K.tinted((0.8, 0.82, 0.8)):
            K.poly("lo", WHITE, ring, z)
    ak.prism(K, box(95.01, 98.6, 4.6, 9.99), Z_ROOF, 11.3, MECH, ROOF)
    ak.prism(K, box(95.01, 98.6, 15.51, 22.7), Z_ROOF, 11.3, MECH, ROOF)
    for c in (3.0, 7.0, 11.0):
        ak.band(K, ak.walls(ne)[1], 11.5, 13.2, 0.05, TRIM, c - 1.2, c + 1.2, tag="hi")

    # greenhouse ranges [seen ref1, aerial; lidar ridges 13.8 and 13.9], glass link between them [aerial, plan 03]
    greenhouse(K, 35.4, 74.3, 35.5, 43.8, 11.4, 2.4)
    greenhouse(K, 30.5, 67.0, 18.5, 28.5, 11.2, 2.7, shade=48.5)
    link = box(44.0, 45.6, 28.51, 35.49)
    ak.prism(K, link, Z_ROOF, 10.9, SKY, None)
    ak.pitched(K, [link[1], link[2], link[3], link[0]], 10.9, 0.5, SKY, end=SKY)
    ak.prism(K, box(67.05, 74.3, 18.5, 28.5), Z_ROOF, 12.0, WHITE, ROOF)   # opaque link
    # monitor across the SW wing: grey metal slope to the SW, dark steep side to the NE [aerial, lidar 11.35]
    v0, v1, z = 10.4, 33.7, 11.35
    p = [(*uv(u, v), h) for v in (v0, v1) for u, h in ((14.4, Z_ROOF), (17.6, z), (19.4, Z_ROOF))]
    with K.tinted((0.56, 0.59, 0.6)):
        K.face("lo", WHITE, [p[0], p[1], p[4], p[3]], (-D[0], -D[1], 0.5))
        K.face("lo", WHITE, p[:3], (-N[0], -N[1], 0))
        K.face("lo", WHITE, p[3:], (N[0], N[1], 0))
    K.face("lo", GLASS, [p[1], p[2], p[5], p[4]], (D[0], D[1], 0.5))
    # rooftop units, positions from the aerial
    for u, v, a, b, z0, h in ((4.6, 36.4, 3.6, 0.9, Z_ROOF, 0.9), (25, 36.6, 0.9, 1.6, Z_ROOF, 1.1),
                              (26.9, 33.4, 1.2, 0.7, Z_ROOF, 0.8), (5.5, 11, 1.8, 1.3, Z_ROOF, 1.1),
                              (21.8, 11, 0.9, 1.0, Z_ROOF, 1.0), (26.3, 11.3, 2.4, 1.0, Z_ROOF, 0.9),
                              (31.3, 11.3, 0.9, 1.0, Z_ROOF, 1.2), (39.9, 11.8, 2.4, 1.5, Z_ROOF, 1.3),
                              (44.2, 12.3, 0.9, 0.9, Z_ROOF, 1.3), (49.7, 11.3, 1.5, 1.5, Z_ROOF, 1.2),
                              (55.8, 6.5, 0.9, 0.9, Z_ROOF, 1.2), (69.2, 11.3, 2.8, 1.6, Z_ROOF, 1.7),
                              (80.9, 6.5, 2.0, 1.0, Z_ROOF, 0.6), (54.5, 31.3, 2.8, 2.0, Z_ROOF, 1.4),
                              (59.2, 31.3, 2.8, 2.0, Z_ROOF, 1.4), (77.3, 14.6, 1.4, 1.2, 12.5, 0.9),
                              (82.1, 14.6, 1.4, 1.2, 12.5, 0.9), (87.0, 14.6, 1.4, 1.2, 12.5, 0.9)):
        ak.prism(K, box(u - a / 2, u + a / 2, v - b / 2, v + b / 2), z0, z0 + h, MECH, MECH, tag="hi")


def build():
    K = ak.Kit()
    K.tint[ROOF] = (0.68, 0.665, 0.62)                      # sunlit gravel about 154,149,136 [aerial Sep 2026]
    K.tint[SKY] = (0.93, 0.87, 0.81)                        # neutral, as the ranges read from above [aerial Sep 2026]
    ring = shell()
    se, step, se2, ne, nw, sw = ak.walls(ring)
    h = COL / 2
    col = lambda c, zb=0.0: (c - h, c + h, zb)
    # main entrance: OSM node (-28.7, -34.5) entrance=yes door=double, bay 2; stair window in bay 3
    facade(K, se, [col(bay(i)) for i in range(15)], ROWS, {2: "porch", 3: "tall"})
    step.quad(K, "lo", WHITE, 0, step.L, ZB, ZW)
    # 2nd entrance: OSM node (30.6, -1.4) entrance=yes door=double, bay 16; the plan notch there equals the main
    # porch, its look is copied from it [inferred: trees and the arch hide it in sv_se2, sv_se2b]
    facade(K, se2, [col(bay(i) - 74.4) for i in range(15, 20)], ROWS, {1: "porch2"})
    facade(K, ne, [(a, b, 0.0) for a, b in even_bays(ne.L)], ROWS)                                       # [inferred]
    # NW face: same grid (ref1: bays 7-18, bay 19 blank); bays 0-6 [inferred]
    facade(K, nw, [col(nw.L - bay(i), ZB) for i in range(18, -1, -1)], [B1_ROW] + ROWS)
    # SW end: blank near the S corner, then wide bays [seen sv 2026, through trees; count approximate]
    facade(K, sw, sorted((sw.L - c - 1.8, sw.L - c + 1.8, 0.0) for c in (18.5, 25.5, 32.5, 39.5)), ROWS)
    # eave: cream soffit rising outwards, thin dark fascia, gravel roof
    eave = mk.offset_ring(ring, EAVE)
    with K.tinted(SOFFIT):
        ak.loft(K, "lo", WHITE, ring, ZW, eave, Z_LIP)
    with K.tinted(FASCIA):
        for w in ak.walls(eave):
            w.quad(K, "lo", ROOF, 0, w.L, Z_LIP, Z_ROOF)
    K.poly("lo", ROOF, eave, Z_ROOF)
    roof(K)
    return K


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, bearing=190, elev=28), (640, 480)), **CAMERAS, **ent_cams()}   # main SE face
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  name="Science A", storeys=3,
                  notes="2 storeys + basement exposed on the NW (parking) side, 3rd-storey NE block; "
                        "2025-26 envelope restoration per Street View Jun-Jul 2026; heights NRCan LiDAR")


if __name__ == "__main__":
    main()
