"""MT (MacKimmie Tower) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/MT/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Remodel 2026-12-21: flat leaning glass lights with two staggered awning-window rows per storey, six broad piers per face
on a stepped plinth, clear green skirt, PV rows and rim ring on the roof, from Street View Jun/Sep 2026 and the City
aerial of Sep 2026 (refpack/REFS.md).
Outputs in OUT: MT.blend, MT.glb (hi), MT_md.glb, MT_lo.glb, meta.json, renders/.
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
REFS = 0                         # no free-licence photo of the re-clad tower (refs/SOURCES.md)
DZ = 0.36                        # viewer base - height datum below (m)
CAMERAS = {}
# View-only (Google Street View, UC Geospatial, Jul 2026): 1280x800 screenshots in refs/view_only/.
# Camera z = LiDAR ground at the pano + 2.5 m - 2.0 m (heights here: 0 = datum + 2.0), then - DZ.
VIEWS = {
    "vo_svC": ak.sv_cam(64.6, -131.6, 1.1 - DZ, 330.0, 15.0, 45.0, (1280, 800)),
    # sv26_NE.png, Jun 2026: position and heading fitted to the piers, 4 m from the pano point
    "vo_NE": ak.sv_cam(46.6, 13.1, 1.6 - DZ, 246.1, 25.4, 90.0, (1280, 720)),
    # sv26_svC.png, Jun 2026
    "vo_svC26": ak.sv_cam(64.6, -131.6, 1.1 - DZ, 330.0, 12.0, 50.0, (1280, 720)),
    # sv_S_zoom.png, Sep 2026: the viewer snapped to another pano; position and heading fitted to eight piers
    "vo_S_zoom": ak.sv_cam(-8.4, -48.7, 2.5, 348.9, 0.0, 45.0, (1280, 577)),
    "vo_svA": ak.sv_cam(58.0, 124.6, 3.6 - DZ, 190.0, 22.0, 75.0, (1280, 800)),
    # Knippers Helbig photo (all rights reserved), long lens from the ENE; hand-set camera from the old model
    "vo_kh_142621": (((166.3, 35.3, 1.6 - DZ), (-3.3, 47.2, 34.0 - DZ), 25.0), (1920, 810)),
    "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 500.0), (900, 900)),
}
LO_MERGE = {"cf_mullion_silver": "cf_concrete_grey", "cf_metal_white": "cf_concrete_grey", "cf_roof_grey": "cf_concrete_grey",
            "cf_mullion_black": "cf_glass_dark"}

# -------------------------------------------------------------------- BUILD ----
# MacKimmie Tower after the 2017-2019 DIALOG deep retrofit: 1972 concrete tower kept, two floors
# added (16), re-clad in a double skin. Outer layer [seen sv26_NE, sv26_svC Jun 2026, sv_S_zoom Sep 2026]:
# a flat wall of clear reflective lights that lean one light width per storey, an awning window as wide as its
# light at the foot of each panel, neighbouring lights 0.95 m out of step (two staggered window rows per storey).
# At the rounded corners the leaning lights fold into long narrow triangles.
# Footprint: rounded square fitted to OSM way/4973052 in the tower axes. Heights: NRCan LiDAR 2020,
# in this file above datum + 2.0 m = 1108.44 m asl (ground on the E, S and W sides). build() lowers the
# model by DZ so z 0 = 1108.8 m asl, the viewer base (F01 flush with HNSC F1, data/floor_levels.json).
ANG = math.radians(29.8)         # tower axes (OSM NW face)
U_EXT, V_EXT = (-19.0, 21.04), (-22.26, 17.44)   # OSM extents along / across the axes
F1 = 3.9                         # bottom edge of the skin = top of the piers [fitted on sv26_NE, scale from the piers and sv26_svC]
SKIRT = 5.0                      # clear green light without windows up to here [seen sv26_NE, sv_S_zoom]
ST, L0 = 3.94, 7.0               # storey; foot of the first window row [fitted on sv26_NE: 14 storeys to the row 3.6 under the rim]
STAG = 0.95                      # the other window row sits this far lower [same fit]
WIN_H, WIN_OUT = 0.75, 0.28      # awning window height, opening at its foot [sv26_svC; opening by eye]
Z_DECK = 63.6                    # roof deck inside the skin parapet [lidar 63.3-64.0]
TOP = 65.8                       # top of the skin parapet [lidar rim 65.5-65.9]
R0, Z_RND = 3.5, 40.0          # corner radius below Z_RND; it grows (quadratic) to R_TOP at the top
R_TOP = (10.0, 10.0, 10.0, 10.0)     # E, N, W, S corners [aerial Sep 2026: all four about 10 m]
NP = 92                          # lights round the tower (~1.67 m) [sv26_svC: a window every 3.36 m per row]
RECESS = 2.4                     # ground-storey glazing behind the skin line, just behind the piers [seen sv_S_zoom]
NPIER, PIER_W, PIER_D, PITCH = 6, 1.15, 1.85, 6.3   # per face [fitted on sv26_NE and sv_S_zoom together: 6.27 pitch, 1.12 x 1.87]
PIER_O = 0.25                    # pier front behind the skin line [same fit]
PIER_TINT = (0.86, 0.86, 0.86)
GLASS = "cf_glass_clear"
GLASS_TINT = (0.78, 0.81, 0.83)  # neutral clear glass, slightly blue [sv26_NE, sv26_svC]
SKIRT_TINT = (0.88, 0.98, 0.93)
FLOOR = 0.47                     # ground floor above the plaza: 3 steps [seen sv_S_zoom, sv26_NE]; > DZ + 0.1, or check:ground
                                 # takes the foot of the glazing for the foot of the building
RECESS_NE = 3.5                  # NE face: deep colonnade [sv26_NE: tables between piers and glass]
# HNSC wing on the NW face. models/HNSC parapet is 20.5 above the shared viewer base, so 20.5 + DZ here;
# HNSC_TOP is 0.1 over it. Skin rows up to the storey line 20.6 here (20.24 after the shift) are left
# out over HNSC; the next row overlaps its parapet. The 2020 LiDAR predates HNSC (cleared site, crane).
HNSC_U, HNSC_TOP = (-10.4, 11.94), 20.6 + DZ


# Sunken well in the notch between HNSC and MT's W corner: the 2020 LiDAR ground drops to 2.4 m under base around world
# (59, 46). The concrete plinth is carried down into it [lidar]; the wall there is not photographed [inferred].
# Depth under the viewer base (m), 2 m grid, world x 50..68 east, z 40..54 south; MT origin is world (76.44, 56.08).
PIT_W, PIT_X0, PIT_Z0 = (76.44, 56.08), 50.0, 40.0
PIT = [[0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
       [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
       [0.0, 0.0, 0.6, 1.4, 1.2, 1.0, 0.4, 0.0, 0.0, 0.0],
       [0.0, 0.0, 0.8, 2.0, 2.4, 2.2, 1.6, 0.6, 0.0, 0.0],
       [0.0, 0.0, 0.4, 1.5, 2.2, 2.0, 0.9, 0.0, 0.0, 0.0],
       [0.0, 0.0, 0.0, 0.8, 1.4, 1.0, 0.4, 0.0, 0.0, 0.0],
       [0.4, 0.0, 0.0, 0.4, 0.4, 0.0, 0.0, 0.0, 0.0, 0.0],
       [0.4, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]]


def pit(x, y):
    """Ground depth under the viewer base at model (x, y), bilinear on PIT."""
    fx, fz = (PIT_W[0] + x - PIT_X0) / 2, (PIT_W[1] - y - PIT_Z0) / 2
    if not (0 <= fx < 9 and 0 <= fz < 7):
        return 0.0
    i, j = int(fx), int(fz)
    tx, tz = fx - i, fz - j
    top = PIT[j][i] * (1 - tx) + PIT[j][i + 1] * tx
    bot = PIT[j + 1][i] * (1 - tx) + PIT[j + 1][i + 1] * tx
    return top * (1 - tz) + bot * tz


def radius(z):
    t = max(0.0, (z - Z_RND) / (TOP - Z_RND))
    return tuple(R0 + (r - R0) * t * t for r in R_TOP)


def xy(u, v):
    return (u * math.cos(ANG) - v * math.sin(ANG), u * math.sin(ANG) + v * math.cos(ANG))


# Review cameras: S corner close up; eye level in front of the two doors
CAMERAS["ent_SE"] = (((*xy(-12.7, V_EXT[0] - 11.0), 1.7 - DZ), (*xy(-12.7, V_EXT[0] + 1.5), 1.2 - DZ), 26.0), (1024, 640))
VIEWS["chk_S"] = (((*xy(-30.0, -36.0), 4.0), (*xy(-16.5, -20.0), 5.0), 30.0), (900, 640))
CAMERAS["ent_NE"] = (((*xy(U_EXT[1] + 9.0, -2.4 - 4.5), 1.7 - DZ), (*xy(U_EXT[1] - 3.5, -2.4), 1.5 - DZ), 30.0), (1024, 640))


def uv(p):
    return (p[0] * math.cos(ANG) + p[1] * math.sin(ANG), -p[0] * math.sin(ANG) + p[1] * math.cos(ANG))


def rr_point(f, r, ue=U_EXT, ve=V_EXT):
    """Point at perimeter fraction f (CCW from the middle of the SE side) of a rounded rectangle in the
    tower axes; r = corner radii (E, N, W, S) or one radius."""
    e, n, w, s_ = (r,) * 4 if isinstance(r, (int, float)) else r
    (u0, u1), (v0, v1) = ue, ve
    q = [math.pi * c / 2 for c in (e, n, w, s_)]
    segs = [((u0 + s_, v0), (1, 0), u1 - u0 - s_ - e), ((u1 - e, v0 + e), -90, q[0], e),
            ((u1, v0 + e), (0, 1), v1 - v0 - e - n), ((u1 - n, v1 - n), 0, q[1], n),
            ((u1 - n, v1), (-1, 0), u1 - u0 - n - w), ((u0 + w, v1 - w), 90, q[2], w),
            ((u0, v1 - w), (0, -1), v1 - v0 - w - s_), ((u0 + s_, v0 + s_), 180, q[3], s_)]
    P = sum(g[2] for g in segs)
    s = (f * P + segs[0][2] / 2) % P
    for k, g in enumerate(segs):
        p, d, L = g[:3]
        if s <= L or k == 7:
            if k % 2 == 0:
                return xy(p[0] + d[0] * s, p[1] + d[1] * s)
            t = math.radians(d + 90 * min(s / L, 1.0))
            return xy(p[0] + g[3] * math.cos(t), p[1] + g[3] * math.sin(t))
        s -= L


def edge(i, z):
    """3D point on joint i of the skin at height z: joints lean one light to the left (seen from outside) per storey."""
    return (*rr_point((i + 0.5 - (z - L0) / ST) / NP, radius(z)), z)


def side_ring(r, ins=(0, 0, 0, 0), extra=(), n=3):
    """Rounded square with one edge per straight side and n points inside each corner; ins = inset of the SE, NE,
    NW, SW sides, extra = u positions of more points on the NW side."""
    u0, u1, v0, v1 = U_EXT[0] + ins[3], U_EXT[1] - ins[1], V_EXT[0] + ins[0], V_EXT[1] - ins[2]
    pts = []
    for k, (cu, cv, rr) in enumerate(((u1, v0, r[0]), (u1, v1, r[1]), (u0, v1, r[2]), (u0, v0, r[3]))):
        su, sv = (1 if cu == u1 else -1), (1 if cv == v1 else -1)
        for q in range(n + 2):
            t = math.radians(-90 + 90 * k + 90 * q / (n + 1))
            pts.append((cu - su * rr + rr * math.cos(t), cv - sv * rr + rr * math.sin(t)))
        if k == 1:
            pts += [(min(max(u, u0 + r[2]), u1 - r[1]), v1) for u in extra]
    return [xy(*p) for p in pts]


def in_hnsc(p):
    u, v = uv(p)
    return HNSC_U[0] < u < HNSC_U[1] and v > V_EXT[1] - 1.0


def uv_rect(u0, u1, v0, v1):
    return [xy(u0, v0), xy(u1, v0), xy(u1, v1), xy(u0, v1)]


def out(a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dy)
    return (dy / L, -dx / L, 0.0)


def lerp(a, b, t):
    return tuple(p + (q - p) * t for p, q in zip(a, b))


def joint(K, a, b, n, w=0.035, o=0.03):
    """Dark joint strip on the glass from a to b."""
    d = [q - p for p, q in zip(a, b)]
    L = math.hypot(*d)
    s = [w * c / L for c in (n[1] * d[2] - n[2] * d[1], n[2] * d[0] - n[0] * d[2], n[0] * d[1] - n[1] * d[0])]
    K.face("hi", "cf_mullion_black", [tuple(p[i] + k * s[i] + o * n[i] for i in range(3)) for p, k in ((a, -1), (b, -1), (b, 1), (a, 1))], n)


def window(K, bl, br, tl, tr, n, h):
    """Awning window at the foot of a panel, hinged at its head and open at its foot."""
    H = tl[2] - bl[2]
    push = lambda p, o, z=0.0: (p[0] + n[0] * o, p[1] + n[1] * o, p[2] + z)
    at = lambda a, t, z: lerp(lerp(bl, tl, z / H), lerp(br, tr, z / H), a + (1 - 2 * a) * t)
    q = [push(at(0.03, t, z), o) for t, z, o in ((0, 0.04, WIN_OUT), (1, 0.04, WIN_OUT), (1, h, 0.04), (0, h, 0.04))]
    K.face("md", "cf_metal_white", q, n)
    g = [lerp(lerp(q[0], q[3], c), lerp(q[1], q[2], c), a) for a, c in ((0.08, 0.15), (0.92, 0.15), (0.92, 0.85), (0.08, 0.85))]
    K.face("md", GLASS, [push(p, 0.035, 0.01) for p in g], n)
    a, b = at(0.03, 0, 0.04), at(0.03, 1, 0.04)
    K.face("hi", "cf_glass_dark", [a, b, q[1], q[0]], (0, 0, -1))


def skin(K):
    """Outer glass skin: NP leaning strips of lights, each strip a stack of storey-high panels."""
    feet = [[L0 + ST * k for k in range(15)], [L0 + ST * k - STAG for k in range(1, 16)]]    # even, odd strips
    for i in range(NP):
        brk = [F1, SKIRT, *feet[i % 2], TOP]
        other = feet[1 - i % 2]
        for k, (z0, z1) in enumerate(zip(brk, brk[1:])):
            cut = all(in_hnsc(edge(j, z)) for j in (i, i + 1) for z in (z0, z1))     # behind or over the HNSC wing
            if cut and z1 <= HNSC_TOP + 0.05:
                continue
            clipped = cut and z0 < HNSC_TOP
            if clipped:
                z0 = HNSC_TOP
            bl, br, tl, tr = edge(i, z0), edge(i + 1, z0), edge(i, z1), edge(i + 1, z1)
            mids = [z for z in other if z0 + 0.01 < z < z1 - 0.01]
            n = out(bl, br)
            tint = SKIRT_TINT if k == 0 else [c * (0.92 + 0.08 * ((i * 7 + k * 5) % 11) / 10) for c in GLASS_TINT]
            flat = max(abs(sum((p[c] - bl[c]) * n[c] for c in (0, 1))) for p in (tl, tr)) < 0.005
            with K.tinted(tint):
                if flat:
                    K.face("md", GLASS, [bl, br, tr, tl], n)
                else:                                     # corner: foot triangle and head triangle fold apart
                    lm, rm = [edge(i, z) for z in mids], [edge(i + 1, z) for z in mids]
                    for a, b in zip([bl, *lm], [*lm, tl]):
                        K.face("md", GLASS, [a, br, b], n)
                    for a, b in zip([br, *rm], [*rm, tr]):
                        K.face("md", GLASS, [a, b, tl], n)
            joint(K, bl, tl, n)
            if k < 2:                                     # higher up the window foot hides it
                joint(K, bl, br, n)
            if k >= 2 and not clipped:
                window(K, bl, br, tl, tr if flat else tl, n, min(WIN_H, z1 - z0 - 0.05))
    # dark inner facade behind the skin: closes hairline gaps between lights
    zs = [F1, Z_RND, 52.0, 60.0, TOP - 0.1]
    for z0, z1 in zip(zs, zs[1:]):
        a, b = (side_ring(radius(z), (0.6,) * 4) for z in (z0, z1))
        ak.loft(K, "md", "cf_glass_dark", a, z0, b, z1)
    # lo: smooth skin with one light band per window double row
    def flat_skin(z0, z1, tint, o=0.0):
        a, b = (side_ring(radius(z), (-o,) * 4, (HNSC_U[1], HNSC_U[0])) for z in (z0, z1))
        for p, q, r, s in zip(a, a[1:] + a[:1], b[1:] + b[:1], b):
            if z0 < HNSC_TOP - 0.1 and in_hnsc(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)):
                continue
            if math.dist(p, q) > 0.01:
                with K.tinted(tint):
                    K.face("lo_only", GLASS, [(*p, z0), (*q, z0), (*r, z1), (*s, z1)], out(p, q))
    levels = [F1, SKIRT, HNSC_TOP, Z_RND, 48.0, 54.0, 60.0, TOP]
    for z0, z1 in zip(levels, levels[1:]):
        flat_skin(z0, z1, SKIRT_TINT if z0 == F1 else GLASS_TINT)
    for k in range(15):
        flat_skin(L0 + ST * k - STAG * (k > 0), L0 + ST * k + WIN_H, (1, 1, 1), 0.08)
    # HNSC wing span: recessed dark wall behind the skin gap, soffit over it
    w = ak.Wall(xy(14.4, V_EXT[1]), xy(-12.9, V_EXT[1]))
    w.quad(K, "lo", "cf_glass_dark", 0, w.L, FLOOR, HNSC_TOP, o=-RECESS - 0.1)
    K.face("lo", "cf_concrete_grey", [w.p(0, 0, HNSC_TOP), w.p(w.L, 0, HNSC_TOP),
                                      w.p(w.L, -RECESS - 0.1, HNSC_TOP), w.p(0, -RECESS - 0.1, HNSC_TOP)], (0, 0, -1))


def ground(K):
    """Recessed glazed ground storey on a plinth, six broad square piers per face, soffit [seen sv26_NE, sv_S_zoom]."""
    outer = side_ring((R0,) * 4)
    ins = (RECESS, RECESS_NE, RECESS, RECESS)
    (u0, u1), (v0, v1) = U_EXT, V_EXT
    inner = [xy(u, v) for u, v in ((u0 + ins[3], v0 + ins[0]), (u1 - ins[1], v0 + ins[0]), (u1 - ins[1], v1 - ins[2]), (u0 + ins[3], v1 - ins[2]))]
    K.poly("lo", "cf_concrete_grey", outer, F1, up=False)
    # plinth: floor of the porch, down to the plaza or into the well
    plinth = side_ring((R0,) * 4, (0.15,) * 4)
    K.poly("lo", "cf_concrete_grey", plinth, FLOOR)
    for w in ak.walls(plinth):
        n = max(1, round(w.L / 2.5))
        for i in range(n):
            a, b = w.L * i / n, w.L * (i + 1) / n
            d = max(pit(*w.p(t, 0, 0)[:2]) for t in (a, (a + b) / 2, b)) - DZ
            w.quad(K, "lo", "cf_concrete_grey", a, b, -max(d, 0.0), FLOOR)
    half = PITCH * (NPIER - 1) / 2
    faces = [ak.Wall(xy(*a), xy(*b)) for a, b in (((u0, v0), (u1, v0)), ((u1, v0), (u1, v1)), ((u1, v1), (u0, v1)), ((u0, v1), (u0, v0)))]
    centres = [[w.L / 2 - half + PITCH * i for i in range(NPIER)] for w in faces]
    for w, cs in zip(faces, centres):
        for c in cs:
            if not in_hnsc(w.p(c, 0, 0)):
                with K.tinted(PIER_TINT):
                    w.box(K, "lo", "cf_concrete_grey", c - PIER_W / 2, c + PIER_W / 2, FLOOR, F1, -PIER_O - PIER_D, -PIER_O, back=True)
    for k in (0, 1):                                     # SE and NE: two treads between blocks at the piers
        w, cs = faces[k], centres[k]
        for c in cs:
            w.box(K, "md", "cf_concrete_grey", c - PIER_W / 2, c + PIER_W / 2, 0, FLOOR, -0.15, 0.6)
        for a, b in zip(cs, cs[1:]):
            for z, o0, o1 in ((0.3, -0.15, 0.2), (0.15, 0.2, 0.55)):
                w.box(K, "md", "cf_concrete_grey", a + PIER_W / 2, b - PIER_W / 2, 0, z, o0, o1)
    # skirt under the SE steps: the drawn terrain falls away there (data/terrain.json, up to 1.4 m under the steps)
    w, cs = faces[0], centres[0]
    w.quad(K, "md", "cf_concrete_grey", cs[0] - PIER_W / 2, cs[-1] + PIER_W / 2, -1.5, 0, o=0.55)
    # S corner bay: three treads across the corner, a handrail at each end [seen sv_S_zoom]
    w = ak.Wall(faces[3].p(centres[3][-1] + PIER_W / 2 + 0.1, 0, 0)[:2], faces[0].p(centres[0][0] - PIER_W / 2 - 0.1, 0, 0)[:2])
    for z, o in ((0.3, 1.35), (0.15, 1.7)):
        w.box(K, "md", "cf_concrete_grey", 0.1, w.L - 0.1, 0, z, 0.0, o)
    w.box(K, "md", "cf_concrete_grey", 0.1, w.L - 0.1, -1.5, 0, 0.0, 1.7)
    for u in (0.35, w.L - 0.35):
        ak.railing(K, [w.p(u, 0.9, 0)[:2], w.p(u, 1.6, 0)[:2]], 0.15, "cf_mullion_silver", 1.0)
    # glazing: dark wide panes on a kerb, a small top light in every second pane; doors in one bay of the SE and NE faces
    for k, w in enumerate(ak.walls(inner)):
        hole = None
        if k == 0:
            hole = (-12.7 - (u0 + ins[3]) - 1.45, -12.7 - (u0 + ins[3]) + 1.45)
        elif k == 1:
            c = (v0 + v1) / 2 - (v0 + ins[0])
            hole = (c - 1.6, c + 1.6)
        spans = [(0, hole[0]), (hole[1], w.L)] if hole else [(0, w.L)]
        if k == 2:                                       # NW: HNSC covers the middle
            spans = [(0, u1 - ins[1] - HNSC_U[1]), (u1 - ins[1] - HNSC_U[0], w.L)]
        for a, b in spans:
            w.quad(K, "lo", "cf_glass_dark", a, b, FLOOR, F1)
            w.box(K, "md", "cf_concrete_grey", a, b, FLOOR, FLOOR + 0.25, 0, 0.12)
            m = max(1, round((b - a) / 1.55))
            for i in range(m + 1):
                x = min(max(a + (b - a) * i / m, a + 0.04), b - 0.04)
                w.box(K, "hi", "cf_mullion_black", x - 0.035, x + 0.035, FLOOR + 0.25, F1, 0, 0.08)
                if i < m and i % 2 == 0:
                    c0, c1 = x + 0.12, x + (b - a) / m - 0.12
                    w.quad(K, "hi", "cf_mullion_silver", c0, c1, 3.2, 3.75, o=0.05)
                    w.quad(K, "hi", "cf_glass_dark", c0 + 0.06, c1 - 0.06, 3.26, 3.69, o=0.08)
            w.box(K, "hi", "cf_mullion_black", a, b, 3.08, 3.14, 0, 0.06)
        if k == 0:
            se_entrance(K, ak.Wall(w.p(hole[0], 0, 0)[:2], w.p(hole[1], 0, 0)[:2]))
        elif k == 1:
            ne_entrance(K, ak.Wall(w.p(hole[0], 0, 0)[:2], w.p(hole[1], 0, 0)[:2]))


def ne_entrance(K, w):
    """Main entrance on the NE face: pair of leaves with sidelights and a transom in the dark glazing plane, in the
    middle bay. Position and look [inferred]: sv26_NE (Jun 2026) shows dark glass and tables there, no leaf can be read."""
    ak.entrance(K, w, 0.05, w.L - 0.05, z=FLOOR, doors=2, leaf=0.95, head=2.7, top=F1, recess=0.15, glass="cf_glass_dark",
                frame="cf_mullion_silver", wall="cf_concrete_grey")


def se_entrance(K, w):
    """SE face door, in the bay beside the S corner. Kept from the earlier model near OSM node (7.0,-34.2) entrance=yes
    [inferred]: sv_S_zoom (Sep 2026) shows fixed dark glass in this bay and an open porch one bay further E."""
    dark = ("cf_mullion_silver", (0.22, 0.23, 0.25))
    ak.entrance(K, w, 0.05, w.L - 0.05, z=FLOOR, doors=2, leaf=0.95, head=2.6, top=F1, recess=0.15,
                glass="cf_glass_dark", frame=dark, wall="cf_concrete_grey", stone="cf_concrete_grey")


def field_row(v):
    """u extent of the PV row centred on v: the field has cut corners [aerial Sep 2026]."""
    u0, u1 = -13.4, 15.4
    return (u0 + max(0, v - 7.5) * 0.9 + max(0, -10.5 - v) * 1.0, u1 - max(0, v - 6.5) * 0.65 - max(0, -10.5 - v) * 1.0)


def roof(K):
    """Everything here [seen: City aerial Sep 2026]; heights lidar."""
    top = side_ring(radius(TOP), n=9)
    ak.parapet(K, top, Z_DECK, TOP - Z_DECK, "cf_concrete_grey", "cf_mullion_silver", "cf_roof_grey", t=2.3)
    # black PV panels on the rim, white cross frames close together at the corners
    a, b = ak.offset_ring(top, -0.35), ak.offset_ring(top, -2.1)
    m = len(top)
    for i in range(m):
        j = (i + 1) % m
        K.face("lo", "cf_glass_dark", [(*a[i], TOP + 0.05), (*a[j], TOP + 0.05), (*b[j], TOP + 0.2), (*b[i], TOP + 0.2)], (0, 0, 1))
        n = out(b[i], b[j])
        K.face("hi", "cf_mullion_silver", [(*b[i], TOP), (*b[j], TOP), (*b[j], TOP + 0.2), (*b[i], TOP + 0.2)], (-n[0], -n[1], 0))
        if i % 11 % 2 == 0:                              # corner points 0, 2 .. 10
            ak.rod(K, "hi", "cf_metal_white", (*a[i], TOP + 0.1), (*b[i], TOP + 0.25), 0.1)
    # field: 17 rows of black panels with gaps, white joints between modules, on a white steel frame
    ph = (-0.4, 3.2, -10.2, 5.0)                          # penthouse u0, u1, v0, v1
    pitch, half = 1.63, 0.56
    for k in range(17):
        v = 10.8 - pitch * k
        e = field_row(v)
        if k:                                             # light steel in the gap between two rows
            K.poly("lo", "cf_metal_white", uv_rect(max(e[0], field_row(v + pitch)[0]), min(e[1], field_row(v + pitch)[1]), v + half + 0.08, v + pitch - half - 0.08), 67.05)
        runs = [(e[0], ph[0] - 0.6), (ph[1] + 0.6, e[1])] if ph[2] - 0.6 < v < ph[3] + 0.6 else [e]
        if -5.2 < v < -1.2:                               # plant unit E of the penthouse
            runs = [runs[0], (8.4, e[1])]
        for p, q in runs:
            r = uv_rect(p, q, v - half, v + half)
            K.poly("lo", "cf_glass_dark", r, 67.2)
            for w in ak.walls(r):
                w.quad(K, "hi", "cf_mullion_silver", 0, w.L, 67.1, 67.2)
            K.poly("md", "cf_mullion_silver", r, 67.1, up=False)
            for x in range(1, int((q - p) / 2.1) + 1):
                K.poly("hi", "cf_metal_white", uv_rect(p + 2.1 * x - 0.03, p + 2.1 * x + 0.03, v - half, v + half), 67.225)
    for u in (-11.0, -6.0, 5.0, 9.0, 13.0):
        inside = [10.8 - pitch * k for k in range(17) if field_row(10.8 - pitch * k)[0] < u < field_row(10.8 - pitch * k)[1]]
        p, q = min(inside) - half, max(inside) + half
        ak.rod(K, "md", "cf_metal_white", (*xy(u, p), 66.98), (*xy(u, q), 66.98), 0.1)
        for i in range(4):
            c = xy(u, p + 0.3 + (q - p - 0.6) * i / 3)
            ak.prism(K, mk.rect(c[0], c[1], 0.2, 0.2), Z_DECK, 66.9, "cf_metal_white", tag="md")
    # white penthouse, plant unit beside it
    ak.prism(K, uv_rect(*ph), Z_DECK, 69.0, "cf_metal_white", "cf_metal_white")
    ak.prism(K, uv_rect(5.4, 7.9, -4.2, -1.9), Z_DECK, 67.6, "cf_metal_white", "cf_metal_white", tag="md")
    # maintenance crane parked on the SE walkway: box and jib [seen also on sv26_svC, 1.5 m over the rim]
    ak.prism(K, uv_rect(-1.6, 0.4, -19.3, -17.7), Z_DECK, 67.4, "cf_metal_white", "cf_metal_white", tag="md")
    for v in (-18.8, -18.2):
        ak.rod(K, "hi", "cf_metal_white", (*xy(0.4, v), 66.7), (*xy(9.2, -18.5), 67.6), 0.09)
    ak.rod(K, "hi", "cf_metal_white", (*xy(0.4, -18.5), 67.3), (*xy(9.2, -18.5), 67.6), 0.09)


def build():
    K = ak.Kit()
    skin(K)
    ground(K)
    roof(K)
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
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="MacKimmie Tower", storeys=16,
                  notes="2019 double-skin re-clad (DIALOG); heights NRCan HRDEM LiDAR 2020, z 0 = 1108.8 m asl (viewer base)")


if __name__ == "__main__":
    main()
