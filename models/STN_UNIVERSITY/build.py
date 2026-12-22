"""STN_UNIVERSITY: University CTrain station (Calgary, Crowchild Trail NW median) with library PBR
materials in three LOD tiers (models/_tools/REMODEL.md); references in refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/STN_UNIVERSITY/build.py")["main"]()

No floor plans: every footprint comes from OpenStreetMap (refpack/osm_overpass.json, ODbL), roof plan from the
City aerial of Sep 2026, heights from LiDAR 2020, faces from photos of 2005-2026 (REFS.md says which part from which).
Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of platform way/206185225,
projected like the viewer (viewer/src/campus/model.ts). Laid out with street and top of rail at z = -0.5,
then raised by LIFT so they meet the rails the viewer draws and stands the trains on (z = -0.01). Stairs,
ramps, piers and track railings end on the drawn ground under them (land(): rebuild if data/terrain.json changes).
"""

import json
import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402
import outdoor  # noqa: E402  terrain heights

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 2                        # committable reference photos in refs/

# ------------------------------------------------------------------- OSM ----
_EL = json.load(open(os.path.join(HERE, "refpack", "osm_overpass.json")))["elements"]
WAYS = {e["id"]: e for e in _EL if e["type"] == "way"}
PLATFORM, STATION, BRIDGE, SHELTER = 206185225, 197609299, 1329935728, 197609298
TRK_W, TRK_E = 1225411175, 1225411154      # light_rail centre lines either side of the island platform
RAILINGS = (1449726003, 1449726004, 1449726005, 1449726006, 1449726007)
_R, _RAD = 6371008.8, math.pi / 180
KX, KY = _RAD * _R * math.cos(51.078 * _RAD), _RAD * _R    # viewer projection (model.ts LAT0)
_ring0 = WAYS[PLATFORM]["geometry"][:-1]                    # closed way: drop the repeated node
LAT0 = sum(p["lat"] for p in _ring0) / len(_ring0)
LON0 = sum(p["lon"] for p in _ring0) / len(_ring0)
O = {"centroid_latlon": [round(LAT0, 7), round(LON0, 7)], "osm": {"id": f"way/{PLATFORM}"}}


def xy(way):
    return [((p["lon"] - LON0) * KX, (p["lat"] - LAT0) * KY) for p in WAYS[way]["geometry"]]


# -------------------------------------------------------------- levels ----
# heights below are in the layout frame; build() raises the finished geometry by LIFT
GROUND = -0.5           # street = top of rail
LIFT = -0.01 - GROUND   # top of rail onto the drawn rails (viewer/src/map/ground/osmGround.ts MAP_KINDS.rail)
PATH, BARE = -0.05, -0.3    # drawn paths (MAP_KINDS.path) and bare land (terrain.ts LAND) under the terrain height
FOUND = -1.5            # foundations, piers and stair bases
PLAT = GROUND + 0.99    # S200 floor height above rail = platform top
DECK = 5.6              # bridge deck top = concourse floor (6.1 m above road and rail) [inferred]
GIRDER = 1.0            # deck structure depth -> underside 5.1 m above road and rail
RAIL_H = 1.1            # railing height
ENV_HALF, ENV_TOP = 1.5, GROUND + 4.5    # train dynamic envelope (half width, top)

# ----------------------------------------------------------- materials ----
CONC, PAVE, BRICK = "cf_concrete_grey", "cf_pavement", "cf_brick_red"
BLUE_M, WHITE, GLASS = "cf_ribbed_silver", "cf_trim_white", "cf_glass_clear"   # BLUE_M: tinted roofs, siding; WHITE: all paint, tinted
LO_MERGE = {PAVE: CONC, WHITE: CONC}                          # lo: concrete, metal, glass (brick: see brick())
ROOF = (0.84, 0.91, 0.95)           # faded blue-grey roof metal [aerial Sep 2026 #A4B0B6, IMG_6149 Jun 2023]
SIDING = (0.47, 0.60, 0.68)         # dark blue ribbed siding [commons Jan 2017, IMG_6149 Jun 2023]
SLATE = (0.32, 0.39, 0.46)          # facade posts [IMG_8871 Jun 2026]
RAIL = (0.27, 0.39, 0.47)           # blue-grey railings [sv_w_mid_ne Jun 2026]
SILVER, STEEL = (0.72, 0.74, 0.76), (0.5, 0.54, 0.58)     # shelter, benches, cases; doors, screen posts [Jun 2026]
BAND = (0.35, 0.55, 0.8)             # blue strip on the shelter glass [IMG_8876 Jun 2026]
SILL = (0.66, 0.71, 0.78)           # grey-blue panels under the windows [IMG_8872 Jun 2026]
SCREEN, ETCH = (0.84, 0.95, 0.94), (0.45, 0.56, 0.59)     # pale green glass screen and its letters [IMG_8870 Jun 2026]
YELLOW = (1.0, 0.8, 0.1)            # tactile strips on trim white
PLINTH = (0.8, 0.8, 0.8)


# ---------------------------------------------------------------- frame ----
def land(x, y, fill=PATH):
    """Layout z of the drawn ground at model (x, y)."""
    return outdoor.ground(O["centroid_latlon"], x, y) + fill - LIFT


def _unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def _longest(way):
    pts = np.array(xy(way))
    i = int(np.argmax(np.linalg.norm(np.diff(pts, axis=0), axis=1)))
    return pts[i], pts[i + 1]


# platform frame from the east track's longest straight segment
_aE, _bE = _longest(TRK_E)
_aW, _bW = _longest(TRK_W)
D = _unit(_bE - _aE)
if D[1] > 0:
    D = -D                                   # s runs south along the platform
N = np.array([-D[1], D[0]])                  # v: across, towards the east track
VE, VW = float(np.dot(_aE, N)), float(np.dot(_aW, N))
VC = (VE + VW) / 2                            # platform centre line


def P(s, v):
    """(s along the platform southwards, v across towards the east track) -> model (x, y)."""
    p = s * D + v * N
    return (float(p[0]), float(p[1]))


def sv(p):
    return float(np.dot(p, D)), float(np.dot(p, N))


def _constraints(s_lo=-40.0, s_hi=85.0):
    """Half-planes dot(p - a, m) <= -ENV_HALF from every track segment beside the platform
    (m = unit normal pointing from the platform towards that track)."""
    out = []
    for way, side in ((TRK_E, 1), (TRK_W, -1)):
        pts = np.array(xy(way))
        for a, b in zip(pts[:-1], pts[1:]):
            if max(np.dot(a, D), np.dot(b, D)) < s_lo or min(np.dot(a, D), np.dot(b, D)) > s_hi:
                continue
            t = _unit(b - a)
            m = np.array([-t[1], t[0]])
            out.append((a, m * np.sign(np.dot(m, N)) * side))
    return out


ENV = _constraints()


def clampv(p, half=ENV_HALF):
    """Push a point out of the envelope strips (>= half from both tracks, on the platform side)."""
    p = np.asarray(p, float)
    for _ in range(2):
        for a, m in ENV:
            e = np.dot(p - a, m) + half
            if e > 0:
                p = p - e * m
    return (float(p[0]), float(p[1]))


def clip(poly, a, n, half):
    """Sutherland-Hodgman: keep the side where dot(p - a, n) <= -half."""
    out = []
    f = lambda p: np.dot(np.subtract(p, a), n) + half
    for i in range(len(poly)):
        p, q = poly[i - 1], poly[i]
        fp, fq = f(p), f(q)
        if fq <= 0:
            if fp > 0:
                t = fp / (fp - fq)
                out.append(tuple(np.add(p, np.subtract(q, p) * t)))
            out.append(tuple(q))
        elif fp <= 0:
            t = fp / (fp - fq)
            out.append(tuple(np.add(p, np.subtract(q, p) * t)))
    return out


