"""MH (MacEwan Hall) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
References and the [seen]/[lidar]/[sat]/[plan]/[inferred] marks: refpack/REFS.md.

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

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                         # committable reference photos in refs/
DZ = 0.35                        # viewer base - height datum below (m)

# ref1 (Daderot, CC0): E face of the 2002 hall wing from the E lawn, hand-placed (ground there z 0.9).
CAMERAS = {"ref1_daderot": (((92.0, 6.0, 2.3 - DZ), (50.0, 6.0, 8.9 - DZ), 35.0), (768, 512)),
           # eye-level entrance cameras: (loc, target, lens); z = door floor + 1.7 / 1.6, minus DZ
           "ent_n": (((-31.5, 13.5, 4.4 - DZ), (-29.9, 8.1, 4.0 - DZ), 20.0), (1024, 640)),
           "ent_s": (((-6.9, -29.0, 3.0 - DZ), (-10.4, -22.9, 2.2 - DZ), 20.0), (1024, 640)),
           "ent_sw": (((8.1, -32.2, 2.5 - DZ), (0.3, -22.8, 2.4 - DZ), 24.0), (1024, 640)),
           "ent_lobby": (((12.2, -25.2, 2.65 - DZ), (5.7, -17.4, 2.55 - DZ), 24.0), (1024, 640)),
           "ent_lobby2": (((9.1, -24.2, 2.5 - DZ), (16.7, -17.3, 2.4 - DZ), 24.0), (1024, 640)),
           "ent_ne": (((54.2, 31.9, 4.0 - DZ), (45.3, 26.9, 3.9 - DZ), 24.0), (1024, 640))}
# View-only checks (UC Geospatial photo spheres in Google Maps, Jun/Jul 2026; Esri imagery): never
# committed. Position from the pano URL; z = LiDAR ground at the pano + 2.5 m.
VIEWS = {"vo_sv_s1": ak.sv_cam(16.5, -41.3, 2.9 - DZ, 340, 10, 75, (768, 480)),
         "vo_sv_s4": ak.sv_cam(16.5, -41.3, 2.9 - DZ, 300, 20, 60, (768, 480)),
         "vo_sv_main_n": ak.sv_cam(-39.9, 27.9, 5.8 - DZ, 158, 0, 45, (768, 480)),   # sv_main_n.png
         "vo_sv_lobby2": ak.sv_cam(16.5, -41.3, 2.9 - DZ, 359, 0, 45, (768, 480)),   # sv_lobby2.png
         "vo_sv_ne2": ak.sv_cam(68.3, 37.5, 4.9 - DZ, 242, 0, 45, (768, 480)),       # sv_ne.png
         "vo_sv_nw": ak.sv_cam(-39.9, 27.9, 5.8 - DZ, 150, 5, 75, (768, 480)),
         "vo_sv_ne": ak.sv_cam(68.3, 37.5, 4.9 - DZ, 225, 5, 75, (768, 480)),
         "vo_top": (((-10.0, -5.0, 700.0), (-10.0, -4.999, 0.0), 194.0), (768, 600))}
LO_MERGE = {"cf_sandstone": "cf_precast_cream", "cf_concrete_grey": "cf_precast_cream",
            "cf_ribbed_dark": "cf_glass_blue", "cf_mullion_black": "cf_glass_blue",
            "cf_ribbed_silver": "cf_roof_gravel"}

# -------------------------------------------------------------------- BUILD ----
# MacEwan Hall: 1967 cream precast block in the west, on MSC's grid (rotated 28.8 deg), with a 31 m
# square upper block, a green hipped atrium roof and metal-roofed cores; the 2002 hall wing in the
# east: split-face buff block lobby walls in a sawtooth with glazed returns around a dark
# standing-seam hall box. Heights in this file are above MSC F1 (1109.25 m HRDEM): NRCan HRDEM 2020
# DSM + 0.2 m [lidar] unless marked. build() lowers the model by DZ so z 0 = floor 01 = 1109.6 m, the
# viewer base (data/floor_levels.json: 01 doors at grade, 0.25-0.36 above 1109.3); grade() keeps the
# ground-floor openings at or above that floor.
CREAM, BLOCK, PANEL = "cf_precast_cream", "cf_sandstone", "cf_concrete_grey"
GLASS, MULL, SEAM = "cf_glass_blue", "cf_mullion_black", "cf_ribbed_dark"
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

XW, XA, XA1, YA = 3.0, -3.1, 12.3, 26.0   # west block / hall wing split; N annex [lidar, OSM]
VC = -24.0                       # S courtyard (open, trees and planters) below this v [sat, Street View]
YS, YN = -7.5, 20.0              # hall box S and N walls [lidar]
# Zones: (name, ring, roof z, facade style). Walls rise PAR above the roof.
ZONES = [
    ("w_a", cut(OSM, xl(XW), yl(YA), vg(-11.0)), 11.4, "w67"),      # NW wing, square base, W wing, centre
    ("w_n", cut(OSM, xl(XA), yg(YA)), 11.4, "nblock"),          # stepped N wing in block [seen sv_nw]
    ("w_s1", cut(OSM, xl(XW), vg(VC), vl(-11.0), ug(-12.8)), 11.4, "w67"),
    ("w_s2", cut(OSM, xl(XW), vg(VC), vl(-11.0), ug(-47.0), ul(-18.7)), 11.4, "w67"),
    ("w_s3", cut(OSM, xl(XW), vg(-15.3), vl(-11.0), ug(-18.7), ul(-12.8)), 11.4, "w67"),
    ("w_p", cut(OSM, xl(XW), vg(VC), vl(-15.3), ug(-18.7), ul(-12.8)), 4.4, "low"),    # low block bay [seen sv_s4]
    ("w_sl", cut(OSM, xl(XW), vg(VC), vl(-11.0), ul(-47.0)), 7.3, "w67"),   # low wing at MSC
    ("annex", cut(OSM, xg(XA), xl(XA1), yg(YA)), 7.7, "annex"),
    ("l_s1", cut(OSM, xg(XW), yl(YS), xl(28.0)), 4.4, "lobby"),
    ("l_s2", cut(OSM, xg(XW), yl(YS), xg(28.0)), 5.6, "lobby"),
    ("l_m", cut(OSM, xg(XW), yg(YS), yl(YN)), 5.3, "lobby"),
    ("l_n1", cut(OSM, xg(XA1), yg(YN)), 5.9, "lobby"),
    ("l_n2", cut(OSM, xg(XW), xl(XA1), yg(YN), yl(YA)), 5.9, "lobby"),
]
COURT = cut(OSM, vl(VC), xl(XW))
assert all(len(r) >= 3 and simple(r) for _, r, _, _ in ZONES), "zone clip left a bridge"
_area = sum(mk.area(r) for _, r, _, _ in ZONES) + mk.area(COURT)
assert abs(_area - mk.area(OSM)) < 1.0, f"zones lose area {_area} vs {mk.area(OSM)}"

SQUARE = [XY(u, v) for u, v in ((-60.35, -10.9), (-29.0, -10.9), (-29.0, 20.4), (-60.35, 20.4))]
SQ_ROOF, SQ_STRIP = 14.7, 15.6   # square roof; raised NE strip [lidar]
HALL = [(3.05, YS + 0.05), (48.3, YS + 0.05), (50.3, YS + 2.05), (50.3, YN - 2.05), (48.3, YN - 0.05), (3.05, YN - 0.05)]
HALL_EAVE, HALL_ROOF = 8.6, 9.8  # standing-seam walls lean in above the eave [seen ref1, lidar]
CORE = [(-12.0, -8.5), (-3.6, -8.5), (-3.6, 13.0), (-23.0, 13.0), (-23.0, 7.0), (-12.0, 7.0)]   # [lidar]
CORE_TOP = 15.3
ATRIUM_C, ATRIUM_TOP, LANTERN_TOP = (-19.5, -5.0), 16.2, 17.2   # green hipped roof [sat, lidar]
SW_PIERS = (-12.8, -8.75)        # u of the tall piers at the SW hall-wing entrance, on v = -20.2 [seen sv_s1]


def grade(p):
    """Ground beside the walls: plane fitted to the HRDEM DTM 2.5 m outside the footprint (rms 0.7 m);
    the site rises ~3.5 m to the N. Walls start at z 0 (buried part hidden); openings start here, at
    floor 01 (DZ) at the least."""
    g = 1.81 - 0.0149 * p[0] + 0.0437 * p[1]
    return DZ if g < 0.6 else min(g, 3.8)


# Entrances: wall start (rounded) -> (u0, u1, kwargs for ak.entrance). Door floor = grade(), top 3.0 m above
# it (or the portal transom). Positions: OSM entrance nodes snapped to zone walls [seen in OSM]. Looks:
# SW portal, lobby S, NE, N main [seen sv 2026-06/05, SHOTS.md]; S main (-11.6,-23.6) [inferred], no photo.
# Tags and node ids in refpack/REFS.md. Canopy dz = canopy top above the door floor.
PALE = dict(frame=PANEL)         # pale grey/aluminium frames on the 2002 wing [seen sv_lobby, sv_sw_2]
ENT = {
    (-31.6, 8.1): (0.4, 4.2, dict(doors=4, leaf=0.85, opener=(4.8, 0.7),   # main, level 1, N face of the 1967 block: 3-4 dark door bays
                           canopy=dict(out=1.5, dz=3.4, thick=0.3, u=(0.0, 4.6), mat=CREAM,   # flat canopy on slim cream columns [seen sv_main_n]
                                       cols=[0.3, 1.5, 2.7, 3.9]))),
    (-11.6, -23.6): (0.3, 2.5, dict(doors=2)),                          # main, level 0, S face
    (-1.5, -23.8): (1.0, 3.1, dict(doors=2, recess=0.0, **PALE)),  # SW portal between the tall piers, flush pale-grey pair, no canopy/steps [seen sv_lobby, sv_sw_2]
    (4.3, -18.1): (0.5, 2.45, dict(doors=1, recess=0.0, **PALE)),       # lobby S: tall grey glazed single door in the slot between the tilted slabs [seen sv_lobby2]
    (16.1, -16.3): (0.4, 1.8, dict(doors=1, recess=0.0, **PALE)),       # lobby S, E return: grey glazed door [inferred, sv_lobby2 unconfirmed]
    (45.8, 25.5): (0.3, 2.6, dict(doors=2, recess=0.1, frame=BLOCK)),  # lobby NE, level 0: pair with transom, cream/tan frames, level pavement [seen sv_ne]
}


def ekey(w):
    return round(w.a[0], 1), round(w.a[1], 1)


def entrance(K, w, z, top, mat, top_z=None):
    u0, u1, kw = ENT[ekey(w)]
    kw = dict(kw, frame=kw.get("frame", MULL))
    if "canopy" in kw:
        kw["canopy"] = dict(kw["canopy"], z=z + kw["canopy"]["dz"])
        del kw["canopy"]["dz"]
    ak.entrance(K, w, u0, u1, z=z, top=z + 3.0 if top_z is None else top_z, glass=GLASS,
                wall=mat, stone=PANEL, **kw)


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


def fblock(K, w, z0, g, top, roof):
    """2002 split-face buff block; short sawtooth returns glazed nearly full height [seen ref1, sv_s1, sv_ne];
    long walls are tilted slabs."""
    if 1.5 <= w.L <= 6.2 and roof - 0.6 - g > 2.5:
        w.quad(K, "lo", BLOCK, 0, w.L, z0, g)
        ak.curtain(K, w, g, roof - 0.6, GLASS, MULL, mullion=1.4, transoms=[g + 2.8])
        w.quad(K, "lo", BLOCK, 0, w.L, roof - 0.6, top)
    elif w.L > 6.2 and roof - z0 < 6.0 and ekey(w) not in ENT:        # long slabs lean back 0.5 m [seen sv_lobby, sv_lobby2]
        P, n = w.p, (*w.n, 0.2)
        K.face("lo", BLOCK, [P(0, 0, z0), P(w.L, 0, z0), P(w.L, -0.5, top), P(0, -0.5, top)], n)
    else:
        w.quad(K, "lo", BLOCK, 0, w.L, z0, top)


def flow(K, w, z0, g, top, roof):
    w.quad(K, "lo", BLOCK, 0, w.L, z0, top)


def fannex(K, w, z0, g, top, roof):
    """N annex: block, a glazed band under the roof [inferred from sv_n2, sv_nw]."""
    if w.L < 3.0 or roof - 0.8 - g < 2.0:
        w.quad(K, "lo", BLOCK, 0, w.L, z0, top)
        return
    ak.punched(K, w, z0, top, BLOCK, [(0.6, w.L - 0.6, g, roof - 0.8)], GLASS, depth=0.2, mullion=1.5,
               frame=MULL, mtag="hi")


def sw_entrance(K, w, z0, g, top, roof):
    """SW hall-wing entrance on the v = -20.2 edge: tall glazing between two block piers [seen sv_s1]."""
    e0, e1, _ = ENT[ekey(w)]
    for a, b in ((0.7, e0), (e1, w.L - 0.7)):
        ak.curtain(K, w, 0, roof, GLASS, PANEL, u0=a, u1=b, mullion=1.3, transoms=[3.6, 4.5, 8.9])
    ak.curtain(K, w, 3.6, roof, GLASS, PANEL, u0=e0, u1=e1, mullion=1.3, transoms=[4.5, 8.9])
    entrance(K, w, g, top, BLOCK, top_z=3.6)                         # doors under the first transom [inferred]
    w.quad(K, "lo", BLOCK, 0, 0.7, 0, top)
    w.quad(K, "lo", BLOCK, w.L - 0.7, w.L, 0, top)
    w.quad(K, "lo", BLOCK, 0.7, w.L - 0.7, roof, top)


def fnblock(K, w, z0, g, top, roof):
    """Later N/NW additions: split-face block, recessed ground glazing and an upper ribbon; the N end of
    the long W wall is blank [seen sv_nw]."""
    if w.L < 3.0 or roof - 0.9 - g < 6.0:
        w.quad(K, "lo", BLOCK, 0, w.L, z0, top)
        return
    a = 4.5 if w.L > 8.0 else 0.5
    ak.punched(K, w, z0, top, BLOCK, [(a, w.L - 0.5, g, g + 3.4), (a, w.L - 0.5, g + 4.6, roof - 0.9)],
               GLASS, depth=0.25, mullion=1.5, frame=MULL, mtag="hi")


STYLE = {"w67": f1967, "annex": fannex, "lobby": fblock, "low": flow, "nblock": fnblock}


def is_nw_block(w):
    """W-facing walls of the NW wing at x ~ -27 (block, not precast) [seen sv_nw]."""
    return w.t[1] < -0.99 and -28.0 < w.a[0] < -26.0


def is_sw_entrance(w):
    b = w.p(w.L, 0, 0)[:2]
    return abs(V(w.a) + 20.2) < 0.4 and abs(V(b) + 20.2) < 0.4 and abs(U(w.a) - SW_PIERS[0]) < 0.3


def zones(K):
    for name, r, z, style in ZONES:
        top = z + PAR
        mat = CREAM if style == "w67" else BLOCK
        for w in ak.walls(r):
            if w.L < 0.05:
                continue
            out = w.p(w.L / 2, 0.25, 0)[:2]
            nn, nz = zone_at(out)
            if nz is None:                                          # outer facade (or onto the courtyard)
                f = sw_entrance if is_sw_entrance(w) else fnblock if is_nw_block(w) else STYLE[style]
                if ekey(w) in ENT and f is not sw_entrance:        # facade either side of and above the doors
                    u0, u1, _ = ENT[ekey(w)]
                    g = grade(out)
                    for a, b in ((0.0, u0), (u1, w.L)):
                        f(K, ak.Wall(w.p(a, 0, 0)[:2], w.p(b, 0, 0)[:2]), 0.0, g, top, z)
                    w.quad(K, "lo", mat, u0, u1, 0.0, g)
                    w.quad(K, "lo", mat, u0, u1, g + 3.0, top)
                    entrance(K, w, g, top, mat)
                else:
                    f(K, w, 0.0, grade(out), top, z)
            elif nz + PAR < top:                                    # step down to a lower neighbour
                if z - nz > 5.0 and style == "w67" and not ak.inside(out, HALL):
                    f1967(K, w, nz + PAR, nz + PAR, top, z)         # 1967 face above a low roof
                else:
                    w.quad(K, "lo", mat, 0, w.L, nz + PAR, top)
            else:
                continue
            w.quad(K, "lo", mat, 0, w.L, z, top, o=-0.3, facing=-1)       # parapet inner face
            w.box(K, "lo", PANEL, 0, w.L, top, top + 0.08, -0.3, 0.05)     # coping
        K.poly("lo", ROOF, r, z)


# --------------------------------------------------------------- upper ----
def upper(K):
    # square block: blank precast panels with one reveal [seen sv_w], parapet, raised NE strip [lidar]
    with K.tinted((0.93, 0.91, 0.86)):
        ak.prism(K, SQUARE, 11.0, SQ_ROOF + PAR, PANEL)
        for w in ak.walls(SQUARE):
            ak.band(K, w, 12.9, 13.02, 0.04, PANEL, 0.1, w.L - 0.1, tag="hi")
        ak.parapet(K, SQUARE, SQ_ROOF, PAR, PANEL, PANEL, ROOF)
        strip = [XY(u, v) for u, v in ((-34.9, -10.6), (-29.4, -10.6), (-29.4, 20.1), (-34.9, 20.1))]
        ak.prism(K, strip, SQ_ROOF, SQ_STRIP, PANEL, ROOF)
    tower = [XY(u, v) for u, v in ((-33.8, -21.7), (-28.7, -21.7), (-28.7, -13.7), (-33.8, -13.7))]
    ak.prism(K, tower, 11.0, 14.2, CREAM, ROOF)                     # stair tower [lidar]
    # metal-roofed cores (grey ribbed roofs in the aerial) [sat, lidar]
    ak.prism(K, CORE, 11.0, CORE_TOP - 0.6, CREAM)
    ak.loft(K, "lo", METAL, CORE, CORE_TOP - 0.6, mk.offset_ring(CORE, -0.6), CORE_TOP)
    K.poly("lo", METAL, mk.offset_ring(CORE, -0.6), CORE_TOP)
    # green hipped atrium roof with a glazed lantern [sat, lidar]
    base, top = mk.rect(*ATRIUM_C, 12.0, 12.0, 28.8), mk.rect(*ATRIUM_C, 4.0, 4.0, 28.8)
    with K.tinted((0.55, 0.75, 0.62)):
        ak.prism(K, base, 11.0, 11.9, METAL)
        ak.loft(K, "lo", METAL, base, 11.9, top, ATRIUM_TOP)
        ak.slab(K, mk.rect(*ATRIUM_C, 4.4, 4.4, 28.8), LANTERN_TOP - 0.3, LANTERN_TOP, METAL)
    ak.prism(K, mk.rect(*ATRIUM_C, 3.6, 3.6, 28.8), ATRIUM_TOP, LANTERN_TOP - 0.3, GLASS)


def hall(K):
    """Hall box: dark standing-seam metal leaning in above the eave [seen ref1, sv_s1, sv_ne]."""
    inner = mk.offset_ring(HALL, -1.0)
    for w in ak.walls(HALL):
        if w.a[0] < 3.1 and abs(w.t[0]) < 0.1:                       # W wall is inside the west block
            continue
        w.quad(K, "lo", SEAM, 0, w.L, 5.0, HALL_EAVE)
    ak.loft(K, "lo", SEAM, HALL, HALL_EAVE, inner, HALL_ROOF)
    K.poly("lo", ROOF, inner, HALL_ROOF)
    for cx in (20.4, 30.2):                                          # rooftop units [sat, lidar]
        ak.prism(K, mk.rect(cx, 5.6, 2.4, 2.4), HALL_ROOF, HALL_ROOF + 1.1, METAL, METAL, tag="hi")


def details(K):
    # tall block piers: E recess [seen ref1; heights from the photo, LiDAR does not resolve them],
    # SW entrance [seen sv_s1, lidar 13.5]
    piers = [((56.0, -1.9), 10.0, 30.0), ((56.1, 13.6), 7.6, 30.0)]
    piers += [(XY(u, -20.0), 13.6, 28.8) for u in SW_PIERS]
    for c, h, ang in piers:
        with K.tinted((0.96, 0.96, 0.94)):
            ak.prism(K, mk.rect(*c, 1.4, 1.2, ang), 0, h, BLOCK, PANEL)
    # rooftop units on the west roofs [lidar]
    for c, s, h in (((-56.0, -3.0), 4.0, 1.6), ((-12.0, 20.0), 3.0, 1.2), ((-40.0, 9.0), 3.0, 1.2)):
        ak.prism(K, mk.rect(*c, s, s * 0.7, 28.8), 11.4, 11.4 + h, METAL, METAL, tag="hi")
    # courtyard planter walls along its outer edges [seen sv_sw]
    for w in ak.walls(COURT):
        if w.L > 0.5 and ak.on_ring(w.p(w.L / 2, 0, 0)[:2], OSM):
            w.box(K, "hi", PANEL, 0, w.L, 0, 1.0, -0.3, 0.0, back=True)


def build():
    K = ak.Kit()
    K.tint[BLOCK] = (0.96, 0.94, 0.89)
    K.tint[CREAM] = (0.97, 0.94, 0.86)
    K.tint[ROOF] = (0.92, 0.94, 0.97)   # aerial roofs read light neutral grey [sat]
    zones(K)
    upper(K)
    hall(K)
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
