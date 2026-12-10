"""RT (Reeve Theatre) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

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
# UC Geospatial photo spheres (Jun-Jul 2026), screenshots 1280 x 577 in refs/view_only/. Pano xy from the
# URL lat/lon, z = LiDAR ground at the pano + 3.0 m (brick/fascia/grade proportions in svs1 put the lens
# about 3 m up). The E pano sits 7 m N of its URL position: placed from the bearings of the drum's E facet
# hips in vo_sv1 (user photo spheres are placed by hand).
SV = (1280, 577)
VIEWS = {
    "vo_sv1": ak.sv_cam(31.3, 16.5, 2.95 - DZ, 260, 5, 90, SV),    # E lawn: NE wall, link, drum
    "vo_sv1b": ak.sv_cam(31.3, 16.5, 2.95 - DZ, 215, 8, 90, SV),   # E lawn looking SW
    "vo_svn1": ak.sv_cam(2.3, 34.67, 2.71 - DZ, 180, 5, 90, SV),     # N entrance canopy from the loop road
    "vo_svs1": ak.sv_cam(4.73, -34.15, 2.61 - DZ, 0, 5, 90, SV),     # S wings from the S path
    "vo_svn_main": ak.sv_cam(2.3, 34.67, 2.71 - DZ, 175, 0, 80, SV),  # sv_N_main URL (80y 175h): main entrance
    "vo_sve_door": ak.sv_cam(31.3, 16.5, 2.95 - DZ, 315, 0, 45, SV),  # sv_E_door_zoom URL (45y 315h): NE door
    "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 315.0), (768, 768)),   # vs refs/view_only/vo_esri_z20.jpg
}
LO_MERGE = {"cf_glass_clear": "cf_ribbed_dark", "cf_mullion_black": "cf_ribbed_dark", "cf_cedar": "cf_brick_buff",
            "cf_ribbed_silver": "cf_brick_buff", "cf_roof_gravel": "cf_roof_white"}

# -------------------------------------------------------------------- BUILD ----
# Reeve Theatre (1981, Hugh McMillan Architect). One-storey buff-brick base with a dark ribbed fascia,
# a tall brick SW wing, and the theatre drum: steep dark ribbed-metal facets up to a light ridged roof.
# Heights in this file are above 1108.67 m asl (LiDAR datum + 0.33 m, N entrance level), as CHE's heights,
# so the CHE-RT link meets at the same heights. Heights: NRCan HRDEM 1 m LiDAR (2020) [lidar]. build()
# lowers the model by DZ so z 0 = 1108.4 m asl, the viewer base (data/terrain.json).
Z0 = -0.5                       # walls start below the lowest grade (SW -0.4)
Z_BRICK = 2.9                   # brick top, dark ribbed fascia above [seen sv1, svs1]
Z_ROOF = 3.85                   # base roof, LiDAR 4.1-4.2 m over datum [lidar]; same as the CHE link roof
Z_FASCIA = Z_ROOF + 0.35        # fascia / parapet top
Z_WING, Z_WING_TOP = 7.5, 7.8   # SW wing roof (LiDAR 7.8-7.9) and coping [lidar]
Z_FRIEZE = 6.4                  # SW wing: brick to here, light ribbed frieze above [seen svs1]
Z_LOBBY = 5.9                   # raised N lobby roof (LiDAR 5.5-6.5 among trees) [lidar, sat]
FRIEZE = (0.93, 0.86, 0.72)     # tan ribbed metal
Z_FOOT = 0.25                   # top of the exposed concrete footing, about 0.2 m over grade [seen svs1, lidar]

# OSM way/25619429 (CW as stored); party walls with the Rozsa Centre (RC models them) get no facade.
PARTY = [(-15.85, -6.52), (-19.3, -4.02), (-17.48, 3.48), (-11.57, 14.4), (-13.81, 16.73), (-14.71, 21.36)]
# Base = OSM minus the SW wing; its edge along the wing runs 0.1 m inside the wing.
BASE = [(-14.71, 21.36), (6.73, 25.73), (14.82, 27.39), (16.1, 25.1), (19.5, 18.83), (26.44, 6.2), (19.06, -1.98),
        (19.07, -27.81), (1.0, -27.9), (1.02, -26.31), (1.05, -24.68), (3.4, -24.68), (3.4, -11.5),
        (-15.85, -6.52), (-19.3, -4.02), (-17.48, 3.48), (-11.57, 14.4), (-13.81, 16.73)]
# SW wing (studio 122): OSM S and W walls, E wall at x 3.5 [lidar, sat]; N edge under the drum facets.
WING = [(-16.01, -24.62), (1.05, -24.68), (3.5, -24.68), (3.5, -11.5), (-15.85, -6.52), (-16.07, -15.36)]
# Link to Craigie Hall, RT half (OSM way/35961860), cut where CHE's half starts (CHE/build.py LINK).
LINK = [(16.1, 25.1), (21.42, 28.18), (24.77, 21.98), (19.5, 18.83)]
# Drum: roof edge = LiDAR 11 m contour pushed out 0.3 m; foot = that ring offset 3.1 m, clipped
# 0.35 m inside the base walls on the E (steeper facets there) [lidar]. Same vertex order.
TOP = [(-11.3, 15.07), (14.38, 20.12), (19.47, 16.17), (22.53, 2.92), (8.33, -13.2), (-8.38, -12.59), (-17.34, 2.79)]
FOOT = [(-13.2, 17.55), (15.09, 23.11), (20.28, 16.69), (22.92, 2.82), (9.55, -16.05), (-10.02, -15.33),
        (-20.52, 2.68)]
# Drum roof: two planes meeting in a NNW-SSE ridge (LiDAR fits, rms 0.07 / 0.04 m) [lidar]
PLANE_E = (14.247, -0.110, -0.067)
PLANE_W = (14.613, 0.116, 0.064)
HATCHES = [(-3.4, 9.5, 3.0, 2.0), (11.5, 11.0, 2.5, 2.0), (7.9, 9.5, 1.0, 1.0), (3.2, -1.1, 3.0, 2.0),
           (14.8, 2.7, 1.0, 1.0)]   # [sat, shifted onto the LiDAR roof]
WING_UNITS = [(-3.4, -14.9, 3.6, 1.4, 1.0, (0.7, 0.5, 0.38)), (-5.4, -19.0, 1.7, 1.2, 0.8, (1, 1, 1)),
              (-5.2, -21.6, 2.2, 2.2, 0.8, (1, 1, 1))]                  # [sat]
BASE_UNITS = [(4.6, -23.1, 1.3, 2.2), (7.4, -25.4, 1.7, 1.3), (12.3, -21.1, 2.5, 0.8)]   # [sat]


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


CAMERAS["ent_N"] = eye(_north(), 7.2, 11.0, 3.0)
CAMERAS["ent_NE"] = ak.sv_cam(31.3, 16.5, 1.7 - DZ, 285, 0, 50, (1024, 640))   # NE door from the E lawn


def fascia(K, w, z0):
    """Dark ribbed fascia standing 0.12 m proud from z0 to just under the coping; hi: metal cap over
    its top [seen svs1]."""
    w.quad(K, "lo_only", "cf_ribbed_dark", 0, w.L, z0, Z_FASCIA)
    w.box(K, "md", "cf_ribbed_dark", 0, w.L, z0, Z_FASCIA - 0.03, 0, 0.12)
    w.box(K, "hi", "cf_ribbed_dark", 0, w.L, Z_FASCIA - 0.02, Z_FASCIA + 0.04, -0.05, 0.15)


def footing(K, w, z1, u0=0.0, u1=None):
    """Exposed concrete foundation strip at grade, 3 cm proud of the brick (hi) [seen svs1]."""
    with K.tinted((0.72, 0.72, 0.69)):
        w.box(K, "hi", "cf_roof_white", u0, w.L if u1 is None else u1, Z0, z1, 0, 0.03)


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
    N = []                                                  # outward unit normal of each facet
    with K.tinted((0.78, 0.78, 0.8)):
        for i in range(m):
            j = (i + 1) % m
            out = (F[j][1] - F[i][1], F[i][0] - F[j][0], 0)
            K.face("lo", "cf_ribbed_dark", [(*F[i], Z_ROOF), (*F[j], Z_ROOF), T[j], T[i]], out)
            n = unit3(cross([F[j][0] - F[i][0], F[j][1] - F[i][1], 0], [T[i][k] - (*F[i], Z_ROOF)[k] for k in range(3)]))
            N.append(n if sum(a * b for a, b in zip(n, out)) > 0 else [-c for c in n])
    a, b = [i for i, p in enumerate(T) if abs(ridge_gap(p)) < 1e-6]
    with K.tinted((0.7, 0.7, 0.72)):
        for i in range(m):
            j = (i + 1) % m
            if i not in (a, b):                             # hip flashing, not at the ridge kinks [seen sv1, sat]
                bar(K, "md", "cf_ribbed_dark", (*F[i], Z_ROOF), T[i], N[i - 1], N[i], 0.2, 0.06)
            mid = [(T[i][k] + T[j][k]) / 2 for k in (0, 1)]
            pl = min((PLANE_E, PLANE_W), key=lambda c: c[0] + c[1] * mid[0] + c[2] * mid[1])
            bar(K, "hi", "cf_ribbed_dark", T[i], T[j], N[i], unit3([-pl[1], -pl[2], 1.0]), 0.3, 0.05)  # edge trim [sat]
    with K.tinted((0.66, 0.69, 0.7)):
        K.face("lo", "cf_roof_white", T[a:b + 1], (0, 0, 1))
        K.face("lo", "cf_roof_white", T[b:] + T[:a + 1], (0, 0, 1))
    for x, y, w, d in HATCHES:                              # curb, overhanging lid; big ones in 3 panels [sat]
        z = z_roof(x, y)
        ak.prism(K, mk.rect(x, y, w, d, -12.0), z - 0.3, z + 0.6, "cf_ribbed_silver", tag="hi")
        ak.slab(K, mk.rect(x, y, w + 0.12, d + 0.12, -12.0), z + 0.6, z + 0.68, "cf_ribbed_silver", tag="hi")
        if w > 2:
            seams(K, x, y, w, d + 0.12, -12.0, z + 0.68)


def seams(K, x, y, w, d, deg, z):
    """Two raised seams across a w x d lid at z, splitting it into 3 panels [sat]."""
    for k in (-1, 1):
        cx, cy = x + k * w / 6 * math.cos(math.radians(deg)), y + k * w / 6 * math.sin(math.radians(deg))
        ak.prism(K, mk.rect(cx, cy, 0.06, d, deg), z, z + 0.04, "cf_ribbed_silver", "cf_ribbed_silver", tag="hi")


def entrance_N(K, w, ua, ub):
    """Main entrance, N front [seen Jun 2026 svn1/svn2/hero, partly behind trees; no OSM node, the nearby
    nodes belong to RC and the CHE link]: black-framed storefront x -4..3.5, 4 glazed leaves, a transom,
    recessed 0.3 m under the cedar-post canopy (built below). Leaf count and recess [inferred, trees hide
    the doors in sv_N_main/sv_N_storefront Jun 2026]; frame colour, brown rail at 1 m, square brown posts, flat
    ribbed fascia, no steps [seen sv Jun 2026]. N-W cream-framed double door (OSM -14.9,22.9) is on the
    Rozsa side [seen sv_N_west], not built here.
    The wall around the hole stays brick."""
    h0, h1 = 2.2, 2.6                                        # door head, opening top (under the canopy soffit)
    w.quad(K, "lo", "cf_brick_buff", 0, ua, Z0, Z_BRICK)
    w.quad(K, "lo", "cf_brick_buff", ub, w.L, Z0, Z_BRICK)
    w.quad(K, "lo", "cf_brick_buff", ua, ub, Z0, 0.0)        # plinth under the doors
    w.quad(K, "lo", "cf_brick_buff", ua, ub, h1, Z_BRICK)    # brick over the opening
    ak.entrance(K, w, ua, ub, z=0.0, doors=4, leaf=0.95, head=h0, top=h1, recess=0.3, glass="cf_glass_clear",
                frame="cf_mullion_black", wall="cf_brick_buff", stone=("cf_roof_white", (0.72, 0.72, 0.69)))


def build():
    K = ak.Kit()
    K.tint["cf_brick_buff"] = (0.6, 0.62, 0.54)      # muted brown-buff [seen]
    base, wing, link = mk.ring(BASE), mk.ring(WING), mk.ring(LINK)
    WB = ak.walls(base)
    skip = {edge(WB, a, b) for a, b in zip(PARTY, PARTY[1:])}
    skip |= {edge(WB, a, b) for a, b in (((1.05, -24.68), (3.4, -24.68)), ((3.4, -24.68), (3.4, -11.5)),
                                         ((3.4, -11.5), (-15.85, -6.52)), ((16.1, 25.1), (19.5, 18.83)))}
    north = WB[edge(WB, (6.73, 25.73), (-14.71, 21.36))]
    glazed = WB[edge(WB, (19.5, 18.83), (26.44, 6.2))]
    for i, w in enumerate(WB):
        if i in skip or w is north or w is glazed:
            continue
        w.quad(K, "lo", "cf_brick_buff", 0, w.L, Z0, Z_BRICK)
        fascia(K, w, Z_BRICK)
        footing(K, w, Z_FOOT)
    # N front: storefront entrance under a deep canopy on cedar posts [seen svn1, svn2]
    ua, ub = sorted((u_at(north, 3.5), u_at(north, -4.0)))
    entrance_N(K, north, ua, ub)
    fascia(K, north, Z_BRICK)
    footing(K, north, Z_FOOT, 0, ua)
    footing(K, north, Z_FOOT, ub)
    c0, c1 = sorted((u_at(north, 4.0), u_at(north, -4.5)))
    with K.tinted((0.35, 0.24, 0.15)):                      # brown rail across the glazing at about 1 m [seen sv_N_storefront]
        north.box(K, "md", "cf_cedar", ua, ub, 0.95, 1.05, -0.3, -0.24)
    ak.canopy(K, north, c0, c1, 3.7, 3.5, "cf_ribbed_dark", thick=1.0, soffit="cf_cedar", tag="md")
    for u in (c0 + 0.3, (c0 + c1) / 2, c1 - 0.3):
        north.box(K, "md", "cf_cedar", u - 0.18, u + 0.18, Z0, 2.7, 3.0, 3.36, back=True)
    # NE wall: brick on the washroom half, glazed corridor on the N half, deeper fascia [seen sv1]
    ug = 0.55 * glazed.L
    glazed.quad(K, "lo", "cf_brick_buff", 0, ug, Z0, 2.7)
    da, db = ug + 3.0, ug + 5.3                            # door hole; position [inferred], look [seen sv_E_door_zoom May 2026]
    for a, b in ((ug, da), (db, glazed.L)):                # dark bronze panes 1.6 m, rails at 1.0 and 2.3 m [seen sv_E_NE]
        ak.curtain(K, glazed, Z0, 2.7, "cf_glass_clear", "cf_mullion_black", u0=a, u1=b, mullion=1.6,
                   transoms=[1.0, 2.3])
    with K.tinted((0.3, 0.22, 0.16)):                      # flush double glazed door, transom, no canopy or steps
        ak.entrance(K, glazed, da, db, z=0.0, doors=2, leaf=0.95, head=2.2, top=2.7, recess=0.0,
                    glass="cf_glass_clear", frame="cf_mullion_black", wall="cf_brick_buff")
    fascia(K, glazed, 2.7)
    footing(K, glazed, Z_FOOT, 0, ug)
    glazed.box(K, "hi", "cf_mullion_black", ug, glazed.L, Z0, 0.35, 0, 0.14)     # dark kerb under the glass [seen sv1]
    ak.parapet(K, base, Z_ROOF, Z_FASCIA - Z_ROOF, "cf_ribbed_dark", "cf_ribbed_dark", "cf_roof_gravel", t=0.3)
    # SW wing: tall buff brick, tan ribbed frieze, gravel roof [seen svs1, lidar]
    for w in ak.walls(wing):
        e = (w.a[0] + w.t[0] * w.L, w.a[1] + w.t[1] * w.L)
        low = not (w.a[0] < 1.1 and e[0] < 1.1)                # E side and N edge rise from the base roof
        w.quad(K, "lo", "cf_brick_buff", 0, w.L, Z_ROOF - 0.15 if low else Z0, Z_FRIEZE)
        with K.tinted(FRIEZE):
            w.quad(K, "lo_only", "cf_ribbed_silver", 0, w.L, Z_FRIEZE, Z_WING_TOP)
            w.box(K, "md", "cf_ribbed_silver", 0, w.L, Z_FRIEZE, Z_WING_TOP - 0.03, 0, 0.1)
            w.box(K, "hi", "cf_ribbed_silver", 0, w.L, Z_WING_TOP - 0.02, Z_WING_TOP + 0.04, -0.05, 0.13)  # cap [seen svs1]
        if not low:
            footing(K, w, Z_FOOT - 0.15)                       # grade falls to about -0.5 m on the SW [lidar]
        if not low and abs(w.t[0]) > 0.9:                      # S wall: wall louvre with a hood, x -3.5 [seen svs1]
            u = u_at(w, -3.5)
            w.box(K, "hi", "cf_ribbed_dark", u - 0.45, u + 0.45, 2.65, 3.35, 0, 0.08)
            w.box(K, "hi", "cf_ribbed_dark", u - 0.5, u + 0.5, 3.35, 3.41, 0, 0.16)
    with K.tinted(FRIEZE):
        ak.parapet(K, wing, Z_WING, Z_WING_TOP - Z_WING, "cf_ribbed_silver", "cf_ribbed_silver", "cf_roof_gravel",
                   t=0.25)
    # raised N lobby roof behind the N wall [sat, lidar; sides inferred]
    lobby = mk.rect(2.4, 21.33, 14.8, 5.45, 11.5)
    ak.prism(K, lobby, Z_ROOF - 0.1, Z_LOBBY, "cf_ribbed_dark")
    with K.tinted((0.5, 0.5, 0.52)):
        K.poly("lo", "cf_roof_white", lobby, Z_LOBBY)
    drum(K)
    # link half: glazed corridor, dark ribbed fascia (matches CHE's half) [seen sv1b, CHE]
    WL = ak.walls(link)
    for a, b in ((LINK[0], LINK[1]), (LINK[2], LINK[3])):
        w = WL[edge(WL, a, b)]
        ak.curtain(K, w, -0.3, 2.7, "cf_glass_clear", "cf_mullion_black", mullion=1.6, transoms=[2.3])
        w.quad(K, "lo", "cf_ribbed_dark", 0, w.L, 2.7, Z_FASCIA)
    ak.parapet(K, link, Z_ROOF, Z_FASCIA - Z_ROOF, "cf_ribbed_dark", "cf_ribbed_dark", "cf_roof_gravel", t=0.2)
    # rooftop units [sat]
    for x, y, w, d, h, tint in WING_UNITS:
        with K.tinted(tint):
            ak.prism(K, mk.rect(x, y, w, d, -3.0), Z_WING, Z_WING + h, "cf_ribbed_silver", "cf_ribbed_silver", tag="hi")
            if w > 3:
                seams(K, x, y, w, d, -3.0, Z_WING + h)                # 3 panels [sat]
    for x, y, w, d in BASE_UNITS:
        ak.prism(K, mk.rect(x, y, w, d), Z_ROOF, Z_ROOF + 0.7, "cf_ribbed_silver", "cf_ribbed_silver", tag="hi")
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
                  name="Reeve Theatre", storeys=1, osm_link="way/35961860 (RT half)",
                  notes="Heights and drum roof planes from NRCan HRDEM LiDAR (2020); facades from UC Geospatial "
                        "Street View (Jun-Jul 2026) on the N, E and S; W wall is the party wall with RC. z 0 = 1108.4 m asl (viewer base).")


if __name__ == "__main__":
    main()