# ------------------------------------------- local helpers (kit gaps) ----
# archkit has no sloped walkway, picket railing, notched hip roof or stair flight between two 3D points,
# so these stay local.
def rect(s0, s1, v0, v1):
    """CCW ring of an (s, v) rectangle and its walls by side: 'n', 's' (along D), 'w', 'e' (along N)."""
    ring = mk.ring([P(s0, v0), P(s1, v0), P(s1, v1), P(s0, v1)])
    ws = {}
    for w in ak.walls(ring):
        a, b = float(np.dot(w.n, D)), float(np.dot(w.n, N))
        ws["s" if a > 0.7 else "n" if a < -0.7 else "e" if b > 0 else "w"] = w
    return ring, ws


def loc(w, s, v):
    """Wall-local u of the model point P(s, v)."""
    return float(np.dot(np.array(P(s, v)) - np.array(w.a), np.array(w.t)))


def deck(K, ring, z0, z1, tag="lo"):
    """Walkway plate: concrete edges and soffit, paving on top."""
    with K.tinted(PLINTH):
        ak.prism(K, ring, z0, z1, CONC, tag=tag)
        K.poly(tag, CONC, ring, z0, up=False)
    K.poly(tag, PAVE, ring, z1)


def rail3(K, pts3, h=RAIL_H, post=1.8, pitch=0.17, t=0.05):
    """Picket railing along a 3D base polyline [seen sv_w_mid_ne, Jun 2026]: top bar (md), bottom bar, posts
    and flat two-sided pickets every `pitch` m (hi). pitch=0: bar and posts only."""
    up = np.array([0.0, 0.0, 1.0])
    with K.tinted(RAIL):
        for j, (a, b) in enumerate(zip(pts3[:-1], pts3[1:])):
            a, b = np.array(a, float), np.array(b, float)
            d = _unit(b[:2] - a[:2])
            n, e = np.array([d[1], -d[0], 0.0]), np.array([d[0], d[1], 0.0])
            for tag, z, r in (("md", h - t, t / 2), ("hi", 0.1, 0.015))[:2 if pitch else 1]:
                ca, cb = ([q - n * r, q + n * r, q + n * r + up * 2 * r, q - n * r + up * 2 * r] for q in (a + up * z, b + up * z))
                for i, f in ((0, -up), (1, n), (2, up), (3, -n)):
                    K.face(tag, WHITE, [ca[i], cb[i], cb[(i + 1) % 4], ca[(i + 1) % 4]], f)
            L = math.dist(a[:2], b[:2])
            k = max(1, round(L / post))
            for i in range(k + (j == len(pts3) - 2)):
                p = a + (b - a) * i / k
                for q, f in ((n * 0.025, n), (-n * 0.025, -n), (e * 0.025, e), (-e * 0.025, -e)):
                    x = e * 0.025 if abs(np.dot(f, n)) > 0.5 else n * 0.025
                    c = p + q
                    K.face("hi", WHITE, [c - x, c + x, c + x + up * (h - t), c - x + up * (h - t)], f)
            m = round(L / pitch) if pitch else 0
            for i in range(m):
                p = a + (b - a) * (i + 0.5) / m
                q = [p - e * 0.011 + up * 0.12, p + e * 0.011 + up * 0.12, p + e * 0.011 + up * (h - t), p - e * 0.011 + up * (h - t)]
                K.face("hi", WHITE, q, n)
                K.face("hi", WHITE, q, -n)


def rail(K, pts, z, **kw):
    rail3(K, [(*p, z) for p in pts], **kw)


def walkway(K, secs, thick, tag):
    """Sloped or curved walkway: secs = [(left, right)] 3D top-surface points in walking order;
    underside clamped to >= FOUND, and into the ground where the walkway meets it; railings on both edges."""
    grounded = lambda p: p[2] - land(*p[:2]) < 0.7
    def lo(p):
        z = max(p[2] - thick, FOUND)
        return (p[0], p[1], min(z, land(*p[:2]) - 0.4) if grounded(p) else z)

    for (l, r), (l1, _) in ((secs[0], secs[1]), (secs[-1], secs[-2])):    # end wall where it meets the ground
        if grounded(l) or grounded(r):
            with K.tinted(PLINTH):
                K.face(tag, CONC, [lo(l), lo(r), r, l], (*np.subtract(l, l1)[:2], 0))
    for (l0, r0), (l1, r1) in zip(secs[:-1], secs[1:]):
        K.face(tag, PAVE, [r0, r1, l1, l0], (0, 0, 1))
        with K.tinted(PLINTH):
            K.face(tag, CONC, [lo(l0), lo(l1), lo(r1), lo(r0)], (0, 0, -1))
            K.face(tag, CONC, [lo(l1), lo(l0), l0, l1], (*np.subtract(l0, r0)[:2], 0))
            K.face(tag, CONC, [lo(r0), lo(r1), r1, r0], (*np.subtract(r0, l0)[:2], 0))
    rail3(K, [l for l, _ in secs])
    rail3(K, [r for _, r in secs])


def straight(a, b, w):
    """Straight flight/ramp sections from centre a to centre b (3D), width w."""
    d = _unit(np.subtract(b[:2], a[:2]))
    n = np.array([-d[1], d[0]]) * w / 2
    return [((a[0] + n[0], a[1] + n[1], a[2]), (a[0] - n[0], a[1] - n[1], a[2])),
            ((b[0] + n[0], b[1] + n[1], b[2]), (b[0] - n[0], b[1] - n[1], b[2]))]


def flight(K, lo, hi, w, riser=0.17):
    """Stair from centre lo up to centre hi (3D): sloped mass (md) plus steps (hi) standing on its
    slope (each riser foot and tread end on the slope line, so no face shares its plane)."""
    secs = straight(lo, hi, w)
    walkway(K, secs, 0.4, "md")
    (l0, r0), (l1, r1) = secs
    n = max(1, round((hi[2] - lo[2]) / riser))
    at = lambda p, q, i, z: (p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, z)
    back, left, right = (*np.subtract(lo, hi)[:2], 0), (*np.subtract(l0, r0)[:2], 0), (*np.subtract(r0, l0)[:2], 0)
    for i in range(n):
        z0, z1 = lo[2] + (hi[2] - lo[2]) * i / n, min(lo[2] + (hi[2] - lo[2]) * (i + 1) / n, hi[2] - 0.01)   # top tread under the landing
        a, b = at(l0, l1, i, z0), at(r0, r1, i, z0)
        a1, b1, a2, b2 = at(l0, l1, i, z1), at(r0, r1, i, z1), at(l0, l1, i + 1, z1), at(r0, r1, i + 1, z1)
        K.face("hi", PAVE, [a, b, b1, a1], back)                       # riser
        K.face("hi", PAVE, [a1, b1, b2, a2], (0, 0, 1))                # tread
        with K.tinted(PLINTH):
            K.face("hi", CONC, [a, a1, a2], left)
            K.face("hi", CONC, [b, b1, b2], right)


def column(K, c, w, d, z0, z1, angle=0.0, tag="md", top=False):
    """Pier from z0, or from 0.4 m under the drawn ground where that is lower, up to z1."""
    z0 = min(z0, land(*c) - 0.4)
    with K.tinted(PLINTH):
        ring = mk.ring(mk.rect(c[0], c[1], w, d, angle))
        ak.prism(K, ring, z0, z1, CONC, tag=tag)
        if top:
            K.poly(tag, CONC, ring, z1)


