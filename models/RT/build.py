"""RT (Reeve Theatre) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

2026-12 facade round, from the 2026 Street View (sv_*) and the City aerial of Sep 2026: the N front is 15 m of glass
under a sloped metal roof, the fascia is olive-brown with real ribs, the E door is in the link, the SW wing has its
own brick and a leaning frieze and is 1.6 m narrower, and the drum is light grey on the S and slate-dark on the N and E.
Doors: E door in the link [seen, OSM node 25.0, 22.0]; N lobby pair [inferred]. The cream double door at the W end of
the N front (OSM -14.9, 22.9) is modelled by RC.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/RT/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: RT.blend, RT.glb (hi), RT_md.glb, RT_lo.glb, meta.json, renders/.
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
REFS = 1                         # committable reference photos in refs/ (ref1_qyd_aerial.jpg)
DZ = -0.27                       # viewer base - height datum below (m)


def closer(fit, c=(5.0, 3.0, 10.0), dist=400.0):
    """Coplanar fits leave distance and lens ambiguous: slide the camera along its ray to `dist`
    from c and scale the lens to keep the image (stays inside the render clip range)."""
    v = [a - b for a, b in zip(fit["loc"], c)]
    k = dist / sum(x * x for x in v) ** 0.5
    return dict(fit, loc=[b + x * k for b, x in zip(c, v)], target=[b + x * k - (l - t) for b, x, l, t in
                zip(c, v, fit["loc"], fit["target"])], lens=fit["lens"] * k)


CAMERAS = {
    # Qyd aerial crop from the S (refs/ref1_qyd_aerial.jpg): drum roof corners, as fitted for the old model.
    "ref1_qyd_aerial": (closer(mk.fit_camera(
        [(-5.7, 14.2, 14.4), (16.8, 18.3, 14.4), (-12.1, 2.9, 14.4), (22.8, 6.4, 14.4), (-5.1, -10.5, 14.4),
         (11.3, -10.4, 14.4)],
        [(280, 224), (480, 228), (232, 276), (524, 280), (284, 324), (416, 340)], (768, 480),
        guess=((-252, -693, 516), (5, 3, 8), 400))), (768, 480)),
}
# UC Geospatial photo spheres (May-Jun 2026), screenshots 1280 x 720 in refs/view_only/sv_*.png, one view per
# photo of the same name. The spheres are placed by hand, so their URL positions are 2-7 m off: these come from
# the bearings and heights of the wall corners and fascia edges in the photos (each within about 0.3 m).
SV = (1280, 720)
PANO_N, PANO_E, PANO_S = (-0.8, 31.6, 2.65 - DZ), (30.3, 15.45, 3.15 - DZ), (4.85, -33.2, 2.57 - DZ)
VIEWS = {
    "sv_N_main": ak.sv_cam(*PANO_N, 175, 0, 80, SV),        # N lobby front under the sloped metal roof
    "sv_N_west": ak.sv_cam(*PANO_N, 215, 0, 80, SV),        # its W end, brick pier (RC's doors beyond)
    "sv_N_NEdoor": ak.sv_cam(*PANO_N, 120, 0, 80, SV),      # N wall E end, link
    "sv_E_NE": ak.sv_cam(*PANO_E, 300, 0, 80, SV),          # NE wall, link with the E door, drum
    "sv_E_door_zoom": ak.sv_cam(*PANO_E, 315, 0, 45, SV),   # E door
    "sv_E_wall": ak.sv_cam(*PANO_E, 215, 0, 80, SV),        # NE wall brick half, drum
    "sv_S": ak.sv_cam(*PANO_S, 0, 0, 80, SV),               # S wings, drum S facets
    "sv_S_w": ak.sv_cam(*PANO_S, 320, 0, 80, SV),           # SW wing
    "sv_name": ak.sv_cam(*PANO_N, 190, 3, 30, (1024, 640)),  # the name board
    "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 315.0), (768, 768)),   # vs the City aerial of 2026
}
LO_MERGE = {"cf_glass_clear": "cf_ribbed_silver", "cf_mullion_bronze": "cf_ribbed_silver"}

# -------------------------------------------------------------------- BUILD ----
# Reeve Theatre (1981, Hugh McMillan Architect). One-storey buff-brick base with an olive-brown ribbed fascia,
# a taller buff-yellow brick SW wing with a leaning tan frieze, a wide glazed N lobby front under a sloped
# metal roof, and the theatre drum: steep ribbed-metal facets up to a light ridged roof.
# Heights in this file are above 1108.67 m asl (LiDAR datum + 0.33 m, N entrance level), as CHE's heights,
# so the CHE-RT link meets at the same heights. Heights: NRCan HRDEM 1 m LiDAR (2020) [lidar]. build()
# lowers the model by DZ so z 0 = 1108.4 m asl, the viewer base (data/terrain.json).
Z0 = -0.5                       # walls start below the lowest grade (SW -0.4)
Z_BRICK = 2.9                   # brick top, ribbed fascia above [seen sv_S, sv_E_wall]
Z_ROOF = 3.85                   # base roof, LiDAR 4.1-4.2 m over datum [lidar]; same as the CHE link roof
Z_FASCIA = Z_ROOF + 0.35        # fascia / parapet top
Z_WING, Z_WING_TOP = 7.5, 7.8   # SW wing roof (LiDAR 7.8-7.9) and coping [lidar]
Z_FRIEZE = 5.6                  # SW wing: brick to here, tan ribbed frieze above [measured in sv_S, sv_S_w]
LEAN = 0.27                     # the frieze leans in by this much at its top [measured in sv_S, aerial]
Z_FOOT = 0.25                   # top of the exposed concrete footing, about 0.2 m over grade [seen sv_S, lidar]
RAIL = (1.22, 1.48)             # brown mid rail of every glass wall [measured in sv_E_door_zoom, sv_N_main]
OLIVE = (0.8, 0.75, 0.57)       # fascia; all ribbed metals are tints of cf_ribbed_silver, so lo keeps their colours
                                # [sampled sv_S sun 120,114,82; sv_E_NE 88,87,62]
CAP = (0.26, 0.26, 0.2)         # its smooth dark cap, on cf_roof_white (no ribs) [seen sv_S]
FRIEZE = (0.79, 0.72, 0.51)     # tan ribbed metal [sampled sv_S]
LOW, TALL = (0.76, 0.73, 0.6), (0.91, 0.94, 0.83)   # brick: brown-buff base, buff-yellow SW wing [sampled sv_S]
SMOKED = (0.5, 0.48, 0.44)      # dark glass, as CHE's half of the link [seen sv_E_NE]
GRAVEL = (0.7, 0.67, 0.6)       # grey-beige gravel roofs, on cf_roof_white [aerial 2026: 154-161,149-155,129-137]
CONCRETE = (0.72, 0.72, 0.69)

# OSM way/25619429 (CW as stored); party walls with the Rozsa Centre (RC models them) get no facade.
PARTY = [(-15.85, -6.52), (-19.3, -4.02), (-17.48, 3.48), (-11.57, 14.4), (-13.81, 16.73), (-14.71, 21.36)]
# Base = OSM minus the SW wing; its edge along the wing runs 0.1 m inside the wing.
BASE = [(-14.71, 21.36), (6.73, 25.73), (14.82, 27.39), (16.1, 25.1), (19.5, 18.83), (26.44, 6.2), (19.06, -1.98),
        (19.07, -27.81), (1.0, -27.9), (1.02, -26.31), (1.05, -24.68), (1.8, -24.68), (1.8, -11.5),
        (-15.85, -6.52), (-19.3, -4.02), (-17.48, 3.48), (-11.57, 14.4), (-13.81, 16.73)]
# SW wing (studio 122): OSM S and W walls, E wall at x 1.9 [sv_S, aerial 2026, plan]; N edge under the drum facets.
WING = [(-16.01, -24.62), (1.05, -24.68), (1.9, -24.68), (1.9, -11.5), (-15.85, -6.52), (-16.07, -15.36)]
# Link to Craigie Hall, RT half (OSM way/35961860), cut where CHE's half starts (CHE/build.py LINK), SE side in its plane.
LINK = [(16.1, 25.1), (21.42, 28.18), (24.84, 21.87), (19.57, 18.72)]
# Drum roof edge and foot: straight lines fitted to the LiDAR sections across each facet, then shifted
# (-1.2, +0.3) because the LiDAR walls sit that far off the OSM walls [lidar; sv_S and the 2026 aerial agree
# within 0.5 m]. The foot stays 0.35 m inside the base walls on the E. Same vertex order.
TOP = [(-11.63, 14.88), (14.25, 19.97), (17.79, 17.22), (20.86, 3.9), (6.99, -11.84), (-9.26, -11.25), (-17.51, 2.91)]
FOOT = [(-13.69, 18.4), (13.86, 23.82), (19.9, 17.3), (23.3, 3.2), (7.6, -15.7), (-10.87, -15.0), (-21.3, 2.9)]
# Drum roof: two planes meeting in a NNW-SSE ridge (LiDAR fits, rms 0.07 / 0.04 m) [lidar]
PLANE_E = (14.135, -0.110, -0.067)
PLANE_W = (14.733, 0.116, 0.064)
HATCHES = [(-6.5, 10.2, 3.0, 2.0), (8.2, 11.5, 2.5, 2.0), (4.9, 9.2, 1.0, 1.0), (-0.5, -0.2, 3.0, 2.0),
           (12.2, 3.0, 1.0, 1.0)]   # [aerial 2026, less its lean]
DORMERS = [(0.37, 0.95, 2.1), (0.9, 0.95, 2.7)]   # SE facet: along the roof edge, run of the lid [aerial 2026, sv_S_w]
WING_UNITS = [(-6.1, -14.9, 3.6, 1.5, 1.0, (0.7, 0.5, 0.38)), (-8.9, -19.5, 1.8, 1.5, 0.8, (1, 1, 1)),
              (-8.8, -22.0, 2.3, 2.3, 0.8, (1, 1, 1))]                  # [aerial 2026]
BASE_UNITS = [(3.0, -24.0, 1.9, 2.9), (5.2, -26.3, 1.5, 1.4)]   # [aerial 2026]
# N lobby front: glass from x 5.55 to -9.4 in 6 bays, a brown post in the middle and at both ends; the roof over it
# rises 0.5 m per metre from the eave, 0.35 m out at z 3.6, into the drum [measured in sv_N_main, sv_N_storefront; lidar]
GLASS_N = (5.55, -9.4)
EAVE_OUT, EAVE_Z, SLOPE, ROOF_IN = 0.35, 3.6, 0.5, 4.2


def ridge_gap(p):
    """E plane minus W plane at p: the roof is the lower one, the ridge is where this is 0."""
    return sum((e - w) * c for e, w, c in zip(PLANE_E, PLANE_W, (1.0, p[0], p[1])))


def z_roof(x, y):
    return min(a + b * x + c * y for a, b, c in (PLANE_E, PLANE_W))


def same(p, q):
    return abs(p[0] - q[0]) < 0.02 and abs(p[1] - q[1]) < 0.02


def edge(W, a, b):
    """Index of the wall in W running between a and b (either way)."""
    for i, w in enumerate(W):
        e = (w.a[0] + w.t[0] * w.L, w.a[1] + w.t[1] * w.L)
        if (same(w.a, a) and same(e, b)) or (same(w.a, b) and same(e, a)):
            return i
    raise KeyError((a, b))


def u_at(w, x):
    """u along wall w where it passes x."""
    return (x - w.a[0]) / w.t[0]


def eye(w, u, out, du=0.0, z=1.7, tz=1.4):
    """Eye-level camera `out` m in front of wall w, looking at u (world z, so DZ-shifted)."""
    return ((w.p(u + du, out, z - DZ), w.p(u, 0, tz - DZ), 24.0), (1024, 640))


def _north():
    return next(w for w in ak.walls(mk.ring(BASE)) if same(w.a, (6.73, 25.73)))


CAMERAS["ent_N"] = eye(_north(), 8.8, 12.0, 3.0)
CAMERAS["ent_NE"] = ak.sv_cam(30.3, 15.45, 1.7 - DZ, 315, 0, 50, (1024, 640))   # E door in the link


def ribs(K, mat, p0, p1, q0, q1, facing, pitch, width, h):
    """Real ribs (hi) on the quad p0-p1 (foot) to q0-q1 (head): front and two sides, h proud."""
    lerp = lambda a, b, s: [x + (y - x) * s for x, y in zip(a, b)]
    L = math.dist(p0, p1)
    n = unit3(cross([b - a for a, b in zip(p0, p1)], [b - a for a, b in zip(p0, q0)]))
    if sum(a * b for a, b in zip(n, facing)) < 0:
        n = [-c for c in n]
    t = unit3([b - a for a, b in zip(p0, p1)])
    up = lambda p: [c + h * k for c, k in zip(p, n)]
    m = max(1, round(L / pitch))
    for i in range(m):
        s = [(i + 0.5 + k * width / pitch / 2) / m for k in (-1, 1)]
        a, b, c, d = lerp(p0, p1, s[0]), lerp(p0, p1, s[1]), lerp(q0, q1, s[1]), lerp(q0, q1, s[0])
        K.face("hi", mat, [up(a), up(b), up(c), up(d)], n)
        K.face("hi", mat, [a, up(a), up(d), d], [-c_ for c_ in t])
        K.face("hi", mat, [b, up(b), up(c), c], t)


def fascia(K, w, z0, u0=0.0, u1=None):
    """Olive-brown ribbed fascia from z0 to the cap (the parapet coping): flat 5 cm proud, hi adds ribs every
    0.25 m with shadow gaps [seen sv_S, sv_E_door_zoom]."""
    u1 = w.L if u1 is None else u1
    with K.tinted(OLIVE):
        w.quad(K, "lo_only", "cf_ribbed_silver", u0, u1, z0, Z_FASCIA - 0.1)
    with K.tinted([c * 0.8 for c in OLIVE]):
        w.box(K, "md", "cf_ribbed_silver", u0, u1, z0, Z_FASCIA - 0.1, 0, 0.05)
    with K.tinted(OLIVE):
        ribs(K, "cf_ribbed_silver", w.p(u0, 0.05, z0), w.p(u1, 0.05, z0), w.p(u0, 0.05, Z_FASCIA - 0.1),
             w.p(u1, 0.05, Z_FASCIA - 0.1), (*w.n, 0), 0.25, 0.17, 0.08)


def footing(K, w, z1, u0=0.0, u1=None):
    """Exposed concrete foundation strip at grade, 3 cm proud of the brick (hi) [seen sv_S]."""
    with K.tinted(CONCRETE):
        w.box(K, "hi", "cf_roof_white", u0, w.L if u1 is None else u1, Z0, z1, 0, 0.03)


def glass_wall(K, w, u0, u1, z0, z1, n):
    """Dark reflective glass in n wide panes, slim dark brown frames, a broad brown mid rail [seen sv_E_NE, sv_N_main]."""
    with K.tinted(SMOKED):
        w.quad(K, "lo", "cf_glass_clear", u0, u1, z0, z1)
    for i in range(n + 1):
        u = min(max(u0 + (u1 - u0) * i / n, u0 + 0.04), u1 - 0.04)
        w.box(K, "md", "cf_mullion_bronze", u - 0.04, u + 0.04, z0, z1 - 0.01, 0, 0.1)
    for a, b, o in ((z0, z0 + 0.1, 0.07), (z1 - 0.1, z1 - 0.02, 0.07), (*RAIL, 0.08)):
        w.box(K, "md", "cf_mullion_bronze", u0, u1, a, b, 0, o)


def unit3(v):
    n = sum(c * c for c in v) ** 0.5
    return [c / n for c in v]


def cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def bar(K, tag, mat, p, q, na, nb, w, h):
    """Cap strip w wide, h proud, along the convex edge p -> q between faces with unit normals na, nb
    (hip flashing, roof-edge trim). Its sides reach down into both faces so no gap shows."""
    m = unit3([a + b for a, b in zip(na, nb)])
    s = unit3(cross([b - a for a, b in zip(p, q)], m))
    cosv = max(-1.0, min(1.0, sum(a * b for a, b in zip(na, nb))))
    e = w / 2 * math.tan(math.acos(cosv) / 2) + 0.01            # sink so the sides meet the faces
    P = lambda o, k, z: [c + s[i] * k * w / 2 + m[i] * z for i, c in enumerate(o)]
    K.face(tag, mat, [P(p, -1, h), P(p, 1, h), P(q, 1, h), P(q, -1, h)], m)
    for k in (-1, 1):
        K.face(tag, mat, [P(p, k, -e), P(q, k, -e), P(q, k, h), P(p, k, h)], [c * k for c in s])


SKIN = {False: (0.42, 0.41, 0.37), True: (0.95, 0.9, 0.76)}   # drum metal: slate-dark N and E, weathered light grey S


def drum(K):
    """Leaning ribbed facets from the base roof to the ridged roof; ridge points added to both rings."""
    top, foot = mk.ring(TOP), mk.ring(FOOT)
    T, F = [], []
    n = len(top)
    for i in range(n):
        j = (i + 1) % n
        T.append((*top[i], z_roof(*top[i])))
        F.append(foot[i])
        da, db = ridge_gap(top[i]), ridge_gap(top[j])
        if da * db < 0:                                    # the ridge crosses this roof edge
            s = da / (da - db)
            p = tuple(top[i][k] + (top[j][k] - top[i][k]) * s for k in (0, 1))
            T.append((*p, z_roof(*p)))
            F.append(tuple(foot[i][k] + (foot[j][k] - foot[i][k]) * s for k in (0, 1)))
    m = len(T)
    N, light = [], []                                       # outward unit normal of each facet, is it a light one
    for i in range(m):                                      # [seen sv_E_NE, sv_E_wall, sv_S, sv_S_w]
        j = (i + 1) % m
        out = (F[j][1] - F[i][1], F[i][0] - F[j][0], 0)
        light.append(out[1] < 0)
        with K.tinted(SKIN[light[i]]):
            K.face("lo", "cf_ribbed_silver", [(*F[i], Z_ROOF), (*F[j], Z_ROOF), T[j], T[i]], out)
        n = unit3(cross([F[j][0] - F[i][0], F[j][1] - F[i][1], 0], [T[i][k] - (*F[i], Z_ROOF)[k] for k in range(3)]))
        N.append(n if sum(a * b for a, b in zip(n, out)) > 0 else [-c for c in n])
    a, b = [i for i, p in enumerate(T) if abs(ridge_gap(p)) < 1e-6]
    for i in range(m):
        j = (i + 1) % m
        if i not in (a, b):                                 # hip flashing, not at the ridge kinks [seen sv_E_NE, sv_S]
            with K.tinted([c * 0.85 for c in SKIN[light[i - 1] and light[i]]]):
                bar(K, "md", "cf_ribbed_silver", (*F[i], Z_ROOF), T[i], N[i - 1], N[i], 0.2, 0.06)
        mid = [(T[i][k] + T[j][k]) / 2 for k in (0, 1)]
        pl = min((PLANE_E, PLANE_W), key=lambda c: c[0] + c[1] * mid[0] + c[2] * mid[1])
        with K.tinted(CAP):                                 # olive-brown roof-edge trim [aerial 2026, sv_S]
            bar(K, "md", "cf_roof_white", T[i], T[j], N[i], unit3([-pl[1], -pl[2], 1.0]), 0.6, 0.05)
    with K.tinted((0.69, 0.685, 0.65)):                     # [aerial 2026: 159,158,150]
        K.face("lo", "cf_roof_white", T[a:b + 1], (0, 0, 1))
        K.face("lo", "cf_roof_white", T[b:] + T[:a + 1], (0, 0, 1))
    dormers(K, TOP[3], TOP[4], FOOT[3], FOOT[4])
    for x, y, w, d in HATCHES:                              # curb, overhanging lid; big ones in 3 panels [sat]
        z = z_roof(x, y)
        ak.prism(K, mk.rect(x, y, w, d, -12.0), z - 0.3, z + 0.6, "cf_ribbed_silver", tag="hi")
        ak.slab(K, mk.rect(x, y, w + 0.12, d + 0.12, -12.0), z + 0.6, z + 0.68, "cf_ribbed_silver", tag="hi")
        if w > 2:
            seams(K, x, y, w, d + 0.12, -12.0, z + 0.68)


def dormers(K, ta, tb, fa, fb):
    """Two duct dormers on the SE facet (md): flat metal lid falling gently outwards, dark louvred cheeks
    [seen sv_S_w, sv_S, aerial 2026]."""
    L = math.dist(ta, tb)
    t = [(b - a) / L for a, b in zip(ta, tb)]
    n = (-t[1], t[0]) if (fa[0] - ta[0]) * -t[1] + (fa[1] - ta[1]) * t[0] > 0 else (t[1], -t[0])
    for s, ri, ro in DORMERS:
        c = [a + (b - a) * s for a, b in zip(ta, tb)]
        f = [a + (b - a) * s for a, b in zip(fa, fb)]
        run, zt = sum((f[k] - c[k]) * n[k] for k in (0, 1)), z_roof(*c)
        z = lambda r: zt - (zt - Z_ROOF) * r / run          # facet height at run r
        P = lambda k, r, h: (c[0] + t[0] * k * 0.9 + n[0] * r, c[1] + t[1] * k * 0.9 + n[1] * r, h)
        zi, zo = z(ri) + 0.05, z(ri) - 0.3 * (ro - ri)
        with K.tinted(SKIN[True]):
            K.face("md", "cf_ribbed_silver", [P(-1, ri - 0.05, zi), P(1, ri - 0.05, zi), P(1, ro, zo), P(-1, ro, zo)], (0, 0, 1))
            K.face("md", "cf_ribbed_silver", [P(-1, ro, z(ro) - 0.3), P(1, ro, z(ro) - 0.3), P(1, ro, zo), P(-1, ro, zo)], (*n, 0))
        with K.tinted((0.22, 0.22, 0.2)):
            for k in (-1, 1):
                K.face("md", "cf_ribbed_silver", [P(k, ri - 0.05, zi), P(k, ro, zo), P(k, ro, z(ro) - 0.3)], (t[0] * k, t[1] * k, 0))


def seams(K, x, y, w, d, deg, z):
    """Two raised seams across a w x d lid at z, splitting it into 3 panels [sat]."""
    for k in (-1, 1):
        cx, cy = x + k * w / 6 * math.cos(math.radians(deg)), y + k * w / 6 * math.sin(math.radians(deg))
        ak.prism(K, mk.rect(cx, cy, 0.06, d, deg), z, z + 0.04, "cf_ribbed_silver", "cf_ribbed_silver", tag="hi")


def north_front(K, w):
    """N lobby front [measured in sv_N_main, sv_N_storefront, sv_N_west, Jun 2026]: brick at both ends (room 103 and
    the vestibule), 15 m of glass, the name board with "REEVE THEATRE" [seen sv, Jun 2026], and a ribbed metal roof sloping up into the drum.
    The double door sits in the only bay the trees hide in every photo [inferred]; the other five bays show a
    continuous mid rail. The cream double door W of the brick pier (OSM -14.9, 22.9) belongs to RC.
    Returns the roof's (u0, u1)."""
    ua, ub = (u_at(w, x) for x in GLASS_N)
    ra, rb, bay = ua - 0.4, ub + 0.4, (ub - ua) / 6
    for a, b in ((0, ua), (ub, w.L)):
        with K.tinted(LOW):
            w.quad(K, "lo", "cf_brick_buff", a, b, Z0, Z_BRICK)
        footing(K, w, Z_FOOT, a, b)
    with K.tinted(CONCRETE):                                 # kerb under the glass [seen sv_N_main]
        w.quad(K, "lo", "cf_roof_white", ua, ub, Z0, 0.0)
        w.box(K, "hi", "cf_roof_white", ua, ub, Z0, 0.02, 0, 0.5)
    da, db = ua + bay, ua + 2 * bay
    glass_wall(K, w, ua, da, 0.0, Z_BRICK, 1)
    glass_wall(K, w, db, ub, 0.0, Z_BRICK, 4)
    ak.entrance(K, w, da, db, z=0.0, doors=2, leaf=0.95, head=2.2, top=Z_BRICK, recess=0.0,
                glass=("cf_glass_clear", SMOKED), frame="cf_mullion_bronze", wall="cf_brick_buff")
    for u in (ua + 0.1, (ua + ub) / 2, ub - 0.1):            # brown posts
        w.box(K, "md", "cf_mullion_bronze", u - 0.16, u + 0.16, Z0, Z_BRICK, 0, 0.22)
    lo_z, up = EAVE_Z - 0.15, lambda k: EAVE_Z + SLOPE * (k + EAVE_OUT)
    with K.tinted([c * 0.8 for c in OLIVE]):
        w.quad(K, "lo", "cf_ribbed_silver", ra, rb, Z_BRICK, up(0) - 0.14)
    a, b = sorted(u_at(w, x) for x in (-0.6, -5.2))
    w.box(K, "md", "cf_mullion_bronze", a, b, 3.02, 3.42, 0, 0.05)
    letters(Pen(K, "cf_roof_white"), "REEVE THEATRE", w.p((a + b) / 2, 0.09, 3.08), 0.28, right=w.t,
            tint=(0.75, 0.7, 0.58), max_w=b - a - 0.4)
    P = lambda u, k, z: w.p(u, -k, z)
    out, inw = (*w.n, 0), (0, 0, 1)
    q = [P(ra, -EAVE_OUT, EAVE_Z), P(rb, -EAVE_OUT, EAVE_Z), P(rb, ROOF_IN, up(ROOF_IN)), P(ra, ROOF_IN, up(ROOF_IN))]
    with K.tinted((1.0, 0.98, 0.9)):                       # weathered light metal, as the S facets
        K.face("lo", "cf_ribbed_silver", q, inw)
        ribs(K, "cf_ribbed_silver", q[0], q[1], q[3], q[2], inw, 0.3, 0.12, 0.05)
    with K.tinted(OLIVE):
        K.face("lo", "cf_ribbed_silver", [P(ra, -EAVE_OUT, lo_z), P(rb, -EAVE_OUT, lo_z), q[1], q[0]], out)
        K.face("lo", "cf_ribbed_silver", [P(ra, -EAVE_OUT, lo_z), P(rb, -EAVE_OUT, lo_z), P(rb, 0, up(0) - 0.15),
                                          P(ra, 0, up(0) - 0.15)], (0, 0, -1))
        for u, e, s in ((ra, q[3], -1), (rb, q[2], 1)):      # gable sides
            K.face("lo", "cf_ribbed_silver", [P(u, -EAVE_OUT, lo_z), P(u, ROOF_IN, Z_ROOF - 0.4), e,
                                              P(u, -EAVE_OUT, EAVE_Z)], (w.t[0] * s, w.t[1] * s, 0))
    return ra, rb


