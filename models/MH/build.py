"""MH (MacEwan Hall) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
References and the [seen]/[lidar]/[sat]/[plan]/[inferred] marks: refpack/REFS.md.
2026-12-21: the 2002 wing redrawn from Street View (May-Jun 2026) and the Sep 2026 aerial: wedge slabs, glazed
entrance bay under the smooth precast fascia, NE clerestory, N court columns, E gable blades (photo of 2013), two
roof monitors. N cameras need MK_GROUND=3.6, the ground there.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/MH/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: MH.blend, MH.glb (hi), MH_md.glb, MH_lo.glb, meta.json, renders/.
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
DZ = 0.35                        # viewer base - height datum below (m)

# ref1 (Daderot, CC0): E face of the 2002 hall wing from the E lawn, fitted to six corners (rms 2 px).
CAMERAS = {"ref1_daderot": (((90.5, 4.4, 2.2 - DZ), (51.1, 7.7, 8.5 - DZ), 44.7), (768, 512)),
           # eye-level entrance cameras: (loc, target, lens); z = door floor + 1.7 / 1.6, minus DZ
           "ent_n": (((-34.0, 20.0, 5.4 - DZ), (-31.0, 8.1, 5.9 - DZ), 24.0), (1024, 640)),
           "ent_s": (((-6.9, -29.0, 3.0 - DZ), (-10.4, -22.9, 2.2 - DZ), 20.0), (1024, 640)),
           "ent_lobby": (((14.2, -29.2, 2.1 - DZ), (4.4, -18.1, 4.0 - DZ), 24.0), (1024, 640)),
           "ent_lobby2": (((9.1, -24.2, 2.5 - DZ), (16.7, -17.3, 2.4 - DZ), 24.0), (1024, 640)),
           "ent_ne": (((58.0, 30.0, 2.1 - DZ), (46.4, 23.7, 2.9 - DZ), 24.0), (1024, 640))}
# View-only checks (UC Geospatial photo spheres in Google Maps, Jun/Jul 2026; Esri imagery): never
# committed. Position from the pano URL; z = LiDAR ground at the pano + 2.5 m.
VIEWS = {"vo_sv_s1": ak.sv_cam(16.5, -41.3, 2.9 - DZ, 340, 10, 75, (768, 480)),
         "vo_sv_s4": ak.sv_cam(16.5, -41.3, 2.9 - DZ, 300, 20, 60, (768, 480)),
         "vo_sv_main_n": ak.sv_cam(-40.6, 28.7, 6.6 - DZ, 159, -0.5, 45, (1024, 462)),   # sv_main_n.png
         "vo_sv_name": ak.sv_cam(17.4, -41.0, 2.9 - DZ, 359, 10, 15, (1024, 640)),
         "vo_sv_lobby2": ak.sv_cam(17.4, -41.0, 2.9 - DZ, 354.1, 0, 45, (1024, 462)),   # sv_lobby2.png, position fitted to the slab feet
         "vo_sv_lobby": ak.sv_cam(19.9, -29.9, 2.8 - DZ, 312.6, 0, 60, (1024, 462)),    # sv_lobby.png, fitted
         "vo_sv_sw2": ak.sv_cam(17.4, -41.0, 2.9 - DZ, 309.1, 0, 45, (1024, 462)),      # sv_sw_2.png, fitted
         "vo_sv_ne2": ak.sv_cam(68.3, 37.5, 3.5 - DZ, 237, 0, 45, (1024, 462)),       # sv_ne.png
         "vo_sv_nw": ak.sv_cam(-39.9, 27.9, 5.8 - DZ, 150, 5, 75, (768, 480)),
         "vo_sv_ne": ak.sv_cam(68.3, 37.5, 4.9 - DZ, 225, 5, 75, (768, 480)),
         "vo_top": (((-10.0, -5.0, 700.0), (-10.0, -4.999, 0.0), 194.0), (768, 600))}
LO_MERGE = {"cf_sandstone": "cf_precast_cream", "cf_stucco": "cf_precast_cream",
            "cf_mullion_black": "cf_glass_blue",
            "cf_ribbed_silver": "cf_roof_gravel"}

# -------------------------------------------------------------------- BUILD ----
# MacEwan Hall: 1967 cream precast block in the west, on MSC's grid (rotated 28.8 deg), with a 31 m
# square upper block, a green hipped atrium roof and metal-roofed cores; the 2002 hall wing in the
# east: free-standing wedge slabs of split-face buff block with glazed slots between them, around a
# standing-seam hall box. Heights in this file are above MSC F1 (1109.25 m HRDEM): NRCan HRDEM 2020
# DSM + 0.2 m [lidar] unless marked. build() lowers the model by DZ so z 0 = floor 01 = 1109.6 m, the
# viewer base (data/floor_levels.json: 01 doors at grade, 0.25-0.36 above 1109.3); grade() keeps the
# ground-floor openings at or above that floor.
CREAM, BLOCK, PANEL = "cf_precast_cream", "cf_sandstone", "cf_stucco"     # PANEL: smooth pale beige trim and frames, see K.tint
GREY = (0.9, 0.92, 1.0)          # PANEL as plain grey concrete
ak.LIB[BLOCK] = {**ak.LIB[BLOCK], "tile_m": 1.6}     # small rock-faced units with faint joints, 0.4 x 0.2 m [seen sv_lobby]
GLASS, MULL = "cf_glass_blue", "cf_mullion_black"
ROOF, METAL = "cf_roof_gravel", "cf_ribbed_silver"
PAR = 0.5                        # parapet above every flat roof [inferred]

_A = math.radians(28.8)          # 1967 grid (as MSC): u along the long SE walls, v towards NW
CA, SA = math.cos(_A), math.sin(_A)


def U(p):
    return p[0] * CA + p[1] * SA


def V(p):
    return -p[0] * SA + p[1] * CA


def XY(u, v):
    return (u * CA - v * SA, u * SA + v * CA)


def clip(ring, f):
    """Sutherland-Hodgman clip of a ring to the half-plane f(p) >= 0 (f linear)."""
    out = []
    for i, q in enumerate(ring):
        p = ring[i - 1]
        fp, fq = f(p), f(q)
        if (fp >= 0) != (fq >= 0):
            t = fp / (fp - fq)
            out.append((p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])))
        if fq >= 0:
            out.append(q)
    return [p for i, p in enumerate(out) if math.dist(p, out[i - 1]) > 0.02]


def cut(ring, *fs):
    for f in fs:
        ring = clip(ring, f)
    return ring


def simple(ring):
    """No two non-adjacent edges cross or touch (Sutherland-Hodgman leaves bridges on concave rings)."""
    n = len(ring)

    def cross(a, b, c):
        return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

    for i in range(n):
        a, b = ring[i], ring[(i + 1) % n]
        for j in range(i + 2, n - (i == 0)):
            c, d = ring[j], ring[(j + 1) % n]
            if cross(a, b, c) * cross(a, b, d) < 0 and cross(c, d, a) * cross(c, d, b) < 0:
                return False
            if min(math.dist(a, c), math.dist(a, d), math.dist(b, c), math.dist(b, d)) < 0.01:
                return False
    return True


OSM = mk.ring(O["osm_footprint"])
xl = lambda x0: (lambda p: x0 - p[0])          # keep x <= x0
xg = lambda x0: (lambda p: p[0] - x0)          # keep x >= x0
yl = lambda y0: (lambda p: y0 - p[1])
yg = lambda y0: (lambda p: p[1] - y0)
vg = lambda v0: (lambda p: V(p) - v0)
vl = lambda v0: (lambda p: v0 - V(p))
ul = lambda u0: (lambda p: u0 - U(p))
ug = lambda u0: (lambda p: U(p) - u0)

XW, XA, XA1, YA = 2.2, -3.1, 12.3, 26.0   # west block / hall wing split; N annex [lidar, OSM]
VC = -24.0                       # S courtyard (open, trees and planters) below this v [sat, Street View]
VT, UT, UP = -18.0, -14.2, -7.7  # SW front: plane of the tall slot and the bay; slot side; pier side [sat, seen sv_sw_2]
YS, YN = -6.6, OSM[92][1]        # lobby zone splits, hidden under the hall
XS = OSM[73][0]                  # the S lobby roof steps up here [lidar]
# The two E terraces between the blades are open: their glass stands back from the OSM line [sat, seen ref1].
E_S, E_N = [(53.4, -2.9), (51.3, 0.6)], [(51.2, 12.4), (53.05, 15.5)]
PAV = OSM[16:22] + [(-26.85, 16.9), (-22.8, 16.9)]                    # glazed pavilion, N court [seen sv_main_n]
BLANK = [(-23.0, 15.3), OSM[23], OSM[24], (-23.0, OSM[24][1])]        # blank precast block beside it
BODY = (OSM[:17] + [(-22.8, 16.9), (-26.85, 16.9), OSM[22], (-23.0, 15.3), (-23.0, OSM[24][1]), OSM[24]] + OSM[26:82]
        + E_S + [(50.5, 0.6), (50.5, 12.3)] + E_N + OSM[92:])


def left_of(a, b):
    return lambda p: (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])


def straight(r):
    """Ring without the vertices on a straight run (OSM splits walls at entrance nodes)."""
    out = []
    for i, p in enumerate(r):
        a, b = r[i - 1], r[(i + 1) % len(r)]
        if abs(left_of(a, b)(p)) / math.dist(a, b) > 0.12:
            out.append(p)
    return out


BAY_E = left_of((5.0, -10.0), OSM[66])                                # E side of the entrance bay [lidar 8.3]
# Zones: (name, ring, roof z, facade style). Walls rise PAR above the roof.
ZONES = [
    ("pav", PAV, 8.5, "pav"),
    ("w_c", BLANK, 12.5, "blank"),
    ("w_a", cut(BODY, xl(XW), yl(YA), vg(-11.0)), 11.4, "w67"),      # NW wing, square base, W wing, centre
    ("w_n", [p for p in cut(BODY, xl(XA), yg(YA)) if p[1] < 38], 11.4, "nblock"),   # stepped N wing in block [seen sv_nw]; no sliver along the annex
    ("w_s1", cut(BODY, xl(XW), vg(VT), vl(-11.0), ug(UT)), 11.4, "tall"),
    ("w_s2", cut(BODY, xl(XW), vg(VC), vl(-11.0), ug(-47.0), ul(-18.7)), 11.4, "w67"),
    ("w_s3", cut(BODY, xl(XW), vg(-15.3), vl(-11.0), ug(-18.7), ul(UT)), 11.4, "w67"),
    ("w_p", [p for p in cut(BODY, xl(XW), vg(VC), vl(-15.3), ug(-18.7), ul(UT)) if p[0] > -9.0], 4.4, "low"),   # low block bay [seen sv_s4]; no spike at u -18.7
    ("w_p2", cut(BODY, xl(XW), vg(VC), vl(VT), ug(UT)), 3.8, "low"),    # behind the low wall
    ("w_sl", cut(BODY, xl(XW), vg(VC), vl(-11.0), ul(-47.0)), 7.3, "w67"),   # low wing at MSC
    ("annex", cut(BODY, xg(XA), xl(XA1), yg(YA)), 7.7, "annex"),
    ("l_sw", straight(cut(BODY, xg(XW), yl(YS), xl(XS), lambda p: -BAY_E(p))), 8.5, "lobby"),   # entrance bay
    ("l_s1", straight(cut(BODY, xg(XW), yl(YS), xl(XS), BAY_E)), 4.7, "lobby"),
    ("l_s2", straight(cut(BODY, xg(XS), yl(YS))), 5.7, "lobby"),
    ("l_m", cut(BODY, xg(XW), yg(YS), yl(YN)), 5.7, "lobby"),
    ("l_n1", straight(cut(BODY, xg(XA1), yg(YN))), 5.6, "lobby"),
    ("l_n2", cut(BODY, xg(XW), xl(XA1), yg(YN), yl(YA)), 5.9, "lobby"),
]
COURT = cut(BODY, vl(VC), xl(XW))
assert all(len(r) >= 3 and simple(r) for _, r, _, _ in ZONES), "zone clip left a bridge"
_area = sum(mk.area(r) for _, r, _, _ in ZONES) + mk.area(COURT)
_body = mk.area(BODY) + mk.area(PAV) + mk.area(BLANK)
assert abs(_area - _body) < 1.5, f"zones lose area {_area} vs {_body}"

SQUARE = [XY(u, v) for u, v in ((-60.35, -10.9), (-29.0, -10.9), (-29.0, 20.4), (-60.35, 20.4))]
SQ_ROOF, SQ_STRIP = 14.7, 15.6   # square roof; raised NE strip [lidar]
# Hall box at the roof and at the foot: only the S walls lean (0.9-1 m) [sat Sep 2026, lidar]
HALL_X0 = XW + 0.05
HALL_TOP = [(HALL_X0, -5.9), (40.4, -5.9), (50.5, -0.1), (50.5, 13.3), (40.6, 19.4), (HALL_X0, 19.4)]
HALL_BOT = [(HALL_X0, -6.9), (40.7, -6.9), (50.5, -1.2), (50.5, 13.3), (40.6, 19.4), (HALL_X0, 19.4)]
HALL_FOOT, HALL_ROOF = 4.0, 9.8  # the metal stops at z 4 on the E gable [seen ref1]
MONITORS = [(-15.8, 11.0, 14.8, 5.4), (-7.6, -0.8, 7.0, 15.2)]        # two metal-roofed monitors [sat Sep 2026, lidar]
CORE_TOP = 15.3
# green roof: five-sided, against the square block; lantern off centre [sat Sep 2026, lidar 17.1]
ATRIUM, ATRIUM_C = [(-29.0, -0.3), (-22.0, -12.8), (-13.5, -8.0), (-13.5, 3.2), (-24.0, 3.2)], (-20.0, -4.0)
ATRIUM_TOP, LANTERN_TOP = 16.0, 17.2


# Ground beside the walls (x, y, z): HRDEM DTM 2.5 m outside each long wall. No plane fits the site: the
# S and E sides lie at 0.3, the N court at 3.7, the lawn in front of the E gable at 1.4 [lidar].
GROUND = [(6, 35, 3.6), (-1, 43, 3.7), (-20, 32, 3.7), (-29, 21, 3.5), (-30, 11, 3.7), (-36, 14, 3.7), (-50, 12, 2.6),
          (-70, -1, 1.5), (-75, -17, 0.8), (-64, -21, 1.2), (-59, -25, 1.0), (-52, -36, 0.0), (-40, -49, 0.2),
          (-15, -29, 0.7), (-9, -24, 0.7), (-1, -26, 0.7), (6, -19, 0.3), (20, -19, 0.3), (32, -19, 0.3), (52, -18, 0.2),
          (55, -8, 0.2), (56, 1, 1.4), (53, 6, 1.4), (55, 13, 1.0), (52, 18, 0.2), (49, 24, 0.3), (39, 28, 2.1),
          (31, 26, 2.3), (28, 27, 3.1), (21, 28, 3.5), (13, 29, 3.7)]


def grade(p):
    """Ground beside the walls, from the nearest GROUND samples. Walls start at z 0 (buried part hidden);
    openings start here, at floor 01 (DZ) at the least."""
    ws = [(1 / (math.dist(p, g[:2]) ** 4 + 0.01), g[2]) for g in GROUND]
    return max(DZ, sum(w * z for w, z in ws) / sum(w for w, _ in ws))


# Entrances: wall start (rounded) -> (u0, u1, kwargs for ak.entrance). Door floor = grade(), top 3.0 m above
# it unless `top` is given. Positions: OSM entrance nodes snapped to zone walls [seen in OSM]. Looks [seen sv
# 2026-06/05, SHOTS.md]; S main (-11.6,-23.6) [inferred], no photo. Tags and node ids in refpack/REFS.md.
PALE = dict(frame=PANEL, recess=0.0)     # silver-beige frames on the 2002 wing [seen sv_lobby2]
ENT = {
    (-11.6, -23.6): (0.3, 2.5, dict(doors=2)),                          # main, level 0, S face
    (14.7, -14.0): (1.8, 3.3, dict(doors=1, top=2.6, **PALE)),          # slot 1, single door at its N end [seen sv_lobby2]
    (24.7, -14.1): (0.9, 2.05, dict(doors=1, top=2.6, **PALE)),          # slot 2 [seen sv_lobby2]
}


def ekey(w):
    return round(w.a[0], 1), round(w.a[1], 1)


def entrance(K, w, z, mat):
    u0, u1, kw = ENT[ekey(w)]
    ak.entrance(K, w, u0, u1, z=z, glass=GLASS, wall=mat, stone=PANEL, **{"frame": MULL, "top": z + 3.0, **kw})


def zone_at(p):
    for name, r, z, _ in ZONES:
        if ak.inside(p, r):
            return name, z
    return None, None


# ------------------------------------------------------------- facades ----
# Each style draws an outer wall u0..u1 from z0 up to top; g = bottom of the openings.
def f1967(K, w, z0, g, top, roof, u0=0.0, u1=None):
    """1967 cream precast: recessed ground glazing, upper glazing between deep precast fins under a
    deep fascia [seen sv_s4, sv_nw]."""
    u1 = w.L if u1 is None else u1
    zf = roof - 1.0                                                 # fascia bottom
    if u1 - u0 < 2.5 or zf - g < 2.0:
        w.quad(K, "lo", CREAM, u0, u1, z0, top)
        return
    m = 0.4
    if zf - g > 7.0:
        rows = [(g, g + 3.4), (g + 4.4, zf)]
    else:
        rows = [(g + (0.0 if g == z0 else 0.5), zf)]
    ak.punched(K, w, z0, top, CREAM, [(u0 + m, u1 - m, a, b) for a, b in rows], GLASS, depth=0.35,
               mullion=1.6, frame=MULL, u0=u0, u1=u1, mtag="hi")
    a, b = rows[-1]
    if b - a > 2.0:                                                 # deep precast fins
        n = max(1, round((u1 - u0 - 2 * m) / 1.3))
        for i in range(1, n):
            u = u0 + m + i * (u1 - u0 - 2 * m) / n
            w.box(K, "md", CREAM, u - 0.1, u + 0.1, a, b, -0.35, 0.05)
    ak.band(K, w, zf, top - 0.15, 0.25, CREAM, u0, u1)


# Wedge slabs: wall start -> (end point, top z at the start, at the end). S [seen sv_lobby, sv_lobby2: 6.8 falling
# to 5.45], N [lidar 7.3 falling to 6.5, shape inferred from the S side].
SLABS = {ekey(ak.Wall(OSM[a], OSM[b])): (OSM[b], za, zb) for a, b, za, zb in (
    (67, 68, 6.85, 5.45), (70, 71, 6.85, 5.45), (72, 73, 6.85, 5.45), (75, 76, 6.9, 5.8), (77, 78, 6.9, 5.8),
    (96, 98, 7.3, 6.5), (99, 100, 7.3, 6.5))}
SLOTS = {(14.7, -14.0), (24.7, -14.1), (34.5, -14.3), (44.4, -14.4), (35.1, 22.8), (25.2, 22.9)}


def solid(K, tag, mat, A, B):
    """Closed block between two matching quads A and B (lists of 4 points)."""
    c = [sum(p[i] for p in A + B) / 8 for i in range(3)]
    for f in (A, B, *([A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]] for i in range(4))):
        m = [sum(p[i] for p in f) / 4 - c[i] for i in range(3)]
        K.face(tag, mat, f, m)


def slab(K, a, b, za, zb):
    """Free-standing wedge slab: both ends lean towards b, the top falls from za to zb, the face leans back.
    Its foot starts 0.7 m before a (photo 0.2), so the glass of the slot always ends inside it."""
    w = ak.Wall(a, b)
    f = lambda o: [w.p(-0.7, o, 0), w.p(w.L + 0.7, o, 0), w.p(w.L + 1.25, o - 0.4, zb), w.p(0.05, o - 0.4, za)]
    solid(K, "lo", BLOCK, f(0.32), f(-0.6))         # 0.32: the face clears the roof edge at o = 0


def blade(K, a, b, za, zb, t=0.7, z0=0.0, mat=None):
    """Free-standing block pier from its front a to its back b, top falling from za to zb."""
    w = ak.Wall(a, b)
    f = lambda o: [w.p(0, o, z0), w.p(w.L, o, z0), w.p(w.L, o, zb), w.p(0, o, za)]
    solid(K, "lo", mat or BLOCK, f(t / 2), f(-t / 2))


def grid(K, w, z0, z1, u0, u1, pitch, rows):
    """Glazing of the 2002 wing: silver-beige bars at the given heights [seen sv_lobby2]."""
    ak.curtain(K, w, z0, z1, GLASS, PANEL, u0=u0, u1=u1, mullion=pitch, transoms=rows, bar=(0.09, 0.1))


def bay(K, w, g, top):
    """Main S entrance: glazed bay 8.6 m high, two lights, a broad post, four lights, a smooth end pier; two door
    pairs at the foot, solid up to 1.35 m, under a beige head [seen sv_lobby, sv_sw_2, Jun 2026]."""
    rows, head, zt = [3.26, 3.92, 4.58, 5.3, 7.55, 8.21], 2.67, top - 0.12
    L = w.L
    p0, p1, e = 1.55, 1.85, L - 0.55                                # post, end pier
    grid(K, w, head, zt, 0.0, p0, 0.78, rows)
    grid(K, w, head, zt, p1, e, 0.85, rows)
    for a, b in ((p0, p1), (e, L)):
        w.box(K, "lo", PANEL, a, b, g, zt, -0.1, 0.16)
    grid(K, w, g, head, 0.0, p0, 0.78, [])
    w.box(K, "lo", PANEL, 0, e, g, g + 1.35, 0.0, 0.025)
    for a, b in ((p1, (p1 + e) / 2), ((p1 + e) / 2, e)):
        ak.entrance(K, w, a, b, z=g, doors=2, leaf=0.74, top=head, recess=0.0, glass=GLASS, frame=PANEL, wall=PANEL, stone=PANEL)
    w.quad(K, "lo", PANEL, 0, L, 0, g)
    w.box(K, "md", PANEL, 0, L, head - 0.12, head + 0.06, 0.0, 0.14)
    w.box(K, "lo", PANEL, 0, L, zt, top + 0.08, -0.3, 0.16, back=True)


def ne_entrance(K, w, z0, g, top, roof):
    """NE entrance: plain wall, four pale leaves with transoms under a flat precast canopy, and above it a
    clerestory whose head climbs to a block post [seen sv_ne, May 2026]; the slot past the post is [inferred]."""
    a, b, post, zc, zr = 3.4, 7.6, 8.3, g + 3.55, top + 1.1
    w.quad(K, "lo", BLOCK, 0, a, z0, top)
    w.quad(K, "lo", PANEL, a, b, z0, g)
    ak.entrance(K, w, a, b, z=g, doors=4, leaf=0.95, top=g + 2.7, recess=0.4, glass=GLASS, frame=PANEL, wall=BLOCK, stone=PANEL)
    w.quad(K, "lo", BLOCK, a, b, g + 2.7, zc)
    w.box(K, "lo", CREAM, 0.6, post, g + 2.95, zc, 0.0, 1.3)
    P, n = w.p, (*w.n, 0)
    K.face("lo", GLASS, [P(a, 0, zc), P(b, 0, zc), P(b, 0, zr), P(a, 0, top)], n)
    for i in range(5):                                              # bars: verticals, then three rising with the head
        u = a + (b - a - 0.09) * i / 4
        w.box(K, "md", PANEL, u, u + 0.09, zc, top + (zr - top) * i / 4, 0.0, 0.1)
    for za, zb in ((zc, zc), (zc + 0.75, zc + 1.1), (zc + 1.5, zc + 2.2), (top - 0.12, zr - 0.12)):
        solid(K, "md", PANEL, [P(a, 0.0, za), P(b, 0.0, zb), P(b, 0.0, zb + 0.12), P(a, 0.0, za + 0.12)],
              [P(a, 0.08, za), P(b, 0.08, zb), P(b, 0.08, zb + 0.12), P(a, 0.08, za + 0.12)])
    K.face("lo", ROOF, [P(a, 0, top), P(b, 0, zr), P(b, -4.0, roof), P(a, -4.0, roof)], (0, 0, 1))   # roof behind the head
    w.box(K, "lo", BLOCK, b, post, z0, zr + 0.35, -4.0, 0.15, back=True)
    w.quad(K, "lo", BLOCK, post, w.L, z0, g)
    for c, d in ((0, a), (post, w.L)):
        w.box(K, "lo", PANEL, c, d, top, top + 0.08, -0.3, 0.05, back=True)
    grid(K, w, g, top, post, w.L, 1.1, [g + 0.9 * i for i in range(1, 6)])


def fblock(K, w, z0, g, top, roof):
    """2002 split-face buff block: wedge slabs, glazed slots between them, plain walls [seen sv_lobby2, sv_ne, ref1]."""
    k = ekey(w)
    if k in SLABS:
        w.quad(K, "lo", BLOCK, 0, w.L, z0, top, o=-0.55)            # wall behind the slab
        slab(K, w.a, *SLABS[k])
    elif k in SLOTS:                                                # 3 x 6 lights, 1 m wide
        rows = [g + (top - g) * i / 6 for i in range(1, 6)]
        w.quad(K, "lo", PANEL, 0, w.L, z0, g)
        holes = [ENT[k]] if k in ENT else []
        for a, b, *_ in holes:
            entrance(K, w, g, BLOCK)
            grid(K, w, 2.6, top, a, b, 1.6, [r for r in rows if r > 2.9])
        us = [0.0, *(u for h in holes for u in h[:2]), w.L]
        for a, b in zip(us[::2], us[1::2]):
            grid(K, w, g, top, a, b, 1.25, rows)
    elif k == ekey(ak.Wall(OSM[92], OSM[96])):
        ne_entrance(K, w, z0, g, top, roof)
    elif k == ekey(ak.Wall(OSM[80], OSM[81])):                      # window beside the S terrace [seen ref1]
        a, b = w.L - 4.0, w.L - 0.3
        ak.punched(K, w, z0, top, BLOCK, [(a, b, 1.9, 5.8)], GLASS, depth=0.12, mullion=0.93, frame=PANEL)
        for z in (2.6, 4.6, 5.2):
            w.box(K, "md", PANEL, a, b, z, z + 0.08, -0.12, -0.04)
    elif k in (ekey(ak.Wall(*E_S)), ekey(ak.Wall(*E_N))):           # terrace glazing [seen ref1]
        w.quad(K, "lo", BLOCK, 0, w.L, z0, 1.4)
        grid(K, w, 1.4, top, 0, w.L, 1.0, [2.4, 4.6, 5.3])
    elif abs(w.a[0] - 50.5) < 0.01 and w.L > 5:                     # foot of the E gable, see hall()
        pass
    else:
        w.quad(K, "lo", BLOCK, 0, w.L, z0, top)


def flat(w):
    """Walls that carry no parapet: the slab or metal wall in front stands higher, or the
    NE entrance draws its own."""
    return ekey(w) in SLABS or ekey(w) == ekey(ak.Wall(OSM[92], OSM[96])) or (abs(w.a[0] - 50.5) < 0.01 and w.L > 5)


def flow(K, w, z0, g, top, roof):
    w.quad(K, "lo", BLOCK, 0, w.L, z0, top)


def fpav(K, w, z0, g, top, roof):
    """N court pavilion: tall glazing in a silver grid, two short rows on top and one at the foot [seen sv_main_n]."""
    if w.L < 2.0:
        w.quad(K, "lo", CREAM, 0, w.L, z0, top)
        return
    w.quad(K, "lo", CREAM, 0, w.L, z0, g + 0.3)
    grid(K, w, g + 0.3, top - 0.15, 0, w.L, 1.65, [g + 1.1, top - 1.5, top - 0.8])
    w.quad(K, "lo", CREAM, 0, w.L, top - 0.15, top)


def fblank(K, w, z0, g, top, roof):
    """Blank precast with square panel joints and a flush grey door [seen sv_main_n]."""
    w.quad(K, "lo", CREAM, 0, w.L, z0, top)
    if w.L < 2.0:                                                   # return beside the dark slot
        return
    with K.tinted((0.45, 0.43, 0.4)):
        for z in (g + 1.0, g + 2.9, g + 4.8, g + 6.7):
            w.box(K, "hi", CREAM, 0, w.L, z, z + 0.03, 0.0, 0.01)
        for i in (1, 2, 3):
            w.box(K, "hi", CREAM, w.L * i / 4, w.L * i / 4 + 0.03, g, top, 0.0, 0.012)
    with K.tinted((0.86, 0.86, 0.84)):
        w.box(K, "md", PANEL, 3.7, 4.7, g, g + 2.3, 0.0, 0.05)


def n_entrance(K, w, z0, g, top, roof):
    """N court main entrance: four slim precast columns two storeys high in front of a dark glazed recess with
    the doors [seen sv_main_n, May 2026]; leaf count [inferred]. OSM node at u 4.4."""
    a, b, z1, d = 0.4, 7.0, g + 4.1, 1.3
    w.quad(K, "lo", CREAM, 0, a, z0, top)
    w.quad(K, "lo", CREAM, a, b, z0, g)
    w.quad(K, "lo", CREAM, a, b, z1, top)
    f1967(K, w, z0, g, top, roof, u0=b)
    P, t = w.p, (*w.t, 0)
    K.face("lo", PANEL, [P(a, 0, g), P(b, 0, g), P(b, -d, g), P(a, -d, g)], (0, 0, 1))
    K.face("lo", CREAM, [P(a, 0, z1), P(b, 0, z1), P(b, -d, z1), P(a, -d, z1)], (0, 0, -1))
    K.face("lo", CREAM, [P(a, 0, g), P(a, -d, g), P(a, -d, z1), P(a, 0, z1)], t)
    K.face("lo", CREAM, [P(b, 0, g), P(b, -d, g), P(b, -d, z1), P(b, 0, z1)], tuple(-c for c in t))
    i = ak.Wall(P(a, -d, 0)[:2], P(b, -d, 0)[:2])
    ak.entrance(K, i, 2.1, 5.9, z=g, doors=4, leaf=0.85, top=g + 3.0, recess=0.0, glass=GLASS, frame=MULL, wall=CREAM, stone=PANEL,
                opener=(1.6, 0.7))
    for u0, u1, za in ((0, 2.1, g), (5.9, i.L, g), (2.1, 5.9, g + 3.0)):
        ak.curtain(K, i, za, z1, GLASS, MULL, u0=u0, u1=u1, mullion=1.3)
    for u in (1.65, 3.25, 4.85, 6.45):
        w.box(K, "lo", CREAM, u - 0.32, u + 0.32, g, z1, -0.65, 0.0, back=True)


def sw_front(K):
    """SW front on v = VT: the entrance bay, and W of it a 12.9 m block wall with a tall glazed slot three lights wide, a smooth precast strip
    and the 14.9 m pier [seen sv_sw_2, sv_lobby, Jun 2026; lidar 14.8]."""
    bay(K, ak.Wall(OSM[64], OSM[66]), DZ, 9.0)
    e = ak.Wall(OSM[64], (XW, -19.26))                               # end of the 1967 block between pier and fascia
    e.quad(K, "lo", CREAM, 0, e.L, 8.5, 11.9)
    w, z0, z1 = ak.Wall(XY(UT, VT), XY(UP, VT)), 0.0, 12.9
    for a, b in ((0, 0.8), (3.5, 4.3)):
        w.box(K, "lo", BLOCK, a, b, z0, z1, -0.6, 0.0, back=True)
    w.box(K, "lo", PANEL, 4.3, 5.0, z0, z1 - 0.3, -0.6, -0.2, back=True)
    i = ak.Wall(w.p(0, -0.2, 0)[:2], w.p(5, -0.2, 0)[:2])
    grid(K, i, 3.8, z1 - 0.2, 0.8, 3.5, 0.9, [5.3, 6.2, 6.8, 7.42, 8.11, 10.2, 10.9, 11.6, 12.2])
    w.box(K, "lo", PANEL, 0.8, 3.5, z1 - 0.2, z1, -0.6, 0.0, back=True)
    K.face("lo", PANEL, [w.p(0.8, -0.6, 11), w.p(3.5, -0.6, 11), w.p(3.5, -0.6, z1 - 0.2), w.p(0.8, -0.6, z1 - 0.2)],
           (-w.n[0], -w.n[1], 0))
    low = ak.Wall(OSM[60], OSM[61])                                  # low wall in front, top falling E [seen sv_sw_2]
    blade(K, low.p(-0.4, 0.1, 0)[:2], low.p(low.L, 0.1, 0)[:2], 6.0, 4.5, t=0.6)
    blade(K, w.p(5.75, 0.35, 0)[:2], w.p(5.75, -3.9, 0)[:2], 14.9, 13.6, t=1.5)


def fannex(K, w, z0, g, top, roof):
    """N annex: block, a glazed band under the roof [inferred from sv_n2, sv_nw]."""
    if w.L < 3.0 or roof - 0.8 - g < 2.0:
        w.quad(K, "lo", BLOCK, 0, w.L, z0, top)
        return
    ak.punched(K, w, z0, top, BLOCK, [(0.6, w.L - 0.6, g, roof - 0.8)], GLASS, depth=0.2, mullion=1.5,
               frame=PANEL, mtag="hi")


def fnblock(K, w, z0, g, top, roof):
    """Later N/NW additions: split-face block, recessed ground glazing and an upper ribbon; the N end of
    the long W wall is blank [seen sv_nw]."""
    if w.L < 3.0 or roof - 0.9 - g < 6.0:
        w.quad(K, "lo", BLOCK, 0, w.L, z0, top)
        return
    a = 4.5 if w.L > 8.0 else 0.5
    ak.punched(K, w, z0, top, BLOCK, [(a, w.L - 0.5, g, g + 3.4), (a, w.L - 0.5, g + 4.6, roof - 0.9)],
               GLASS, depth=0.25, mullion=1.5, frame=PANEL, mtag="hi")


STYLE = {"w67": f1967, "annex": fannex, "lobby": fblock, "low": flow, "nblock": fnblock,
         "pav": fpav, "blank": fblank, "tall": flow}


def slot_wall(K, w, z0, g, top, roof):
    """Dark two-storey glazed slot with a precast spandrel, between pavilion and blank wall [seen sv_main_n]."""
    w.quad(K, "lo", GLASS, 0, w.L, z0, top - 1.0)
    w.quad(K, "lo", CREAM, 0, w.L, top - 1.0, top)
    w.box(K, "md", CREAM, 0, w.L, g + 1.9, g + 2.8, 0.0, 0.25)


def pieces(w):
    """Wall w cut where a corner of another zone touches it, so each piece has one neighbour."""
    us = {0.0, w.L}
    for _, r, _, _ in ZONES:
        for x, y in r:
            dx, dy = x - w.a[0], y - w.a[1]
            u = dx * w.t[0] + dy * w.t[1]
            if abs(dx * w.n[0] + dy * w.n[1]) < 0.05 and all(abs(u - c) > 0.05 for c in us) and 0 < u < w.L:
                us.add(u)
    us = sorted(us)
    return [w] if len(us) == 2 else [ak.Wall(w.p(a, 0, 0)[:2], w.p(b, 0, 0)[:2]) for a, b in zip(us, us[1:])]


def fascia(K, w, z0, top):
    """E end of the 1967 block over the entrance bay: dark glazing between precast fins under a 2 m deep
    fascia of smooth panels [seen sv_sw_2, sv_lobby, Jun 2026]."""
    zf = top - 2.0
    w.quad(K, "lo", GLASS, 0, w.L, z0, zf)
    for a, b in ak.spaced(w.L, 0.2, 1.3, 0.6):
        w.box(K, "hi", CREAM, a, b, z0, zf, 0.0, 0.3)
    w.box(K, "lo", CREAM, 0, w.L, zf, top - 0.01, 0.0, 0.5, bottom=CREAM)


def zones(K):
    for name, r, z, style in ZONES:
        top = z + PAR
        mat = CREAM if style in ("w67", "pav", "blank") or name == "l_sw" else BLOCK
        for w in (q for e in ak.walls(r) for q in pieces(e)):
            if w.L < 0.05:
                continue
            out = w.p(w.L / 2, 0.25, 0)[:2]
            nn, nz = zone_at(out)
            if name in ("w_s1", "l_sw") and nn in ("w_p2", None) and abs(V(out) - VT) < 0.6:   # sw_front() stands here
                continue
            if nz is None:                                          # outer facade (or onto the courtyard)
                f = STYLE[style]
                if name == "w_a" and ekey(w) == ekey(ak.Wall(OSM[24], OSM[26])):
                    f = n_entrance
                elif name == "w_a" and abs(w.a[1] - 16.9) < 0.01:
                    f = slot_wall
                if ekey(w) in ENT and style != "lobby":             # facade either side of and above the doors
                    u0, u1, _ = ENT[ekey(w)]
                    g = grade(out)
                    for a, b in ((0.0, u0), (u1, w.L)):
                        f(K, ak.Wall(w.p(a, 0, 0)[:2], w.p(b, 0, 0)[:2]), 0.0, g, top, z)
                    w.quad(K, "lo", mat, u0, u1, 0.0, g)
                    w.quad(K, "lo", mat, u0, u1, g + 3.0, top)
                    entrance(K, w, g, mat)
                else:
                    f(K, w, 0.0, grade(out), top, z)
                if style == "lobby" and flat(w):
                    continue
            elif nz < z:                                            # step down to a lower neighbour: no parapet there
                w.quad(K, "lo", mat, 0, w.L, nz, nz + PAR)
                if name in ("w_a", "w_s1") and nn == "l_sw" and w.L > 1:
                    fascia(K, w, nz + PAR, top)
                elif z - nz > 5.0 and style == "w67" and abs(w.a[0] - XW) > 0.01:
                    f1967(K, w, nz + PAR, nz + PAR, top, z)         # 1967 face above a low roof
                else:
                    w.quad(K, "lo", mat, 0, w.L, nz + PAR, top)
            else:
                continue
            w.quad(K, "lo", mat, 0, w.L, z, top, o=-0.3, facing=-1)       # parapet inner face
            with K.tinted(GREY):
                w.box(K, "lo", PANEL, 0, w.L, top, top + 0.08, -0.3, 0.05)     # coping
        K.poly("lo", ROOF, cut(r, vg(VT + 0.6)) if name == "w_s1" else r, z)     # the slot glass stands 0.2 m back


# --------------------------------------------------------------- upper ----
def upper(K):
    # square block: blank precast panels with one reveal [seen sv_w], parapet, raised NE strip [lidar]
    with K.tinted((0.85, 0.85, 0.91)):
        ak.prism(K, SQUARE, 11.0, SQ_ROOF + PAR, PANEL)
        for w in ak.walls(SQUARE):
            ak.band(K, w, 12.9, 13.02, 0.04, PANEL, 0.1, w.L - 0.1, tag="hi")
        ak.parapet(K, SQUARE, SQ_ROOF, PAR, PANEL, PANEL, ROOF)
        strip = [XY(u, v) for u, v in ((-34.9, -10.6), (-29.4, -10.6), (-29.4, 20.1), (-34.9, 20.1))]
        ak.prism(K, strip, SQ_ROOF, SQ_STRIP, PANEL, ROOF)
    tower = [XY(u, v) for u, v in ((-33.8, -21.7), (-28.7, -21.7), (-28.7, -13.7), (-33.8, -13.7))]
    ak.prism(K, tower, 11.0, 14.2, CREAM, ROOF)                     # stair tower [lidar]
    # metal-roofed cores (grey ribbed roofs in the aerial) [sat, lidar]
    for cx, cy, wx, wy in MONITORS:
        r = mk.rect(cx, cy, wx, wy)
        ak.prism(K, r, 11.0, CORE_TOP - 0.6, METAL)
        ak.loft(K, "lo", METAL, r, CORE_TOP - 0.6, mk.offset_ring(r, -0.6), CORE_TOP)
        K.poly("lo", METAL, mk.offset_ring(r, -0.6), CORE_TOP)
    for x0, y0, x1, y1, z in ((-11.0, 14.0, -5.5, 16.5, 13.3), (-7.0, 11.5, -5.0, 14.0, 13.6), (-4.0, 3.4, -0.2, 5.8, 13.6)):   # silver ducts
        ak.prism(K, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], 11.4, z, METAL, METAL, tag="hi")
    # dull grey-green hipped roof, its glazed lantern open to the NE [sat Sep 2026, lidar]
    top = [tuple(c + 0.3 * (v - c) for v, c in zip(p, ATRIUM_C)) for p in ATRIUM]
    with K.tinted((0.66, 0.65, 0.53)):
        ak.prism(K, ATRIUM, 11.0, 11.9, METAL)
        ak.loft(K, "lo", METAL, ATRIUM, 11.9, top, ATRIUM_TOP)
        ak.slab(K, mk.offset_ring(top, 0.2), LANTERN_TOP - 0.25, LANTERN_TOP, METAL)
    ak.prism(K, top, ATRIUM_TOP - 0.1, LANTERN_TOP - 0.25, GLASS)


def hall(K):
    """Hall box in brown-grey standing-seam metal; only the S walls lean [seen sv_lobby2, sv_ne, ref1]."""
    with K.tinted((0.63, 0.59, 0.47)):
        ak.loft(K, "lo", METAL, HALL_BOT, HALL_FOOT, HALL_TOP, HALL_ROOF + 0.15)
        ak.prism(K, [(19.0, -8.0), (23.6, -8.0), (23.6, -5.5), (19.0, -5.5)], 4.7, HALL_ROOF + 0.15, METAL)   # bump with the name board [sat, lidar]
    K.poly("lo", ROOF, HALL_TOP, HALL_ROOF + 0.1)
    K.poly("lo", ROOF, [(19.0, -8.0), (23.6, -8.0), (23.6, -5.9), (19.0, -5.9)], HALL_ROOF + 0.1)
    board = ak.Wall((19.6, -8.0), (23.0, -8.0))                      # name board [seen sv_lobby2, Jul 2026]
    board.box(K, "md", MULL, 0, 3.4, 8.9, 9.9, 0.0, 0.15)
    letters(Pen(K, CREAM), "MacEWAN HALL", board.p(1.7, 0.18, 9.22), 0.34, right=board.t, max_w=3.0)
    for cx in (17.8, 27.8):                                          # roof hatches [sat Sep 2026]
        ak.prism(K, mk.rect(cx, 4.7, 1.8, 1.8), HALL_ROOF, HALL_ROOF + 0.9, METAL, METAL, tag="hi")
    # E gable [seen ref1, 2013; sat Sep 2026]: pale foot with two doors, a block panel in front of the metal
    e = ak.Wall((50.5, 0.6), (50.5, 12.3))
    e.quad(K, "lo", PANEL, 0, e.L, 0, HALL_FOOT)
    e.box(K, "lo", BLOCK, 3.2, 9.3, 0.5, 6.05, -0.1, 0.7)
    with K.tinted((0.8, 0.8, 0.77)):
        for u in (2.0, 9.6):
            e.box(K, "hi", PANEL, u, u + 1.0, 1.4, 3.6, 0.0, 0.06)
    # four battered block blades, tops falling to the W, and the low walls that join them
    blade(K, (52.4, 0.75), (46.6, -2.8), 10.2, 8.6)
    blade(K, (56.3, -1.2), (48.6, -5.7), 7.0, 6.4)
    blade(K, (54.0, 11.0), (49.4, 13.9), 7.5, 7.0)
    blade(K, (56.6, 14.0), (48.1, 18.6), 7.6, 6.9)
    blade(K, OSM[84], OSM[85], 2.3, 2.3, t=0.5)
    blade(K, OSM[88], OSM[89], 2.35, 2.35, t=0.5)


def details(K):
    # rooftop units on the west roofs [lidar]
    for c, s, h in (((-20.5, -29.0), 6.5, 1.4), ((-14.0, 24.0), 2.0, 2.4)):
        ak.prism(K, mk.rect(*c, s, s * 0.7, 28.8), 11.4, 11.4 + h, METAL, METAL, tag="hi")
    # courtyard planter walls along its outer edges [seen sv_sw]
    for w in ak.walls(COURT):
        if w.L > 0.5 and ak.on_ring(w.p(w.L / 2, 0, 0)[:2], OSM):
            with K.tinted(GREY):
                w.box(K, "hi", PANEL, 0, w.L, 0, 1.0, -0.3, 0.0, back=True)


def build():
    K = ak.Kit()
    K.tint[BLOCK] = (1.0, 1.0, 0.95)
    K.tint[PANEL] = (0.82, 0.82, 0.74)   # pale beige [seen sv_sw_2, sv_lobby]
    K.tint[CREAM] = (0.97, 0.94, 0.86)
    K.tint[ROOF] = (1.0, 0.98, 0.93)    # beige gravel [sat Sep 2026]
    K.tint[GLASS] = (0.82, 0.79, 0.72)   # dark grey-green [seen sv_lobby2, sv_main_n]
    zones(K)
    upper(K)
    hall(K)
    sw_front(K)
    details(K)
    for fs in K.parts.values():                       # z 0 = viewer base (see DZ)
        fs[:] = [[(x, y, z - DZ) for x, y, z in f] for f in fs]
    return K


_bake_ao, _render_setup = mk.bake_ao, mk.render_setup


def bake_ao(obj, samples=64):
    """shortcut: modelkit's AO ground plane sits at z 0; lift the model so its old z 0 meets it (as ENB)."""
    obj.location.z += DZ
    try:
        _bake_ao(obj, samples)
    finally:
        obj.location.z -= DZ


def render_setup(*a, **kw):
    objs = _render_setup(*a, **kw)
    objs[0].location.z = -DZ                     # render ground at the old z 0
    return objs


mk.bake_ao, mk.render_setup = bake_ao, render_setup


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, 150.0, 35.0), (640, 480)), **CAMERAS}   # from the SSE: MSC hides the SW
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  osm="way/521659157", name="MacEwan Hall", storeys=3,
                  notes="z 0 = floor 01 = 1109.6 m (viewer base, NRCan HRDEM 2020 at the doors); heights from HRDEM LiDAR; "
                        "facades from UC Geospatial Street View spheres (Jun-Jul 2026) and a CC0 photo.")


if __name__ == "__main__":
    main()