def hip(K, s0, s1, v0, v1, z0, k, back=None, gables=(), fascia=0.35):
    """Blue metal hip roof over the (s, v) rectangle: eaves at z0, slope k (rise per metre), ridge along s, white
    fascia (md) and soffit (lo) `fascia` below the eaves. back: the ridge runs on north to this s against a taller
    wall or roof (no north hip). gables: (side, centre, half width, apex z, depth, wall material) cross gables that
    cut the eave; their wall stands `depth` behind the eave line."""
    h, vm = (v1 - v0) / 2, (v0 + v1) / 2
    zr, r0, r1 = z0 + h * k, s0 + h if back is None else back, s1 - h
    p = lambda s, v, z: (*P(s, v), z)
    zb = z0 - fascia
    edge = {"w": lambda t, o: (t, v0 + o), "e": lambda t, o: (t, v1 - o), "n": lambda t, o: (s0 + o, t), "s": lambda t, o: (s1 - o, t)}
    ends = {"w": (s0, s1), "e": (s0, s1), "n": (v0, v1), "s": (v0, v1)}
    ridge = {"w": [(r1, vm), (r0, vm)], "e": [(r1, vm), (r0, vm)], "n": [(r0, vm)], "s": [(r1, vm)]}
    out = {"w": -N, "e": N, "n": -D, "s": D}
    soffit = {}
    for side in "wens":
        if side == "n" and back is not None:
            soffit[side] = [edge[side](t, 0) for t in ends[side]]
            continue
        (t0, t1), at = ends[side], edge[side]
        gs = [g for g in gables if g[0] == side]
        roof, sof, cuts = [p(*at(t0, 0), z0)], [at(t0, 0)], [t0]
        for _, c, half, za, dep, mat in gs:
            ins = (za - z0) / k                              # where the gable ridge meets the main slope
            roof += [p(*at(c - half, 0), z0), p(*at(c, ins), za), p(*at(c + half, 0), z0)]
            sof += [at(c - half, 0), at(c - half, dep), at(c + half, dep), at(c + half, 0)]
            cuts += [c - half, c + half]
            for m in (-1, 1):
                foot, top = at(c + m * half, 0), at(c, 0)
                al = (*(m * (D if side in "we" else N)), 0)
                with K.tinted(ROOF):
                    K.face("lo", BLUE_M, [p(*foot, z0), p(*top, za), p(*at(c, ins), za)], (0, 0, 1))
                K.face("lo", WHITE, [p(*foot, z0), p(*top, za), p(*top, za - fascia), p(*foot, zb)], (*out[side], 0))     # rake board
                K.face("lo", WHITE, [p(*foot, zb), p(*top, za - fascia), p(*at(c, dep), za - fascia), p(*at(c + m * half, dep), zb)],
                       (-al[0], -al[1], -1))
            K.face("lo", mat, [p(*at(c - half, dep), zb), p(*at(c + half, dep), zb), p(*at(c, dep), za - fascia)], (*out[side], 0))
        roof += [p(*at(t1, 0), z0)] + [p(*q, zr) for q in ridge[side]]
        cuts.append(t1)
        soffit[side] = sof + [at(t1, 0)]
        with K.tinted(ROOF):
            K.face("lo", BLUE_M, roof, (0, 0, 1))
        for a, b in zip(cuts[::2], cuts[1::2]):               # fascia
            w = ak.Wall(P(*at(a, 0)), P(*at(b, 0)))
            if np.dot(w.n, out[side]) < 0:
                w = ak.Wall(P(*at(b, 0)), P(*at(a, 0)))
            w.quad(K, "lo", WHITE, 0, w.L, zb, z0)
    ring = soffit["w"] + soffit["s"][1:] + soffit["e"][::-1][1:] + soffit["n"][::-1][1:-1]
    K.face("lo", WHITE, [p(*q, zb) for q in ring], (0, 0, -1))


def glaze(K, w, a, b, z0, z1, cols, zs, bar=0.06):
    """Flat glass (lo) under a white pane grid of flat bars (md): `cols` panes across, cross bars at zs."""
    w.quad(K, "lo", GLASS, a, b, z0, z1)
    for i in range(cols + 1):
        u = a + (b - a) * i / cols
        w.quad(K, "md", WHITE, max(a, u - bar / 2), min(b, u + bar / 2), z0, z1, 0.03)
    for z in (z0 + bar / 2, *zs, z1 - bar / 2):
        w.quad(K, "md", WHITE, a, b, z - bar / 2, z + bar / 2, 0.036)


def brick(K, w, a, b, z0, z1):
    """Brick wall; the lo tier draws it in tinted concrete to stay at 3 materials."""
    w.quad(K, "md", BRICK, a, b, z0, z1)
    with K.tinted((0.95, 0.5, 0.38)):
        w.quad(K, "lo_only", CONC, a, b, z0, z1)


def posts(K, w, us, z0, z1, width=0.18, depth=0.1):
    with K.tinted(SLATE):
        ak.piers(K, w, us, width, z0, z1, depth, WHITE)


def flagpole(K, s, v, z):
    with K.tinted(SILVER):
        ak.rod(K, "hi", WHITE, (*P(s, v), z - 0.1), (*P(s, v), z + 2.2), 0.04)


def bench(K, s, v):
    """Metal platform bench (hi): seat, back, two legs, long side along s."""
    w = ak.Wall(P(s - 0.9, v), P(s + 0.9, v))
    with K.tinted(SILVER):
        w.box(K, "hi", WHITE, 0, 1.8, PLAT + 0.42, PLAT + 0.47, -0.22, 0.22, back=True)
        w.box(K, "hi", WHITE, 0, 1.8, PLAT + 0.47, PLAT + 0.85, 0.16, 0.21, back=True)
        for u in (0.12, 1.62):
            w.box(K, "hi", WHITE, u, u + 0.06, PLAT, PLAT + 0.42, -0.2, 0.2, back=True)


# ---------------------------------------------------------------- BUILD ----
# Heights and bay positions: camera fitted to the west photo (7 roof corners, rms ~2 px), roof heights LiDAR 2020.
ZB, ZS, ZG = 3.35, 3.7, 5.65     # top of the brick, of the white band, of the blue siding
ZE, SLOPE = 8.25, 0.33           # headhouse eave, roof slope -> ridge 10.35 [lidar 10.4]
ZT = ZE - 0.35                   # soffit = head of the upper glazing
S0, S1, S2, S3 = -7.2, 13.1, 17.4, 29.1     # walls: north end, end of the wide and of the narrow upper storey, end of the wing
HW, HN, HB = 3.85, 2.6, 2.6      # half widths: wide and narrow upper storey, brick storey
# brick storey bays, north to south: slate posts 2.9 m apart [seen commons 2005 and 2017, unchanged Jun 2023 and Jun 2026]
BAYS = ((-7.2, -3.0, "brick"), (-3.0, -0.15, "glass"), (-0.15, 2.6, "brick"), (2.6, 5.4, "poster"), (5.4, 8.2, "door"),
        (8.2, 11.1, "glass"), (11.1, 14.1, "service"), (14.1, 17.05, "poster"), (17.05, 20.0, "brick"),
        (20.0, 22.9, "step"), (22.9, 25.9, "glass"), (25.9, 29.1, "glass"))


