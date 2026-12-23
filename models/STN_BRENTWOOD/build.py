"""STN_BRENTWOOD (Brentwood CTrain station) exterior on archkit: library PBR materials, three LOD
tiers (models/_tools/REMODEL.md). No floor plans: footprints are OpenStreetMap, saved raw in
refpack/osm_overpass.json; shapes, heights and colours are the station of 2026 (Street View Jul 2026,
City aerial Sep 2026, LiDAR 2020), see refpack/REFS.md. Parts, NW to SE along the platform:
second glass canopy, flat canopy with raised glass rooflights, hall A (glass basilica), block T
(glass over a sloping granite wall, louvred monitor), gable block B (stepped glass gable with a ring,
bridge doors on both faces), wing C (porches, round concrete shaft), all on a granite base under a
white plaza deck with a round end; footbridges, stairs, ramp and the bus-loop lift tower.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/STN_BRENTWOOD/build.py")["main"]()
Outputs: STN_BRENTWOOD.blend, STN_BRENTWOOD.glb (hi), _md.glb, _lo.glb, meta.json, renders/overview.jpg.

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of the platform OSM way
(way/206186311). The station is level, top of rail at z = -0.5; the ground under it falls 1.7 m from NW to SE, and the
tracks the viewer drapes on it average z = -0.7. Stairs, ramps and the lift door end on the drawn ground (street()),
foundations go under it: rebuild if data/terrain.json changes.
Geometry is laid out in a station frame (u along the platform, to the SE; v across, to the NE).
"""

import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import bpy  # noqa: E402
from lettering import CAP, Pen, letters  # noqa: E402
import modelkit as mk  # noqa: E402
import numpy as np  # noqa: E402

from footing import drop_fn, foot  # noqa: E402  exposed foundation down to the drawn ground [lidar]

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 0                        # committable reference photos in refs/

# ------------------------------------------------------------------ OSM frame ----
OSM = json.load(open(os.path.join(HERE, "refpack", "osm_overpass.json")))
WAYS = {e["id"]: e for e in OSM["elements"] if e["type"] == "way"}
PLATFORM, TRACK_NE, TRACK_SW = 206186311, 1225411187, 1225411194
EARTH_R, RAD, LAT0 = 6371008.8, math.pi / 180, 51.078   # same projection as viewer/src/campus/model.ts

_ring = [(g["lat"], g["lon"]) for g in WAYS[PLATFORM]["geometry"]][:-1]   # closed way: drop the repeat
CLAT, CLON = sum(p[0] for p in _ring) / len(_ring), sum(p[1] for p in _ring) / len(_ring)


def xy(lat, lon):
    return ((lon - CLON) * RAD * EARTH_R * math.cos(LAT0 * RAD), (lat - CLAT) * RAD * EARTH_R)


_pts = np.array([xy(*p) for p in _ring])
_ax = np.linalg.svd(_pts - _pts.mean(0))[2][0]          # platform long axis
UX = tuple(_ax if _ax[0] > 0 else -_ax)                  # u: along the platform, to the SE
VX = (-UX[1], UX[0])                                     # v: across, to the NE


def P(u, v, z):
    return (u * UX[0] + v * VX[0], u * UX[1] + v * VX[1], z)


def vec(du, dv, dz=0.0):
    return (du * UX[0] + dv * VX[0], du * UX[1] + dv * VX[1], dz)


def to_uv(x, y):
    return (x * UX[0] + y * UX[1], x * VX[0] + y * VX[1])


def way_uv(wid):
    return [to_uv(*xy(g["lat"], g["lon"])) for g in WAYS[wid]["geometry"]]


def track_v(track, u):
    """v of a track centre line at u (linear along the polyline, extrapolated at the ends)."""
    pts = sorted(track)
    for (u0, v0), (u1, v1) in zip(pts, pts[1:]):
        if u <= u1 or (u1, v1) == pts[-1]:
            return v0 + (v1 - v0) * (u - u0) / (u1 - u0)


T_NE, T_SW = way_uv(TRACK_NE), way_uv(TRACK_SW)
O = {"osm_footprint": [tuple(p) for p in _pts], "centroid_latlon": [round(CLAT, 7), round(CLON, 7)],
     "osm": {"id": f"way/{PLATFORM}"}, "floors": {}}

_drop = drop_fn(O["centroid_latlon"])
DROP = lambda x, y: _drop(x, y) + 0.3       # to the bare land the viewer draws (viewer/src/map/ground/terrain.ts LAND)


def street(u, v):
    """Local z of the paths drawn at station-frame (u, v): 0.05 m under the terrain height (osmGround.ts MAP_KINDS.path)."""
    return -_drop(*P(u, v, 0)[:2]) - 0.05


def gz(u, v):
    """Local z of the drawn ground at station-frame (u, v), where it lies below the foundation level, else Z_FOUND."""
    return min(Z_FOUND, -DROP(*P(u, v, 0)[:2]) - 0.1)


_c = P(10.0, -10.0, 0)
CAMERAS = {"overview": (((_c[0] - 110, _c[1] - 120, 84.5), (_c[0], _c[1], 1.5), 35.0), (640, 480))}
VIEWS = {                       # view-only photos (MK_CAMS=name): renders/view_only/<name>.png
    "p5_bridge_nw": ((P(52.9, 22.0, 8.6), P(-47.0, 16.0, 18.6), 28.0), (768, 512)),
    "p2_sw_bridge": ((P(54.0, -30.0, 8.6), P(-27.9, 27.4, 2.3), 41.0), (768, 572)),
    "p1_entrance": ((P(55.0, 13.0, 8.3), P(55.0, 0.0, 10.6), 25.0), (768, 572)),
    "hall_sw": ((P(22.0, -38.0, 22.0), P(46.0, 0.0, 6.0), 35.0), (768, 512)),   # close check, no photo
    "porch_se": ((P(72.0, -12.0, 9.5), P(61.0, 0.0, 7.8), 32.0), (768, 512)),     # close check, no photo
    "roofs": ((P(45.0, -1.0, 120.0), P(45.0, 0.0, 0.0), 110.0), (1024, 730)),     # against the aerial, SE to the right
    "stairs_ne": ((P(80.0, 50.0, 12.0), P(56.0, 45.0, 3.0), 30.0), (768, 512)),
    "top": (((_c[0], _c[1] - 1, 1300.0), (_c[0], _c[1], 0.0), 300.0), (640, 640)),
}
# Street View, Jul 2026 (refs/view_only/SHOTS.md): pano lat, lon, eye z (LiDAR ground + 2.5 m), heading, pitch, vertical fov
SV = {"sv_NE_A": (51.0871586, -114.131563, 2.17, 217, 12, 60), "sv_NE_B": (51.0869228, -114.1311442, 1.97, 280, 8, 80),
      "sv_NE_gable": (51.0869228, -114.1311442, 1.97, 268, 14, 40), "sv_SE_plaza": (51.0865709, -114.131417, 1.39, 353, 12, 35),
      "sv_SW_hall": (51.0868681, -114.1319746, 1.68, 82, 8, 80), "sv_NE_canopy": (51.0873172, -114.1318483, 2.42, 194, 5, 50),
      "sv_SW_canopy": (51.0872319, -114.1326737, 2.04, 86, 5, 50), "sv_NE_lift": (51.0866456, -114.1315574, 1.45, 228, 12, 60),
      "sv_NE_stair": (51.0869228, -114.1311442, 1.97, 4, 8, 60)}
VIEWS |= {k: ak.sv_cam(*xy(la, lo), z, h, p, f, (768, 432)) for k, (la, lo, z, h, p, f) in SV.items()}

# Library materials (6), none with joints: the station stands at 41 deg, so a panel or paving grid would run diagonally over it.
CONC, STUC = "cf_concrete_grey", "cf_stucco"    # STUC tinted = granite cladding and white concrete
GLASS, DARK = "cf_glass_skylight", "cf_glass_dark"
METAL, LOUVRE = "cf_trim_white", "cf_rooftop_mech"
LO_MERGE = {CONC: STUC, DARK: GLASS, LOUVRE: METAL}

# -------------------------------------------------------------------- BUILD ----
# Every height and u position of the station below is measured in the Jul 2026 Street View (sv_*) with the cameras above and
# checked against LiDAR 2020 (z = elevation - 1107.63); roofs from the City aerial of Sep 2026. See refpack/REFS.md.
Z_RAIL = -0.5                   # top of rail
Z_FOUND = -1.0                  # foundations, piers and stair bases
Z_PLAT = Z_RAIL + 0.99          # S200 floor height above TOR (Siemens data sheet, _transit/SOURCES.md)
DECK = Z_RAIL + 6.4             # bridge walking level [sv_NE_B kerb top 5.96, lidar 6.0-6.3]
KERB = 0.2                      # white concrete kerb along the deck edges
EDGE = 1.45                     # platform edge to track centre line
ENV = 1.5                       # train dynamic envelope half-width
U_NW, U_SE = -78.54, 62.4       # platform NW end (OSM platform) .. station building SE end (OSM building)
U_A, U_T = 26.2, 35.2           # hall A | block T, along u
UC, HB, HC = 55.0, 4.2, 1.9     # gable block B: centre, half width, half width of its raised centre bay
U_B0, U_B1 = UC - HB, UC + HB   # T | B | wing C
V_S, V_N, VI = -4.5, 4.5, 2.5   # station building faces (OSM way/206186310), clerestory half width
BR_U0, BR_U1 = 52.8, 57.2       # footbridge deck edges, kerbs included [aerial 2026]
RISER = 0.172                   # stair riser [inferred from the 42-step count]
Z_GR0, Z_GR1 = 0.55, 1.36       # granite base course
Z_AISLE, Z_CLERE, Z_TOP, Z_RIDGE = 4.9, 6.0, 7.85, 9.4      # hall A: aisle eave, clerestory sill, eave, ridge
T_EAVE, T_SLOPE, T_MON, T_RIDGE = 8.3, 0.578, 10.65, 12.0   # block T: eave, roof slope, monitor eave, ridge
B_EAVE, B_STEP, B_TOP, B_APEX = 11.25, 12.3, 13.75, 15.0    # block B
C_EAVE, C_RIDGE = 8.25, 10.3
Z_MASON = 6.1                   # top of the granite below the glass of T
DIAG = ((35.6, Z_GR1), (44.6, Z_MASON))                     # sloping granite edge along the escalators

