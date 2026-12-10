"""KNA (Kinesiology Block A) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/KNA/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
MK_CAMS=vo_sv_c,... also renders the view-only Street View check cameras (renders/view_only/).
Outputs in OUT: KNA.blend, KNA.glb (hi), KNA_md.glb, KNA_lo.glb, meta.json, renders/.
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
REFS = 1                         # committable reference photos in refs/

# Building grid: long axis u at bearing 150 deg (towards SE), short axis v at bearing 60 deg
# (towards the NE plaza), both along the OSM walls. Rings below are in (u, v); L() maps to the
# model frame (x east, y north, origin = OSM vertex centroid).
U, V = (0.5, -0.866), (0.866, 0.5)


def L(u, v):
    return (u * U[0] + v * V[0], u * U[1] + v * V[1])


def ring(pts):
    return [L(*p) for p in pts]


# ref1_aerial: 460x300 crop of the Commons original, camera set by hand (too coarse for 6 sure points).
CAMERAS = {"ref1_aerial": (((426.0, -1068.0, 860.0), (-25.0, 20.0, 8.0), 290.0), (768, 501))}


# View-only checks (Google Street View 2019-2026): .claude/model-audit/refs/kna_mth/, never committed.
# Position from the panorama URL, z = LiDAR ground + 2.5 m. The refs crop the top 120 px of the
# 1050 x 737 viewport: crop the 768 x 539 render 768x451+0+88 before comparing.
SV = (768, 539)
VIEWS = {"vo_sv_c": ak.sv_cam(-93.5, -22.6, 2.9, 50, 5, 60, SV), "vo_sv_d": ak.sv_cam(-92.9, 12.6, 2.7, 95, 5, 60, SV),
         "vo_sv_g": ak.sv_cam(30.3, -61.6, 2.3, 320, 5, 75, SV), "vo_sv_i": ak.sv_cam(50.0, 55.3, 3.0, 225, 5, 75, SV),
         "vo_sv_p2": ak.sv_cam(45.0, 52.0, 3.0, 244, 0, 50, SV), "vo_sv_wn": ak.sv_cam(-80.0, -40.0, 2.7, 40, 0, 60, SV),
         "vo_top": (((-5.0, 0.0, 700.0), (-5.0, 0.001, 0.0), 120.0), (768, 768))}
LO_MERGE = {"cf_brick_brown": "cf_precast_cream", "cf_roof_grey": "cf_precast_cream",
            "cf_mullion_silver": "cf_glass_clear", "cf_glass_skylight": "cf_glass_clear"}

# -------------------------------------------------------------------- BUILD ----
# One-storey base on the whole OSM footprint; a 2-storey wing over the pool and its N office bar;
# the pool hall above it, a monoslope roof between steep ribbed-metal sides; the Red and Gold gyms
# (1962, re-clad 2015) at the SE. See refpack/REFS.md for every mark below.
CREAM, BRICK, RIB = "cf_precast_cream", "cf_brick_brown", "cf_ribbed_silver"
GLASS, TRANS, FRAME, ROOF = "cf_glass_clear", "cf_glass_skylight", "cf_mullion_silver", "cf_roof_grey"
TAN = (0.86, 0.77, 0.62)          # tint: tan precast fascia over the W face [seen c, d]
GREY = (0.78, 0.78, 0.76)         # tint: grey concrete piers / plinth [seen d, g]
POOL_RIB = (0.66, 0.6, 0.54)      # tint: brown-grey ribbed metal of the pool hall [seen c, d; sat]
GYM_RIB = (0.55, 0.6, 0.56)       # tint: grey-green vertical ribbed metal of the gyms [seen f, g]
BRONZE = (0.55, 0.42, 0.3)        # tint: brown/tan door frame of the W door [seen sv_Wnear 2026]
WHITE = (0.92, 0.92, 0.9)         # tint: white/light door frames of the plaza vault [seen sv_plaza2 2026]
DARK = (0.42, 0.42, 0.42)         # tint: dark ribbed canopies and gym coping [seen d, i]

# Heights: NRCan HRDEM 1 m DSM (2020) minus datum 1109.08 m (floor 01) [lidar].
Z_BASE, Z_WING, Z_ANNEX, Z_GYM = 4.9, 8.3, 7.0, 10.8
Z_POOL, U_POOL, U_LOW = 18.6, -50.3, -0.5     # pool roof: 18.6 m at u = -50.3 falling to Z_WING at u = -0.5

# Rings (u, v), traced on the LiDAR height map inside the OSM footprint [lidar, osm].
WING = [(-68.5, -56.9), (-55.6, -56.9), (-55.4, -58.6), (16.7, -58.6), (16.8, -16.5), (-25.0, -16.5),
        (-25.0, -0.5), (-52.0, -0.5), (-52.0, 23.0), (-68.2, 23.0), (-68.2, 6.4)]
ANNEX = [(-51.8, -0.8), (-25.2, -0.8), (-25.2, 17.0), (-51.8, 17.0)]   # 7.0 m roof N of the wing
# pool hall: top edge of the sides (sloped roof) and their foot on the wing roof; the sides lean in
# and run out at the SE end where the roof comes down to the wing roof [lidar; seen c, d]
TOP = [(U_POOL, -53.3), (U_LOW, -53.3), (U_LOW, -19.6), (U_POOL, -19.6)]
FOOT = [(-55.5, -56.3), (U_LOW, -53.3), (U_LOW, -19.6), (-55.5, -16.5)]
# wing roof: the wing minus the pool foot, as two simple polygons
WING_ROOF = [[(-68.5, -56.9), (-55.5, -56.9), (-55.5, 23.0), (-68.2, 23.0), (-68.2, 6.4)],
             [FOOT[0], (-55.5, -56.9), (-55.4, -58.6), (16.7, -58.6), (16.8, -16.5), (-25.0, -16.5),
              (-25.0, -0.5), (-52.0, -0.5), (-52.0, 23.0), (-55.5, 23.0), FOOT[3], FOOT[2], FOOT[1]]]
# Courtyard way/1320026143, gyms building:part ways 749349006 (Red) / 749349007 (Gold), base roof =
# OSM footprint minus the courtyard in two simple polygons (model frame, x, y) [osm]
COURT = [(-6.4, 61.3), (14.8, 73.3), (18.8, 66.3), (-2.4, 54.2)]
RED = [(21.5, -37.2), (10.0, -43.7), (7.3, -38.5), (8.7, -37.7), (-8.0, -9.0), (28.7, 11.8), (47.8, -21.2), (22.0, -36.0)]
GOLD = [(28.7, 11.8), (51.2, 24.5), (65.5, -0.4), (67.8, 0.8), (72.7, -8.1), (47.8, -21.2)]
ROOF0 = [(19.4, 89.7), (26.7, 76.8), (27.0, 75.7), (16.8, 69.8), (14.8, 73.3), (-6.4, 61.3), (-4.3, 57.7), (-76.8, 15.8), (-78.5, 18.7), (-77.1, 19.7), (-83.5, 30.9), (-28.5, 62.2), (-35.4, 74.7), (-3.2, 93.0), (3.9, 80.9)]
ROOF1 = [(30.3, 64.6), (26.8, 60.5), (23.5, 63.4), (22.7, 62.5), (34.3, 41.9), (33.3, 41.4), (44.1, 22.2), (50.6, 26.1), (65.7, -0.0), (67.9, 1.2), (73.1, -8.2), (58.5, -16.5), (58.1, -15.8), (48.2, -21.4), (22.3, -36.2), (22.4, -37.0), (9.9, -44.1), (6.9, -38.4), (8.2, -37.6), (-8.2, -9.2), (-13.2, -11.8), (-6.8, -23.2), (-40.2, -42.4), (-31.2, -58.3), (-32.6, -61.2), (-76.8, 15.8), (-4.3, 57.7), (-3.2, 55.6), (-2.4, 54.2), (18.8, 66.3), (16.8, 69.8), (27.0, 75.7)]
# glazed corner boxes of the gyms: (u0, u1, v0, v1) [seen g: Red S corner; seen h (2014): Gold E corner]
BOXES = [(36.5, 43.6, -13.6, 0.5), (32.9, 43.6, 46.0, 59.5)]
# the plaza entrance: three glass barrel vaults [sat; seen i: arched glass front, white frame]
VAULT_U, VAULT_V, VAULT_R, VAULT_WALL = (-38.85, -30.95, -23.05), (43.5, 51.0), 3.75, 3.5
SCREEN_U, SCREEN_Z = (-19.3, 3.5), 6.4   # dark screen on the plaza wall [seen i; lidar]
SLOTS_V = (8.0, 22.0, 36.0)       # narrow dark window slots in the gym SE face [seen e, f; spacing inferred]
# W-face door look: pair, brown/tan frame, dark canopy, flush walk [seen sv_Wnear 2026]; face hidden by hoarding 2026.
# Public entrances (OSM nodes within 1 m of the footprint, wall start -> hole u0, u1, doors, opener). The
# nodes sit on wall vertices, so the door positions along the walls are [inferred]; the look (glazed
# pair, transom, dark ribbed canopy over it) follows the storefront [seen a, b, c, d].
#   node 12 (-60.0, -13.3) entrance=yes wheelchair=limited, W face; node 2 (-34.2, -58.1) entrance=yes
#   wheelchair=yes, SW end; node (-77.2, 16.6) entrance=yes wheelchair=yes, W alcove [osm].
DOORS = {(-59.5, -14.2): (0.3, 2.7, None), (-34.2, -58.1): (0.45, 3.15, 3.3), (-78.5, 18.7): (0.2, 2.3, 2.4)}
# Plaza entrance [osm node (32.2, 45.6) entrance=yes, seen i]: glazed pair in the front of the SE vault.
VAULT_DOOR = (2.55, 4.95, 5.3)


def no_hut(pts):
    """The glazed tunnel stair hut off the SW finger is drawn by models/STR_OUTDOOR_W."""
    return [p for p in pts if not (-28.5 < p[0] < -22 and -65 < p[1] < -57)]


def eye(w, u, out, du=0.0, z=1.7, tz=1.6):
    """Eye-level camera `out` m in front of wall w, looking at u."""
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


_W = {(round(w.a[0], 1), round(w.a[1], 1)): w for w in ak.walls(mk.ring(no_hut(O["osm_footprint"])))}
_FR = ak.Wall(L(VAULT_U[2] + VAULT_R, VAULT_V[1]), L(VAULT_U[2] - VAULT_R, VAULT_V[1]))   # vault front, faces NE
CAMERAS |= {"ent_W1": eye(_W[(-59.5, -14.2)], 1.5, 10.0, 2.0), "ent_SW": eye(_W[(-34.2, -58.1)], 1.8, 10.0, 2.0),
            "ent_W3": eye(_W[(-78.5, 18.7)], 1.2, 10.0, 2.0), "ent_plaza": eye(_FR, 3.75, 12.0, 3.0)}


def uv_of(p):
    return (p[0] * U[0] + p[1] * U[1], p[0] * V[0] + p[1] * V[1])


def side(w):
    """Facing of a wall in the grid: 'sw', 'ne', 'nw' or 'se'."""
    nu, nv = w.n[0] * U[0] + w.n[1] * U[1], w.n[0] * V[0] + w.n[1] * V[1]
    if abs(nv) >= abs(nu):
        return "ne" if nv > 0 else "sw"
    return "se" if nu > 0 else "nw"


def in_box(w):
    u, v = uv_of(w.p(w.L / 2, 0, 0))
    return any(u0 <= u <= u1 and v0 <= v <= v1 for u0, u1, v0, v1 in BOXES)


def glass_box(K, w, z0, z1):
    """Gym corner box: clear glazing at street level, translucent panels above [seen g, h]."""
    zc = max(z0, min(3.6, z1))
    if zc > z0:
        ak.curtain(K, w, z0, zc, GLASS, FRAME, mullion=1.5)
    if z1 > zc:
        ak.curtain(K, w, zc, z1, TRANS, FRAME, mullion=1.5, transoms=[z for z in (5.4, 7.2, 9.0) if zc < z < z1])


def gym_face(K, w, z0, z1):
    """Gym SE face: grey-green vertical ribs over a light concrete plinth, narrow dark slots [seen e, f, g]."""
    if z0 < 1.8:
        with K.tinted(GREY):
            w.quad(K, "lo", CREAM, 0, w.L, z0, 1.8)
    with K.tinted(GYM_RIB):
        w.quad(K, "lo", RIB, 0, w.L, max(z0, 1.8), z1)
    for sv in SLOTS_V:
        a, b = uv_of(w.p(0, 0, 0))[1], uv_of(w.p(w.L, 0, 0))[1]
        if min(a, b) + 1 < sv < max(a, b) - 1:
            uc = (sv - a) / (b - a) * w.L
            with K.tinted(DARK):
                w.quad(K, "md", GLASS, uc - 0.6, uc + 0.6, max(z0, 2.0), min(z1, 9.0), o=0.03)


def screen(K, w):
    """Dark glazed screen on the plaza wall between the vaults and the gym, its roof sloping back
    2 m to the base roof [seen i; lidar: 6.4 m at the wall falling to 5.0 m 2 m in]."""
    a, b = uv_of(w.p(0, 0, 0))[0], uv_of(w.p(w.L, 0, 0))[0]
    u0, u1 = sorted((min(max((u - a) / (b - a) * w.L, 0), w.L) for u in SCREEN_U))
    if u1 - u0 < 1:
        return
    z0, z1 = Z_BASE, SCREEN_Z
    with K.tinted(DARK):
        ak.curtain(K, w, z0, z1, GLASS, FRAME, u0, u1, mullion=1.2)
        K.face("md", RIB, [w.p(u0, 0, z1), w.p(u1, 0, z1), w.p(u1, -2, z0 + 0.05), w.p(u0, -2, z0 + 0.05)], (0, 0, 1))
        for u, f in ((u0, -1), (u1, 1)):
            K.face("md", RIB, [w.p(u, 0, z0), w.p(u, 0, z1), w.p(u, -2, z0 + 0.05)], (w.t[0] * f, w.t[1] * f, 0))


def door(K, w, u0, u1, opener):
    """W-face glazed pair under the dark canopy: curtain split around the hole, ak.entrance fills it."""
    for a, b in ((0, u0), (u1, w.L)):
        if b - a > 0.05:
            ak.curtain(K, w, 0, 3.2, GLASS, FRAME, a, b, mullion=1.6)
    ak.entrance(K, w, u0, u1, head=2.4, top=3.2, recess=0.3, glass=GLASS, frame=(FRAME, BRONZE), wall=(CREAM, GREY),
                stone=(CREAM, GREY), opener=(opener, 1.0) if opener else None)


def base(K):
    """One-storey base on the OSM footprint, faced per side."""
    gyms = [mk.ring(RED), mk.ring(GOLD)]
    for w in ak.walls(mk.ring(no_hut(O["osm_footprint"]))):
        s, (um, vm) = side(w), uv_of(w.p(w.L / 2, 0, 0))
        if in_box(w):                          # gym corner glass boxes [seen g, h]
            glass_box(K, w, 0, Z_BASE)
        elif s == "sw" and um < 17:              # W face: storefront, ribbed canopy, brick + piers [seen c, d]
            d = DOORS.get((round(w.a[0], 1), round(w.a[1], 1)))
            if d:
                door(K, w, *d)
            else:
                ak.curtain(K, w, 0, 3.2, GLASS, FRAME, mullion=1.6)
            w.quad(K, "lo", BRICK, 0, w.L, 3.2, Z_BASE)
            with K.tinted(DARK):
                ak.canopy(K, w, 0, w.L, 3.6, 1.8, RIB, thick=0.45, tag="md")
            with K.tinted(GREY):
                ak.piers(K, w, [c for c in ((a + b) / 2 for a, b in ak.spaced(w.L, 0.8, 7.2, 1.0))
                                if not d or not d[0] - 0.9 < c < d[1] + 0.9], 0.8, 3.2, 6.3, 0.25, CREAM)
        elif s == "nw" and w.L > 8:            # NW entrances: glazing under a dark canopy [seen a, b]
            with K.tinted(TAN):
                w.quad(K, "lo", CREAM, 0, w.L, 3.2, Z_BASE)
            ak.curtain(K, w, 0, 3.2, GLASS, FRAME, mullion=1.6)
            with K.tinted(DARK):
                ak.canopy(K, w, 0.5, w.L - 0.5, 3.4, 1.5, RIB, thick=0.25, tag="md")
        elif s == "ne" and um > 3 and vm > 50:  # Gold gym N face to the ground: brick [seen i]
            w.quad(K, "lo", BRICK, 0, w.L, 0, Z_BASE)
        elif s == "ne":                         # plaza: white precast, dark window strip [seen i]
            ak.ribbon(K, w, 0, Z_BASE, CREAM, [(1.0, 2.5)], GLASS, mullion=1.6, frame=FRAME)
            if vm > 45:
                screen(K, w)
        elif s == "se" and um > 36 and vm > -14:
            gym_face(K, w, 0, Z_BASE)
        else:                                   # [inferred]
            w.quad(K, "lo", CREAM, 0, w.L, 0, Z_BASE)
    for r in (ROOF0, ROOF1):
        K.poly("lo", ROOF, mk.ring(no_hut(r)), Z_BASE)
    court = mk.ring(COURT)                      # courtyard: inward walls, glazing strip [inferred]
    for w in ak.walls(court[::-1]):
        ak.ribbon(K, w, 0, Z_BASE, CREAM, [(0.9, 3.0)], GLASS, mullion=1.6, frame=FRAME)
    with K.tinted(GREY):
        K.poly("lo", CREAM, court, 0.02)
    return gyms


def wing(K):
    for w in ak.walls(ring(WING)):
        if side(w) == "sw":                     # brick to 6.3 m, tan fascia above [seen c, d]
            w.quad(K, "lo", BRICK, 0, w.L, Z_BASE, 6.3)
            with K.tinted(TAN):
                w.box(K, "lo", CREAM, 0, w.L, 6.3, Z_WING, 0, 0.4)
        else:                                   # tan fascia [seen b; others inferred]
            with K.tinted(TAN):
                w.quad(K, "lo", CREAM, 0, w.L, Z_BASE, Z_WING)
    for r in WING_ROOF:
        K.poly("lo", ROOF, ring(r), Z_WING)
    with K.tinted(TAN):
        ak.prism(K, ring(ANNEX), Z_BASE, Z_ANNEX, CREAM)
    K.poly("lo", ROOF, ring(ANNEX), Z_ANNEX)


def pool(K):
    """Monoslope ribbed-metal roof between steep ribbed sides [lidar; seen c, d; sat: ribs run NW-SE,
    a light band at the low SE end]."""
    zt = lambda u: Z_WING + (Z_POOL - Z_WING) * (U_LOW - u) / (U_LOW - U_POOL)
    P = lambda p, z: (*L(*p), z)
    t, f = TOP, FOOT
    T = [P(p, zt(p[0])) for p in t]
    F = [P(p, Z_WING) for p in f]
    with K.tinted(POOL_RIB):
        K.face("lo", RIB, [F[0], T[1], T[0]], (*L(0, -1), 0.3))           # SW side, runs out at the SE end
        K.face("lo", RIB, [F[3], T[3], T[2]], (*L(0, 1), 0.3))            # NE side
        K.face("lo", RIB, [F[0], F[3], T[3], T[0]], (*L(-1, 0), 0.4))     # NW end
        uw = -6.0
        K.face("lo", RIB, [T[0], P((uw, -53.3), zt(uw)), P((uw, -19.6), zt(uw)), T[3]], (0.1, 0, 1))
    K.face("lo", CREAM, [P((uw, -53.3), zt(uw)), T[1], T[2], P((uw, -19.6), zt(uw))], (0.1, 0, 1))


def gyms(K, rings):
    """Red and Gold gyms over the base: SE face ribbed, N and NW faces brick with a dark coping."""
    shared = lambda w, other: all(ak.on_ring(w.p(u, 0, 0)[:2], other, tol=0.2) for u in (0, w.L))
    for r, other, roof_tint in ((rings[0], rings[1], (0.82, 0.8, 0.78)), (rings[1], rings[0], (1, 1, 1))):
        for w in ak.walls(r):
            if shared(w, other):
                continue
            s = side(w)
            if in_box(w):
                glass_box(K, w, Z_BASE, Z_GYM)
            elif s in ("se", "sw"):             # SE [seen e, f, g]; SW above the base [inferred]
                gym_face(K, w, Z_BASE, Z_GYM)
            else:                               # brick, dark sloped ribbed coping [seen i; NW inferred]
                w.quad(K, "lo", BRICK, 0, w.L, Z_BASE, Z_GYM - 0.9)
                with K.tinted(DARK):
                    w.quad(K, "lo", RIB, 0, w.L, Z_GYM - 0.9, Z_GYM, o=0.0)
                    w.box(K, "md", RIB, 0, w.L, Z_GYM - 0.9, Z_GYM - 0.75, 0, 0.5)
        with K.tinted(roof_tint):               # Red: gravel, Gold: grey membrane [sat]
            K.poly("lo", ROOF, r, Z_GYM)


def vaults(K):
    for u in VAULT_U:
        a, b = L(u, VAULT_V[0]), L(u, VAULT_V[1])
        ak.vault(K, a, b, 2 * VAULT_R, VAULT_WALL, VAULT_R, FRAME, end=GLASS)
        w = ak.Wall(a, b)
        for o in (-VAULT_R, VAULT_R):          # glass side walls up to the springing line
            ak.Wall(w.p(0, o, 0)[:2], w.p(w.L, o, 0)[:2]).quad(K, "lo", GLASS, 0, w.L, 0, VAULT_WALL,
                                                                facing=1 if o > 0 else -1)
        fr = ak.Wall(w.p(w.L, VAULT_R, 0)[:2], w.p(w.L, -VAULT_R, 0)[:2])
        if u == VAULT_U[2]:
            d0, d1, op = VAULT_DOOR
            for a, b in ((0, d0), (d1, fr.L)):    # dark-tinted panes, 3 columns with the door [seen sv_plaza2 2026]
                with K.tinted((0.62, 0.66, 0.7)):
                    ak.curtain(K, fr, 0, VAULT_WALL, GLASS, FRAME, a, b, mullion=2.6)
            ak.entrance(K, fr, d0, d1, head=2.4, top=VAULT_WALL, recess=0.3, glass=GLASS, frame=(FRAME, WHITE),
                        wall=CREAM, stone=CREAM, opener=(op, 1.0))
        else:
            ak.curtain(K, fr, 0, VAULT_WALL, GLASS, FRAME, mullion=1.25)
        for u0 in (0, fr.L - 0.2):             # white jambs of the arched front [seen i]
            fr.box(K, "md", CREAM, u0, u0 + 0.2, 0, VAULT_WALL, 0, 0.2)


def build():
    K = ak.Kit()
    rings = base(K)
    wing(K)
    pool(K)
    gyms(K, rings)
    vaults(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  notes="Heights from NRCan HRDEM 2020 DSM: base 4.9, wing 8.3, annex 7.0, gyms 10.8, pool "
                        "roof 18.6 falling to 8.3 SE. Courtyard way/1320026143, gym parts way/749349006, "
                        "way/749349007 (ODbL).")


if __name__ == "__main__":
    main()