def platform(K):
    ring = mk.ring(xy(PLATFORM))
    for a, m in ENV:                                         # stay >= 1.5 m from both tracks
        ring = clip(ring, a, m, ENV_HALF + 0.01)
    ring = mk.ring(ring)
    K.poly("lo", PAVE, ring, PLAT)
    with K.tinted(PLINTH):
        ak.prism(K, ring, GROUND, PLAT, CONC)
    ss = [sv(p)[0] for p in ring]
    s0, s1 = min(ss) + 0.3, max(ss) - 0.3
    with K.tinted(YELLOW):
        for side in (1, -1):                                 # tactile edge strips
            a, b = clampv(P(s0, 20 * side)), clampv(P(s1, 20 * side))
            k = -0.6 * side
            a2, b2 = (a[0] + N[0] * k, a[1] + N[1] * k), (b[0] + N[0] * k, b[1] + N[1] * k)
            K.poly("md", WHITE, mk.ring([a, b, b2, a2]), PLAT + 0.015)
    rail(K, [clampv(p) for p in xy(1449726007)], PLAT)       # across the north end
    return s1


def south_door(K, w):
    """South end of the brick wing [OSM entrance node at s 32.5, v 0.2, under the eave; door inferred]:
    one glazed pair under a transom."""
    c = w.L / 2
    a, b, top = c - 1.1, c + 1.1, PLAT + 2.6
    brick(K, w, 0, a, PLAT, ZB)
    brick(K, w, b, w.L, PLAT, ZB)
    brick(K, w, a, b, top, ZB)
    ak.entrance(K, w, a, b, z=PLAT, doors=2, leaf=0.95, head=PLAT + 2.2, top=top, recess=0.2, glass=GLASS,
                frame=WHITE, wall=(WHITE, SLATE), stone=CONC)


def brick_side(K, w, v):
    """Long side of the brick storey, bay by bay (BAYS)."""
    sill, head = PLAT + 0.45, ZB - 0.1

    def window(a, b, z=sill, cols=3):
        with K.tinted(SILL):
            w.quad(K, "lo", WHITE, a, b, PLAT, z)
        glaze(K, w, a, b, z, head, cols, [PLAT + 2.05])
        w.quad(K, "lo", WHITE, a, b, head, ZB)

    for s0, s1, kind in BAYS:
        u = lambda s: loc(w, s, v)
        a, b = sorted((u(s0), u(s1)))
        if kind == "glass":
            window(a, b)
        elif kind == "door":                                 # glazed pair [seen IMG_8871, Jun 2026: leaf with a kick panel; pair inferred]
            d0, d1 = sorted((u(s0 + 0.1), u(s0 + 2.1)))
            for x0, x1 in ((a, d0), (d1, b)):
                if x1 - x0 > 0.3:
                    window(x0, x1, cols=1)
                else:
                    w.quad(K, "lo", WHITE, x0, x1, PLAT, ZB)
            w.quad(K, "lo", WHITE, d0, d1, head, ZB)
            ak.entrance(K, w, d0, d1, z=PLAT, doors=2, leaf=0.88, head=PLAT + 2.1, top=head, recess=0.15, glass=GLASS,
                        frame=WHITE, wall=(WHITE, SLATE), stone=CONC)
        elif kind == "step":                                 # brick sill in two steps [seen 2005, 2017, Jun 2023]
            m0, m1 = u(s0 + 0.1), u(s0 + 1.4)
            x0, x1 = sorted((m0, m1))
            brick(K, w, x0, x1, PLAT, 1.65)
            glaze(K, w, x0, x1, 1.65, head, 2, [PLAT + 2.05])
            x0, x1 = sorted((m1, u(s1)))
            brick(K, w, x0, x1, PLAT, 0.95)
            glaze(K, w, x0, x1, 0.95, head, 2, [PLAT + 2.05])
            brick(K, w, *sorted((u(s0), m0)), PLAT, head)
            w.quad(K, "lo", WHITE, a, b, head, ZB)
        elif kind == "service":                              # grey steel door at the bay's south end [seen IMG_8872, Jun 2026]
            d0, d1 = sorted((u(s1 - 1.15), u(s1 - 0.1)))
            for x0, x1 in ((a, d0), (d1, b)):
                brick(K, w, x0, x1, PLAT, ZB)
            brick(K, w, d0, d1, PLAT + 2.25, ZB)
            ak.entrance(K, w, d0, d1, z=PLAT, doors=1, leaf=0.85, head=PLAT + 2.1, top=PLAT + 2.25, recess=0.1, glass=GLASS,
                        frame=(WHITE, STEEL), wall=(WHITE, SLATE), stone=CONC)
        else:
            brick(K, w, a, b, PLAT, ZB)
        if kind == "poster":                                 # display case, face left blank [seen Jun 2026]
            c = (a + b) / 2
            with K.tinted(SILVER):
                w.box(K, "md", WHITE, c - 0.65, c + 0.65, PLAT + 0.55, PLAT + 2.35, 0, 0.07)
            with K.tinted(SILL):
                w.quad(K, "hi", WHITE, c - 0.57, c + 0.57, PLAT + 0.63, PLAT + 2.27, 0.08)
    posts(K, w, [min(max(loc(w, s, v), 0.09), w.L - 0.09) for s in (S0, *(b[1] for b in BAYS))], PLAT, ZB)


def upper_wall(K, w, runs, holes=()):
    """Upper storey wall: white band, blue siding, small white panes between slate posts, over the u intervals `runs`."""
    zs = [ZG + (ZT - ZG) * i / 4 for i in (1, 2, 3)]
    for a, b in runs:
        w.quad(K, "lo", WHITE, a, b, ZB, ZS)
        with K.tinted(SIDING):
            w.quad(K, "lo", BLUE_M, a, b, ZS, ZG)
        n = max(1, round((b - a) / 2.95))
        for i in range(n):
            x0, x1 = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
            glaze(K, w, x0, x1, ZG, ZT, max(1, round((x1 - x0) / 0.72)), zs, 0.045)
        posts(K, w, [min(max(a + (b - a) * i / n, a + 0.09), b - 0.09) for i in range(n + 1)], ZG, ZT)
    for a, b in holes:
        w.quad(K, "lo", WHITE, a, b, ZB, ZS)
        with K.tinted(SIDING):
            w.quad(K, "lo", BLUE_M, a, b, ZS, DECK)
        ak.entrance(K, w, a, b, z=DECK, doors=2, leaf=0.9, head=ZT - 0.3, top=ZT, recess=0.25, glass=GLASS,
                    frame=WHITE, wall=(WHITE, SLATE), stone=CONC)