TEAL = (0.32, 0.57, 0.57)       # painted steel frames [sv_NE_lift #5a949d sunlit]
AQUA = (0.72, 0.88, 0.85)       # tint of the glass [sv_SW_hall, sv_NE_A]
ROOFGL = (0.48, 0.62, 0.62)     # glass roof panes, darker than the metal panels from above [aerial 2026]
CLEAR = (0.78, 0.95, 0.88)      # canopy rooflights [sv_NE_canopy]
RMET = (0.60, 0.75, 0.77)       # pale blue-green roof panels [aerial 2026 #a2b5b8]
YELLOW = (0.93, 0.78, 0.38)     # platform edge strips
BLUE = (0.55, 0.64, 0.86)       # blue lines on the platform [aerial 2026]
GRANITE = (0.62, 0.53, 0.49)    # red-brown granite [sv_NE_A #87684f, sv_NE_lift #997c68]
PALE = (0.80, 0.73, 0.71)       # paler granite bands and squares
WHITE = (0.94, 0.95, 0.98)      # bridge and plaza concrete
SOFFIT = (0.72, 0.70, 0.68)
CAST = (0.86, 0.86, 0.86)       # shaft and SE bay [sv_SE_plaza #c2baad]
NAVY = (0.28, 0.33, 0.46)       # railings of the SE landing [sv_SE_plaza]
DARK_NAVY = (0.09, 0.13, 0.27)  # Calgary Transit sign boards [sv_pN*]
GREY = (0.62, 0.65, 0.66)       # galvanised railings, canopy steel
BENCH = (0.35, 0.37, 0.40)      # dark painted steel benches [inferred]


def rect(u0, u1, v0, v1):
    """CCW ring in the model frame; walls 0: v0 side (faces -v), 1: u1, 2: v1, 3: u0."""
    return [P(u0, v0, 0)[:2], P(u1, v0, 0)[:2], P(u1, v1, 0)[:2], P(u0, v1, 0)[:2]]


def box(K, tag, mat, u0, u1, v0, v1, z0, z1, top=None, bottom=None, skip=()):
    """Box in the station frame; skip = wall indices (see rect) that butt something else."""
    r = rect(u0, u1, v0, v1)
    for i, w in enumerate(ak.walls(r)):
        if i not in skip:
            w.quad(K, tag, mat, 0, w.L, z0, z1)
    if top:
        K.poly(tag, top, r, z1)
    if bottom:
        K.poly(tag, bottom, r, z0, up=False)


def on_v(K, tag, mat, v, pts):
    """Flat face in the plane v, facing away from the centre line; pts (u, z)."""
    K.face(tag, mat, [P(u, v, z) for u, z in pts], vec(0, v))


def on_u(K, tag, mat, u, d, pts):
    """Flat face in the plane u, facing d along u; pts (v, z)."""
    K.face(tag, mat, [P(u, v, z) for v, z in pts], vec(d, 0))


def sticks(K, tag, r, segs, tint=TEAL):
    """Square steel members between station-frame points (u, v, z)."""
    with K.tinted(tint):
        for p, q in segs:
            ak.rod(K, tag, METAL, P(*p), P(*q), r)


def glazed(K, w, z0, z1, transoms=(), u0=0.0, u1=None, mullion=2.25, mid=True):
    """Teal-framed glass: glass (lo), frames (md), a thinner mullion mid-bay (hi)."""
    u1 = w.L if u1 is None else u1
    key = ("md", METAL)
    n, g = len(K.parts.get(key, [])), len(K.parts.get(("lo", GLASS), []))
    ak.curtain(K, w, z0, z1, GLASS, METAL, u0, u1, mullion=mullion, transoms=transoms, bar=(0.1, 0.12))
    K.cols[key][n:] = [TEAL] * (len(K.cols[key]) - n)
    K.cols[("lo", GLASS)][g:] = [AQUA] * (len(K.cols[("lo", GLASS)]) - g)
    k = max(1, round((u1 - u0) / mullion))
    if mid:
        with K.tinted(TEAL):
            for i in range(k):
                uc = u0 + (i + 0.5) * (u1 - u0) / k
                w.box(K, "hi", METAL, uc - 0.025, uc + 0.025, z0 + 0.1, z1 - 0.1, 0, 0.07)   # between edge transoms


def granite(K, w, z0, z1, u0=0.0, u1=None):
    with K.tinted(GRANITE):
        w.quad(K, "lo", STUC, u0, w.L if u1 is None else u1, z0, z1)


def hall_doors(K, w, base, z_aisle):
    """Hall A NW end (the platform end) [OSM: six entrance nodes along it, u 26.0-26.4, v -3.4..3.8; the
    layout is inferred]: a sliding pair in the middle (nodes at v -0.6..1.1) and a single door each side
    (v -3.4, 3.8). Glass and teal frames as the hall [inferred]; the photos show this end only from afar."""
    top = Z_PLAT + 2.65                                 # = the hall's first transom line
    holes = [(0.3, 1.5, 1), (3.0, 5.5, 2), (7.1, 8.3, 1)]     # wall-local u (u = 4.5 - v), leaves
    edges = [0.0] + [x for h in holes for x in h[:2]] + [w.L]
    for a, b in zip(edges[::2], edges[1::2]):
        if b - a > 0.01:
            granite(K, w, Z_PLAT, base, a, b)
            glazed(K, w, base, z_aisle, [top], u0=a, u1=b)
    for a, b, n in holes:
        glazed(K, w, top, z_aisle, u0=a, u1=b)
        ak.entrance(K, w, a, b, z=Z_PLAT, doors=n, leaf=0.95, head=Z_PLAT + 2.4, top=top, recess=0.25, glass=GLASS,
                    frame=(METAL, TEAL), wall=(METAL, TEAL), stone=CONC)


def slope(K, a, b, segs, seams=()):
    """Roof slope from the eave line a = (v, z) up to b, as (u0, u1, glass?) pieces side by side; standing seams or glazing
    bars across it at u `seams` (hi)."""
    for u0, u1, glass in segs:
        with K.tinted(ROOFGL if glass else RMET):
            K.face("lo", GLASS if glass else METAL, [P(u0, *a), P(u1, *a), P(u1, *b), P(u0, *b)], vec(0, 0, 1))
    with K.tinted(RMET):
        for u in seams:                                 # half sunk, open ends
            for s in (-1, 1):
                K.face("hi", METAL, [P(u + s * 0.04, *a), P(u + s * 0.04, *b), P(u, b[0], b[1] + 0.07), P(u, a[0], a[1] + 0.07)],
                       vec(s, 0, 0.5))


def ramp_z(v, eave, sl):
    return eave + sl * (abs(V_N) - abs(v))


def louvres(K, plane, a, b, z0, z1, n):
    """Band of n dark louvre panels a..b in a teal metal wall; plane(tag, mat, pts, out) draws a face in its plane."""
    with K.tinted(TEAL):
        plane("lo", METAL, [(a, z0), (b, z0), (b, z1), (a, z1)], 0)
    p = (b - a) / n
    with K.tinted((0.36, 0.44, 0.44)):
        for i in range(n):
            s, e = a + i * p + 0.2, a + (i + 1) * p - 0.2
            plane("lo", LOUVRE, [(s, z0 + 0.2), (e, z0 + 0.2), (e, z1 - 0.18), (s, z1 - 0.18)], 0.03)


def frame(a, b, w):
    """Length, unit direction a -> b and the half-width offset to its left, in (u, v)."""
    du, dv = b[0] - a[0], b[1] - a[1]
    L = math.hypot(du, dv)
    return L, (du / L, dv / L), (-dv / L * w / 2, du / L * w / 2)


def flight(K, a, b, w, za, zb=None, steps=True, t=0.35, tint=GREY):
    """Stair flight or ramp from a (u, v; level za) down to b (zb; None: the street there): sloped slab (md, ends butt the
    deck/landing/street), steps on it (hi), railings both sides (hi)."""
    L, (du, dv), (nu, nv) = frame(a, b, w)
    down, zb = zb is None, street(*b) if zb is None else zb
    aL, aR, bL, bR = (a[0] + nu, a[1] + nv), (a[0] - nu, a[1] - nv), (b[0] + nu, b[1] + nv), (b[0] - nu, b[1] - nv)
    K.face("md", CONC, [P(*aR, za), P(*bR, zb), P(*bL, zb), P(*aL, za)], (0, 0, 1))
    with K.tinted(WHITE):
        K.face("md", STUC, [P(*aR, za - t), P(*bR, zb - t), P(*bL, zb - t), P(*aL, za - t)], (0, 0, -1))
        K.face("md", STUC, [P(*aR, za - t), P(*bR, zb - t), P(*bR, zb), P(*aR, za)], vec(-nu, -nv))
        K.face("md", STUC, [P(*bL, zb - t), P(*aL, za - t), P(*aL, za), P(*bL, zb)], vec(nu, nv))
    if steps:                   # sawtooth standing on the slab top: inner corners on its line
        n = max(1, round(abs(za - zb) / RISER))
        r, run = (za - zb) / n, L / n
        p = lambda s, side: (b[0] - du * s + side * nu, b[1] - dv * s + side * nv)    # s from the low end
        for i in range(n):
            s0, s1, z0, z1 = i * run, (i + 1) * run, zb + i * r, zb + (i + 1) * r
            K.face("hi", CONC, [P(*p(s0, -1), z0), P(*p(s0, 1), z0), P(*p(s0, 1), z1), P(*p(s0, -1), z1)], vec(du, dv))
            K.face("hi", CONC, [P(*p(s0, -1), z1), P(*p(s0, 1), z1), P(*p(s1, 1), z1), P(*p(s1, -1), z1)], (0, 0, 1))
            for side in (1, -1):
                K.face("hi", STUC, [P(*p(s0, side), z0), P(*p(s0, side), z1), P(*p(s1, side), z1)], vec(side * nu, side * nv))
    for side in (1, -1):
        rail(K, (a[0] + side * nu, a[1] + side * nv), (b[0] + side * nu, b[1] + side * nv), za, zb, tint=tint)
    if down:
        fill(K, a, b, w, za, zb, t)


