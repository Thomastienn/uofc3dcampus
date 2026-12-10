"""ICT exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/ICT/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: ICT.blend, ICT.glb (hi), ICT_md.glb, ICT_lo.glb, meta.json, renders/.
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
REFS = 5                         # committable reference photos in refs/
CAMERAS = {
    # hand-placed, checked against a 3-point fit (4.7 px rms): W face + S end from the SW lawn
    "ref_d155": (((-56.0, -40.0, 1.6), (-18.0, -12.0, 21.0), 28.0), (768, 512)),
    # hand-placed from the horizon and the SE corner: E face over the E wedge, from a window to the E
    "ref_badger": (((108.0, -6.0, 13.3), (50.2, -21.6, 15.4), 56.0), (768, 576)),
}
# Entrance review cameras, eye level (E annex ones are below the render ground plane: rendered from the .blend)
CAMERAS |= {
    "ent_W": (((-32.0, -14.0, 1.7), (-20.9, -9.6, 1.6), 24.0), (1024, 640)),
    "ent_N": (((14.5, 33.0, 1.7), (12.8, 22.0, 1.4), 24.0), (1024, 640)),
    "ent_Es": (((61.0, -24.0, 0.2), (57.4, -13.0, -0.4), 24.0), (1024, 640)),
    "ent_En": (((62.0, 1.0, 0.2), (57.4, -6.85, -0.4), 24.0), (1024, 640)),
}
# Street View (UC Geospatial, Jun 2026) pano at the SE path, view-only; z = LiDAR ground + 2.5 m;
# opened with the pano API fov=90 (horizontal), so vertical fov 64 on the 1280 x 800 screenshot;
# user photosphere: its north is ~23 deg off, headings re-solved from the SE corner
VIEWS = {
    "vo_sv_se": ak.sv_cam(25.3, -38.5, 1.4, 353, 20, 64, (1280, 800)),
    "vo_sv_se2": ak.sv_cam(25.3, -38.5, 1.4, 313, 20, 64, (1280, 800)),
    # main (W) entrance and N entrance, Street View Jul 2026: model heading = url heading - ~21 (photosphere offset)
    "vo_sv_W": ak.sv_cam(-44.9, -7.4, 1.0, 69, 0, 60, (1280, 577)),
    "vo_sv_N": ak.sv_cam(18.5, 33.05, 1.0, 207, 0, 60, (1280, 577)),
    "vo_top": (((-8.4, 0.0, 700.0), (-8.4, 0.01, 0.0), 175.0), (768, 480)),   # vs refs/view_only/esri_z19.jpg
}
LO_MERGE = {"cf_glass_green": "cf_glass_skylight", "cf_mullion_silver": "cf_metal_silver",
            "cf_trim_dark": "cf_metal_silver", "cf_rooftop_mech": "cf_metal_silver",
            "cf_brick_buff": "cf_roof_gravel"}

# -------------------------------------------------------------------- BUILD ----
# z = 0: F01 floor = LiDAR datum + 1.5 m (ground on the N, S and W sides; the E side falls to -1.5).
G = 4.6                          # F01 storey [inferred]
ST = 4.5                         # F02-F07 [lidar: 7 storeys to the 31.6 m roof]
N = 7                            # F01-F07 [plan; seen badger: 6 rows above the E wedge]
ROOF = G + (N - 1) * ST          # 31.6 [lidar 33.1 above datum]
TOP = ROOF + 0.7                 # parapet
PH = 37.5                        # P1 penthouse spine and stair cores [lidar 38.9-39.0]
WING, WING_TOP = 11.4, 12.0      # W wing roof [lidar 12.9] and parapet
WEDGE, WEDGE_TOP = 7.0, 7.6      # E lecture wedge [lidar 8.5]
BASE = -1.6                      # E side ground [lidar E +0.0 above datum]
FLOORS = [G + i * ST for i in range(N - 1)]   # F02-F07 floor levels

SILVER, GLASS, BAYG, MULL = "cf_metal_silver", "cf_glass_skylight", "cf_glass_green", "cf_mullion_silver"
SPAN = (0.78, 0.82, 0.92)        # blue-grey spandrel panels: silver, tinted [seen d155, sv 2026]
ROOFM, BLOCK, MECH, DARK = "cf_roof_gravel", "cf_brick_buff", "cf_rooftop_mech", "cf_trim_dark"

TOWER = [(14.9, -23.3), (15.1, 22.0), (10.5, 22.0), (10.5, 28.0), (5.7, 28.0), (5.7, 33.1),
         (0.6, 33.1), (0.6, 30.5), (-8.0, 30.5), (-8.0, 28.0), (-12.7, 28.0), (-12.7, 24.5),
         (-17.2, 24.5), (-17.2, 22.1), (-22.1, 22.1), (-22.1, -14.3), (-21.7, -14.3),
         (-21.7, -23.0), (-18.6, -23.0), (-18.6, -25.8), (-14.2, -25.8), (-14.2, -29.6),
         (-12.8, -29.6), (-12.8, -34.4), (-7.5, -34.4), (-7.5, -31.8), (1.0, -31.8),
         (1.0, -29.3), (5.8, -29.3), (5.8, -25.8), (10.2, -25.8), (10.2, -23.3)]
WWING = [(-22.1, 5.9), (-22.1, 22.1), (-25.8, 22.1), (-25.8, 34.4), (-26.8, 34.4), (-26.8, 37.6),
         (-54.2, 37.6), (-54.2, 34.4), (-55.3, 34.4), (-55.3, 22.1), (-67.0, 22.1), (-67.0, 18.6),
         (-58.4, 16.3), (-58.7, 15.0)]
EWEDGE = [(14.9, -22.3), (21.7, -22.2), (21.7, -25.9), (28.4, -25.9), (28.4, -27.6), (38.6, -27.6),
          (38.6, -26.0), (45.3, -25.9), (45.3, -22.3), (48.9, -22.4), (48.9, -18.9), (50.9, -16.6),
          (51.3, -12.6), (54.05, -12.6), (54.05, -7.4), (52.7, -7.4), (36.2, -3.4), (17.9, 1.2),
          (15.0, 1.9)]
ETIP = [(54.1, -13.0), (62.9, -13.0), (62.9, -6.85), (54.1, -6.85)]    # lower E annex [lidar ~5.0]
STAIRS = [(-12.8, -7.5, -34.4, -29.6), (0.6, 5.7, 28.0, 33.1)]          # x0, x1, y0, y1 [plan]
# W tip bridges to ENA over a N-S passage (OSM 1174102422 tunnel=building_passage, 1174102423): open
# x0..x1, soffit = ENA F01 link floor (+2.7, graph rise) minus slab [plan 125Z/225Z tip corridor; inferred]
BRIDGE = (-63.8, -58.4, 2.35)    # x0 = ENA E face, x1 = wing S-face jog; ground -0.2 [dtm]


def in_stair(x, y):
    return any(x0 - 0.1 <= x <= x1 + 0.1 and y0 - 0.1 <= y <= y1 + 0.1 for x0, x1, y0, y1 in STAIRS)


def concave(ring, p):
    """Is the ring vertex nearest p a re-entrant (right-turn) corner?"""
    i = min(range(len(ring)), key=lambda k: (ring[k][0] - p[0]) ** 2 + (ring[k][1] - p[1]) ** 2)
    a, b, c = ring[i - 1], ring[i], ring[(i + 1) % len(ring)]
    return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < 0


def grid_face(K, w, u0, u1, z0, z1, louvres=False):
    """Long-face curtain wall: glass with blue spandrel bands at each slab (lo), silver mullion
    caps every 1.5 m and transoms (md), sunshade louvres (hi, E face) [seen d155, sv 2026]."""
    spd = [(z0, z0 + 0.75)] + [(f - 0.35, f + 0.75) for f in FLOORS if z0 < f < z1] + [(z1 - 0.35, z1)]
    zs = sorted({z for s in spd for z in s})
    for za, zb in zip(zs, zs[1:]):
        if any(a <= za and b >= zb for a, b in spd):
            with K.tinted(SPAN):
                w.quad(K, "lo", SILVER, u0, u1, za, zb)
        else:
            w.quad(K, "lo", GLASS, u0, u1, za, zb)
    k = max(1, round((u1 - u0) / 1.5))
    for i in range(k + 1):
        uc = min(max(u0 + i * (u1 - u0) / k, u0 + 0.06), u1 - 0.06)
        w.box(K, "md", MULL, uc - 0.06, uc + 0.06, z0, z1, 0, 0.14)
    for za, zb in zip(zs, zs[1:]):          # opaque silver panel every 3rd module [seen d155, badger, sv 2026]
        if not any(a <= za and b >= zb for a, b in spd):
            for i in range(2, k, 3):
                ua, ub = u0 + i * (u1 - u0) / k, u0 + (i + 1) * (u1 - u0) / k
                w.box(K, "md", SILVER, ua + 0.04, ub - 0.04, za, zb, 0, 0.03)
    for z in sorted({z for s in spd for z in s}):
        w.box(K, "md", MULL, u0, u1, z - 0.04, z + 0.04, 0, 0.1)
    for f in [z0] + [f for f in FLOORS if z0 < f < z1]:     # white light-shelf band [seen d155]
        w.box(K, "md", MULL, u0, u1, f + 2.8, f + 3.05, 0, 0.1)
    if louvres:
        for f in [z0] + [f for f in FLOORS if z0 < f < z1]:
            w.box(K, "hi", MULL, u0, u1, f + 3.2, f + 3.28, 0.15, 0.85)


def colonnade(K, w, u0, u1, back, cols, door=None):
    """F01 set back `back` m behind the facade line: glass wall, soffit, end returns, columns.
    door: (m0, m1) = glazing-mullion indices bounding an entrance bay pair (hole left for ak.entrance)."""
    k = max(1, round((u1 - u0) / 1.6))
    mu = lambda i: u0 + i * (u1 - u0) / k
    spans = [(u0, u1)] if not door else [(u0, mu(door[0]) + 0.04), (mu(door[1]) - 0.04, u1)]
    for a, b in spans:
        w.quad(K, "lo", GLASS, a, b, 0, G - 0.5, o=-back)
        w.box(K, "md", MULL, a, b, 2.6, 2.68, -back, -back + 0.08)
    w.quad(K, "lo", SILVER, u0, u1, G - 0.5, G, o=-back)
    K.face("lo", SILVER, [w.p(u0, 0, G), w.p(u1, 0, G), w.p(u1, -back, G), w.p(u0, -back, G)], (0, 0, -1))
    for u, s in ((u0, 1), (u1, -1)):
        K.face("lo", SILVER, [w.p(u, 0, 0), w.p(u, -back, 0), w.p(u, -back, G), w.p(u, 0, G)], (*(s * c for c in w.t), 0))
    for i in range(1, k):                                   # glazing mullions
        if door and door[0] < i < door[1]:
            continue
        uc = mu(i)
        w.box(K, "md", MULL, uc - 0.04, uc + 0.04, 0, G - 0.5, -back, -back + 0.1)
    for u in cols:                                          # columns [seen d155, sv 2026]
        w.box(K, "lo", SILVER, u - 0.25, u + 0.25, 0, G, -back + 0.3, -back + 0.8, back=True)
    if door:                                                # two double-door pairs in the glazing plane [seen sv_W_door 2026-07; OSM node -22.0, -8.0]
        wc = ak.Wall(w.p(0, -back, 0)[:2], w.p(w.L, -back, 0)[:2])
        a, b, pw = mu(door[0]) + 0.04, mu(door[1]) - 0.04, 2.1
        for ua, ub in ((a, a + pw), (b - pw, b)):           # pair: 2 leaves, glazed upper, solid lower panel, transom band [seen sv_W_zoom]
            ak.entrance(K, wc, ua, ub, z=0.0, doors=2, leaf=0.95, head=2.4, top=G - 0.5, recess=0.12,
                        glass=GLASS, frame=MULL, wall=SILVER)
            for lf in (ua + 0.1, ua + 1.05):
                wc.box(K, "hi", MULL, lf + 0.1, lf + 0.8, 0.27, 0.95, -0.075, -0.05)
        wc.quad(K, "lo", GLASS, a + pw, b - pw, 0, G - 0.5, o=-0.12)    # glazed panel between the pairs [seen sv_W_door]
        w.box(K, "md", MULL, a + pw, b - pw, 2.4, 2.5, -back, -back + 0.1)


def bay(K, w, inner_at_end):
    """Glass bay filling the re-entrant corner of a step of the N/S ends: triangular in plan, its
    long facet diagonal, F02 to the roof, dark band per floor [seen d138/d139/d155, sv 2026;
    plan shape inferred: the floor plans draw square steps]."""
    d = min(0.5 * w.L, 1.8)
    ui, uo = (w.L - 0.15, 0.3) if inner_at_end else (0.15, w.L - 0.3)    # off the adjacent wall plane
    tri = [w.p(uo, 0, 0)[:2], w.p(ui, d, 0)[:2], w.p(ui, 0, 0)[:2]]
    if not inner_at_end:
        tri = tri[::-1]                                                  # keep it CCW
    a, m, b = tri
    z0, z1 = G, ROOF + 0.4
    for f in ak.walls(tri)[:2]:
        f.quad(K, "lo", BAYG, 0, f.L, z0, z1)
        for z in FLOORS:
            f.box(K, "md", DARK, 0, f.L, z - 0.25, z + 0.1, 0, 0.05)
        f.box(K, "md", MULL, f.L / 2 - 0.03, f.L / 2 + 0.03, z0, z1, 0, 0.05)
    K.face("lo", SILVER, [(*a, z1), (*b, z1), (*m, z1)], (0, 0, 1))
    K.face("lo", SILVER, [(*a, z0), (*b, z0), (*m, z0)], (0, 0, -1))


def n_door(K, w):
    """N-end entrance [OSM node 12.9, 22.1: double door, wheelchair=yes, level 0]. Look [seen sv_N_door,
    sv_N_zoom 2026-07, commons d157]: bay ~4 m wide cut 3 m deep under the cantilevered tower (grey
    panel returns and soffit), two flat dark single leaves at the back, no glass, no steps, light
    fixture left. Leaf width, soffit height 4.6 and the fixture are [inferred]. d139 glazed door
    by a round column at the annex junction: unresolved."""
    u0, u1, D, H = 0.3, 4.3, 3.0, 4.6
    w.quad(K, "lo", SILVER, 0, u0, 0, TOP)
    w.quad(K, "lo", SILVER, u1, w.L, 0, TOP)
    w.quad(K, "lo", SILVER, u0, u1, H, TOP)
    for u, f in ((u0, w.t), (u1, tuple(-c for c in w.t))):               # returns
        K.face("lo", SILVER, [w.p(u, 0, 0), w.p(u, -D, 0), w.p(u, -D, H), w.p(u, 0, H)], (*f, 0))
    K.face("lo", SILVER, [w.p(u0, 0, H), w.p(u1, 0, H), w.p(u1, -D, H), w.p(u0, -D, H)], (0, 0, -1))
    K.face("lo", SILVER, [w.p(u0, 0, 0), w.p(u1, 0, 0), w.p(u1, -D, 0), w.p(u0, -D, 0)], (0, 0, 1))
    wb = ak.Wall(w.p(0, -D, 0)[:2], w.p(w.L, -D, 0)[:2])
    wb.quad(K, "lo", SILVER, u0, u1, 0, H)                               # back wall
    for at in (1.3, 3.3):
        ak.entrance(K, wb, at - 0.65, at + 0.65, z=0.0, doors=1, leaf=0.95, head=2.2, top=2.3, recess=0.1,
                    glass=DARK, frame=DARK, wall=SILVER, stone=SILVER)
    w.box(K, "md", DARK, u0 + 0.15, u0 + 0.45, 2.6, 2.8, -D, -D + 0.25)   # wall light [seen sv_N_zoom]


def tower(K):
    ring = mk.ring(TOWER)
    for w in ak.walls(ring):
        mx, my = w.p(w.L / 2, 0, 0)[:2]
        if in_stair(mx, my):                                           # glazed stair cores [seen d155]
            ak.curtain(K, w, 0, TOP, BAYG, MULL, mullion=1.3, transoms=FLOORS)
        elif abs(my - 22.0) < 0.1 and 10.5 < mx < 15.1:                # N end step with the entrance
            n_door(K, w)
        elif abs(w.n[0]) < 0.7 or w.L < 1:                             # silver end faces
            w.quad(K, "lo", SILVER, 0, w.L, 0, TOP)
        elif w.L < 8:                                                  # step returns
            w.quad(K, "lo", SILVER, 0, w.L, 0, TOP)
            bay(K, w, concave(ring, w.p(w.L, 0, 0)[:2]))
        elif w.n[0] < 0:                                               # W face
            grid_face(K, w, 0, w.L, G, ROOF)
            if w.L > 30:                                               # F01 colonnade y -14.3..5.9 [plan]
                c0 = w.L - 20.2
                colonnade(K, w, c0, w.L, 1.2, [c0 + 0.6 + i * (w.L - c0 - 1.2) / 3 for i in range(4)], door=(9, 12))
            else:
                grid_face(K, w, 0, w.L, 0, G)
            w.quad(K, "lo", SILVER, 0, w.L, ROOF, TOP)
            ak.band(K, w, ROOF, TOP - 0.15, 0.3, SILVER)
        else:                                                          # E face
            ak.punched(K, w, 0, TOP, SILVER, [(1.4, 2.6, f + 0.9, f + 3.3) for f in FLOORS], GLASS,
                       frame=MULL, u0=0, u1=4.0)                       # SE silver strip [seen badger]
            grid_face(K, w, 4.0, w.L, G, ROOF, louvres=True)
            colonnade(K, w, 25.2, w.L, 1.0, [25.8, 35.0, w.L - 0.6])   # F01 N of the wedge [plan]
            w.quad(K, "lo", SILVER, 4.0, w.L, ROOF, TOP)
            ak.band(K, w, ROOF, TOP - 0.15, 0.3, SILVER, 4.0, w.L)
    ak.parapet(K, ring, ROOF, TOP - ROOF, SILVER, MULL, ROOFM)


def roof(K):
    for i, poly in enumerate(O["floors"]["P1"]["polygons"]):          # SW shaft, spine [plan]
        r = mk.ring(poly["exterior"])
        top = PH if i else 36.3                                          # [lidar 38.9 / 37.8]
        for w in ak.walls(r):
            if in_stair(*w.p(w.L / 2, 0, 0)[:2]):
                ak.curtain(K, w, TOP, top, BAYG, MULL, mullion=1.3, transoms=[TOP + 2.6])
            else:
                w.quad(K, "lo", SILVER, 0, w.L, TOP, top)
        K.poly("lo", ROOFM, r, top)
        if i:
            for w in ak.walls(r):
                if w.L > 20:                                             # louvre band [inferred]
                    w.box(K, "hi", MECH, 2.0, w.L - 2.0, PH - 3.2, PH - 0.8, 0, 0.12)
    for c, s, top in (((-11.3, -27.5), (5.0, 4.4), 40.8), ((-4.0, 24.0), (4.0, 7.0), 42.0)):
        r = mk.rect(*c, *s)                                              # solar chimneys [lidar, seen d138]
        for w in ak.walls(r):
            w.quad(K, "lo", SILVER, 0, w.L, PH + 0.02, top - 3.0)
            w.quad(K, "lo", GLASS, 0, w.L, top - 3.0, top - 0.6)
            w.quad(K, "lo", SILVER, 0, w.L, top - 0.6, top)
            w.box(K, "md", MULL, 0, w.L, top - 1.84, top - 1.76, 0, 0.08)
        K.poly("lo", SILVER, r, top)
    for c, s in (((7.0, 0.0), (4.0, 6.0)), ((7.5, -14.0), (3.0, 3.0)), ((-15.0, 5.0), (5.0, 3.5)),
                 ((-15.0, 15.0), (3.0, 3.0))):                          # rooftop units [inferred]
        ak.prism(K, mk.rect(*c, *s), ROOF, ROOF + 1.8, MECH, MECH, tag="hi")


def wing(K):
    """W wing, 2 tall storeys: glazed S diagonal face [seen sv 2026], silver elsewhere [inferred]."""
    ring = mk.ring(WWING)
    for i, w in enumerate(ak.walls(ring)):
        if i == 0:                                                       # shared with the tower
            continue
        if w.L > 30 and w.n[1] < 0:
            ak.curtain(K, w, 0, WING - 0.6, GLASS, MULL, mullion=1.6, transoms=[2.6, G + 2.6])
            w.quad(K, "lo", SILVER, 0, w.L, WING - 0.6, WING_TOP)
            ak.band(K, w, G - 0.3, G + 0.4, 0.15, SILVER)
        elif abs(w.t[0]) > 0.5 and min(w.a[0], w.a[0] + w.t[0] * w.L) < BRIDGE[1]:   # N face, S diagonal
            u0, u1 = sorted((x - w.a[0]) / w.t[0] for x in BRIDGE[:2])
            w.quad(K, "lo", SILVER, 0, u0, 0, WING_TOP)
            w.quad(K, "lo", SILVER, u0, u1, BRIDGE[2], WING_TOP)
            w.quad(K, "lo", SILVER, u1, w.L, 0, WING_TOP)
        else:
            w.quad(K, "lo", SILVER, 0, w.L, 0, WING_TOP)
    x0, x1, soffit = BRIDGE
    ys = [18.6 + (x + 67.0) * (16.3 - 18.6) / 8.6 for x in (x0, x1)]   # S diagonal at the cut lines
    ak.Wall((x0, ys[0]), (x0, 22.1)).quad(K, "lo", SILVER, 0, 22.1 - ys[0], 0, soffit)
    ak.Wall((x1, 22.1), (x1, ys[1])).quad(K, "lo", SILVER, 0, 22.1 - ys[1], 0, soffit)
    K.poly("lo", SILVER, [(x0, ys[0]), (x1, ys[1]), (x1, 22.1), (x0, 22.1)], soffit, up=False)
    ak.parapet(K, ring, WING, WING_TOP - WING, SILVER, MULL, ROOFM)


def wedge(K):
    """E lecture wedge: tan split-face block, glazed N diagonal face [seen d139, badger, sv 2026]."""
    ring = mk.ring(EWEDGE)
    for i, w in enumerate(ak.walls(ring)):
        if i == len(ring) - 1:                                           # shared with the tower
            continue
        if w.n[1] > 0.5 and w.L > 10:
            ak.curtain(K, w, BASE, WEDGE - 0.6, GLASS, MULL, mullion=1.6, transoms=[2.0])
            w.quad(K, "lo", SILVER, 0, w.L, WEDGE - 0.6, WEDGE_TOP)
        else:
            w.quad(K, "lo", BLOCK, 0, w.L, BASE, WEDGE - 0.6)
            w.quad(K, "lo", SILVER, 0, w.L, WEDGE - 0.6, WEDGE_TOP)       # metal fascia [seen badger]
    ak.parapet(K, ring, WEDGE, WEDGE_TOP - WEDGE, SILVER, MULL, ROOFM)
    tip = mk.ring(ETIP)
    for w in ak.walls(tip):
        if w.n[0] > -0.7:                                                # W side is inside the wedge
            doors = {(0.0, -1.0): 3.3, (0.0, 1.0): 5.5}.get((round(w.n[0]), round(w.n[1])))  # S, N faces
            if doors is None:
                w.quad(K, "lo", BLOCK, 0, w.L, BASE, 3.5)
                continue
            u0, u1 = doors - 1.0, doors + 1.0                            # [OSM nodes 57.4, -13.0 / -6.9; look inferred, doors not visible in sv_SE 2026-06: unconfirmed; wall tan stone block [seen sv_SE_a]]
            w.quad(K, "lo", BLOCK, 0, u0, BASE, 3.5)
            w.quad(K, "lo", BLOCK, u1, w.L, BASE, 3.5)
            w.quad(K, "lo", BLOCK, u0, u1, 2.6, 3.5)
            ak.entrance(K, w, u0, u1, z=BASE + 0.05, doors=2, leaf=0.9, head=2.3, top=2.6, recess=0.3,
                        glass=GLASS, frame=MULL, wall=BLOCK, stone=SILVER)
    K.poly("lo", ROOFM, tip, 3.5)


def build():
    K = ak.Kit()
    K.tint[BLOCK] = (0.85, 0.83, 0.78)                       # grey-tan split-face block [seen sv 2026]
    K.tint[ROOFM] = (0.92, 0.9, 0.86)
    K.tint[GLASS] = (0.72, 0.72, 0.66)                       # pale grey-green vision glass, not teal [seen d155, badger]
    tower(K)
    roof(K)
    wing(K)
    wedge(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Information and Communications Technology", storeys=N)


if __name__ == "__main__":
    main()