def bay(K, side):
    """Bay under the west and east cross gables: arched window with fan bars, two narrow windows, ribbed base with a
    white cap [seen commons 2005; the gables themselves on both sides, aerial Sep 2026; east bay inferred]."""
    v0, v1 = (VC - HW - 0.5, VC - HW) if side == "w" else (VC + HW, VC + HW + 0.5)
    ring, ws = rect(0.3, 6.6, v0, v1)
    z0, zc = 4.3, 4.7
    K.poly("lo", WHITE, ring, z0, up=False)
    zs = [ZG + (ZT - ZG) * i / 4 for i in (1, 2, 3)]
    for k in (side, "n", "s"):
        w = ws[k]
        w.quad(K, "lo", WHITE, 0, w.L, z0, zc)
        with K.tinted(SIDING):
            w.quad(K, "lo", BLUE_M, 0, w.L, zc, ZG)
        if k != side:
            w.quad(K, "lo", GLASS, 0, w.L, ZG, ZT)
    w = ws[side]
    c, r, zr = w.L / 2, 1.25, 7.7                             # arch centre, radius, spring line
    glaze(K, w, 0.1, c - r - 0.22, ZG, ZT, 2, zs, 0.045)
    glaze(K, w, c + r + 0.22, w.L - 0.1, ZG, ZT, 2, zs, 0.045)
    glaze(K, w, c - r - 0.22, c + r + 0.22, ZG, ZT, 1, [], 0.045)
    for i in (1, 2, 3):
        w.quad(K, "md", WHITE, c - r + r * i / 2 - 0.022, c - r + r * i / 2 + 0.022, ZG, zr, 0.03)
    for z in (*zs[:3], zr):
        w.quad(K, "md", WHITE, c - r, c + r, z - 0.022, z + 0.022, 0.06)
    out = (*w.n, 0)
    q = lambda a, rr, o: w.p(c + rr * math.cos(a), o, zr + rr * math.sin(a))
    arc = [math.pi * i / 12 for i in range(13)]
    K.face("lo", GLASS, [q(a, r, 0.05) for a in arc], out)
    with K.tinted(SLATE):
        for a, b in zip(arc, arc[1:]):
            K.face("md", WHITE, [q(a, r, 0.1), q(b, r, 0.1), q(b, r + 0.22, 0.1), q(a, r + 0.22, 0.1)], out)
            K.face("hi", WHITE, [q(a, r, 0.05), q(b, r, 0.05), q(b, r, 0.1), q(a, r, 0.1)], (0, 0, -1))
        for x in (c - r - 0.11, c + r + 0.11):
            w.box(K, "md", WHITE, x - 0.11, x + 0.11, ZG, zr, 0, 0.1)
    posts(K, w, [0.09, w.L - 0.09], ZG, ZT)
    for i in range(1, 6):                                     # fan bars and the inner arc
        a, e = math.pi * i / 6, 0.022
        x = lambda rr, m: w.p(c + rr * math.cos(a) - m * e * math.sin(a), 0.07, zr + rr * math.sin(a) + m * e * math.cos(a))
        K.face("md", WHITE, [x(0.5, -1), x(r, -1), x(r, 1), x(0.5, 1)], out)
    for a, b in zip(arc[::2], arc[2::2]):
        K.face("md", WHITE, [q(a, 0.48, 0.075), q(b, 0.48, 0.075), q(b, 0.53, 0.075), q(a, 0.53, 0.075)], out)


def headhouse(K):
    """University station building (way/197609299): brick storey, upper storey = bridge-level concourse in a wide north
    and a narrow south part, single-storey wing under its own roof."""
    for side, w in rect(S0, S3, VC - HB, VC + HB)[1].items():
        if side in "we":
            brick_side(K, w, VC + (HB if side == "e" else -HB))
        elif side == "s":
            south_door(K, w)
        else:
            brick(K, w, 0, w.L, PLAT, ZB)
    ring, ws = rect(S0, S1, VC - HW, VC + HW)
    K.poly("lo", WHITE, ring, ZB, up=False)                    # soffit of the overhang
    for side, w in ws.items():
        if side == "n":                                       # bridge entrances [OSM nodes layer 1 at v -2.1 and 2.8 on this face; look inferred]
            holes = sorted((loc(w, S0, v) - 1.0, loc(w, S0, v) + 1.0) for v in (-2.1, 2.8))
            edges = [0.0] + [x for h in holes for x in h] + [w.L]
            upper_wall(K, w, list(zip(edges[::2], edges[1::2])), holes)
        elif side == "s":                                     # beside the narrow part
            upper_wall(K, w, [(0, HW - HN), (HW + HN, w.L)])
        else:
            v = VC + (HW if side == "e" else -HW)
            upper_wall(K, w, [sorted((loc(w, a, v), loc(w, b, v))) for a, b in ((S0, 0.3), (6.6, S1))])
            a, b = sorted((loc(w, 0.3, v), loc(w, 6.6, v)))
            w.quad(K, "lo", WHITE, a, b, ZB, ZS)
            with K.tinted(SIDING):
                w.quad(K, "lo", BLUE_M, a, b, ZS, 4.32)
            bay(K, side)
    for side, w in rect(S1, S2, VC - HN, VC + HN)[1].items():
        if side != "n":
            upper_wall(K, w, [(0, w.L)])
    # low shed roof between the narrow part and the wing roof, white edges [seen commons 2005 and 2017]
    p = lambda s, v, z: (*P(s, VC + v), z)
    with K.tinted(ROOF):
        K.face("lo", BLUE_M, [p(S2, -HN, 5.6), p(S2, HN, 5.6), p(19.9, HN, 4.75), p(19.9, -HN, 4.75)], (0, 0, 1))
    K.face("lo", WHITE, [p(19.9, -HN, 4.75), p(19.9, HN, 4.75), p(19.9, HN, 4.2), p(19.9, -HN, 4.2)], (*D, 0))
    for m in (-1, 1):
        with K.tinted(SIDING):
            K.face("lo", BLUE_M, [p(S2, m * HN, 4.2), p(S2, m * HN, 5.6), p(19.9, m * HN, 4.75), p(19.9, m * HN, 4.2)], (*(m * N), 0))
        ak.rod(K, "md", WHITE, p(S2 + 0.12, m * HN, 5.6), p(19.95, m * HN, 4.75), 0.08)
    # roofs [plan: aerial Sep 2026 and OSM outline; heights: lidar 2020]: main hip with cross gables on three sides,
    # narrow hip at the same eave south of it, wing hip with a small gable at its end
    v0, v1 = -6.1, 6.6
    za = 10.05
    hip(K, -7.6, 14.6, v0, v1, ZE, SLOPE, gables=(("w", 3.45, 3.5, za, VC - HW - 0.5 - v0, WHITE),
                                                  ("e", 3.45, 3.5, za, v1 - VC - HW - 0.5, WHITE),
                                                  ("n", 0.25, 3.4, za, S0 + 7.6, WHITE)))
    hip(K, 14.6, 20.5, 0.15 - 3.75, 0.15 + 3.75, ZE, SLOPE, back=14.6 - 3.75)
    hip(K, S1, 32.8, VC - HW, VC + HW, ZS, 0.42, back=S1, gables=(("s", VC, 1.45, ZS + 0.72, 0.3, WHITE),))
    for x, v, z in ((3.45, v0 + 0.1, za), (3.45, v1 - 0.1, za), (31.1, VC, ZS + 0.72)):
        flagpole(K, x, v, z)
    for v in (-1.3, -0.7):                                    # two vents on the north gable [aerial Sep 2026]
        with K.tinted(STEEL):
            ak.rod(K, "hi", WHITE, (*P(-5.2, v), 9.0), (*P(-5.2, v), 10.3), 0.1)