def fill(K, a, b, w, za, zb, t):
    """Solid concrete stair/ramp base under the low end of a flight, from the sloping ground up to the slab, as far
    as the slab stays under z = 0.1 [lidar ground; fill and cheek walls inferred, no photo of the stair feet]."""
    L, (du, dv), (nu, nv) = frame(a, b, w)
    under = lambda s: zb - t + (za - zb) * s / L
    p = lambda s, side: (b[0] - du * s + side * nu, b[1] - dv * s + side * nv)
    g = lambda s, side: -DROP(*P(*p(s, side), 0)[:2]) - 0.1
    sl = min(L, max(0.5, (0.15 - (zb - t)) / ((za - zb) / L)))
    n = max(1, math.ceil(sl / 2.0))
    ss = [sl * i / n for i in range(n + 1)]
    with K.tinted(WHITE):
        for side in (1, -1):
            for s0, s1 in zip(ss, ss[1:]):
                K.face("md", STUC, [P(*p(s0, side), g(s0, side)), P(*p(s1, side), g(s1, side)),
                                    P(*p(s1, side), under(s1)), P(*p(s0, side), under(s0))], vec(side * nu, side * nv))
        K.face("md", STUC, [P(*p(0, 1), g(0, 1)), P(*p(0, -1), g(0, -1)), P(*p(0, -1), under(0)), P(*p(0, 1), under(0))], vec(du, dv))
        K.face("md", STUC, [P(*p(sl, 1), g(sl, 1)), P(*p(sl, -1), g(sl, -1)), P(*p(sl, -1), under(sl)), P(*p(sl, 1), under(sl))], vec(-du, -dv))


def bar(K, a, b, za, zb, half):
    """Sloped square bar a -> b (u, v), bottom za -> zb, side 2 * half: 4 faces, open ends (hi)."""
    _, _, (nu, nv) = frame(a, b, 2 * half)
    c = [(-1, 0), (1, 0), (1, 2), (-1, 2)]       # (side, height in half units) around the section
    for (s0, h0), (s1, h1) in zip(c, c[1:] + c[:1]):
        pts = [P(a[0] + s0 * nu, a[1] + s0 * nv, za + h0 * half), P(b[0] + s0 * nu, b[1] + s0 * nv, zb + h0 * half),
               P(b[0] + s1 * nu, b[1] + s1 * nv, zb + h1 * half), P(a[0] + s1 * nu, a[1] + s1 * nv, za + h1 * half)]
        ms, mh = (s0 + s1) / 2, (h0 + h1) / 2 - 1
        K.face("hi", METAL, pts, vec(ms * nu, ms * nv, mh))


