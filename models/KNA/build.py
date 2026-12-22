"""KNA (Kinesiology Block A) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Facades after Street View of May-Jul 2026, roofs after the City aerial of Sep 2026 (refpack/REFS.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/KNA/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
MK_CAMS=vo_plaza2,... also renders the view-only Street View check cameras (renders/view_only/).
Outputs in OUT: KNA.blend, KNA.glb (hi), KNA_md.glb, KNA_lo.glb, meta.json, renders/.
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


# View-only checks (Google Street View, May-Jul 2026): refs/view_only/, never committed; dates and URLs in SHOTS.md.
# z = LiDAR ground + 2.1 m. The two plaza panoramas are moved 2-5 m from their URL position, fitted on the vault
# jambs and the ground line; the heading of vo_NE is 225 where its URL says 240 (fitted on the glass box).
SV, SV16 = (768, 539), (1024, 576)
VIEWS = {"vo_plaza2": ak.sv_cam(51.0, 49.7, 2.7, 244, 0, 50, SV), "vo_plaza": ak.sv_cam(50.5, 54.0, 2.7, 240, 0, 80, SV),
         "vo_SEg": ak.sv_cam(30.3, -61.6, 1.9, 320, 0, 75, SV), "vo_glassbox": ak.sv_cam(72.0, -17.9, 2.3, 280, 5, 90, SV16),
         "vo_Wdoor": ak.sv_cam(-93.5, -22.6, 2.6, 76, 0, 45, SV), "vo_Wnear": ak.sv_cam(-80.0, -40.0, 2.6, 40, 0, 60, SV),
         "vo_N": ak.sv_cam(35.9, 78.1, 2.8, 200, 5, 90, SV16), "vo_NE": ak.sv_cam(70.2, 18.0, 2.5, 225, 5, 90, SV16),
         "vo_top": (((-5.0, 0.0, 700.0), (-5.0, 0.001, 0.0), 120.0), (768, 768))}
LO_MERGE = {"cf_mullion_silver": "cf_ribbed_silver", "cf_trim_white": "cf_precast_cream"}

# -------------------------------------------------------------------- BUILD ----
# One-storey base on the OSM footprint; a 2-storey wing over the pool; the pool hall above it, a monoslope
# roof between steep ribbed-metal sides; the Red and Gold gyms (1962, re-clad 2015) at the SE; three shallow
# arches over the plaza entrance. See refpack/REFS.md for the photo behind every mark below.
CREAM, BRICK, RIB = "cf_precast_cream", "cf_brick_buff", "cf_ribbed_silver"
GLASS, WHITE, FRAME, ROOF = "cf_glass_dark", "cf_trim_white", "cf_mullion_silver", "cf_roof_grey"
PLAIN = (1, 1, 1)
PANEL = (0.95, 0.97, 1.0)         # white-grey precast panels of the plaza wall [seen sv_plaza2, May 2026]
GREY = (0.78, 0.8, 0.85)          # concrete piers, plinths, sills [seen sv_Wdoor, sv_SE_g, 2026]
PIER = (0.66, 0.66, 0.66)         # concrete piers under the W fascia [seen sv_Wdoor, May 2026]
TAUPE = (0.4, 0.38, 0.33)        # wall in the shade under the W fascia [seen sv_Wdoor, May 2026]
OLIVE = (0.92, 0.82, 0.58)        # ribbed metal fascia of the pool wing, (148,135,98) sunlit [seen sv_Wdoor]
SLATS = (0.73, 0.67, 0.59)        # slatted W canopy, (131,124,110) [aerial Sep 2026; seen sv_Wdoor]
POOL_RIB = (0.68, 0.63, 0.55)      # pool hall sides, (127,120,105) sunlit [seen sv_Wdoor]
POOL_ROOF = (1.0, 0.92, 0.84)    # pool hall roof, (154,146,129) [aerial Sep 2026]
GYM_RIB = (0.52, 0.56, 0.51)      # grey-green metal of the gyms, SE face [seen sv_SE_g, Jul 2026]
GYM_DARK = (0.34, 0.33, 0.31)     # dark ribbed wall under the NE fascia [seen sv26_NE_gym, Jun 2026]
GYM_CAP = (0.53, 0.55, 0.55)      # weathered grey seamed fascia of the gyms [seen sv26_N, sv26_NE_gym]
GRAVEL = (1.0, 0.96, 0.9)        # Red gym roof, (168,162,143) [aerial Sep 2026]
TRANS = (0.82, 0.87, 0.83)        # translucent pale green-white panels [seen sv26_SE_glassbox, May 2026]
LOUVRE, DARK = (0.6, 0.62, 0.6), (0.3, 0.31, 0.31)   # plaza roof screen, roof edges [seen sv_plaza2]
N_CAP = (0.33, 0.31, 0.27)        # dark brown standing-seam mansard of the N block [seen sv26_N, May 2026]
TAN_FRAME = (0.78, 0.68, 0.56)     # frame of the W door [seen sv_Wnear, May 2026]
# brick: tint of the buff brick, and the tint of the cream that stands in for it in lo
N_BRICK, GYM_BRICK = ((0.8, 0.88, 0.85), (0.66, 0.66, 0.6)), ((0.82, 0.74, 0.68), (0.7, 0.57, 0.46))

# Heights: NRCan HRDEM 1 m DSM (2020) minus datum 1109.08 m (floor 01) [lidar].
Z_BASE, Z_WING, Z_ANNEX, Z_GYM, Z_CAP = 4.9, 8.3, 7.0, 10.8, 11.1
Z_POOL, U_POOL, U_LOW = 18.6, -50.3, -0.5     # pool roof: 18.6 m at u = -50.3 falling to Z_WING at u = -0.5

# Rings (u, v), traced on the LiDAR height map inside the OSM footprint [lidar, osm]. The strip between the
# OSM line v = -58.7 and the wing wall v = -56.1 is the slatted canopy, not wing [lidar profile; aerial 2026].
V_WING, V_FASCIA, V_EAVE = -56.1, -56.9, -59.6
WING = [(-68.5, V_WING), (16.8, V_WING), (16.8, -16.5), (-25.0, -16.5), (-25.0, -0.5), (-52.0, -0.5), (-52.0, 23.0), (-68.2, 23.0)]
ANNEX = [(-51.8, -0.8), (-25.2, -0.8), (-25.2, 17.0), (-51.8, 17.0)]   # 7.0 m roof N of the wing
# pool hall: top edge of the sides (sloped roof) and their foot on the wing roof; the sides lean in
# and run out at the SE end where the roof comes down to the wing roof [lidar; seen sv_Wnear]
TOP = [(U_POOL, -53.3), (U_LOW, -53.3), (U_LOW, -19.6), (U_POOL, -19.6)]
FOOT = [(-55.5, -56.3), (U_LOW, -53.3), (U_LOW, -19.6), (-55.5, -16.5)]
# wing roof: the wing minus the pool foot, as two simple polygons
WING_ROOF = [[(-68.5, -56.7), (-55.5, -56.7), (-55.5, 23.0), (-68.2, 23.0)],
             [FOOT[0], (-55.5, -56.7), (16.9, -56.7), (16.9, -16.5), (-25.0, -16.5), (-25.0, -0.5), (-52.0, -0.5),
              (-52.0, 23.0), (-55.5, 23.0), FOOT[3], FOOT[2], FOOT[1]]]
# Courtyard way/1320026143, base roof = OSM footprint minus the courtyard and the canopy strip, in two
# simple polygons (model frame, x, y) [osm]
COURT = [(-6.4, 61.3), (14.8, 73.3), (18.8, 66.3), (-2.4, 54.2)]
ROOF0 = [(19.4, 89.7), (26.7, 76.8), (27.0, 75.7), (16.8, 69.8), (14.8, 73.3), (-6.4, 61.3), (-4.3, 57.7), L(-52.1, V_WING), L(-68.5, V_WING), (-28.5, 62.2), (-35.4, 74.7), (-3.2, 93.0), (3.9, 80.9)]
ROOF1 = [(30.3, 64.6), (26.8, 60.5), (23.5, 63.4), (22.7, 62.5), (34.3, 41.9), (33.3, 41.4), (44.1, 22.2), (50.6, 26.1), (65.7, -0.0), (58.5, -12.5), (48.2, -21.4), (22.4, -36.0), (8.2, -37.6), (-8.2, -9.2), (-13.2, -11.8), (-6.8, -23.2), (-40.2, -42.4), L(-52.1, V_WING), (-4.3, 57.7), (-3.2, 55.6), (-2.4, 54.2), (18.8, 66.3), (16.8, 69.8), (27.0, 75.7)]
# Gyms: building:part ways 749349006 (Red) / 749349007 (Gold), walls on the OSM footprint [osm, lidar]
GU0, GU1, GV0, GVM, GV1 = 2.9, 42.6, -11.6, 30.8, 56.9
U_STRIP = 36.6                    # the light metal strip along the SE edge of the gym roofs [aerial Sep 2026]
# Translucent corner boxes: outline (u, v) of the exposed faces, outside on the right [osm; seen sv_SE_g, sv26_*]
BOX_RED = [(36.8, GV0), (36.8, -13.4), (43.2, -13.4), (43.2, 1.0), (GU1, 1.0)]
BOX_GOLD = [(GU1, 42.5), (43.6, 42.5), (43.6, 59.3), (32.9, 59.3), (32.9, GV1)]
Z_BOX, Z_LIP = 10.7, 3.1          # top of the box and its underside, which oversails the base glazing by 0.4 m
# Plaza entrance: three shallow arches [aerial Sep 2026: pitch 6.25 m; seen sv_plaza, sv_plaza2]; u of the
# centres (the SE one = OSM entrance node), v of the glass front, the roof front and the roof back.
VAULT_U, VAULT_W, VAULT_V = (-23.4, -29.65, -35.9), 6.25, (50.72, 52.2, 43.0)
Z_SPRING, RISE, SHELL = 5.6, 1.35, 0.3        # underside of the shell at the valley, its rise, its thickness
# Public entrances (OSM nodes within 1 m of the footprint, wall start -> hole u0, u1, doors, opener). The
# nodes sit on wall vertices, so the door positions along the walls are [inferred]; the look (glazed
# pair, transom, tan frame) follows [seen sv_Wnear, May 2026].
#   node 12 (-60.0, -13.3) entrance=yes wheelchair=limited, W face; node 2 (-34.2, -58.1) entrance=yes
#   wheelchair=yes, SW end; node (-77.2, 16.6) entrance=yes wheelchair=yes, W alcove [osm].
DOORS = {(-59.5, -14.2): (0.3, 2.7, None), (-34.2, -58.1): (0.45, 3.15, 3.3), (-78.5, 18.7): (0.2, 2.3, 2.4)}


def no_hut(pts):
    """The glazed tunnel stair hut off the SW finger is drawn by models/STR_OUTDOOR_W."""
    return [p for p in pts if not (-28.5 < p[0] < -22 and -65 < p[1] < -57)]


def eye(w, u, out, du=0.0, z=1.7, tz=1.6):
    """Eye-level camera `out` m in front of wall w, looking at u."""
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


def wall(a, b):
    """Wall from (u, v) a to b on the building grid, outside on its right."""
    return ak.Wall(L(*a), L(*b))


_W = {(round(w.a[0], 1), round(w.a[1], 1)): w for w in ak.walls(mk.ring(no_hut(O["osm_footprint"])))}
_FR = wall((VAULT_U[0] + VAULT_W / 2, VAULT_V[0]), (VAULT_U[0] - VAULT_W / 2, VAULT_V[0]))   # SE arch, faces NE
CAMERAS |= {"ent_W1": eye(_W[(-59.5, -14.2)], 1.5, 10.0, 2.0), "ent_SW": eye(_W[(-34.2, -58.1)], 1.8, 10.0, 2.0),
            "ent_W3": eye(_W[(-78.5, 18.7)], 1.2, 10.0, 2.0), "ent_plaza": eye(_FR, 3.1, 12.0, 3.0)}


def uv_of(p):
    return (p[0] * U[0] + p[1] * U[1], p[0] * V[0] + p[1] * V[1])


def side(w):
    """Facing of a wall in the grid: 'sw', 'ne', 'nw' or 'se'."""
    nu, nv = w.n[0] * U[0] + w.n[1] * U[1], w.n[0] * V[0] + w.n[1] * V[1]
    if abs(nv) >= abs(nu):
        return "ne" if nv > 0 else "sw"
    return "se" if nu > 0 else "nw"


# ------------------------------------------------------------ helpers
def brick(K, w, tint, u0, u1, z0, z1):
    """Brick in md and hi, cream in the same colour in lo (3 materials there)."""
    for tag, mat, t in (("md", BRICK, tint[0]), ("lo_only", CREAM, tint[1])):
        with K.tinted(t):
            w.quad(K, tag, mat, u0, u1, z0, z1)


def roof(K, ring_xy, z, tint=PLAIN):
    for tag, mat, k in (("md", ROOF, 1.0), ("lo_only", RIB, 0.85)):
        with K.tinted(tuple(k * c for c in tint)):
            K.poly(tag, mat, ring_xy, z)


def quad(K, w, mat, tint, u0, u1, z0, z1, o=0.0, tag="lo", facing=1):
    with K.tinted(tint):
        w.quad(K, tag, mat, u0, u1, z0, z1, o, facing)


def box(K, w, mat, tint, *a, tag="md", **kw):
    with K.tinted(tint):
        w.box(K, tag, mat, *a, **kw)


def shift(pts, outs):
    """Polyline (u, v) moved outs[i] m to the right of segment i, mitred at the corners."""
    n = []
    for a, b in zip(pts, pts[1:]):
        d = math.dist(a, b)
        n.append(((b[1] - a[1]) / d, -(b[0] - a[0]) / d))
    res = [(pts[0][0] + n[0][0] * outs[0], pts[0][1] + n[0][1] * outs[0])]
    for i in range(1, len(n)):
        (ax, ay), (bx, by), c, d, p = n[i - 1], n[i], outs[i - 1], outs[i], pts[i]
        det = ax * by - ay * bx
        res.append((p[0] + (c * by - d * ay) / det, p[1] + (ax * d - bx * c) / det) if abs(det) > 0.05
                   else (p[0] + bx * d, p[1] + by * d))
    return res + [(pts[-1][0] + n[-1][0] * outs[-1], pts[-1][1] + n[-1][1] * outs[-1])]


def eave(K, pts, lo, hi, z0, z1, mat, tint, z_roof=None, seams=0.0):
    """Metal fascia or mansard in front of the wall line pts: out `lo` m at z0, `hi` m at z1, with soffit,
    end caps, a 0.25 m cap down to z_roof behind it, and standing seams every `seams` m."""
    A, B = shift(pts, lo), shift(pts, hi)
    C = shift(pts, [h - 0.25 for h in hi])
    P = lambda p, z: (*L(*p), z)
    with K.tinted(tint):
        for i in range(len(pts) - 1):
            w, wb = wall(A[i], A[i + 1]), wall(B[i], B[i + 1])
            n = (*w.n, 0.2)
            K.face("lo", mat, [P(A[i], z0), P(A[i + 1], z0), P(B[i + 1], z1), P(B[i], z1)], n)
            K.face("md", mat, [P(pts[i], z0), P(pts[i + 1], z0), P(A[i + 1], z0), P(A[i], z0)], (0, 0, -1))
            K.face("lo", mat, [P(B[i], z1), P(B[i + 1], z1), P(C[i + 1], z1), P(C[i], z1)], (0, 0, 1))
            if z_roof is not None:
                K.face("md", mat, [P(C[i], z_roof), P(C[i + 1], z_roof), P(C[i + 1], z1), P(C[i], z1)], (-w.n[0], -w.n[1], 0))
            for k in range(1, int(w.L / seams) + 1 if seams else 0):
                p, q = w.p(k * seams, 0.03, z0), wb.p(min(k * seams, wb.L), 0.03, z1)
                with K.tinted((0.72, 0.72, 0.72)):
                    K.face("hi", mat, [p, (p[0] + w.t[0] * 0.05, p[1] + w.t[1] * 0.05, z0),
                                       (q[0] + w.t[0] * 0.05, q[1] + w.t[1] * 0.05, z1), q], n)
        for i, f in ((0, -1), (-1, 1)):
            t = wall(pts[i - 1 if i else 0], pts[i if i else 1]).t
            K.face("lo", mat, [P(pts[i], z0), P(A[i], z0), P(B[i], z1), P(pts[i], z1)], (t[0] * f, t[1] * f, 0))


# ------------------------------------------------------------ W face
def storefront(K, w, u0, u1, top=3.3):
    """Dark glazing with thin light frames over a pale concrete sill [seen sv_Wdoor, sv_Wnear, May 2026]."""
    quad(K, w, CREAM, GREY, u0, u1, 0, 0.8)
    ak.curtain(K, w, 0.8, 3.2, GLASS, FRAME, u0, u1, mullion=1.75, transoms=[2.0])
    quad(K, w, RIB, DARK, u0, u1, 3.2, top)


def west(K):
    """Pool wing, W face: glazing under a long sloped slatted canopy, taupe wall behind concrete piers,
    ribbed olive fascia [seen sv_Wdoor, sv_Wnear, May 2026]; beyond u = 10 [inferred]."""
    w = wall((-55.4, -58.6), (36.7, -58.8))
    u = 0.0
    for key in sorted(DOORS, key=lambda k: uv_of(k)[0]):
        d0, d1, op = DOORS[key]
        s = uv_of(key)[0] + 55.4
        if s + d0 - u > 0.3:
            storefront(K, w, u, s + d0)
        quad(K, w, RIB, DARK, s + d0, s + d1, 3.2, 3.3)
        ak.entrance(K, _W[key], d0, d1, head=2.4, top=3.2, recess=0.3, glass=GLASS, frame=(FRAME, TAN_FRAME),
                    wall=(CREAM, GREY), stone=(CREAM, GREY), opener=(op, 1.0) if op else None)
        u = s + d1
    storefront(K, w, u, w.L)
    storefront(K, wall((-68.5, V_FASCIA), (-55.6, V_FASCIA)), 0, 12.9, top=4.25)
    # canopy: slats on a slope from the wall (4.75 m) down to the eave (3.05 m) [lidar, aerial 2026]
    P = lambda u, v, z: (*L(u, v), z)
    a, b, zt, zl, t, vt = -68.6, 37.1, 4.75, 3.05, 0.2, V_WING + 0.05
    e = wall((a, V_EAVE), (b, V_EAVE))
    with K.tinted(SLATS):
        K.face("lo", RIB, [P(a, V_EAVE, zl), P(b, V_EAVE, zl), P(b, vt, zt), P(a, vt, zt)], (0, 0, 1))
        K.face("md", RIB, [P(a, V_EAVE, zl - t), P(b, V_EAVE, zl - t), P(b, vt, zt - t), P(a, vt, zt - t)], (0, 0, -1))
        e.quad(K, "lo", RIB, 0, e.L, zl - t, zl)
        for x, f in ((a, -1), (b, 1)):
            K.face("lo", RIB, [P(x, V_EAVE, zl - t), P(x, V_EAVE, zl), P(x, vt, zt), P(x, vt, zt - t)], (*L(f, 0), 0))
    with K.tinted(tuple(0.72 * c for c in SLATS)):               # gaps between the slats
        for k in range(1, int((b - a) / 0.5)):
            x = a + 0.5 * k
            K.face("hi", RIB, [P(x, V_EAVE, zl + 0.02), P(x + 0.14, V_EAVE, zl + 0.02), P(x + 0.14, vt, zt + 0.02), P(x, vt, zt + 0.02)], (0, 0, 1))
    wing = wall((-68.5, V_WING), (16.8, V_WING))
    quad(K, wing, CREAM, TAUPE, 0, wing.L, 4.5, 6.65)
    # piers every 6.3 m, one 2.4 m left of the W door [seen sv_Wnear, sv_Wdoor]
    with K.tinted(PIER):
        for k in range(-7, 6):
            x = -18.4 + 6.3 * k + 68.5
            wing.box(K, "lo", CREAM, x - 0.47, x + 0.47, 4.6, 6.7, 0, 0.6)


def wing(K):
    for w in ak.walls(ring(WING)):
        s = side(w)
        if s == "se" and w.L > 30:              # under the fascia, as on the W face [inferred]
            quad(K, w, CREAM, TAUPE, 0, w.L, Z_BASE, 6.65)
        elif s != "sw":                         # ribbed metal [seen a, b on the NW; others inferred]
            quad(K, w, RIB, OLIVE, 0, w.L, Z_BASE, Z_WING)
    eave(K, [(-68.5, V_WING), (16.8, V_WING), (16.8, -16.5)], (0.8, 0.3), (0.8, 0.3), 6.65, 8.45, RIB, OLIVE, Z_WING)
    for r in WING_ROOF:
        roof(K, ring(r), Z_WING)
    for w in ak.walls(ring(ANNEX)):
        quad(K, w, RIB, OLIVE, 0, w.L, Z_BASE, Z_ANNEX)
    roof(K, ring(ANNEX), Z_ANNEX)
    west(K)


def pool(K):
    """Monoslope roof between steep ribbed sides [lidar; seen sv_Wdoor, sv_Wnear]; its smooth brown roof runs
    straight into the grey wing roof [aerial Sep 2026]."""
    zt = lambda u: Z_WING + (Z_POOL - Z_WING) * (U_LOW - u) / (U_LOW - U_POOL)
    P = lambda p, z: (*L(*p), z)
    T = [P(p, zt(p[0])) for p in TOP]
    F = [P(p, Z_WING) for p in FOOT]
    with K.tinted(POOL_RIB):
        K.face("lo", RIB, [F[0], T[1], T[0]], (*L(0, -1), 0.3))           # SW side, runs out at the SE end
        K.face("lo", RIB, [F[3], T[3], T[2]], (*L(0, 1), 0.3))            # NE side
        K.face("lo", RIB, [F[0], F[3], T[3], T[0]], (*L(-1, 0), 0.4))     # NW end
    for tag, mat, k in (("md", ROOF, 1.0), ("lo_only", RIB, 0.85)):
        with K.tinted(tuple(k * c for c in POOL_ROOF)):
            K.face(tag, mat, T, (0.1, 0, 1))


# ------------------------------------------------------------ gyms
def gym_metal(K, w, u0, u1):
    """Grey-green ribbed metal over a pale concrete plinth, up to the roof edge [seen sv_SE_g, sv26_SE_glassbox]."""
    box(K, w, CREAM, GREY, u0, u1, 0, 1.8, 0, 0.08, tag="lo")
    quad(K, w, RIB, GYM_RIB, u0, u1, 1.8, Z_CAP)


def corner_box(K, pts, clear):
    """Translucent panels in two rows, white frames, oversailing dark glazing on a concrete plinth
    [seen sv26_SE_glassbox, sv_SE_g, sv26_NE_gym, 2026]. clear: (x0, x1) of the clear glass on the SE face."""
    inner = shift(pts, [-0.4] * (len(pts) - 1))
    P = lambda p, z: (*L(*p), z)
    for i in range(len(pts) - 1):
        w, wi = wall(pts[i], pts[i + 1]), wall(inner[i], inner[i + 1])
        quad(K, w, WHITE, TRANS, 0, w.L, Z_LIP, Z_BOX)
        for z0, z1, o in ((Z_LIP, Z_LIP + 0.28, 0.12), (7.16, 7.24, 0.06), (Z_BOX - 0.14, Z_BOX + 0.02, 0.1)):
            w.box(K, "lo", WHITE, 0, w.L, z0, z1, 0, o)
        k = max(1, round(w.L / 1.85))
        for j in range(k + 1 if w.L > 2 else 0):
            x = min(max(j * w.L / k, 0.05), w.L - 0.05)
            w.box(K, "lo", WHITE, x - 0.05, x + 0.05, Z_LIP + 0.28, Z_BOX - 0.14, 0, 0.08)
        K.face("md", WHITE, [P(pts[i], Z_LIP), P(pts[i + 1], Z_LIP), P(inner[i + 1], Z_LIP), P(inner[i], Z_LIP)], (0, 0, -1))
        if pts[i] == (32.9, 59.3):                     # glazed doors where the path meets the box [seen sv26_NE_gym]
            ak.entrance(K, wi, 0.05, wi.L - 0.02, leaf=0.85, head=2.3, top=Z_LIP, recess=0.1, glass=GLASS, frame=FRAME,
                        wall=(CREAM, GREY), stone=(CREAM, GREY))
            continue
        quad(K, wi, CREAM, GREY, 0, wi.L, 0, 0.6)
        x0, x1 = (max(clear[0], 0), min(clear[1], wi.L)) if w.L > 14 else (0, wi.L)
        ak.curtain(K, wi, 0.6, Z_LIP, GLASS, FRAME, x0, x1, mullion=1.85, transoms=[2.3])
        for a, b in ((0, x0), (x1, wi.L)):
            if b - a > 0.3:
                quad(K, wi, WHITE, tuple(0.8 * c for c in TRANS), a, b, 0.6, Z_LIP)
                for j in range(1, 4):
                    x = a + (b - a) * j / 4
                    wi.box(K, "md", FRAME, x - 0.03, x + 0.03, 0.6, Z_LIP, 0, 0.06)


def gyms(K):
    # SE face with its louvred slots and the low window by the Red box [seen sv_SE_g]; v = 26.8 [seen sv26_SE_glassbox]
    w = wall((GU1, GV0), (GU1, GV1))
    gym_metal(K, w, 0.5 - GV0, 43.0 - GV0)      # runs in behind the set-back base of the boxes
    quad(K, w, RIB, GYM_RIB, 0, 1.0 - GV0, Z_BOX - 0.1, Z_CAP)
    quad(K, w, RIB, GYM_RIB, 42.5 - GV0, w.L, Z_BOX - 0.1, Z_CAP)
    for v, hw, z0, z1, louvre in ((6.2, 0.5, 0.8, 3.9, None), (13.2, 0.6, 1.9, 9.6, 4.2), (26.8, 0.6, 1.9, 9.6, 4.2)):
        x = v - GV0
        quad(K, w, GLASS, PLAIN, x - hw, x + hw, z0, z1, o=0.1)
        for z in range(int((z1 - louvre) / 0.36) if louvre else 0):
            zz = louvre + 0.36 * z
            box(K, w, RIB, DARK, x - hw, x + hw, zz, zz + 0.1, 0.1, 0.26, tag="hi")
        for s in (-1, 1):
            box(K, w, FRAME, DARK, x + s * hw - 0.05, x + s * hw + 0.05, z0, z1, 0, 0.18)
    gym_metal(K, wall((GU0, GV0), (37.3, GV0)), 0, 37.3 - GU0)      # SW face above the lawn [inferred]
    corner_box(K, BOX_RED, (0, 8.0))
    corner_box(K, BOX_GOLD, (5.4, 99))
    with K.tinted((0.84, 0.84, 0.84)):
        for r in ([(36.8, -13.4), (43.2, -13.4), (43.2, GV0), (36.8, GV0)], [(GU1, GV0), (43.2, GV0), (43.2, 1.0), (GU1, 1.0)],
                  [(32.9, GV1), (43.6, GV1), (43.6, 59.3), (32.9, 59.3)], [(GU1, 42.5), (43.6, 42.5), (43.6, GV1), (GU1, GV1)]):
            K.poly("lo", WHITE, ring(r), Z_BOX)
        K.poly("lo", WHITE, ring([(U_STRIP, GV0), (GU1 - 1.4, GV0), (GU1 - 1.4, GV1), (U_STRIP, GV1)]), Z_GYM)
        K.poly("lo", WHITE, ring([(GU1 - 1.4, GV0), (GU1, GV0), (GU1, GV1), (GU1 - 1.4, GV1)]), Z_CAP)
        w.quad(K, "md", WHITE, 0, w.L, Z_GYM, Z_CAP, -1.4, facing=-1)
    # NE face: dark ribbed wall between columns, translucent clerestory under a deep seamed fascia, low
    # concrete curb, brick at the N corner [seen sv26_NE_gym, Jun 2026; sv26_N]
    n = wall((32.9, GV1), (GU0 - 0.1, GV1))
    quad(K, n, CREAM, GREY, -0.5, 29.4, 0, 0.5)
    quad(K, n, RIB, GYM_DARK, -0.5, 29.4, 0.5, 8.7)
    brick(K, n, GYM_BRICK, 29.4, n.L, 0, 8.7)
    cols = [32.9 - u for u in (29.5, 22.8, 16.1, 9.4)]
    for x in cols:
        box(K, n, RIB, tuple(0.8 * c for c in GYM_DARK), x - 0.25, x + 0.25, 0, 8.7, 0, 0.45, tag="lo")
    for a, b in zip(cols, cols[1:] + [29.7]):
        quad(K, n, WHITE, TRANS, a + 0.25, b - 0.35, 6.7, 8.5, o=0.04)
        for j in range(4):
            x = a + 0.3 + (b - a - 0.7) * j / 3
            box(K, n, FRAME, DARK, x - 0.04, x + 0.04, 6.7, 8.5, 0, 0.1)
    # NW face: brick to the ground beside the plaza, above the base roof elsewhere [seen sv26_N, sv_plaza]
    m = wall((GU0 - 0.1, GV1), (GU0, GV0))
    brick(K, m, GYM_BRICK, 0, 7.6, 0, 8.7)
    brick(K, m, GYM_BRICK, 7.6, m.L, Z_BASE, 8.7)
    quad(K, m, WHITE, TRANS, 10.4, 11.9, 7.2, 8.6, o=0.05, tag="md")      # clerestory light over the screen [seen sv_plaza]
    quad(K, m, GLASS, PLAIN, 11.9, 13.4, 7.2, 8.6, o=0.05, tag="md")
    eave(K, [(32.9, GV1), (GU0 - 0.1, GV1), (GU0, GV0)], (0.9, 0.45), (0.9, 0.45), 8.7, Z_CAP, FRAME, GYM_CAP, Z_GYM, seams=0.6)
    quad(K, wall((GU1, GV1), (32.9, GV1)), RIB, GYM_RIB, 0, GU1 - 32.9, Z_BOX - 0.1, Z_CAP)
    roof(K, ring([(GU0, GV0), (U_STRIP, GV0), (U_STRIP, GVM), (GU0, GVM)]), Z_GYM, GRAVEL)
    roof(K, ring([(GU0, GVM), (U_STRIP, GVM), (U_STRIP, GV1), (GU0 - 0.1, GV1)]), Z_GYM)


# ------------------------------------------------------------ plaza
def plaza(K):
    """Low wing on the plaza: precast panels with fine joints, a window band between white piers under the
    eave, a flush grey door, a grey louvred screen on the roof edge [seen sv_plaza, sv_plaza2, 2026]."""
    w = wall((GU0 - 0.1, 49.4), (-20.25, 49.6))
    n = 7
    bay = 22.0 / n
    box(K, w, CREAM, PANEL, 0, w.L, 0, 2.7, 0, 0.12, tag="lo")
    quad(K, w, GLASS, PLAIN, 0, 22.0, 2.7, 3.85)
    quad(K, w, CREAM, PANEL, 22.0, w.L, 2.7, 3.85)
    box(K, w, CREAM, PANEL, 0, w.L, 3.85, 4.6, 0, 0.12, tag="lo")
    box(K, w, CREAM, PANEL, 0, w.L, 2.68, 2.78, 0.0, 0.17)
    box(K, w, FRAME, DARK, 0, w.L, 4.6, Z_BASE + 0.03, 0, 0.5, tag="lo")
    for k in range(n + 1):
        x = min(max(k * bay, 0.14), 22.0)
        box(K, w, CREAM, PANEL, x - 0.13, x + 0.13, 2.7, 4.6, 0, 0.2, tag="lo")
        if k < n:
            box(K, w, FRAME, DARK, k * bay + bay / 2 - 0.04, k * bay + bay / 2 + 0.04, 2.78, 3.85, 0, 0.06)
    with K.tinted((0.62, 0.62, 0.6)):                          # panel joints
        for k in range(1, 21):
            w.quad(K, "hi", CREAM, k * bay / 3 - 0.012, k * bay / 3 + 0.012, 0, 2.68, 0.13)
        w.quad(K, "hi", CREAM, 0, 22.0, 1.33, 1.355, 0.135)
    quad(K, w, FRAME, (0.52, 0.52, 0.45), 10.35, 11.4, 0, 2.25, o=0.15)    # service door
    # roof screen: slats in two tiers between posts
    x1, z0, z1 = 21.0, 5.0, 7.0
    box(K, w, RIB, tuple(0.55 * c for c in LOUVRE), 0, x1, z0 + 0.1, z1 - 0.05, -0.55, -0.5, tag="lo", back=True)
    for k in range(14):
        z = z0 + 0.14 + 0.135 * k
        box(K, w, RIB, LOUVRE, 0, x1, z, z + 0.075, -0.5, -0.42, tag="hi")
    quad(K, w, RIB, tuple(0.8 * c for c in LOUVRE), 0, x1, z0 + 0.1, z1 - 0.05, o=-0.49, tag="lo_only")
    for k in range(8):
        x = min(k * bay, x1 - 0.1) + 0.1
        box(K, w, FRAME, LOUVRE, x - 0.1, x + 0.1, Z_BASE, z1 + 0.05, -0.6, -0.3, back=True)


def arches(K):
    """Plaza entrance: dark glass from the ground to a shallow arch, three lights wide, under a thin curved
    slab with a cream soffit that sails 1.5 m past the glass and turns up at both ends [seen sv_plaza2, May
    2026; sv_plaza, Jul 2026; heights lidar]."""
    vg, vf, vb = VAULT_V
    h = VAULT_W / 2
    under = lambda x: Z_SPRING + RISE * (1 - (x / h) ** 2)
    e0, e1 = VAULT_U[0] + h, VAULT_U[2] - h                    # outer springing lines
    prof = [(e0 + 1.2, Z_SPRING + 0.4)]
    for c in VAULT_U:
        prof += [(c + h - VAULT_W * k / 8, under(h - VAULT_W * k / 8)) for k in range(8)]
    prof += [(e1, Z_SPRING), (e1 - 1.1, Z_SPRING + 0.4)]
    P = lambda u, v, z: (*L(u, v), z)
    for i, ((ua, za), (ub, zb)) in enumerate(zip(prof, prof[1:])):
        horn = i in (0, len(prof) - 2)
        for tag, mat, k in (("md", ROOF, 0.86), ("lo_only", RIB, 0.73)):
            with K.tinted((k, k, 0.95 * k)):
                K.face(tag, mat, [P(ua, vb, za + SHELL), P(ub, vb, zb + SHELL), P(ub, vf, zb + SHELL), P(ua, vf, za + SHELL)], (0, 0, 1))
        with K.tinted(PANEL):
            v0 = vb if horn else vg
            K.face("md", CREAM, [P(ua, v0, za), P(ub, v0, zb), P(ub, vf, zb), P(ua, vf, za)], (0, 0, -1))
        with K.tinted(DARK):
            K.face("lo", FRAME, [P(ua, vf, za), P(ub, vf, zb), P(ub, vf, zb + SHELL), P(ua, vf, za + SHELL)], (*L(0, 1), 0))
            K.face("lo", FRAME, [P(ua, vb, Z_SPRING if horn else Z_BASE), P(ub, vb, Z_SPRING if horn else Z_BASE), P(ub, vb, zb + SHELL), P(ua, vb, za + SHELL)], (*L(0, -1), 0))
    for (u, z), f in ((prof[0], 1), (prof[-1], -1)):
        with K.tinted(DARK):
            K.face("lo", FRAME, [P(u, vb, z), P(u, vf, z), P(u, vf, z + SHELL), P(u, vb, z + SHELL)], (*L(f, 0), 0))
    quad(K, wall((e0, vb), (e0, vg)), CREAM, PANEL, 0, vg - vb, 0, Z_SPRING + 0.02)
    quad(K, wall((e1, vg), (e1, vb)), CREAM, PANEL, 0, vg - vb, Z_BASE, Z_SPRING + 0.02)
    for c in VAULT_U:
        w = wall((c + h, vg), (c - h, vg))
        n, x1, x2 = w.L, w.L / 3, 2 * w.L / 3
        arc = [w.p(n - n * k / 8, 0, under(h - n * k / 8)) for k in range(9)]
        K.face("lo", GLASS, [w.p(0, 0, 2.4), w.p(n, 0, 2.4), *arc], (*w.n, 0))
        door = c != VAULT_U[1]                               # a pair in the SE and NW arches [seen sv_plaza, Jul 2026]
        for a, b in ((0, x1), (x2, n)) if door else ((0, n),):
            quad(K, w, GLASS, PLAIN, a, b, 0, 2.4)
        if door:
            ak.entrance(K, w, x1, x2, leaf=0.93, head=2.32, top=2.4, recess=0.12, glass=GLASS, frame=(FRAME, (1, 1, 0.98)),
                        wall=(CREAM, PANEL), stone=(CREAM, GREY), opener=(x2 + 0.6, 1.0) if c == VAULT_U[0] else None)
        if c == VAULT_U[0]:                                  # name over the SE doors [seen sv_plaza2, May 2026]
            for i, text in enumerate(("Dr. Roger Jackson", "Kinesiology Complex", "Kinesiology A")):
                letters(Pen(K, CREAM), text, w.p(x1 + 0.27, 0.03, 3.0 - 0.24 * i), 0.15, right=w.t, max_w=x2 - x1 - 0.32, align="LEFT")
            with K.tinted((0.7, 0.08, 0.08)):
                w.quad(K, "md", CREAM, x1 + 0.08, x1 + 0.19, 2.97, 3.17, 0.03)
        for x in (x1, x2):
            w.box(K, "lo", FRAME, x - 0.035, x + 0.035, 2.4 if door else 0, under(x - h) + 0.02, 0, 0.1)
        for z in (2.4, 4.8):
            w.box(K, "lo", FRAME, 0, n, z - 0.035, z + 0.035, 0, 0.08)
    fr = wall((e0, vg), (e1, vg))
    with K.tinted(PANEL):                                    # pale jambs between the arches
        for x in (0.14, VAULT_W, 2 * VAULT_W, fr.L - 0.14):
            fr.box(K, "lo", CREAM, x - 0.14, x + 0.14, 0, Z_SPRING + 0.1, 0, 0.22)


# ------------------------------------------------------------ base, N block, roof plant
def n_block(K, w):
    """One-storey N block: olive split-face brick, tall dark openings in pairs with a cream pier between
    [seen sv26_N, May 2026: the pair at x = 9.75; the others inferred]; its mansard is drawn in base()."""
    mids = {12.7: (1.6, 9.75), 14.8: (3.4, 11.6)}.get(round(w.L, 1), ())
    for tag, mat, t in (("md", BRICK, N_BRICK[0]), ("lo_only", CREAM, N_BRICK[1])):
        with K.tinted(t):
            ops = [(c + a, c + a + 0.95, 0.7, 3.4) for c in mids for a in (-1.13, 0.18)]
            u = 0
            for a, b, z0, z1 in ops:                         # holes in the brick
                w.quad(K, tag, mat, u, a, 0, 3.75)
                w.quad(K, tag, mat, a, b, 0, z0)
                w.quad(K, tag, mat, a, b, z1, 3.75)
                u = b
            w.quad(K, tag, mat, u, w.L, 0, 3.75)
    for a, b, z0, z1 in ops:
        quad(K, w, GLASS, PLAIN, a, b, z0, z1, o=0.0)
        for x in (a + 0.04, b - 0.04):
            box(K, w, FRAME, DARK, x - 0.04, x + 0.04, z0, z1, 0, 0.06)
        for z in (z0 + 0.04, 2.6, z1 - 0.04):
            box(K, w, FRAME, DARK, a, b, z - 0.04, z + 0.04, 0, 0.05)
    for c in mids:
        box(K, w, CREAM, PANEL, c - 0.18, c + 0.18, 0, 3.72, 0, 0.3)


def base(K):
    """One-storey base on the OSM footprint, faced per side."""
    for w in ak.walls(mk.ring(no_hut(O["osm_footprint"]))):
        s, (um, vm) = side(w), uv_of(w.p(w.L / 2, 0, 0))
        if (um > 2.5 and vm > -13.6) or (s == "sw" and vm < -55) or (um > -19.3 and 49 < vm < 50.5):
            continue                            # gyms(), west(), plaza()
        if um > -42 and 50.5 < vm < 51.2:        # arches(); the brick return right of them [seen sv_plaza]
            continue
        if um < -38.9 and vm > 51.3:
            n_block(K, w)
        elif vm < -53 and s != "sw":             # end of the covered walk, back of the canopy [inferred]
            quad(K, w, CREAM, GREY, 0, w.L, 0, Z_BASE if um < -60 else 4.72 if s == "ne" and w.L > 5 else 3.4)
        elif s == "nw" and w.L > 8:              # NW entrances: glazing under a dark canopy [seen a, b]
            quad(K, w, RIB, OLIVE, 0, w.L, 3.2, Z_BASE)
            ak.curtain(K, w, 0, 3.2, GLASS, FRAME, mullion=1.6)
            with K.tinted(DARK):
                ak.canopy(K, w, 0.5, w.L - 0.5, 3.4, 1.5, RIB, thick=0.25, tag="md")
        elif s == "ne":                          # [inferred]
            with K.tinted(PANEL):
                ak.ribbon(K, w, 0, Z_BASE, CREAM, [(2.0, 3.2)], GLASS, mullion=1.6, frame=FRAME)
        else:                                    # [inferred]
            quad(K, w, CREAM, GREY, 0, w.L, 0, Z_BASE)
    brick(K, wall((VAULT_U[2] - VAULT_W / 2, 50.8), (-42.8, 50.9)), GYM_BRICK, 0, 3.77, 0, Z_BASE)
    eave(K, [(-43.2, 52.0), (-39.0, 53.5), (-40.8, 58.6), (-53.2, 61.5), (-68.0, 61.7), (-68.1, 43.8)],
         [0.5] * 5, [0.05] * 5, 3.7, 5.0, FRAME, N_CAP, seams=0.45)
    for r in (ROOF0, ROOF1):
        roof(K, mk.ring(r), Z_BASE)
    with K.tinted(GREY):                         # end of the covered walk, under the canopy
        K.poly("lo", CREAM, ring([(36.7, -58.8), (39.5, -56.0), (36.6, -54.4), (34.9, -56.2)]), 3.4)
    court = mk.ring(COURT)                      # courtyard: inward walls, glazing strip [inferred]
    for w in ak.walls(court[::-1]):
        with K.tinted(PANEL):
            ak.ribbon(K, w, 0, Z_BASE, CREAM, [(0.9, 3.0)], GLASS, mullion=1.6, frame=FRAME)
    with K.tinted(GREY):
        K.poly("lo", CREAM, court, 0.02)


def duct(K, pts, w=1.15, z0=5.1, z1=6.2):
    A, B = shift(pts, [w / 2] * (len(pts) - 1)), shift(pts, [-w / 2] * (len(pts) - 1))
    P = lambda p, z: (*L(*p), z)
    for i in range(len(pts) - 1):
        n = wall(pts[i], pts[i + 1]).n
        K.face("md", RIB, [P(A[i], z1), P(A[i + 1], z1), P(B[i + 1], z1), P(B[i], z1)], (0, 0, 1))
        for S, f in ((A, 1), (B, -1)):
            K.face("md", RIB, [P(S[i], z0), P(S[i + 1], z0), P(S[i + 1], z1), P(S[i], z1)], (n[0] * f, n[1] * f, 0))
    e = wall(B[0], A[0])
    K.face("md", RIB, [P(A[0], z0), P(B[0], z0), P(B[0], z1), P(A[0], z1)], (-e.n[0], -e.n[1], 0))


def plant(K):
    """Three air handlers with fat silver ducts between the gyms and the pool, a plant room, small roof
    vents [aerial Sep 2026; heights lidar]."""
    rect = lambda u0, u1, v0, v1: ring([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
    for r in ((-19.4, -10.5, 38.9, 41.4), (-6.9, -4.4, 15.1, 23.6), (-9.4, -0.4, 5.2, 7.4)):
        ak.prism(K, rect(*r), Z_BASE, 6.6, WHITE, tag="md")
    ak.prism(K, rect(-5.9, -0.4, 28.1, 38.2), Z_BASE, 6.4, RIB, tag="md")
    for p in ([(-10.5, 40.2), (-7.6, 40.2), (-6.8, 41.0), (-6.8, 46.0), (-5.8, 47.1), (2.8, 47.1)],
              [(-16.9, 38.9), (-16.9, 36.4), (-15.7, 35.5), (-10.9, 35.5), (-7.4, 38.9), (2.8, 38.9)],
              [(-5.7, 23.6), (-5.7, 25.7), (-4.6, 26.8), (-2.8, 26.8), (-1.7, 25.7), (-1.7, 21.8), (-0.8, 21.0), (2.9, 21.0)],
              [(-4.4, 18.0), (-2.6, 18.0), (-1.7, 17.0), (-1.7, 13.5), (-0.8, 12.6), (2.9, 12.6)],
              [(-9.4, 6.4), (-11.2, 6.4), (-12.1, 5.4), (-12.1, -1.3), (-11.1, -2.4), (2.9, -2.4)]):
        duct(K, p)
    for u, v, z in ((9.2, 40.7, Z_GYM), (15.5, 40.7, Z_GYM), (24.7, 40.7, Z_GYM), (31.2, 40.7, Z_GYM), (12.4, -23.5, Z_WING),
                    (12.4, -30.8, Z_WING), (12.4, -38.0, Z_WING), (12.4, -49.0, Z_WING), (6.0, -34.7, Z_WING), (6.0, -41.0, Z_WING)):
        ak.prism(K, rect(u - 0.45, u + 0.45, v - 0.45, v + 0.45), z, z + 0.6, WHITE, tag="hi")


def build():
    K = ak.Kit()
    base(K)
    wing(K)
    pool(K)
    gyms(K)
    plaza(K)
    arches(K)
    plant(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  notes="Heights from NRCan HRDEM 2020 DSM: base 4.9, wing 8.3, annex 7.0, gyms 10.8, pool "
                        "roof 18.6 falling to 8.3 SE. Courtyard way/1320026143, gym parts way/749349006, "
                        "way/749349007 (ODbL). Facades from Street View May-Jul 2026, roofs from the City aerial of Sep 2026.")


if __name__ == "__main__":
    main()