def shelter(K):
    """Glass waiting shelter 10.6 x 2.8 m: silver posts, clear walls, curved glass roof on ribs
    [seen IMG_8874, IMG_8876 Jun 2026; plan from the aerial Sep 2026; it replaced the blue hip roof of 2017]."""
    s0, s1, v0, v1 = 35.6, 46.2, -1.0, 1.8
    vm, h, z0, z1 = (v0 + v1) / 2, (v1 - v0) / 2, PLAT, PLAT + 2.45
    with K.tinted(SILVER):
        for side, w in rect(s0, s1, v0, v1)[1].items():
            w.quad(K, "lo_only", GLASS, 0, w.L, z0 + 0.1, z1)  # clear glass: md and hi draw the frames and see through
            with K.tinted(BAND):
                w.box(K, "hi", WHITE, 0.08, w.L - 0.08, z0 + 1.05, z0 + 1.13, -0.01, 0.01, back=True)
            for a, b in ((z0, z0 + 0.14), (z1 - 0.12, z1)):
                w.box(K, "md", WHITE, 0, w.L, a, b, -0.03, 0.05, back=True)
            for i in range(5 if side in "we" else 0):         # corner and side posts
                u = w.L * i / 4
                w.box(K, "md", WHITE, u - 0.08, u + 0.08, z0, z1 + 0.05, -0.08, 0.1, back=True)
            if side == "s":                                   # door in the south end [seen IMG_6153, Jun 2023]
                for a, b, c, d in ((0.75, 0.87, z0 + 0.14, z0 + 2.15), (1.75, 1.87, z0 + 0.14, z0 + 2.15), (0.75, 1.87, z0 + 2.05, z0 + 2.15)):
                    w.quad(K, "hi", WHITE, a, b, c, d, 0.03)
        w = ak.Wall(P(s0 + 1.0, v1 - 0.45), P(s1 - 3.0, v1 - 0.45))
        w.box(K, "hi", WHITE, 0, w.L, z0 + 0.42, z0 + 0.48, -0.2, 0.2, back=True)     # bench inside, on hoops
        for i in range(6):
            u = 0.1 + (w.L - 0.2) * i / 5
            w.box(K, "hi", WHITE, u - 0.03, u + 0.03, z0, z0 + 0.8, -0.03, 0.03, back=True)
        ov, rise, n = 0.2, 0.45, 6
        pt = lambda i, d=0.0: (vm - (h + ov) * math.cos(math.pi * i / n * 0.7 + math.pi * 0.15) / math.cos(math.pi * 0.15),
                               z1 + 0.05 + d + rise * (math.sin(math.pi * i / n * 0.7 + math.pi * 0.15) - math.sin(math.pi * 0.15)) / (1 - math.sin(math.pi * 0.15)))
        p = lambda s, q: (*P(s, q[0]), q[1])
        sa, sb = s0 - 0.25, s1 + 0.25
        for i in range(n):
            a, b = pt(i), pt(i + 1)
            for f in (1, -1):                                 # clear panes: they show the pale platform, not the sky
                K.face("lo", WHITE, [p(sa, a), p(sb, a), p(sb, b), p(sa, b)], (0, 0, f))
            a, b = pt(i, 0.03), pt(i + 1, 0.03)
            for j in range(11):                               # curved ribs
                s = sa + 0.05 + (sb - sa - 0.1) * j / 10
                K.face("md", WHITE, [p(s - 0.05, a), p(s + 0.05, a), p(s + 0.05, b), p(s - 0.05, b)], (0, 0, 1))
        for i in (0, 2, 4, 6):                                # purlins and eave beams
            q = pt(i, 0.04)
            ak.rod(K, "md", WHITE, p(sa, q), p(sb, q), 0.05)
        for s, f in ((s0, -D), (s1, D)):                      # curved end plates
            K.face("lo", WHITE, [p(s, pt(i, -0.01)) for i in range(n + 1)], (*f, 0))
    return s0, s1, vm