def link(K):
    """RT half of the link to Craigie Hall: glass panes 1.85 m wide under the ribbed fascia, and the E door 5.6 m from
    the inner corner [measured in sv_E_NE, sv_E_door_zoom, May 2026; OSM node 25.0, 22.0]. The door straddles the
    cut to CHE's half, so it stands 0.14 m proud, in front of CHE's glass."""
    for w in ak.walls(mk.ring(LINK)):
        if same(w.a, LINK[0]) or same(w.a, LINK[2]):         # the cut and the party edge stay open
            continue
        glass_wall(K, w, 0, w.L, Z0, 2.7, 3)
        fascia(K, w, 2.7)
    a, b = LINK[3], LINK[2]
    t = [(q - p) / math.dist(a, b) for p, q in zip(a, b)]
    at = lambda u: (a[0] + t[0] * u + t[1] * 0.14, a[1] + t[1] * u - t[0] * 0.14)
    d = ak.Wall(at(0), at(8))
    u0, u1, z0 = 5.58, 7.4, 0.2
    ak.entrance(K, d, u0, u1, z=z0, doors=2, leaf=0.8, head=2.25, top=2.62, recess=0.0,
                glass=("cf_glass_clear", SMOKED), frame="cf_mullion_bronze", wall="cf_mullion_bronze")
    d.box(K, "md", "cf_mullion_bronze", u0 + 0.12, u1 - 0.12, z0 + 0.05, 1.2, 0, 0.03)      # solid lower door panels
    d.box(K, "md", "cf_mullion_bronze", u0 - 0.08, u0, Z0, 2.62, -0.14, 0.06)
    d.box(K, "md", "cf_mullion_bronze", u1, u1 + 0.3, Z0, 2.62, -0.14, 0.08)                # broad brown post
    d.box(K, "md", "cf_mullion_bronze", u0 - 0.08, u1 + 0.3, 2.62, 2.7, -0.14, 0.09)
    with K.tinted(CONCRETE):
        d.box(K, "md", "cf_roof_white", u0 - 0.08, u1 + 0.3, Z0, z0, -0.14, 0.1)