def rail(K, a, b, za, zb, h=1.1, post=2.4, tint=GREY):
    """Grey steel railing a -> b (u, v), base za -> zb: top and bottom bars, posts, upright bars (hi)
    [sv_NE_gable, sv_NE_stair]. Uprights every 0.42 m, really about 0.15 m (triangles)."""
    L, (du, dv), (nu, nv) = frame(a, b, 0.02)
    at = lambda s: (a[0] + du * s, a[1] + dv * s, za + (zb - za) * s / L)
    with K.tinted(tint):
        for z in (h - 0.07, 0.12):
            bar(K, a, b, za + z, zb + z, 0.03)
        for i in range(int(L // post) + 1):
            u, v, z = at(min(i * post, L - 0.03))
            box(K, "hi", METAL, u - 0.03, u + 0.03, v - 0.03, v + 0.03, z, z + h - 0.07)
        for i in range(1, int(L / 0.42)):
            s = i * 0.42
            (u0, v0, z), (u1, v1, _) = at(s - 0.018), at(s + 0.018)
            for k in (1, -1):
                K.face("hi", METAL, [P(u0 + k * nu, v0 + k * nv, z + 0.15), P(u1 + k * nu, v1 + k * nv, z + 0.15),
                                     P(u1 + k * nu, v1 + k * nv, z + h - 0.05), P(u0 + k * nu, v0 + k * nv, z + h - 0.05)],
                       vec(k * nu, k * nv))


def bench(K, u, v, along="u"):
    """Platform bench 1.8 m: seat, back, two legs (hi) [inferred]."""
    def b(du0, du1, dv0, dv1, z0, z1, cap=True):
        uu, vv = ((u + du0, u + du1), (v + dv0, v + dv1)) if along == "u" else ((u + dv0, u + dv1), (v + du0, v + du1))
        box(K, "hi", METAL, *uu, *vv, Z_PLAT + z0, Z_PLAT + z1, METAL if cap else None, METAL if cap else None)

    with K.tinted(BENCH):
        b(-0.9, 0.9, -0.22, 0.22, 0.42, 0.47)
        b(-0.9, 0.9, 0.16, 0.21, 0.48, 0.9)
        for x in (-0.7, 0.7):
            b(x - 0.03, x + 0.03, -0.18, 0.18, 0.0, 0.42, cap=False)


def platform(K):
    us = [U_NW, -60, -40, -20, 0, 20, U_A + 0.6]
    sw = [(u, track_v(T_SW, u) + EDGE) for u in us]
    ne = [(u, track_v(T_NE, u) - EDGE) for u in us]
    ring = [P(u, v, 0)[:2] for u, v in sw + ne[::-1]]
    with K.tinted((0.9, 0.9, 0.9)):
        ak.prism(K, ring, Z_FOUND, Z_PLAT, CONC)
        for w in ak.walls(mk.ring(ring)):                      # concrete sides continue down to the sloping ground [lidar]
            foot(K, w, CONC, DROP, z=Z_FOUND)
        base = rect(U_A + 0.5, U_SE + 0.08, V_S - 0.08, V_N + 0.08)     # concrete base under the granite [sv_NE_A]
        ak.prism(K, base, Z_FOUND, Z_GR0, CONC, CONC)
        for w in ak.walls(base):
            foot(K, w, CONC, DROP, z=Z_FOUND)
    # paving in strips, edge to edge: 0.6 m yellow edges and two blue lines [aerial 2026]
    off = [(sw, 0.0), (sw, 0.6), (sw, 1.55), (sw, 1.85), (ne, -1.85), (ne, -1.55), (ne, -0.6), (ne, 0.0)]
    look = [(METAL, YELLOW), (CONC, (1, 1, 1)), (METAL, BLUE), (CONC, (1, 1, 1)), (METAL, BLUE), (CONC, (1, 1, 1)), (METAL, YELLOW)]
    for (la, a), (lb, b), (mat, tint) in zip(off, off[1:], look):
        with K.tinted(tint):
            K.poly("lo", mat, [P(u, v + a, 0)[:2] for u, v in la] + [P(u, v + b, 0)[:2] for u, v in lb[::-1]], Z_PLAT)
    mid = lambda u: (track_v(T_SW, u) + track_v(T_NE, u)) / 2
    for u in (-21.0, -18.5, -8.0, 4.0, 13.0):     # benches on the centre line under the canopy [sv_pN3]
        bench(K, u, mid(u) - 0.2)
    furniture(K, mid)


def word(K, text, at, h, right):
    """White lettering as lettering.letters, on straight strokes only: a third of its triangles, for the many small name signs."""
    cu = bpy.data.curves.new("word", "FONT")
    cu.body, cu.size, cu.align_x, cu.resolution_u = text, h / CAP, "CENTER", 1
    ob = bpy.data.objects.new("word", cu)
    bpy.context.scene.collection.objects.link(ob)
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    with K.tinted((0.95, 0.95, 0.95)):
        for p in me.polygons:
            q = [me.vertices[i].co for i in p.vertices]
            K.face("hi", METAL, [(at[0] + c.x * right[0], at[1] + c.x * right[1], at[2] + c.y) for c in q], (right[1], -right[0], 0))
    bpy.data.objects.remove(ob)
    bpy.data.curves.remove(cu)


def plate(K, tag, u0, u1, v0, v1, z0, z1, tint, text="", h=0.13, sides=(-1, 1), at=None):
    """Sign board, its long faces towards -v and +v; text in white on `sides` (hi), centred on `at` along u."""
    with K.tinted(tint):
        box(K, tag, METAL, u0, u1, v0, v1, z0, z1, METAL, METAL)
    for s in sides if text else ():
        p = P((u0 + u1) / 2 if at is None else at, v1 + 0.012 if s > 0 else v0 - 0.012, (z0 + z1 - h) / 2)
        word(K, text, p, h, (-s * UX[0], -s * UX[1]))


def panel(K, tag, u0, u1, v, z0, z1, tint):
    """Flat patch on both faces of something 2 |v| thick about the plane `v[0]`."""
    with K.tinted(tint):
        for s in (-1, 1):
            K.face(tag, METAL, [P(u, v[0] + s * v[1], z) for u, z in ((u0, z0), (u1, z0), (u1, z1), (u0, z1))], vec(0, s))


def furniture(K, mid):
    """What stands on the platform in Jul 2026: sign bands under the canopy edges, name boards, map boards, displays, bins, the
    twin lamps of the open NW end [seen sv_pN*, sv_pS*, positions aerial 2026]."""
    zb = Z_PLAT + 2.72
    for i in range(8):                                       # navy bands between the columns
        u0, u1 = -24.6 + 6.0 * i + 0.9, -24.6 + 6.0 * (i + 1) - 0.9
        for s in (-1, 1):
            v = s * 2.75
            plate(K, "md", u0, u1, v - 0.05, v + 0.05, zb, zb + 0.36, DARK_NAVY, {1: "Brentwood", 5: "Brentwood", 3: "Exit", 7: "Exit"}.get(i, ""), 0.14, (s,), u0 + (1.0 if s < 0 else 3.2))
    for u in (-16.0, 8.0):                                   # train time displays hung over the middle
        plate(K, "md", u - 0.15, u + 0.15, -0.9, 0.9, Z_PLAT + 2.6, Z_PLAT + 3.05, (0.10, 0.11, 0.12))
        with K.tinted((0.85, 0.42, 0.12)):
            for d in (-1, 1):
                on_u(K, "hi", METAL, u + d * 0.156, d, [(-0.7, Z_PLAT + 2.72), (0.7, Z_PLAT + 2.72), (0.7, Z_PLAT + 2.8), (-0.7, Z_PLAT + 2.8)])
    for u, s in ((-51.0, -1), (-25.3, -1), (1.2, -1), (-51.0, 1), (-25.3, 1), (0.2, 1)):   # name boards across the tracks, read from the platform
        v = (track_v(T_SW, u) - 2.75) if s < 0 else (track_v(T_NE, u) + 2.75)
        plate(K, "md", u - 1.3, u + 1.3, v - 0.04, v + 0.04, Z_PLAT + 0.75, Z_PLAT + 1.4, DARK_NAVY, "Brentwood", 0.24, (-s,))
        sticks(K, "md", 0.05, [((u + d, v, -street_drop(u + d, v)), (u + d, v, Z_PLAT + 1.45)) for d in (-1.36, 1.36)], (0.72, 0.70, 0.66))
    for u, n in ((-74.0, 3), (-31.3, 3)):                    # map boards: white panels under a navy head
        v = mid(u) + 0.3
        for k in range(n):
            a = u + (k - n / 2) * 1.05
            plate(K, "md", a + 0.04, a + 1.01, v - 0.05, v + 0.05, Z_PLAT + 0.05, Z_PLAT + 1.95, (0.86, 0.87, 0.87))
            panel(K, "hi", a + 0.2, a + 0.85, (v, 0.056), Z_PLAT + 0.75, Z_PLAT + 1.65, (0.62, 0.68, 0.66))
        plate(K, "md", u - n * 0.525, u + n * 0.525, v - 0.06, v + 0.06, Z_PLAT + 1.95, Z_PLAT + 2.2, DARK_NAVY)
    for v in (-1.3, 1.0):                                    # pair of cabinets across the platform
        plate(K, "md", -45.3, -44.7, mid(-45) + v - 0.65, mid(-45) + v + 0.65, Z_PLAT, Z_PLAT + 2.1, (0.72, 0.74, 0.75))
    for u in (-74.6, -67.5, -55.3, -48.0, -40.6, -33.2):     # twin lamps, navy foot
        v = mid(u)
        sticks(K, "md", 0.07, [((u, v, Z_PLAT), (u, v, Z_PLAT + 5.0))], (0.70, 0.72, 0.73))
        sticks(K, "hi", 0.1, [((u, v, Z_PLAT), (u, v, Z_PLAT + 0.35))], DARK_NAVY)
        sticks(K, "hi", 0.04, [((u, v - 1.7, Z_PLAT + 5.2), (u, v, Z_PLAT + 4.9)), ((u, v + 1.7, Z_PLAT + 5.2), (u, v, Z_PLAT + 4.9))], (0.70, 0.72, 0.73))
        sticks(K, "md", 0.09, [((u, v + s * 1.2, Z_PLAT + 5.12), (u, v + s * 2.0, Z_PLAT + 5.22)) for s in (-1, 1)], (0.80, 0.82, 0.82))
        if u in (-48.0, -33.2):                       # station name on the pole
            plate(K, "md", u - 2.2, u - 0.1, v - 0.05, v + 0.05, Z_PLAT + 2.75, Z_PLAT + 3.2, DARK_NAVY, "Brentwood", 0.18, (-1 if u > -40 else 1,))
    for u in (-65.0, -36.0):
        bench(K, u, mid(u) - 1.1)
    for u in (-51.6, 7.0):                                   # blue recycling box and a dark bin
        v = mid(u) + 0.6
        plate(K, "md", u - 0.35, u + 0.35, v - 0.3, v + 0.3, Z_PLAT, Z_PLAT + 1.35, (0.07, 0.20, 0.50))
        panel(K, "hi", u - 0.2, u + 0.2, (v, 0.306), Z_PLAT + 0.5, Z_PLAT + 0.85, (0.92, 0.92, 0.9))
        with K.tinted((0.14, 0.15, 0.16)):
            ak.cylinder(K, P(u + 0.9, v, 0)[:2], 0.27, Z_PLAT, Z_PLAT + 0.95, METAL, METAL, n=8, tag="md")


def street_drop(u, v):
    """Metres the drawn ground at station-frame (u, v) lies under z = 0."""
    return -street(u, v) + 0.1


def rooflight(K, u0, u1, z):
    """Raised glass rooflight of the canopy: low on the NE side, its high SW side glazed [sv_NE_canopy, sv_SW_canopy]."""
    a, b, zp = 2.4, -2.1, z + 1.4
    with K.tinted(CLEAR):
        K.face("lo", GLASS, [P(u0, a, z), P(u1, a, z), P(u1, b, zp), P(u0, b, zp)], vec(0, 1, 2))
        on_v(K, "lo", GLASS, b, [(u0, z), (u1, z), (u1, zp), (u0, zp)])
        for u, d in ((u0, -1), (u1, 1)):
            on_u(K, "lo", GLASS, u, d, [(a, z), (b, z), (b, zp)])
    n = round((u1 - u0) / 1.5)
    us = [u0 + (u1 - u0) * i / n for i in range(n + 1)]
    sticks(K, "md", 0.05, [((u0, b, zp), (u1, b, zp)), ((u0, a, z + 0.05), (u1, a, z + 0.05))], GREY)
    sticks(K, "hi", 0.035, [((u, a, z + 0.03), (u, b, zp + 0.03)) for u in us], GREY)
    sticks(K, "hi", 0.03, [((u, b - 0.02, z), (u, b - 0.02, zp)) for u in us], GREY)


def canopy(K):
    """Flat grey canopy the full platform width with glass edge strips and four rooflights, two of them raised
    (built after 2015) [aerial 2026, sv_NE_canopy, sv_SW_canopy; OSM shelter way/206186312]. Its SE end butts hall A."""
    u0, u1, z0, z1 = -26.06, U_A, Z_PLAT + 3.45, Z_PLAT + 3.7
    vs, vn, ge = -3.8, 3.8, 1.15
    big, small = ((-25.6, -13.6), (-8.3, 10.4)), ((-13.0, -8.9), (11.0, 21.8))
    with K.tinted((0.76, 0.75, 0.72)):
        K.poly("lo", METAL, rect(u0, u1, vs, vn), z1)
        for i in (0, 2, 3):
            w = ak.walls(rect(u0, u1, vs, vn))[i]
            w.quad(K, "lo", METAL, 0, w.L, z0, z1)
    with K.tinted((0.60, 0.59, 0.56)):
        K.poly("lo", METAL, rect(u0, u1, vs, vn), z0, up=False)
    for a, b in big:
        rooflight(K, a, b, z1 + 0.01)
    for a, b in small:                                  # flat rooflights, dark panes in a white frame
        with K.tinted((0.9, 0.9, 0.88)):
            box(K, "md", METAL, a, b, -0.95, 0.95, z1, z1 + 0.15, METAL)
        n = round((b - a) / 1.1)
        for i in range(n):
            p = (b - a) / n
            K.poly("md", DARK, rect(a + i * p + 0.08, a + (i + 1) * p - 0.08, -0.8, 0.8), z1 + 0.18)
    k = round((u1 - u0) / 1.2)
    for s, v in ((-1, vs), (1, vn)):                    # glass edge strips on brackets
        with K.tinted((0.62, 0.78, 0.74)):
            a, b = [P(u, v + s * 0.01, z1 - 0.05) for u in (u0, u1)], [P(u, v + s * ge, z1 + 0.1) for u in (u1, u0)]
            K.face("lo", GLASS, a + b, (0, 0, 1))
            K.face("md", GLASS, [(x, y, z - 0.03) for x, y, z in a + b], (0, 0, -1))
        sticks(K, "hi", 0.04, [((u0 + 0.05 + (u1 - u0 - 0.1) * i / k, v, z1 - 0.12), (u0 + 0.05 + (u1 - u0 - 0.1) * i / k, v + s * (ge + 0.05), z1 + 0.05))
                               for i in range(k + 1)], (0.45, 0.48, 0.48))
        with K.tinted((0.8, 0.8, 0.78)):                # white edge beam
            box(K, "md", METAL, u0 + 0.3, u1, s * 2.75 - 0.12, s * 2.75 + 0.12, z0 - 0.35, z0, None, METAL, skip=(1,))
    with K.tinted((0.8, 0.82, 0.8)):
        for i in range(9):                              # round white columns in pairs, with cross beams
            u = -24.6 + 6.0 * i
            for v in (-2.75, 2.75):
                ak.cylinder(K, P(u, v, 0)[:2], 0.17, Z_PLAT, z0 - 0.35, METAL, n=8, tag="md")
            box(K, "md", METAL, u - 0.1, u + 0.1, -2.63, 2.63, z0 - 0.3, z0, None, METAL, skip=(0, 2))


def shelter(K):
    """Second glass canopy on the NW platform extension (OSM way/1413454049): sloping glass with white bars on white posts
    [aerial 2026; height lidar 4.4-4.9; the posts are inferred]."""
    u0, u1, va, vb, za, zb = -65.8, -56.8, 2.3, -1.6, Z_PLAT + 3.7, Z_PLAT + 4.3
    with K.tinted(CLEAR):
        q = [P(u0, va, za), P(u1, va, za), P(u1, vb, zb), P(u0, vb, zb)]
        K.face("lo", GLASS, q, (0, 0, 1))
        K.face("md", GLASS, [(x, y, z - 0.04) for x, y, z in q], (0, 0, -1))
    us = [u0 + (u1 - u0) * i / 8 for i in range(9)]
    sticks(K, "md", 0.07, [((u, va, za), (u, vb, zb)) for u in us] + [((u0, va, za - 0.1), (u1, va, za - 0.1)), ((u0, vb, zb - 0.1), (u1, vb, zb - 0.1))],
           (0.85, 0.86, 0.85))
    sticks(K, "md", 0.09, [((u, v, Z_PLAT), (u, v, z - 0.1)) for u in (us[1], us[4], us[7]) for v, z in ((va - 0.3, za), (vb + 0.3, zb))],
           (0.8, 0.82, 0.8))
    bench(K, -61.0, 1.2)


def masonry(K):
    """Granite wall of T under its glass (sloping edge along the escalators) and of the block under the deck, the same on both
    faces: pale bands and squares, one window, two deep slots with teal drain pipes [sv_NE_A, sv_NE_wall, sv_SW_wall]."""
    (d0, dz0), (d1, dz1) = DIAG
    ua, ub = 45.0, 50.0                                 # window piece and deck piece start
    zd = DECK - 0.5                                     # inside the deck slab
    win, slots = (45.3, 47.4, 1.7, 3.05), ((50.2, 51.65), (58.4, 59.95))
    ws = ak.walls(rect(ua, U_SE, V_S, V_N))
    for v, w, loc in ((V_S, ws[0], lambda u: u - ua), (V_N, ws[2], lambda u: U_SE - u)):
        def span(a, b):
            return sorted((loc(a), loc(b)))
        sg = 1 if v > 0 else -1
        with K.tinted(GRANITE):
            on_v(K, "lo", STUC, v, [(d0, Z_GR0), (ua, Z_GR0), (ua, Z_MASON), (d1, dz1), (d0, dz0)])
            on_v(K, "lo", STUC, v, [(U_T, Z_GR0), (d0, Z_GR0), (d0, dz0), (U_T, dz0)])
            a, b = span(ua, ub)
            ak.punched(K, w, Z_GR0, Z_MASON, STUC, [(*span(*win[:2]), *win[2:])], DARK, 0.25, u0=a, u1=b)
            for p, q, slot in ((ub, UC, slots[0]), (UC, U_SE, slots[1])):    # one call each: lo draws a dark band per call
                a, b = span(p, q)
                ak.punched(K, w, Z_GR0, zd, STUC, [(*span(*slot), 0.85, 4.5)], DARK, 0.5, u0=a, u1=b)
            a, b = span(ub, U_B0)
            w.quad(K, "lo", STUC, a, b, zd, Z_MASON)
        o = v + sg * 0.03
        zat = lambda u: dz0 - 0.55 + (dz1 - dz0) * (u - d0) / (d1 - d0)           # pale band below the sloping edge
        with K.tinted(PALE):
            on_v(K, "lo", STUC, o, [(d0 + 0.8, zat(d0 + 0.8) - 0.28), (d1, zat(d1) - 0.28), (d1, zat(d1)), (d0 + 0.8, zat(d0 + 0.8))])
            for z in (1.5, 2.45, 3.5, 4.32):
                s = max(d0 + 1.6, d0 + (z + 0.85 - dz0) / (dz1 - dz0) * (d1 - d0))
                cuts = [s] + ([win[0] - 0.05, win[1] + 0.05] if win[2] < z < win[3] else []) + [x for c in slots for x in c] + [U_SE]
                for a, b in zip(cuts[::2], cuts[1::2]):
                    on_v(K, "lo", STUC, o, [(a, z), (b, z), (b, z + 0.15), (a, z + 0.15)])
            for c in (44.25, 48.8, 55.4):    # 2 x 2 squares either side of the window and between the slots
                for du in (-0.82, 0.12):
                    for z in (1.76, 2.7):
                        on_v(K, "hi", STUC, o, [(c + du, z), (c + du + 0.66, z), (c + du + 0.66, z + 0.62), (c + du, z + 0.62)])
            on_v(K, "hi", STUC, o, [(44.4, 3.78), (45.0, 3.78), (45.0, 4.28), (44.4, 4.28)])
        sticks(K, "md", 0.03, [((u, v - sg * 0.2, win[2]), (u, v - sg * 0.2, win[3])) for u in (46.35,)]
               + [((win[0], v - sg * 0.2, 2.6), (win[1], v - sg * 0.2, 2.6))])
        with K.tinted(TEAL):
            for a, b in slots:
                ak.cylinder(K, P((a + b) / 2, v - sg * 0.24, 0)[:2], 0.2, 0.95, 4.5, METAL, n=6, tag="md")
    # SE end: granite, then a grey concrete bay with louvres [sv_SE_plaza]
    w = ws[1]
    granite(K, w, Z_GR0, zd)
    with K.tinted(PALE):
        for z in (1.5, 2.45, 3.5, 4.32):
            for a, b in ((0.0, 1.7), (7.3, 9.0)):
                w.quad(K, "md", STUC, a, b, z, z + 0.15, 0.03)
    bay = lambda g: [P(u, v, 0)[:2] for u, v in ((U_SE, -2.8 - g), (U_SE + 0.9 + g, -2.3 - g), (U_SE + 1.5 + g, -1.6 - g * 0.6), (U_SE + 1.5 + g, 1.6 + g * 0.6),
                                                 (U_SE + 0.9 + g, 2.3 + g), (U_SE, 2.8 + g))]
    with K.tinted(CAST):
        r0, r1 = bay(0), bay(0.7)
        ak.prism(K, r0, Z_FOUND, 4.45, STUC)
        ak.loft(K, "lo", STUC, r0, 4.45, r1, DECK - 0.6)   # corbel under the round plaza end
        for w in ak.walls(r0)[:5]:
            foot(K, w, STUC, DROP, z=Z_FOUND)
    with K.tinted((0.80, 0.77, 0.70)):
        w = ak.walls(r0)[2]
        w.quad(K, "md", LOUVRE, 0.05, w.L - 0.05, 3.2, 4.3, 0.03)
    transit_logo(K, w)
    # landing and stair to the track side [sv_SE_plaza]
    with K.tinted(WHITE):
        box(K, "md", STUC, U_SE + 0.09, 65.0, -4.6, 3.0, 0.35, 1.1, None, STUC, skip=(3,))
        K.poly("md", STUC, rect(U_SE + 0.09, 65.0, -4.6, 3.0), 1.1)
    for v in (-4.0, 2.6):
        pier(K, 64.4, v, 0.35, 0.2)
    flight(K, (65.0, 1.0), (68.0, 1.0), 1.8, 1.1, tint=NAVY)
    for a, b in (((62.6, -4.55), (64.95, -4.55)), ((64.95, -4.55), (64.95, 0.1)), ((64.95, 1.9), (64.95, 2.95)), ((64.95, 2.95), (62.6, 2.95))):
        rail(K, a, b, 1.1, 1.1, tint=NAVY)


def transit_logo(K, w):
    """Calgary Transit roundel, 1.4 m, under the SE bay louvres: white CT on blue [seen sv_SE_plaza, Jul 2026]."""
    cu, cz = w.L / 2 + 0.2, 2.45
    disc = lambda r, o: [w.p(cu + r * math.cos(a), o, cz + r * math.sin(a)) for a in (i * math.pi / 10 for i in range(20))]
    for r, o, tint in ((0.7, 0.04, (0.95, 0.95, 0.95)), (0.65, 0.05, (0.12, 0.22, 0.58))):
        with K.tinted(tint):
            K.face("md", METAL, disc(r, o), (*w.n, 0))
    for x0, x1, y0, y1 in ((-0.42, 0.50, 0.0, 0.16), (-0.42, -0.22, -0.16, 0.0), (-0.22, -0.11, -0.16, -0.06),
                           (-0.07, 0.17, -0.36, 0.0)):        # the C's hook, then the T's bar and stem
        w.quad(K, "md", METAL, cu + 1.16 * x0, cu + 1.16 * x1, cz + 1.16 * y0, cz + 1.16 * y1, 0.06)


def tee_roof(K):
    """Block T: gable roof, louvred monitor along the ridge with glass on both slopes [sv_NE_A, aerial 2026]."""
    m0, m1 = 38.0, 47.9
    zi = ramp_z(VI, T_EAVE, T_SLOPE)
    us = [U_T + 1.3 * i for i in range(1, 12)]
    for s in (-1, 1):
        slope(K, (s * (V_N + 0.2), T_EAVE - 0.2 * T_SLOPE), (s * VI, zi), [(U_T, U_B0, False)], us)
        for a, b in ((U_T, m0), (m1, U_B0)):
            slope(K, (s * VI, zi), (0, ramp_z(0, T_EAVE, T_SLOPE)), [(a, b, a == U_T)])
        slope(K, (s * (VI + 0.1), T_MON - 0.05), (0, T_RIDGE), [(m0 - 0.1, 41.6, True), (41.6, 44.0, False), (44.0, 47.4, True), (47.4, m1 + 0.1, False)],
              [m0 + 1.1 * i for i in range(1, 9)])
        louvres(K, lambda tag, mat, pts, o, s=s: on_v(K, tag, mat, s * (VI + o), pts), m0, m1, zi, T_MON, 3)
    with K.tinted(AQUA):
        for u, d in ((m0, -1), (m1, 1)):
            on_u(K, "lo", GLASS, u, d, [(-VI, zi), (VI, zi), (VI, T_MON), (0, T_RIDGE), (-VI, T_MON)])
        on_u(K, "lo", GLASS, U_T, -1, [(V_S, Z_AISLE), (V_N, Z_AISLE), (V_N, T_EAVE), (0, ramp_z(0, T_EAVE, T_SLOPE)), (V_S, T_EAVE)])
    e = [((U_T, s * V_N, T_EAVE), (U_T, 0, ramp_z(0, T_EAVE, T_SLOPE))) for s in (-1, 1)]
    e += [((m0, s * VI, T_MON), (m0, 0, T_RIDGE)) for s in (-1, 1)]
    e += [((U_T, s * (V_N + 0.12), T_EAVE - 0.08), (U_B0, s * (V_N + 0.12), T_EAVE - 0.08)) for s in (-1, 1)]
    e += [((U_T, s * V_N, Z_AISLE), (U_T, s * V_N, T_EAVE)) for s in (-1, 1)]
    sticks(K, "md", 0.09, e)
    sticks(K, "hi", 0.04, [((U_T - 0.03, v, 6.0), (U_T - 0.03, v, ramp_z(v, T_EAVE, T_SLOPE))) for v in (-3.4, -1.3, 0, 1.3, 3.4)]
           + [((m0 - 0.03, 0, zi), (m0 - 0.03, 0, T_RIDGE))])


def tee_glass(K):
    """Glass of T above the sloping granite edge [sv_NE_A]: posts, two transoms, a sloped bar on the granite."""
    (d0, dz0), (d1, dz1) = DIAG
    zg = lambda u: dz0 + (dz1 - dz0) * min(1, max(0, (u - d0) / (d1 - d0)))
    inv = lambda z: d0 + (z - dz0) / (dz1 - dz0) * (d1 - d0)
    posts = (35.3, 38.3, 41.9, 44.95, 47.9, U_B0 - 0.05)
    for s in (-1, 1):
        v = s * V_N
        with K.tinted(AQUA):
            on_v(K, "lo", GLASS, v, [(U_T, dz0), (d0, dz0), (d1, dz1), (d1, T_EAVE), (U_T, T_EAVE)])
            on_v(K, "lo", GLASS, v, [(d1, dz1), (U_B0, dz1), (U_B0, T_EAVE), (d1, T_EAVE)])
        sticks(K, "md", 0.1, [((u, v, zg(u)), (u, v, T_EAVE)) for u in posts]
               + [((U_T, v, dz0), (d0, v, dz0)), ((d0, v, dz0), (d1, v, dz1)), ((d1, v, dz1), (U_B0, v, dz1))])
        sticks(K, "md", 0.05, [((U_T, v, 7.35), (U_B0, v, 7.35)), ((U_T, v, 5.3), (inv(5.3), v, 5.3)), ((U_T, v, 3.2), (inv(3.2), v, 3.2))])
        sticks(K, "hi", 0.035, [((u, v, zg(u)), (u, v, T_EAVE)) for u in (36.8, 40.1, 43.4, 46.4, 49.3)])


def hall_a(K):
    """Hall A at the platform: basilica section, all glass, flush glass gable on the NW [sv_NE_A, sv_NE_canopy]."""
    wa, wc = ak.walls(rect(U_A, U_T, V_S, V_N)), ak.walls(rect(U_A, U_T, -VI, VI))
    hall_doors(K, wa[3], Z_GR1, Z_AISLE)
    us = [U_A + 1.125 * i for i in range(1, 8)]
    for i, s in ((0, -1), (2, 1)):
        granite(K, wa[i], Z_GR0, Z_GR1)
        glazed(K, wa[i], Z_GR1, Z_AISLE, [3.15, 4.01])
        glazed(K, wc[i], Z_CLERE, Z_TOP, [Z_TOP - 0.45])
        slope(K, (s * (V_N + 0.2), Z_AISLE - 0.11), (s * VI, Z_CLERE), [(U_A, 30.5, True), (30.5, U_T, False)], us)
        slope(K, (s * (VI + 0.12), Z_TOP - 0.07), (0, Z_RIDGE), [(U_A - 0.1, U_T, True)], us)
    with K.tinted(AQUA):
        on_u(K, "lo", GLASS, U_A, -1, [(V_S, Z_AISLE), (-VI, Z_AISLE), (-VI, Z_CLERE)])
        on_u(K, "lo", GLASS, U_A, -1, [(V_N, Z_AISLE), (VI, Z_AISLE), (VI, Z_CLERE)])
        on_u(K, "lo", GLASS, U_A, -1, [(-VI, Z_AISLE), (VI, Z_AISLE), (VI, Z_TOP), (0, Z_RIDGE), (-VI, Z_TOP)])
    e = [((U_A, s * a, za), (U_A, s * b, zb)) for s in (-1, 1) for a, za, b, zb in
         ((V_N, Z_AISLE, VI, Z_CLERE), (VI, Z_CLERE, VI, Z_TOP), (VI, Z_TOP, 0, Z_RIDGE))]
    e += [((U_A, s * (V_N + 0.12), Z_AISLE - 0.08), (U_T, s * (V_N + 0.12), Z_AISLE - 0.08)) for s in (-1, 1)]
    sticks(K, "md", 0.08, e + [((U_A, -VI, Z_CLERE), (U_A, VI, Z_CLERE)), ((U_A, -VI, Z_TOP), (U_A, VI, Z_TOP))])
    sticks(K, "hi", 0.035, [((U_A - 0.02, v, Z_AISLE), (U_A - 0.02, v, Z_RIDGE - abs(v) * (Z_RIDGE - Z_TOP) / VI)) for v in (-1.3, 0, 1.3)])


def gable_b(K):
    """Block B: stepped glass gable on both bridge faces with a steel ring behind the glass, louvred raised centre bay; granite
    portal with triple silver doors (no transom, no steps) [sv_NE_gable, sv_SE_plaza; doors commons ctrain1 2006]."""
    c0, c1 = UC - HC, UC + HC
    zd, ph, pw = DECK - 0.01, DECK + 3.2, 2.2             # portal 4.4 m wide, 3.2 m high
    top = lambda u: B_EAVE + (B_STEP - B_EAVE) * (HB - abs(u - UC)) / (HB - HC)
    p0, p1 = UC - pw, UC + pw
    for w, v in ((ak.walls(rect(U_B0, U_B1, V_S, V_N))[0], V_S), (ak.walls(rect(U_B0, U_B1, V_S, V_N))[2], V_N)):
        with K.tinted(AQUA):
            for a, b, c, z in ((U_B0, p0, c0, B_EAVE), (U_B1, p1, c1, B_EAVE)):
                on_v(K, "lo", GLASS, v, [(a, zd), (b, zd), (b, top(b)), (a, z)])
                on_v(K, "lo", GLASS, v, [(b, ph), (c, ph), (c, B_STEP), (b, top(b))])
            on_v(K, "lo", GLASS, v, [(c0, ph), (c1, ph), (c1, B_TOP), (UC, B_APEX), (c0, B_TOP)])
        edge = [(U_B0, zd), (U_B0, B_EAVE), (c0, B_STEP), (c0, B_TOP), (UC, B_APEX), (c1, B_TOP), (c1, B_STEP), (U_B1, B_EAVE), (U_B1, zd)]
        sticks(K, "md", 0.09, [((a[0], v, a[1]), (b[0], v, b[1])) for a, b in zip(edge, edge[1:])])
        bars = [((c0, v, z), (c1, v, z)) for z in (13.2,)] + [((U_B0, v, z), (U_B1, v, z)) for z in (11.1, 10.2)]
        bars += [((s, v, z), (e, v, z)) for z in (7.0, 7.8, 8.6) for s, e in ((U_B0, p0), (p1, U_B1))] + [((U_B0, v, 9.4), (U_B1, v, 9.4))]
        bars += [((u, v, ph), (u, v, B_STEP)) for u in (c0, c1)] + [((UC + s * 1.2, v, ph), (UC + s * 1.2, v, B_TOP + 0.45)) for s in (-1, 1)]
        bars += [((UC + s * 3.5, v, zd), (UC + s * 3.5, v, top(UC + 3.5))) for s in (-1, 1)] + [((UC + s * pw, v, zd), (UC + s * pw, v, ph + 0.3)) for s in (-1, 1)]
        sticks(K, "md", 0.05, bars)
        sg, n, zc = (1 if v > 0 else -1), 16, 12.0      # ring 2.2 m across
        arc = [(math.cos(2 * math.pi * i / n), math.sin(2 * math.pi * i / n)) for i in range(n + 1)]
        with K.tinted((0.72, 0.86, 0.85)):
            for (x0, y0), (x1, y1) in zip(arc, arc[1:]):
                on_v(K, "md", METAL, v + sg * 0.08, [(UC + r * x, zc + r * y) for r, x, y in ((0.82, x0, y0), (1.12, x0, y0), (1.12, x1, y1), (0.82, x1, y1))])
        at = lambda u: abs(P(u, 0, 0)[0] - P(U_B0 if v < 0 else U_B1, 0, 0)[0]) / UX[0]
        ha, hb = sorted((at(UC - 1.65), at(UC + 1.65)))
        pa, pb = sorted((at(p0), at(p1)))
        zt = zd + 2.3
        ak.entrance(K, w, ha, hb, z=zd, doors=3, leaf=0.95, head=zt, top=zt, recess=0.3, glass=GLASS,
                    frame=(METAL, (0.72, 0.74, 0.75)), wall=(STUC, GRANITE), stone=(STUC, GRANITE))
        with K.tinted(GRANITE):
            for a, b, z0, z1 in ((pa, ha, zd, ph), (hb, pb, zd, ph), (ha, hb, zt, ph)):
                w.box(K, "md", STUC, a, b, z0, z1, -0.05, 0.2)
            for a, b, z0, z1 in ((pa, ha, zd, ph), (hb, pb, zd, ph), (ha, hb, zt, ph)):
                w.quad(K, "lo_only", STUC, a, b, z0, z1, 0.02)
        # station name on the lintel, widely spaced [seen commons_ctrain1 2006 and sv_NE_gable Jul 2026]
        for i, ch in enumerate("BRENTWOOD"):
            letters(Pen(K, METAL), ch, w.p((pa + pb) / 2 + (i - 4) * 0.36, 0.24, zt + 0.35), 0.3, right=w.t, tint=(0.80, 0.76, 0.70))
    # long sides: glass up to the outer eave, metal side roofs, louvred clerestory, glass centre roof
    ws = ak.walls(rect(U_B0, U_B1, V_S, V_N))
    glazed(K, ws[3], T_EAVE, B_EAVE, [10.2], mid=False)
    granite(K, ws[1], DECK, DECK + 1.0)
    glazed(K, ws[1], DECK + 1.0, B_EAVE, [8.0, 9.7], mid=False)
    ov = 0.15
    for s in (-1, 1):
        ue, uc = UC + s * (HB + 0.2), UC + s * HC
        q = [(ue, V_S - ov, B_EAVE - 0.09), (ue, V_N + ov, B_EAVE - 0.09), (uc, V_N + ov, B_STEP), (uc, V_S - ov, B_STEP)]
        with K.tinted(RMET):
            K.face("lo", METAL, [P(*p) for p in q], vec(s, 0, 3))
        louvres(K, lambda tag, mat, pts, o, s=s, uc=uc: on_u(K, tag, mat, uc + s * o, s, pts), V_S, V_N, B_STEP, B_TOP, 3)
        q = [(uc + s * 0.12, V_S - ov, B_TOP - 0.08), (uc + s * 0.12, V_N + ov, B_TOP - 0.08), (UC, V_N + ov, B_APEX), (UC, V_S - ov, B_APEX)]
        with K.tinted(ROOFGL):
            K.face("lo", GLASS, [P(*p) for p in q], vec(s, 0, 1))
        rows = [V_S + 0.9 * i for i in range(11)]
        sticks(K, "hi", 0.04, [((uc + s * 0.1, v, B_TOP - 0.04), (UC, v, B_APEX + 0.03)) for v in rows], RMET)
        sticks(K, "md", 0.07, [((uc + s * 0.12, V_S - ov, B_TOP - 0.1), (uc + s * 0.12, V_N + ov, B_TOP - 0.1)),
                               ((ue, V_S - ov, B_EAVE - 0.12), (ue, V_N + ov, B_EAVE - 0.12))])
    sticks(K, "md", 0.07, [((UC, V_S - ov, B_APEX), (UC, V_N + ov, B_APEX))], RMET)


def wing_c(K):
    """Wing C: gable roof over a glass room and an open porch each side, on two teal posts [sv_SE_plaza, sv_NE_B]; round
    concrete shaft with a small railing and vent at its SE end."""
    vw, sl, ue = 2.6, (C_RIDGE - C_EAVE) / 4.7, U_SE + 0.15
    zr = lambda v: C_RIDGE - sl * abs(v)
    for s in (-1, 1):
        slope(K, (s * 4.8, zr(4.8)), (0, C_RIDGE), [(U_B1, ue, False)], [U_B1 + 0.8 * i for i in range(1, 4)])
        with K.tinted((0.42, 0.52, 0.52)):              # underside of the porch roof
            K.face("md", METAL, [P(U_B1, s * 4.8, zr(4.8) - 0.08), P(ue, s * 4.8, zr(4.8) - 0.08), P(ue, s * vw, zr(vw) - 0.08), P(U_B1, s * vw, zr(vw) - 0.08)], (0, 0, -1))
        w = ak.walls(rect(U_B1, U_SE, -vw, vw))[0 if s < 0 else 2]
        granite(K, w, DECK, DECK + 1.0)
        glazed(K, w, DECK + 1.0, zr(vw), mullion=1.6, mid=False)
    w = ak.walls(rect(U_B1, U_SE, -vw, vw))[1]
    granite(K, w, DECK, DECK + 1.0)
    with K.tinted(AQUA):
        on_u(K, "lo", GLASS, U_SE, 1, [(-vw, DECK + 1.0), (vw, DECK + 1.0), (vw, zr(vw)), (0, C_RIDGE), (-vw, zr(vw))])
    b = [((ue, s * 4.8, zr(4.8) - 0.05), (ue, 0, C_RIDGE - 0.05)) for s in (-1, 1)] + [((U_B1, s * 4.75, zr(4.8) - 0.06), (ue, s * 4.75, zr(4.8) - 0.06)) for s in (-1, 1)]
    b += [((U_SE - 0.1, s * 4.45, DECK), (U_SE - 0.1, s * 4.45, zr(4.45) - 0.1)) for s in (-1, 1)]
    sticks(K, "md", 0.1, b)
    sticks(K, "md", 0.05, [((U_SE, v, DECK + 1.0), (U_SE, v, zr(v))) for v in (-vw, -1.3, 1.3, vw)] + [((U_SE, -vw, 8.0), (U_SE, vw, 8.0))])
    c = P(63.25, 0.0, 0)[:2]
    with K.tinted(CAST):
        ak.cylinder(K, c, 0.78, DECK, 11.1, STUC, STUC, n=12)
    with K.tinted((0.45, 0.47, 0.46)):
        ak.cylinder(K, c, 0.3, 11.1, 11.9, METAL, METAL, n=8, tag="hi")
        for z in (11.35, 11.6):
            ak.cylinder(K, c, 0.72, z, z + 0.08, METAL, n=12, tag="hi")


def pier(K, u, v, z1, s=0.5):
    """Bridge pier (s = 0.5): twin round columns with a collar under a flared cap [sv_NE_gable]; else a plain square post."""
    z0 = min(gz(u - s, v - s), gz(u + s, v + s), gz(u - s, v + s), gz(u + s, v - s))
    with K.tinted(WHITE if s == 0.5 else (0.85, 0.84, 0.82)):
        if s != 0.5:
            box(K, "md", STUC, u - s, u + s, v - s, v + s, z0, z1)
            return
        zc = z1 - 1.25
        for du in (-0.4, 0.4):
            ak.cylinder(K, P(u + du, v, 0)[:2], 0.42, z0, zc, STUC, n=8, tag="lo")
        for z in (zc - 0.4, 0.4):
            box(K, "hi", STUC, u - 0.9, u + 0.9, v - 0.5, v + 0.5, z, z + 0.3, STUC, STUC)
        lo, mid = rect(u - 0.85, u + 0.85, v - 0.5, v + 0.5), rect(u - 1.75, u + 1.75, v - 0.6, v + 0.6)
        ak.loft(K, "lo", STUC, lo, zc, mid, z1 - 0.45)
        ak.prism(K, mid, z1 - 0.45, z1 + 0.05, STUC)


def landing(K, u0, u1, v0, v1, z):
    with K.tinted(WHITE):
        box(K, "md", STUC, u0, u1, v0, v1, z - 0.35, z)
    K.poly("md", CONC, rect(u0, u1, v0, v1), z)
    with K.tinted(SOFFIT):
        K.poly("md", STUC, rect(u0, u1, v0, v1), z - 0.35, up=False)


DROPS = (KERB, -0.5, -0.95)                             # deck section: kerb top, fascia foot, girder soffit


def deck_edge(K, a, b, out):
    """White kerb with a railing on it, along the deck edge a -> b (u, v); out = outward direction."""
    L, (du, dv), _ = frame(a, b, 1)
    ou, ov = out
    ia, ib = (a[0] - ou * 0.22, a[1] - ov * 0.22), (b[0] - ou * 0.22, b[1] - ov * 0.22)
    z = DECK + KERB
    with K.tinted(WHITE):
        K.face("lo", STUC, [P(*a, DECK), P(*b, DECK), P(*b, z), P(*a, z)], vec(ou, ov))
        K.face("md", STUC, [P(*ia, DECK), P(*ib, DECK), P(*ib, z), P(*ia, z)], vec(-ou, -ov))
        K.face("lo", STUC, [P(*a, z), P(*b, z), P(*ib, z), P(*ia, z)], (0, 0, 1))
        for p, q, s in ((a, ia, -1), (b, ib, 1)):
            K.face("md", STUC, [P(*p, DECK), P(*q, DECK), P(*q, z), P(*p, z)], vec(s * du, s * dv))
    m = lambda p: (p[0] - ou * 0.11, p[1] - ov * 0.11)
    rail(K, m(a), m(b), z, z)


def deck(K, v0, v1, skip, gaps):
    """Footbridge deck (lo) at u BR_U0..BR_U1, white girder with sloping soffit [sv_NE_B]; one end (skip) at the plaza.
    Kerbs and railings along both edges except at `gaps` {edge u: [(v0, v1), ...]} where stairs and links join, and
    across the free end."""
    zf, zb = DECK + DROPS[1], DECK + DROPS[2]
    K.poly("lo", CONC, rect(BR_U0, BR_U1, v0, v1), DECK)
    with K.tinted(WHITE):
        for u, d in ((BR_U0, -1), (BR_U1, 1)):
            on_u(K, "lo", STUC, u, d, [(v0, zf), (v1, zf), (v1, DECK), (v0, DECK)])
    with K.tinted(SOFFIT):
        for u, d in ((BR_U0, -1), (BR_U1, 1)):
            K.face("lo", STUC, [P(u, v0, zf), P(u, v1, zf), P(u - d * 0.8, v1, zb), P(u - d * 0.8, v0, zb)], vec(d, 0, -1))
        K.poly("lo", STUC, rect(BR_U0 + 0.8, BR_U1 - 0.8, v0, v1), zb, up=False)
        for v, i in ((v0, 0), (v1, 2)):
            if i not in skip:
                K.face("lo", STUC, [P(u, v, z) for u, z in ((BR_U0, DECK), (BR_U0, zf), (BR_U0 + 0.8, zb), (BR_U1 - 0.8, zb), (BR_U1, zf), (BR_U1, DECK))],
                       vec(0, -1 if i == 0 else 1))
    for u, d in ((BR_U0, -1), (BR_U1, 1)):
        edges = [v0] + [x for g in sorted(gaps.get(u, [])) for x in g] + [v1]
        for a, b in zip(edges[::2], edges[1::2]):
            if b - a > 0.3:
                deck_edge(K, (u, a), (u, b), (d, 0))
    vend, s = (v1, 1) if 0 in skip else (v0, -1)
    rail(K, (BR_U0 + 0.3, vend - s * 0.11), (BR_U1 - 0.3, vend - s * 0.11), DECK, DECK)


def plaza(K):
    """Deck round block B: rectangle with a rounded SE end and thin white slabs on its corners [aerial 2026, sv_SE_plaza]."""
    a0, a1, vp, n = 49.7, 62.6, 7.9, 8
    arc = [(a1 + 2.5 * math.cos(t), 5.0 * math.sin(t)) for t in np.linspace(-math.pi / 2, math.pi / 2, n + 1)]
    ring = [(a0, -vp), (a1, -vp)] + arc + [(a1, vp), (a0, vp)]
    zf = DECK + DROPS[1]
    XY = lambda pts: [P(u, v, 0)[:2] for u, v in pts]
    cu, cv = 56.0, 0.0
    shrink = [(cu + (u - cu) * 0.9, cv + (v - cv) * 0.82) for u, v in ring]
    K.poly("lo", CONC, XY(ring), DECK)
    with K.tinted(WHITE):
        ak.prism(K, XY(ring), zf, DECK, STUC)
    with K.tinted(SOFFIT):
        ak.loft(K, "lo", STUC, XY(shrink), DECK + DROPS[2] + 0.1, XY(ring), zf)
        K.poly("lo", STUC, XY(shrink), DECK + DROPS[2] + 0.1, up=False)
    for s in (-1, 1):
        deck_edge(K, (a0, s * vp), (BR_U0, s * vp), (0, s))
        deck_edge(K, (BR_U1, s * vp), (a1, s * vp), (0, s))
        deck_edge(K, (a0, s * 4.6), (a0, s * vp), (-1, 0))
        deck_edge(K, (a1, s * 5.0), (a1, s * vp), (1, 0))
        with K.tinted(WHITE):                           # corner slabs, thinner towards the tip
            for u, tip in ((a1, 65.3), (a0, 48.6)):
                r0, r1 = sorted((u, tip))
                v0, v1 = sorted((s * 5.1, s * vp))
                K.poly("lo", STUC, rect(r0, r1, v0, v1), DECK - 0.06)
                d = 1 if tip > u else -1
                for v in (v0, v1):
                    on = [P(u, v, zf + 0.05), P(tip, v, DECK - 0.26), P(tip, v, DECK - 0.06), P(u, v, DECK - 0.06)]
                    K.face("lo", STUC, on, vec(0, -1 if v == v0 else 1))
                on_u(K, "lo", STUC, tip, d, [(v0, DECK - 0.26), (v1, DECK - 0.26), (v1, DECK - 0.06), (v0, DECK - 0.06)])
                K.face("lo", STUC, [P(u, v0, zf + 0.05), P(u, v1, zf + 0.05), P(tip, v1, DECK - 0.26), P(tip, v0, DECK - 0.26)], (0, 0, -1))
    for p, q in zip(arc, arc[1:]):
        L = math.hypot(q[1] - p[1], q[0] - p[0])
        deck_edge(K, p, q, ((q[1] - p[1]) / L, -(q[0] - p[0]) / L))


def lamp(K, u, v, d):
    """Leaning lamp on the bridge edge [sv_NE_B, sv_NE_gable]."""
    sticks(K, "hi", 0.05, [((u, v, DECK + 0.2), (u + d * 0.5, v, DECK + 4.4))], GREY)
    sticks(K, "hi", 0.09, [((u + d * 0.45, v, DECK + 4.45), (u - d * 0.4, v, DECK + 4.35))], GREY)


def bridges(K):
    zl = (DECK + Z_RAIL) / 2
    soff = DECK + DROPS[2]
    # NE bridge (way/206186313) over the NB lanes, to Brentwood Village
    deck(K, 7.9, 60.5, (0,), {BR_U1: [(33.9, 35.8), (58.6, 60.5)], BR_U0: [(58.5, 60.5)]})
    for v in (8.75, 38.0, 59.0):
        pier(K, 55.0, v, soff)
    flight(K, (BR_U1, 34.85), (71.2, 34.1), 1.9, DECK)                 # way/196795534
    flight(K, (BR_U1, 59.4), (63.3, 59.2), 1.6, DECK, zl)                      # way/274197521
    landing(K, 63.3, 65.1, 58.4, 63.6, zl)
    pier(K, 64.2, 61.0, zl - 0.35, 0.25)
    flight(K, (63.3, 62.7), (56.8, 63.0), 1.6, zl)
    # switchback ramp (way/274197522): two legs and a turn landing
    flight(K, (BR_U0, 59.6), (10.5, 63.3), 2.2, DECK, zl, steps=False)
    landing(K, 8.0, 10.5, 62.2, 67.4, zl)
    flight(K, (10.5, 66.2), (55.0, 63.6), 2.2, zl, steps=False)
    for u in (44.0, 33.0, 22.0):
        f = (u - BR_U0) / (10.5 - BR_U0)
        pier(K, u, 59.6 + 3.7 * f, DECK + (zl - DECK) * f - 0.35, 0.2)
        g = (u - 10.5) / (55.0 - 10.5)
        pier(K, u, 66.2 - 2.6 * g, zl + (street(55.0, 63.6) - zl) * g - 0.35, 0.2)
    pier(K, 9.25, 64.8, zl - 0.35, 0.25)
    # SW bridge (way/270483740) over the SB lanes to the bus loop
    deck(K, -92.3, -7.9, (2,), {BR_U1: [(-53.4, -51.4)], BR_U0: [(-53.4, -51.5), (-91.5, -86.5)]})
    for v in (-8.75, -30.0, -55.0, -71.5, -91.3):       # -55 and -71.5 by their bearing in Street View
        pier(K, 55.0, v, soff)
    flight(K, (BR_U0, -52.45), (47.2, -51.9), 1.9, DECK, zl)                  # way/23457818
    landing(K, 45.6, 47.2, -52.9, -50.9, zl)
    pier(K, 46.4, -51.9, zl - 0.35, 0.25)
    flight(K, (45.6, -51.6), (39.6, -51.1), 1.9, zl)                  # way/1330535433
    with K.tinted(WHITE):                                                    # link to the elevator
        box(K, "lo", STUC, BR_U1, 59.6, -53.4, -51.4, DECK - 0.6, DECK, bottom=STUC, skip=(1, 3))
    K.poly("lo", CONC, rect(BR_U1, 59.6, -53.4, -51.4), DECK)
    for v in (-53.35, -51.45):
        rail(K, (BR_U1, v), (59.55, v), DECK, DECK)
    lift_tower(K)
    # SW end switchback stair (ways 1330535424, 270483741) [layout inferred]
    flight(K, (BR_U0, -87.3), (47.2, -87.3), 1.6, DECK, zl)
    landing(K, 45.4, 47.2, -91.8, -86.2, zl)
    pier(K, 46.3, -89.0, zl - 0.35, 0.25)
    flight(K, (47.2, -90.7), (BR_U0, -90.7), 1.6, zl)
    for v, d in ((13.0, 1), (24.0, -1), (46.0, 1), (-16.0, -1), (-38.0, 1), (-62.0, -1), (-80.0, 1)):
        lamp(K, 55.0 + d * 2.05, v, d)


def lift_tower(K):
    """Bus-loop elevator tower (node/2754981751): granite shaft with a teal glass half, granite ledge at the deck, teal glass
    gable roof [sv_NE_lift shows the NE face and a sliver of the SE face; the SW face mirrors the NE one, inferred]."""
    u0, u1, v0, v1, um = 59.6, 64.6, -54.6, -50.2, 62.1
    eave, ridge, g_top, l0, l1 = 10.0, 11.2, 9.15, 3.8, DECK - 0.5
    ws = ak.walls(rect(u0, u1, v0, v1))
    lift_door(K, ws[3], eave)
    for w in ws[:3]:
        granite(K, w, Z_FOUND, Z_GR0)
        foot(K, w, STUC, DROP, z=Z_FOUND)
    for i in (0, 2):
        w = ws[i]
        s, g = ((0, um - u0), (um - u0, w.L)) if i == 0 else ((u1 - um, w.L), (0, u1 - um))      # glass, granite spans
        granite(K, w, Z_GR0, g_top, *g)
        glazed(K, w, Z_GR0, l0, [2.2], *s, mullion=1.25, mid=False)
        glazed(K, w, l1, eave, [6.6, 7.9, 9.1], *s, mullion=1.25, mid=False)
        granite(K, w, l0, l1, *s)
        with K.tinted(TEAL):
            w.quad(K, "lo", METAL, *g, g_top, eave)
    granite(K, ws[1], Z_GR0, g_top)
    with K.tinted(TEAL):
        ws[1].quad(K, "lo", METAL, 0, ws[1].L, g_top, eave)
    with K.tinted(GRANITE):                             # ledge at deck level, stepped cornice on top
        for w in ws[:3]:
            w.box(K, "md", STUC, 0, w.L, l0 + 0.7, l1, 0, 0.12)
            w.box(K, "md", STUC, -0.12, w.L + 0.12, l1, l1 + 0.4, 0, 0.3)
        box(K, "md", STUC, 60.9, 63.3, v1, v1 + 1.0, gz(62.0, v1 + 1.0), 1.8, STUC, skip=(0,))     # low annex
    vm, o = (v0 + v1) / 2, 0.1
    with K.tinted(AQUA):
        for v, s in ((v0 - o, -1), (v1 + o, 1)):
            K.face("lo", GLASS, [P(u0 - o, v, eave - 0.03), P(u1 + o, v, eave - 0.03), P(u1 + o, vm, ridge), P(u0 - o, vm, ridge)], vec(0, s, 1))
        for u, d in ((u0, -1), (u1, 1)):
            on_u(K, "lo", GLASS, u, d, [(v0, eave), (v1, eave), (vm, ridge)])
    e = [((u, v, eave), (u, vm, ridge)) for u in (u0 - o, um, u1 + o) for v in (v0 - o, v1 + o)] + [((u0, vm, ridge), (u1, vm, ridge))]
    sticks(K, "md", 0.05, e + [((u0, v, eave - 0.05), (u1, v, eave - 0.05)) for v in (v0 - o, v1 + o)])


def check_envelope(K):
    """No vertex above the platform and under 4.5 m over the rail within ENV of a track."""
    segs = [(np.array(P(*a, 0)[:2]), np.array(P(*b, 0)[:2])) for t in (T_NE, T_SW) for a, b in zip(t, t[1:])]
    pts = np.array([p for fs in K.parts.values() for f in fs for p in f])
    pts = pts[(pts[:, 2] > Z_PLAT + 0.01) & (pts[:, 2] < Z_RAIL + 4.5)][:, :2]
    for a, b in segs:
        ab = b - a
        q = a + np.outer(np.clip((pts - a) @ ab / (ab @ ab), 0, 1), ab)
        d = np.linalg.norm(pts - q, axis=1)
        assert d.min() >= ENV - 1e-3, f"vertex {pts[d.argmin()]} inside the train envelope"


def build():
    K = ak.Kit()
    platform(K)
    canopy(K)
    shelter(K)
    masonry(K)
    hall_a(K)
    tee_glass(K)
    tee_roof(K)
    gable_b(K)
    wing_c(K)
    plaza(K)
    bridges(K)
    check_envelope(K)
    return K


def lift_door(K, w, eave):
    """Bus-loop elevator tower NW face: one lift door at street level, beside the deck link."""
    a, b = 1.7, 2.9
    z = street(*to_uv(*w.p((a + b) / 2, 0, 0)[:2])) + 0.02
    top = z + 2.7
    foot(K, w, STUC, DROP, a, b, z=z)
    for u0, u1 in ((0, a), (b, w.L)):
        foot(K, w, STUC, DROP, u0, u1, z=Z_FOUND)
        granite(K, w, Z_FOUND, Z_GR0, u0, u1)
        glazed(K, w, Z_GR0, eave, [DECK], u0=u0, u1=u1, mid=False)
    if z > Z_FOUND:
        granite(K, w, Z_FOUND, z, a, b)
    glazed(K, w, top, eave, [DECK], u0=a, u1=b, mid=False)
    ak.entrance(K, w, a, b, z=z, doors=1, leaf=1.0, head=z + 2.4, top=top, recess=0.3, glass=GLASS,
                frame=(METAL, TEAL), wall=(METAL, TEAL), stone=CONC)


_BW = ak.walls(rect(U_B0, U_B1, V_S, V_N))          # block B walls: 0 SW face, 2 NE face
_WA = ak.walls(rect(U_A, U_T, V_S, V_N))            # hall A: 3 = NW end
_WT = ak.walls(rect(59.6, 64.6, -54.6, -50.2))      # lift tower: 3 = NW face
CAMERAS |= {
    "ent_bridge_SW": (((*_BW[0].p(HB, 9.0, 0)[:2], 7.6), (*_BW[0].p(HB, 0, 0)[:2], 8.0), 24.0), (1024, 640)),
    "ent_bridge_NE": (((*_BW[2].p(HB, 9.0, 0)[:2], 7.6), (*_BW[2].p(HB, 0, 0)[:2], 8.0), 24.0), (1024, 640)),
    "ent_hall": (((*_WA[3].p(4.5, 10.0, 0)[:2], 1.2), (*_WA[3].p(4.5, 0, 0)[:2], 1.5), 28.0), (1024, 640)),
    "ent_lift": (((*_WT[3].p(2.3, 8.0, 0)[:2], 1.2), (*_WT[3].p(2.3, 0, 0)[:2], 1.2), 26.0), (1024, 640)),
}


def street_ground():
    """shortcut: mk.bake_ao and mk.render_setup put the ground at z = 0, but this model's street is
    at z = -0.5; wrap both to lower it. Drop when modelkit takes a ground height."""
    import mathutils
    if getattr(mk.bake_ao, "street", False):        # already wrapped (second run in one session)
        return
    bake, setup = mk.bake_ao, mk.render_setup

    def bake_ao(obj, *a, **kw):
        obj.data.transform(mathutils.Matrix.Translation((0, 0, -Z_RAIL)))
        bake(obj, *a, **kw)
        obj.data.transform(mathutils.Matrix.Translation((0, 0, Z_RAIL)))

    def render_setup(*a, **kw):
        tmp = setup(*a, **kw)
        tmp[0].location.z = Z_RAIL                  # the ground plane
        return tmp

    bake_ao.street = True
    mk.bake_ao, mk.render_setup = bake_ao, render_setup


OSM_WAYS = (PLATFORM, 206186310, 206186312, 1413454049, 206186313, 270483740, 196795534, 274197521, 274197522,
            23457818, 1330535433, 1330535424, 270483741, TRACK_NE, TRACK_SW)


def main(render=True):
    street_ground()
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Brentwood station", osm_ways=[f"way/{w}" for w in OSM_WAYS],
                  notes="Footprints from OSM (ODbL), see refpack/REFS.md. Top of rail at z = -0.5, "
                        "platform top 0.99 m over rail; heights measured in Street View of Jul 2026 "
                        "and checked against LiDAR 2020; roofs from the City aerial of Sep 2026.")


if __name__ == "__main__":
    main()