def bridge(K):
    """Pedestrian bridge over both Crowchild carriageways and the tracks (man_made=bridge way/1329935728): deck between
    solid concrete parapets, glass screen above the platform, west landing on a portal frame with stairs over a
    half-height loop, spiral ramp, east stair and ramp."""
    pick = lambda *pts: [min(xy(BRIDGE), key=lambda q: math.dist(q, p)) for p in pts]   # snap to OSM nodes
    hh = pick((-8.3, 3.0), (-8.8, 4.0), (-6.9, 5.0), (-5.2, 5.9), (-0.8, 8.0), (0.7, 8.8), (2.5, 9.7), (3.0, 10.5))
    se, el0, el1, el2, el3, nm, nw0, nw1, wl0 = pick((24.8, 21.3), (27.3, 22.6), (25.4, 26.0), (23.4, 25.0), (23.4, 25.0),
                                                     (1.4, 14.1), (-11.8, 7.4), (-30.9, -2.1), (-36.1, -4.6))
    ln = pick((-39.2, 1.7), (-40.3, 2.3)) + [(-41.4, 2.0), (-40.35, -0.2)] + pick((-41.6, -1.9), (-39.4, -6.3))   # landing north of the bridge line
    pw, pe, sp4, sp5, sp6, sw = pick((-44.4, -8.7), (-41.8, -13.7), (-38.7, -12.0), (-33.8, -9.7), (-32.6, -9.3), (-28.0, -7.0))
    deck(K, mk.ring([sw, *hh, se, el0, el1, el3, nm, nw0, nw1, wl0, *ln, pw, pe, sp4, sp5, sp6]), DECK - GIRDER, DECK)

    # parapets: solid concrete with a thin rail on top [seen IMG_8870 Jun 2026, IMG_6147 Jun 2023, aerial Sep 2026]
    def parapet(a, b):
        w = ak.Wall(a, b)
        with K.tinted(PLINTH):
            w.box(K, "lo", CONC, 0, w.L, DECK, DECK + 0.75, -0.3, 0, back=True)
        m = np.multiply(w.n, -0.15)
        rail3(K, [(*np.add(a, m), DECK + 0.75), (*np.add(b, m), DECK + 0.75)], h=0.35, post=3.0, pitch=0)

    ge = tuple(np.add(nm, np.subtract(el3, nm) * 0.15))
    for a, b in ((el3, ge), (nw0, nw1), (nw1, wl0), (sp6, sw), (sw, hh[0]), (hh[-1], se), (se, el0)):
        parapet(a, b)
    w1, w2 = ak.Wall(ge, nm), ak.Wall(nm, nw0)
    for w in (w1, w2):                                         # glass screen above the platform and tracks [seen IMG_8870]
        with K.tinted(SCREEN):                                 # paint, not glass: it is clear and pale, the library glass reads dark
            for f, o in ((w.n, 0.06), (np.negative(w.n), 0.05)):
                K.face("lo", WHITE, [w.p(0, o, DECK - 0.1), w.p(w.L, o, DECK - 0.1), w.p(w.L, o, DECK + 1.8), w.p(0, o, DECK + 1.8)], (*f, 0))
    for i in range(11):                                        # steel posts, one letter between two
        u = 0.08 + (w1.L + w2.L - 0.16) * i / 10
        w, u = (w1, u) if u < w1.L else (w2, u - w1.L)
        with K.tinted(STEEL):
            w.box(K, "md", WHITE, u - 0.06, u + 0.06, DECK - 0.1, DECK + 1.6, 0.065, 0.1)
            w.box(K, "md", WHITE, u - 0.06, u + 0.06, DECK, DECK + 1.6, -0.02, 0.045, back=True)
    letters(K, w1, w2)
    for pts in ([el0, el1], [wl0, *ln[:2], ln[2]], [ln[3], ln[4], ln[5], pw, pe], [sp4, sp5, sp6]):
        rail(K, pts, DECK)

    axis = math.degrees(math.atan2(el3[1] - nw1[1], el3[0] - nw1[0]))
    # piers: median between SB Crowchild and the west track, between the east track and NB Crowchild, landings
    # [positions inferred, kept off the roads and the envelope]
    for c in ((-12.9, 4.8), (5.5, 13.8)):
        column(K, c, 0.9, 3.0, GROUND, DECK - GIRDER, axis, "lo")
    for c, z in (((-34.6, -7.2), GROUND), ((25.6, 23.8), 0.0)):
        column(K, c, 0.8, 0.8, z, DECK - GIRDER, axis, "lo")
    # west portal: two pairs of square piers, deep beam over the opening, steps down to the campus path [seen sv_w_mid_ne, Jun 2026]
    d, along = _unit(np.subtract(pe, pw)), _unit(np.subtract(el3, nw1))
    f0, f1 = np.add(pw, d * 0.5 + along * 0.5), np.add(pe, -d * 0.5 + along * 0.5)
    for c in (f0, f1, f0 + along * 5.0, f1 + along * 5.0):
        column(K, c, 0.95, 0.95, FOUND - 0.5, DECK - GIRDER, axis, "lo")
    with K.tinted(PLINTH):
        beam = mk.ring(mk.rect(*((f0 + f1) / 2), 0.7, math.dist(f0, f1) - 0.95, axis))
        ak.prism(K, beam, DECK - 1.75, DECK - GIRDER, CONC, tag="lo")
        K.poly("lo", CONC, beam, DECK - 1.75, up=False)
    w = ak.Wall(tuple(f0 + d * 0.5 - along * 0.1), tuple(f1 - d * 0.5 - along * 0.1))
    zg = land(*w.p(w.L / 2, 1.5, 0)[:2])
    n = max(1, round((GROUND - zg) / 0.12))
    foot = n * 0.33 + 0.13
    with K.tinted(PLINTH):
        w.box(K, "md", CONC, 0, w.L, GROUND - 0.3, GROUND + 0.02, -5.5, 0)
        ak.stairs(K, w, 0, w.L, zg - 0.4, GROUND, n, CONC, 0.33)
    for u in (0.1, w.L * 0.5, w.L - 0.1):
        with K.tinted(RAIL):
            a, b, c = w.p(u, 0.1, GROUND + 0.9), w.p(u, foot, zg + 0.9), w.p(u, foot, zg)
            ak.rod(K, "hi", WHITE, a, b, 0.025)
            ak.rod(K, "hi", WHITE, b, c, 0.025)
            ak.rod(K, "hi", WHITE, w.p(u, 0.1, GROUND), a, 0.025)

    # west stairs: up from under the landing to a half-height loop, back up to the deck [osm steps; seen sv_w_mid_ne, aerial]
    zm = 2.6                                                  # loop level [lidar 2.4-2.8]
    def mid(a, b):                                       # centre line of two parallel step ways: (first, last)
        return tuple(np.mean([xy(a)[0], xy(b)[0]], axis=0)), tuple(np.mean([xy(a)[-1], xy(b)[-1]], axis=0))
    up0, up1 = mid(197609430, 197609433)
    lo0, lo1 = mid(47470804, 197609434)
    flight(K, (*lo0, land(*lo0)), (*lo1, zm), 2.1)
    flight(K, (*up0, zm), (*up1, DECK), 2.4)
    loop = [(-47.6, -1.0), (-48.6, -1.6), (-49.1, -2.9), (-48.8, -4.7), (-47.6, -6.5), (-46.2, -7.7), (-44.8, -8.4)]
    deck(K, mk.ring(loop + [(-45.7, -6.1), (-46.7, -4.0)]), zm - 0.3, zm)
    rail(K, loop, zm)
    rail(K, [(-45.8, -5.9), (-46.6, -4.2)], zm)
    for c in ((-47.9, -3.2), (-46.7, -6.3)):
        column(K, c, 0.75, 0.75, FOUND - 0.4, zm - 0.3, axis)
    for c, z in (((-46.3, -1.0), zm + 1.4), ((-44.6, -4.9), zm + 1.4), ((-42.3, 2.2), DECK + 1.0), ((-41.2, -2.9), DECK + 1.0)):
        column(K, c, 0.8, 0.8, FOUND, z, axis, top=True)      # concrete newels at the stair well's corners

    # spiral ramp (cycleway way/1329935727): 2 turns, clockwise down from the landing to the ground (lo)
    sp = np.array(xy(1329935727))
    C = sp.mean(axis=0)
    r_mid = float(np.mean(np.linalg.norm(sp - C, axis=1)))
    r_in, r_out = r_mid - 1.35, r_mid + 1.35
    a_top = math.atan2(*(sp[0] - C)[::-1])
    nseg, turns = 48, 2
    z_end = land(*sp[0])                                      # two whole turns: it ends under its start
    secs = []
    for i in range(nseg + 1):
        a = a_top - 2 * math.pi * turns * i / nseg
        z = DECK - (DECK - z_end) * i / nseg
        cs, sn = math.cos(a), math.sin(a)
        secs.append(((C[0] + r_out * cs, C[1] + r_out * sn, z), (C[0] + r_in * cs, C[1] + r_in * sn, z)))  # clockwise: outer edge on the left
    walkway(K, secs[:39], 0.35, "lo")
    walkway(K, secs[38:], 3.0, "lo")                          # the last stretch stands on the ground
    # the spiral's top section ends on the landing's south edge (OSM), so no connector is needed
    for g in (118, 28, -62, -152):                            # four pairs of piers inside the ring, standing above the upper turn [aerial, sv_w_mid]
        for e in (-13, 13):
            a = math.radians(g + e)
            z = DECK - (DECK - z_end) * (((a_top - a) / (2 * math.pi)) % 1) / turns
            r = r_in - 0.32
            column(K, (C[0] + r * math.cos(a), C[1] + r * math.sin(a)), 0.6, 0.6, FOUND, z + 1.0, g + e, top=True)

    # east stair north to Castle Road (steps way/206185226) and ramp south (way/19151034), higher than the rails [lidar]
    st = xy(206185226)                                        # bottom (north) -> top (landing)
    flight(K, (*st[0], land(*st[0])), (*st[1], DECK), 2.4)
    rp = xy(19151034)                                         # top (landing) -> bottom (south)
    zr = land(*rp[1])
    walkway(K, straight((*rp[0], DECK), (*rp[1], zr), 2.6), 0.5, "lo")
    for f in (0.25, 0.55):
        c = np.add(rp[0], np.subtract(rp[1], rp[0]) * f)
        column(K, c, 0.6, 1.6, 0.0, DECK - (DECK - zr) * f - 0.5, math.degrees(math.atan2(*(np.subtract(rp[1], rp[0]))[::-1])))


GLYPHS = {   # strokes on a 0..1 x 0..1 cell
    "U": [((0, 1), (0, 0.2)), ((0, 0.2), (0.3, 0)), ((0.3, 0), (0.7, 0)), ((0.7, 0), (1, 0.2)), ((1, 0.2), (1, 1))],
    "N": [((0, 0), (0, 1)), ((0, 1), (1, 0)), ((1, 0), (1, 1))], "I": [((0.5, 0), (0.5, 1))],
    "V": [((0, 1), (0.5, 0)), ((0.5, 0), (1, 1))], "E": [((0, 0), (0, 1)), ((0, 1), (0.9, 1)), ((0, 0.5), (0.8, 0.5)), ((0, 0), (0.9, 0))],
    "R": [((0, 0), (0, 1)), ((0, 1), (0.9, 0.9)), ((0.9, 0.9), (0.9, 0.55)), ((0.9, 0.55), (0, 0.5)), ((0.4, 0.5), (1, 0))],
    "S": [((1, 0.85), (0.6, 1)), ((0.6, 1), (0.05, 0.8)), ((0.05, 0.8), (0.95, 0.3)), ((0.95, 0.3), (0.5, 0)), ((0.5, 0), (0, 0.15))],
    "T": [((0.5, 0), (0.5, 1)), ((0, 1), (1, 1))], "Y": [((0, 1), (0.5, 0.5)), ((1, 1), (0.5, 0.5)), ((0.5, 0.5), (0.5, 0))]}