def build():
    K = ak.Kit()
    K.tint["cf_mullion_bronze"] = (0.9, 1.0, 0.9)       # as CHE [seen sv_E_door_zoom, sv_N_main]
    base, wing = mk.ring(BASE), mk.ring(WING)
    WB = ak.walls(base)
    skip = {edge(WB, a, b) for a, b in zip(PARTY, PARTY[1:])}
    skip |= {edge(WB, a, b) for a, b in (((1.05, -24.68), (1.8, -24.68)), ((1.8, -24.68), (1.8, -11.5)),
                                         ((1.8, -11.5), (-15.85, -6.52)), ((16.1, 25.1), (19.5, 18.83)))}
    north = WB[edge(WB, (6.73, 25.73), (-14.71, 21.36))]
    glazed = WB[edge(WB, (19.5, 18.83), (26.44, 6.2))]
    with K.tinted(LOW):
        for i, w in enumerate(WB):
            if i in skip or w is north or w is glazed:
                continue
            w.quad(K, "lo", "cf_brick_buff", 0, w.L, Z0, Z_BRICK)
        ug = glazed.L - 6.25                               # NE wall: brick, then 3 panes to the link corner [seen sv_E_NE]
        glazed.quad(K, "lo", "cf_brick_buff", 0, ug, Z0, 2.7)
    for i, w in enumerate(WB):
        if i not in skip and w is not north and w is not glazed:
            fascia(K, w, Z_BRICK)
            footing(K, w, Z_FOOT)
    glass_wall(K, glazed, ug, glazed.L, Z0, 2.7, 3)
    fascia(K, glazed, 2.7)
    footing(K, glazed, Z_FOOT)
    ra, rb = north_front(K, north)
    fascia(K, north, Z_BRICK, 0, ra)
    fascia(K, north, Z_BRICK, rb)
    i = WB.index(north)                                    # base roof, notched where the N roof slopes through it
    notch = [north.p(u, -k, 0)[:2] for u, k in ((ra, 0), (ra, ROOF_IN), (rb, ROOF_IN), (rb, 0))]
    roofs(K, base[:i + 1] + notch + base[i + 1:], Z_ROOF, 0.3)
    roofs(K, mk.ring(LINK), Z_ROOF, 0.2)
    # SW wing: tall buff-yellow brick, leaning tan ribbed frieze, gravel roof [seen sv_S, sv_S_w, lidar]
    rim = mk.offset_ring(wing, -LEAN)
    with K.tinted(FRIEZE):
        ak.loft(K, "lo", "cf_ribbed_silver", wing, Z_FRIEZE, rim, Z_WING_TOP)
        ak.parapet(K, rim, Z_WING, Z_WING_TOP - Z_WING, "cf_ribbed_silver", "cf_ribbed_silver", "cf_roof_white",
                   t=0.25, lip=0.1)
    K.cols[("lo", "cf_roof_white")][-1] = GRAVEL
    for i, w in enumerate(ak.walls(wing)):
        e = (w.a[0] + w.t[0] * w.L, w.a[1] + w.t[1] * w.L)
        low = not (w.a[0] < 1.1 and e[0] < 1.1)                # E side and N edge rise from the base roof
        with K.tinted(TALL):
            w.quad(K, "lo", "cf_brick_buff", 0, w.L, Z_ROOF - 0.15 if low else Z0, Z_FRIEZE)
        j = (i + 1) % len(wing)
        with K.tinted(FRIEZE):
            ribs(K, "cf_ribbed_silver", (*wing[i], Z_FRIEZE), (*wing[j], Z_FRIEZE), (*rim[i], Z_WING_TOP - 0.1),
                 (*rim[j], Z_WING_TOP - 0.1), (*w.n, 0), 0.3, 0.2, 0.07)
        if not low:
            footing(K, w, Z_FOOT - 0.15)                       # grade falls to about -0.5 m on the SW [lidar]
        if not low and abs(w.t[0]) > 0.9:                      # S wall: louvre with a hood [seen sv_S]
            u = u_at(w, -2.85)
            with K.tinted(CAP):
                w.box(K, "hi", "cf_roof_white", u - 0.35, u + 0.35, 2.4, 3.0, 0, 0.08)
                w.box(K, "hi", "cf_roof_white", u - 0.4, u + 0.4, 3.0, 3.06, 0, 0.35)
    drum(K)
    link(K)
    # rooftop units [aerial 2026]
    for x, y, w, d, h, tint in WING_UNITS:
        with K.tinted(tint):
            ak.prism(K, mk.rect(x, y, w, d, 0.0), Z_WING, Z_WING + h, "cf_ribbed_silver", "cf_ribbed_silver", tag="hi")
            if w > 3:
                seams(K, x, y, w, d, 0.0, Z_WING + h)                 # 3 panels [seen aerial 2026]
    for x, y, w, d in BASE_UNITS:
        ak.prism(K, mk.rect(x, y, w, d), Z_ROOF, Z_ROOF + 0.7, "cf_ribbed_silver", "cf_ribbed_silver", tag="hi")
    for fs in K.parts.values():                       # z 0 = viewer base (see DZ)
        fs[:] = [[(x, y, z - DZ) for x, y, z in f] for f in fs]
    return K


def roofs(K, ring, z, t):
    """Gravel roof inside an olive parapet; the coping is the dark metal cap that overhangs the ribs."""
    with K.tinted(CAP):
        ak.parapet(K, ring, z, Z_FASCIA - z, "cf_roof_white", "cf_roof_white", "cf_roof_white", t=t, lip=0.17)
    K.cols[("lo", "cf_roof_white")][-1] = GRAVEL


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
                  name="Reeve Theatre", storeys=1, osm_link="way/35961860 (RT half)",
                  notes="Heights and drum shape from NRCan HRDEM LiDAR (2020); facades from UC Geospatial Street View "
                        "(May-Jun 2026) on the N, E and S; roofs from the City aerial of Sep 2026; W wall is the "
                        "party wall with RC. z 0 = 1108.4 m asl (viewer base).")


if __name__ == "__main__":
    main()