def letters(K, w1, w2):
    """Station name etched on the glass screen, read from the north [seen IMG_8870, Jun 2026: "UNI..."; the rest inferred]."""
    word = "UNIVERSITY"
    total = w1.L + w2.L
    hw, z0, h, cw = 0.07, DECK + 0.35, 1.1, 0.8
    with K.tinted(ETCH):
        for i, ch in enumerate(word):
            u = total * (i + 0.5) / len(word) - cw / 2
            w, u = (w1, u) if u + cw < w1.L else (w2, max(u - w1.L, 0.05))
            for (x0, y0), (x1, y1) in GLYPHS[ch]:
                a, b = np.array([u + x0 * cw, z0 + y0 * h]), np.array([u + x1 * cw, z0 + y1 * h])
                e = (b - a) / np.linalg.norm(b - a)
                n = np.array([-e[1], e[0]]) * hw
                a, b = a + e * 0.05, b - e * 0.05              # stencil gaps: no overlapping strokes
                K.face("hi", WHITE, [w.p(float(q[0]), 0.075, float(q[1])) for q in (a - n, b - n, b + n, a + n)], (*w.n, 0))


def railings(K):
    """Metal railings between the tracks north of the platform (barrier=fence ways), on the ground there."""
    for w in RAILINGS[:-1]:
        rail3(K, [(*p, land(*p, BARE)) for p in map(clampv, xy(w))], pitch=0)


def build():
    K = ak.Kit()
    s_end = platform(K)
    headhouse(K)
    s0, s1, vm = shelter(K)
    for s in (s1 + 4.0, s1 + 10.0, s1 + 16.0, s_end - 6.0):          # benches on the open platform [seen Jun 2023, positions inferred]
        bench(K, s, vm)
    bridge(K)
    railings(K)
    check_envelope(K)
    for part, faces in K.parts.items():
        K.parts[part] = [[(x, y, z + LIFT) for x, y, z in f] for f in faces]
    return K


def check_envelope(K):
    """No vertex below 4.5 m above rail may sit within 1.5 m of a track centre line (OSM polylines)."""
    pts = np.array([p for fs in K.parts.values() for f in fs for p in f])
    pts = pts[pts[:, 2] < ENV_TOP - 1e-3, :2]
    near = np.zeros(len(pts), bool)
    for t in (np.array(xy(w)) for w in (TRK_W, TRK_E)):
        for a, b in zip(t[:-1], t[1:]):
            ab = b - a
            k = np.clip((pts - a) @ ab / (ab @ ab), 0, 1)
            near |= np.linalg.norm(pts - a - k[:, None] * ab, axis=1) < ENV_HALF - 1e-3
    assert not near.any(), f"geometry inside the train envelope: {np.round(pts[near][:8], 2).tolist()}"


# ---------------------------------------------------------------- cameras ----
CAMERAS = {
    "overview": (((-78.0, -62.0, 46.0), (-7.0, -3.0, 1.0), 38.0), (1200, 800)),
    "walk_sw": (((-60.0, -45.0, 1.2), (0.0, -5.0, 4.0), 24.0), (960, 540)),
    "map_ne": (((150.0, 120.0, 110.0), (0.0, -10.0, 0.0), 35.0), (960, 640)),
}
CAMERAS |= {
    "ent_N": (((*P(-7.2 - 3.7, 0.4), DECK + 1.7), (*P(-7.2, 0.4), DECK + 1.6), 14.0), (1024, 640)),
    "ent_Wd": (((*P(8.0, VC - 12.0), PLAT + 1.7), (*P(8.0, VC - 3.0), PLAT + 1.4), 26.0), (1024, 640)),
    "ent_S": (((*P(34.9, VC - 1.2), PLAT + 1.7), (*P(S3, VC), PLAT + 1.5), 20.0), (1024, 640)),
}


def _pose(s, v, z, heading, pitch, f, size):
    """Camera fitted to a photo in the (s, v) frame: heading from +v towards +s and pitch in radians, focal length in px."""
    d = math.cos(pitch) * (math.sin(heading) * D + math.cos(heading) * N)
    x, y = P(s, v)
    return ((x, y, z), (x + 30 * d[0], y + 30 * d[1], z + 30 * math.sin(pitch)), f / size[0] * 36), size


VIEWS = {   # cameras matched to photos: renders/view_only/, only with MK_CAMS
    # fitted to roof corners and post feet: ref2 rms ~4 px, ref1 ~9 px (held at the bridge parapet)
    "ref1_bridge_s": _pose(-5.6, -26.75, 6.9, 1.178, 0.132, 858.2, (1280, 853)),       # refs/commons_2017_bridge_south.jpg
    "ref2_west": _pose(-4.17, -26.69, 5.99, 0.65, 0.03, 606.0 * 2, (1440, 806)),           # refs/commons_University_Ctrain_Station.jpg
    "img_6149": (((*P(62.0, 2.6), PLAT + 1.6), (*P(20.0, 0.6), 5.0), 45.0), (1024, 640)),  # by eye: refs/view_only/flickr_IMG_6149.jpg, Jun 2023
    "img_8876": (((*P(41.5, -5.2), PLAT + 1.9), (*P(40.5, 2.0), PLAT + 1.6), 20.0), (1024, 768)),   # by eye: flickr_IMG_8876.jpg, Jun 2026
    "img_8870": (((*P(-25.0, -5.5), PLAT + 1.9), (*P(-9.0, 15.0), 3.4), 26.0), (1024, 768)),        # by eye: flickr_IMG_8870.jpg, Jun 2026
    # Street View UC Geospatial Jun 2026, https://www.google.com/maps/@51.0799289,-114.1237568,1123a,80y,90h,90t
    "sv_w_mid": ak.sv_cam((-114.1237568 - LON0) * KX, (51.0799289 - LAT0) * KY, GROUND + 0.6, 85, 0, 80, (1280, 577)),
    "sv_w_mid_ne": ak.sv_cam((-114.1237568 - LON0) * KX, (51.0799289 - LAT0) * KY, GROUND + 0.6, 50, 0, 62, (1280, 577)),
    "close": (((*P(-1.0, -17.0), 14.0), (*P(7.0, -3.0), 6.5), 30.0), (1024, 700)),       # gable, bay and eaves from above
    "aerial": (((0.0, 0.0, 700.0), (0.0, 0.01, 0.0), 240.0), (1000, 1000)),     # straight down, north up, 105 m wide: City aerial, 16-18 Sep 2026
}


# ----------------------------------------------------------------- pipeline ----
def main(render=True):
    # modelkit's AO and render grounds sit at z = 0: stand each tier's street there while its AO bakes. The cameras are
    # in the layout frame: drop the tiers and the render ground to it (local wrappers, restored after).
    bake, setup = mk.bake_ao, mk.render_setup

    def bake_at_street(ob, *a, **kw):
        ob.location.z = -(GROUND + LIFT)
        try:
            return bake(ob, *a, **kw)
        finally:
            ob.location.z = 0.0

    def setup_at_street(*a, **kw):
        objs = setup(*a, **kw)
        objs[0].location.z = GROUND + 0.02
        for c in mk.bpy.data.collections:
            for ob in c.objects:
                ob.location.z = -LIFT
        return objs

    mk.bake_ao, mk.render_setup = bake_at_street, setup_at_street
    try:
        return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                      name="University station",
                      osm_ways={"platform": "way/206185225", "station_building": "way/197609299",
                                "bridge": "way/1329935728", "shelter": "way/197609298",
                                "spiral_ramp": "way/1329935727", "east_ramp": "way/19151034",
                                "east_steps": "way/206185226",
                                "west_steps": ["way/197609430", "way/197609433", "way/47470804", "way/197609434"],
                                "railings": [f"way/{w}" for w in RAILINGS],
                                "tracks": ["way/1225411175", "way/1225411154"]},
                      levels={"street_and_rail_z": round(GROUND + LIFT, 2), "platform_z": round(PLAT + LIFT, 2),
                              "deck_z": round(DECK + LIFT, 2), "foundation_z": round(FOUND + LIFT, 2)})
    finally:
        mk.bake_ao, mk.render_setup = bake, setup


if __name__ == "__main__":
    main()
