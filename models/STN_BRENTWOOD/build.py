"""STN_BRENTWOOD (Brentwood CTrain station) exterior on archkit: library PBR materials, three LOD
tiers (models/_tools/REMODEL.md). No floor plans: every footprint is OpenStreetMap, saved raw in
refpack/osm_overpass.json; heights and sources in refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/STN_BRENTWOOD/build.py")["main"]()
Outputs: STN_BRENTWOOD.blend, STN_BRENTWOOD.glb (hi), _md.glb, _lo.glb, meta.json, renders/overview.jpg.

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of the platform OSM way
(way/206186311). Street and top of rail are at z = -0.5 (viewer contract), foundations go to -1.
Geometry is laid out in a station frame (u along the platform, to the SE; v across, to the NE).
"""

import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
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

DROP = drop_fn(O["centroid_latlon"])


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
    "stairs_ne": ((P(80.0, 50.0, 12.0), P(56.0, 45.0, 3.0), 30.0), (768, 512)),
    "top": (((_c[0], _c[1] - 1, 1300.0), (_c[0], _c[1], 0.0), 300.0), (640, 640)),
}

# Library materials (8); lo keeps concrete, teal glass and painted metal.
CONC, PAVE, GRAN = "cf_concrete_grey", "cf_pavement", "cf_sandstone"
GLASS, ROOF, DARK = "cf_glass_clear", "cf_glass_green", "cf_glass_dark"
METAL, LOUVRE = "cf_metal_white", "cf_rooftop_mech"
LO_MERGE = {PAVE: CONC, GRAN: CONC, GLASS: ROOF, DARK: ROOF, LOUVRE: METAL}

# -------------------------------------------------------------------- BUILD ----
Z_RAIL = -0.5                   # street and top of rail (viewer contract)
Z_FOUND = -1.0                  # foundations, piers and stair bases
Z_PLAT = Z_RAIL + 0.99          # S200 floor height above TOR (Siemens data sheet, _transit/SOURCES.md)
DECK = Z_RAIL + 7.2             # bridge walking level: 42-step stair (way/196795534) x ~0.172 m [OSM + inferred]
DECK_T = 0.9                    # deck slab + girder depth [inferred]
EDGE = 1.45                     # platform edge to track centre line
ENV = 1.5                       # train dynamic envelope half-width
U_NW, U_SE = -78.54, 62.4       # platform NW end (OSM platform) .. station building SE end (OSM building)
U_A, U_T, U_B0, U_B1 = 26.2, 42.0, 51.3, 58.7   # hall A | block T | gable block B | wing C, along u
V_S, V_N = -4.55, 4.5           # station building faces (OSM way/206186310)
BR_U0, BR_U1 = 53.2, 56.8       # footbridge deck edges (OSM centre line u ~ 55.0, 3.6 m wide [inferred])
RISER = 0.172                   # stair riser [inferred from the 42-step count]

TEAL = (0.30, 0.55, 0.55)       # painted steel frames, railings (metal_white x tint)
YELLOW = (0.93, 0.78, 0.38)     # gable panels (2026 photo), platform edge strips
GRANITE = (0.85, 0.62, 0.58)    # red granite base (sandstone x tint)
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


def glazed(K, w, z0, z1, transoms=(), u0=0.0, u1=None):
    """Teal-framed glass: glass (lo), frames every ~3 m (md), a mullion mid-bay (hi)."""
    u1 = w.L if u1 is None else u1
    key = ("md", METAL)
    n = len(K.parts.get(key, []))
    ak.curtain(K, w, z0, z1, GLASS, METAL, u0, u1, mullion=3.0, transoms=transoms, bar=(0.08, 0.12))
    K.cols[key][n:] = [TEAL] * (len(K.cols[key]) - n)    # tint the frames only, not the glass
    k = max(1, round((u1 - u0) / 3.0))
    with K.tinted(TEAL):
        for i in range(k):
            uc = u0 + (i + 0.5) * (u1 - u0) / k
            w.box(K, "hi", METAL, uc - 0.025, uc + 0.025, z0 + 0.08, z1 - 0.08, 0, 0.07)   # between edge transoms


def granite(K, w, z1):
    with K.tinted(GRANITE):
        w.quad(K, "lo", GRAN, 0, w.L, Z_PLAT, z1)


def hall_doors(K, w, base, z_aisle):
    """Hall A NW end (the platform end) [OSM: six entrance nodes along it, u 26.0-26.4, v -3.4..3.8; the
    layout is inferred]: a sliding pair in the middle (nodes at v -0.6..1.1) and a single door each side
    (v -3.4, 3.8). Glass and teal frames as the hall [inferred]; no photo shows this end."""
    top = base + 2.4                                    # = the hall's first transom line
    holes = [(0.3, 1.5, 1), (3.0, 5.5, 2), (7.1, 8.3, 1)]     # wall-local u (u = 4.5 - v), leaves
    edges = [0.0] + [x for h in holes for x in h[:2]] + [w.L]
    for a, b in zip(edges[::2], edges[1::2]):
        if b - a > 0.01:
            with K.tinted(GRANITE):
                w.quad(K, "lo", GRAN, a, b, Z_PLAT, base)
            glazed(K, w, base, z_aisle, [top], u0=a, u1=b)
    for a, b, n in holes:
        glazed(K, w, top, z_aisle, u0=a, u1=b)
        ak.entrance(K, w, a, b, z=Z_PLAT, doors=n, leaf=0.95, head=Z_PLAT + 2.4, top=top, recess=0.25, glass=GLASS,
                    frame=(METAL, TEAL), wall=(METAL, TEAL), stone=CONC)


def hip(K, s0, s1, t0, t1, ze, zr, ins0, ins1, axis, end=None, end_tint=(1, 1, 1), ends=(True, True), tag="lo"):
    """Teal glass hip roof over s0..s1 x t0..t1, ridge along s (axis 'u' or 'v') at mid t, ze -> zr;
    ins0/ins1 = ridge inset at the s ends (0 = vertical gable end in `end`, skipped if not in ends)."""
    Q = (lambda s, t, z: P(s, t, z)) if axis == "u" else (lambda s, t, z: P(t, s, z))
    F = (lambda s, t, z: vec(s, t, z)) if axis == "u" else (lambda s, t, z: vec(t, s, z))
    tc = (t0 + t1) / 2
    r0, r1 = s0 + ins0, s1 - ins1
    K.face(tag, ROOF, [Q(s0, t0, ze), Q(s1, t0, ze), Q(r1, tc, zr), Q(r0, tc, zr)], F(0, -1, 1))
    K.face(tag, ROOF, [Q(s1, t1, ze), Q(s0, t1, ze), Q(r0, tc, zr), Q(r1, tc, zr)], F(0, 1, 1))
    for s, r, d, ins, keep in ((s0, r0, -1, ins0, ends[0]), (s1, r1, 1, ins1, ends[1])):
        if keep:
            with K.tinted((1, 1, 1) if ins > 0 else end_tint):
                K.face(tag, ROOF if ins > 0 else (end or ROOF), [Q(s, t0, ze), Q(s, t1, ze), Q(r, tc, zr)], F(d, 0, 1))


def frame(a, b, w):
    """Length, unit direction a -> b and the half-width offset to its left, in (u, v)."""
    du, dv = b[0] - a[0], b[1] - a[1]
    L = math.hypot(du, dv)
    return L, (du / L, dv / L), (-dv / L * w / 2, du / L * w / 2)


def flight(K, a, b, w, za, zb, steps=True, t=0.35):
    """Stair flight or ramp from a (u, v; level za) down to b (zb): sloped slab (md, ends butt the
    deck/landing/street), steps on it (hi), railings both sides (hi)."""
    L, (du, dv), (nu, nv) = frame(a, b, w)
    aL, aR, bL, bR = (a[0] + nu, a[1] + nv), (a[0] - nu, a[1] - nv), (b[0] + nu, b[1] + nv), (b[0] - nu, b[1] - nv)
    K.face("md", PAVE, [P(*aR, za), P(*bR, zb), P(*bL, zb), P(*aL, za)], (0, 0, 1))
    with K.tinted((0.8, 0.8, 0.8)):
        K.face("md", CONC, [P(*aR, za - t), P(*bR, zb - t), P(*bL, zb - t), P(*aL, za - t)], (0, 0, -1))
        K.face("md", CONC, [P(*aR, za - t), P(*bR, zb - t), P(*bR, zb), P(*aR, za)], vec(-nu, -nv))
        K.face("md", CONC, [P(*bL, zb - t), P(*aL, za - t), P(*aL, za), P(*bL, zb)], vec(nu, nv))
    if steps:                   # sawtooth standing on the slab top: inner corners on its line
        n = max(1, round(abs(za - zb) / RISER))
        r, run = (za - zb) / n, L / n
        p = lambda s, side: (b[0] - du * s + side * nu, b[1] - dv * s + side * nv)    # s from the low end
        for i in range(n):
            s0, s1, z0, z1 = i * run, (i + 1) * run, zb + i * r, zb + (i + 1) * r
            K.face("hi", PAVE, [P(*p(s0, -1), z0), P(*p(s0, 1), z0), P(*p(s0, 1), z1), P(*p(s0, -1), z1)], vec(du, dv))
            K.face("hi", PAVE, [P(*p(s0, -1), z1), P(*p(s0, 1), z1), P(*p(s1, 1), z1), P(*p(s1, -1), z1)], (0, 0, 1))
            for side in (1, -1):
                K.face("hi", CONC, [P(*p(s0, side), z0), P(*p(s0, side), z1), P(*p(s1, side), z1)], vec(side * nu, side * nv))
    for side in (1, -1):
        rail(K, (a[0] + side * nu, a[1] + side * nv), (b[0] + side * nu, b[1] + side * nv), za, zb)
    if zb == Z_RAIL:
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
    with K.tinted((0.8, 0.8, 0.8)):
        for side in (1, -1):
            for s0, s1 in zip(ss, ss[1:]):
                K.face("md", CONC, [P(*p(s0, side), g(s0, side)), P(*p(s1, side), g(s1, side)),
                                    P(*p(s1, side), under(s1)), P(*p(s0, side), under(s0))], vec(side * nu, side * nv))
        K.face("md", CONC, [P(*p(0, 1), g(0, 1)), P(*p(0, -1), g(0, -1)), P(*p(0, -1), under(0)), P(*p(0, 1), under(0))], vec(du, dv))
        K.face("md", CONC, [P(*p(sl, 1), g(sl, 1)), P(*p(sl, -1), g(sl, -1)), P(*p(sl, -1), under(sl)), P(*p(sl, 1), under(sl))], vec(-du, -dv))


def bar(K, a, b, za, zb, half):
    """Sloped square bar a -> b (u, v), bottom za -> zb, side 2 * half: 4 faces, open ends (hi)."""
    _, _, (nu, nv) = frame(a, b, 2 * half)
    c = [(-1, 0), (1, 0), (1, 2), (-1, 2)]       # (side, height in half units) around the section
    for (s0, h0), (s1, h1) in zip(c, c[1:] + c[:1]):
        pts = [P(a[0] + s0 * nu, a[1] + s0 * nv, za + h0 * half), P(b[0] + s0 * nu, b[1] + s0 * nv, zb + h0 * half),
               P(b[0] + s1 * nu, b[1] + s1 * nv, zb + h1 * half), P(a[0] + s1 * nu, a[1] + s1 * nv, za + h1 * half)]
        ms, mh = (s0 + s1) / 2, (h0 + h1) / 2 - 1
        K.face("hi", METAL, pts, vec(ms * nu, ms * nv, mh))


def rail(K, a, b, za, zb, h=1.2, post=2.0):
    """Open teal railing a -> b (u, v), base za -> zb: top and mid rails, square posts (hi)."""
    L, (du, dv), _ = frame(a, b, 1)
    with K.tinted(TEAL):
        for z in (h - 0.06, h / 2):
            bar(K, a, b, za + z, zb + z, 0.03)
        for i in range(int(L // post) + 1):
            f = min(i * post / L, 1 - 0.03 / L)
            c = (a[0] + du * L * f, a[1] + dv * L * f)
            zc = za + (zb - za) * f
            box(K, "hi", METAL, c[0] - 0.025, c[0] + 0.025, c[1] - 0.025, c[1] + 0.025, zc, zc + h - 0.06)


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
    us = [U_NW, -60, -40, -20, 0, 20, 40, U_SE]
    sw = [(u, track_v(T_SW, u) + EDGE) for u in us]
    ne = [(u, track_v(T_NE, u) - EDGE) for u in us]
    with K.tinted((0.9, 0.9, 0.9)):
        ring = [P(u, v, 0)[:2] for u, v in sw + ne[::-1]]
        ak.prism(K, ring, Z_FOUND, Z_PLAT, CONC)
        for w in ak.walls(mk.ring(ring)):                      # concrete sides continue down to the sloping ground [lidar]
            foot(K, w, CONC, DROP, z=Z_FOUND)
    sw_in = [(u, v + 0.6) for u, v in sw]           # 0.6 m yellow safety strips along both edges
    ne_in = [(u, v - 0.6) for u, v in ne]
    with K.tinted(YELLOW):
        for a, b in ((sw, sw_in), (ne_in, ne)):
            K.poly("lo", METAL, [P(u, v, 0)[:2] for u, v in a + b[::-1]], Z_PLAT)
    K.poly("lo", PAVE, [P(u, v, 0)[:2] for u, v in sw_in + ne_in[::-1]], Z_PLAT)
    for u in (-20.0, -8.0, 4.0, 16.0):              # benches on the centre line under the canopy
        bench(K, u, (track_v(T_SW, u) + track_v(T_NE, u)) / 2 - 0.2)


def canopy(K):
    """Barrel-vault teal glass canopy on teal posts over the SE half (OSM shelter way/206186312);
    its SE end butts hall A's NW wall."""
    u0, u1 = -26.06, U_A
    us = np.linspace(u0, u1, 9)
    vs = max(track_v(T_SW, u) for u in us) + EDGE + 0.35     # stays > ENV from the track
    vn = min(track_v(T_NE, u) for u in us) - EDGE - 0.35
    ze, rise, n, t = Z_PLAT + 3.2, 1.0, 6, 0.05
    prof = [(vs + (vn - vs) * i / n, ze + rise * (1 - (2 * i / n - 1) ** 2)) for i in range(n + 1)]
    for (va, za), (vb, zb) in zip(prof, prof[1:]):
        K.face("lo", ROOF, [P(u0, va, za), P(u1, va, za), P(u1, vb, zb), P(u0, vb, zb)], (0, 0, 1))
        with K.tinted(TEAL):
            K.face("lo", METAL, [P(u0, va, za - t), P(u1, va, za - t), P(u1, vb, zb - t), P(u0, vb, zb - t)], (0, 0, -1))
            K.face("lo", METAL, [P(u0, va, za - t), P(u0, vb, zb - t), P(u0, vb, zb), P(u0, va, za)], vec(-1, 0))

    def zp(v):                                      # shell underside height at v
        return float(np.interp(v, [p[0] for p in prof], [p[1] for p in prof])) - t

    with K.tinted(TEAL):
        for v in (vs, vn):                          # eave fascias
            box(K, "md", METAL, u0, u1, v - 0.05, v + 0.05, ze - 0.45, ze, METAL, METAL, skip=(1,))
        for u in np.arange(u0 + 1.5, u1, 7.1):
            for v in (vs + 0.6, vn - 0.6):          # columns, up into the rafter
                box(K, "md", METAL, u - 0.12, u + 0.12, v - 0.12, v + 0.12, Z_PLAT, zp(v) - 0.2)
            for (va, za), (vb, zb) in zip(prof, prof[1:]):   # arched rafter under the shell
                lo_a, lo_b = za - t - 0.25, zb - t - 0.25
                for s in (-1, 1):
                    K.face("md", METAL, [P(u + s * 0.08, va, lo_a), P(u + s * 0.08, vb, lo_b),
                                         P(u + s * 0.08, vb, zb - t), P(u + s * 0.08, va, za - t)], vec(s, 0))
                K.face("md", METAL, [P(u - 0.08, va, lo_a), P(u + 0.08, va, lo_a),
                                     P(u + 0.08, vb, lo_b), P(u - 0.08, vb, lo_b)], (0, 0, -1))


def shelter(K):
    """Glass shelter on the NW platform extension (OSM way/1413454049), bench inside."""
    box(K, "md", GLASS, -64.85, -56.27, -1.0, 1.87, Z_PLAT, Z_PLAT + 2.5)
    with K.tinted(TEAL):
        box(K, "md", METAL, -65.05, -56.07, -1.2, 2.07, Z_PLAT + 2.5, Z_PLAT + 2.7, METAL, METAL)
    bench(K, -60.5, 1.2)


def station(K):
    """Glass station hall (OSM way/206186310) between the tracks."""
    z_eave_a, z_eave_b, z_apex = 9.4, 12.8, 16.37   # apex: City 3D Buildings rooftop 16.87 m over TOR
    base = Z_PLAT + 0.6
    # hall A (NW): one glass storey, lean-to glass roof all round, glass clerestory, hip roof
    z_aisle, z_clere, z_top, vi = Z_PLAT + 4.3, Z_PLAT + 5.8, Z_PLAT + 8.4, 2.5
    wa = ak.walls(rect(U_A, U_T, V_S, V_N))
    for i in (0, 2, 3):                             # SE side butts block T
        if i == 3:
            hall_doors(K, wa[i], base, z_aisle)
            continue
        granite(K, wa[i], base)
        glazed(K, wa[i], base, z_aisle, [base + 2.4])
    o = [(U_A, V_S), (U_T, V_S), (U_T, V_N), (U_A, V_N)]
    ii = [(U_A + 2.0, -vi), (U_T, -vi), (U_T, vi), (U_A + 2.0, vi)]
    for k, f in ((0, vec(0, -1, 1)), (2, vec(0, 1, 1)), (3, vec(-1, 0, 1))):
        a, b = o[k], o[(k + 1) % 4]
        c, d = ii[(k + 1) % 4], ii[k]
        K.face("lo", ROOF, [P(*a, z_aisle), P(*b, z_aisle), P(*c, z_clere), P(*d, z_clere)], f)
    u_end = U_T - 0.02                              # clerestory gable stops short of block T's wall
    wc = ak.walls(rect(U_A + 2.0, u_end, -vi, vi))
    for i in (0, 2, 3):
        glazed(K, wc[i], z_clere, z_top)
    hip(K, U_A + 2.0, u_end, -vi, vi, z_top, z_top + 1.4, 2.5, 0, "u")
    # block T (escalators up to the bridge) and wing C: full-height glass, hip roofs
    for (u0, u1), sides in (((U_T, U_B0), (0, 2, 3)), ((U_B1, U_SE), (0, 1, 2))):
        ws = ak.walls(rect(u0, u1, V_S, V_N))
        for i in sides:
            if u0 == U_T and i == 3:                # NW face: only above hall A's glass, the rest is inside it
                glazed(K, ws[i], z_aisle, z_eave_a)
                continue
            granite(K, ws[i], base)
            glazed(K, ws[i], base, z_eave_a, [(base + z_eave_a) / 2])
    hip(K, U_T, U_B0, V_S, V_N, z_eave_a, z_eave_a + 1.8, 4.5, 0, "u", ends=(True, False))   # SE end inside B
    hip(K, V_S, V_N, U_B1, U_SE, z_eave_a, z_eave_a + 1.4, 1.85, 1.85, "v")
    # gable block B: bridge entrances on the NE and SW faces, teal glass either side of a granite portal [seen commons ctrain1]
    zd = DECK - 0.01                                # glass split just under the deck top
    for w in ak.walls(rect(U_B0, U_B1, V_S, V_N)):
        entrance = abs(w.t[0] * UX[0] + w.t[1] * UX[1]) > 0.7     # wall runs along u: an entrance face
        if not entrance:                            # NW/SE faces: below the eave of T and C they are inside
            glazed(K, w, z_eave_a, z_eave_b)
            continue
        granite(K, w, base)
        glazed(K, w, base, zd)
        # [seen commons ctrain1 2006] gable is teal-framed glass each side of a granite portal (no yellow
        # panels on the SW/NE faces); triple silver flush doors, no transom, no steps; teal gable portico
        at = lambda u: (P(u, 0, 0)[0] - w.a[0]) * w.t[0] + (P(u, 0, 0)[1] - w.a[1]) * w.t[1]
        ha, hb = sorted((at(55.0 - 1.65), at(55.0 + 1.65)))
        pa, pb = sorted((at(55.0 - 2.05), at(55.0 + 2.05)))      # portal 4.1 m wide
        zt = zd + 2.3
        for g0, g1, z0 in ((0.0, pa, zd), (pb, w.L, zd), (pa, pb, zd + 3.15)):   # glass round the portal
            glazed(K, w, z0, z_eave_b, u0=g0, u1=g1)
        ak.entrance(K, w, ha, hb, z=zd, doors=3, leaf=0.95, head=zt, top=zt, recess=0.3, glass=GLASS,
                    frame=(METAL, (0.72, 0.74, 0.75)), wall=(GRAN, GRANITE), stone=(GRAN, GRANITE))
        with K.tinted(GRANITE):                      # granite portal, cornice at +3.0 m
            for a, b, z0, z1 in ((pa, ha, zd, zd + 3.0), (hb, pb, zd, zd + 3.0), (ha, hb, zt, zd + 3.0)):
                w.box(K, "md", GRAN, a, b, z0, z1, 0, 0.15)
            w.box(K, "md", GRAN, pa - 0.05, pb + 0.05, zd + 3.0, zd + 3.15, 0, 0.2)
        sg = 1 if w.n[0] * VX[0] + w.n[1] * VX[1] > 0 else -1
        vp = (V_N + 0.6) if sg > 0 else (V_S - 0.6)
        for du in (-2.95, 2.95):                      # teal steel gable portico, 2 posts + 2 rafters + apex node
            with K.tinted(TEAL):
                box(K, "hi", METAL, 55.0 + du - 0.12, 55.0 + du + 0.12, vp - 0.12, vp + 0.12, zd, zd + 3.0)
                bar(K, (55.0 + du, vp), (55.0, vp), zd + 3.0, zd + 4.5, 0.1)
        with K.tinted(TEAL):
            box(K, "hi", METAL, 54.75, 55.25, vp - 0.2, vp + 0.2, zd + 4.4, zd + 5.0)
    hip(K, V_S, V_N, U_B0, U_B1, z_eave_b, z_apex, 0, 0, "v", end=METAL, end_tint=YELLOW)
    # elevator shaft through the hall roof (OSM way/1459372749), louvred top
    with K.tinted((0.8, 0.85, 0.85)):
        box(K, "lo", LOUVRE, 44.31, 47.86, -2.64, 1.35, 10.0, 12.9)
    with K.tinted((0.4, 0.42, 0.45)):
        box(K, "lo", METAL, 44.11, 48.06, -2.84, 1.55, 12.9, 13.3, METAL, METAL)


def pier(K, u, v, z1, s=0.5):
    with K.tinted((0.88, 0.88, 0.88)):
        box(K, "md", CONC, u - s, u + s, v - s, v + s, min(gz(u - s, v - s), gz(u + s, v + s), gz(u - s, v + s), gz(u + s, v - s)), z1)


def landing(K, u0, u1, v0, v1, z):
    box(K, "md", PAVE, u0, u1, v0, v1, z - 0.35, z, PAVE)
    with K.tinted((0.8, 0.8, 0.8)):
        K.poly("md", CONC, rect(u0, u1, v0, v1), z - 0.35, up=False)


def deck(K, v0, v1, skip, gaps):
    """Footbridge deck (lo) at u BR_U0..BR_U1, one end (skip) at the station; railings (hi) along
    both edges except at `gaps` {edge u: [(v0, v1), ...]} where stairs and links join, and across
    the free end."""
    with K.tinted((0.85, 0.85, 0.85)):
        box(K, "lo", CONC, BR_U0, BR_U1, v0, v1, DECK - DECK_T, DECK, bottom=CONC, skip=skip)
    K.poly("lo", PAVE, rect(BR_U0, BR_U1, v0, v1), DECK)
    for u, inset in ((BR_U0, 0.05), (BR_U1, -0.05)):
        edges = [v0 + 0.05] + [x for g in sorted(gaps.get(u, [])) for x in g] + [v1 - 0.05]
        for a, b in zip(edges[::2], edges[1::2]):
            if b - a > 0.3:
                rail(K, (u + inset, a), (u + inset, b), DECK, DECK)
    vend = v1 - 0.05 if 0 in skip else v0 + 0.05
    rail(K, (BR_U0 + 0.05, vend), (BR_U1 - 0.05, vend), DECK, DECK)


def bridges(K):
    zl = (DECK + Z_RAIL) / 2
    # NE bridge (way/206186313) over the NB lanes, to Brentwood Village
    deck(K, V_N, 60.5, (0,), {BR_U1: [(33.9, 35.8), (58.6, 60.5)], BR_U0: [(58.5, 60.5)]})
    for v in (10.5, 38.0, 59.5):
        pier(K, 55.0, v, DECK - DECK_T)
    flight(K, (BR_U1, 34.85), (71.2, 34.1), 1.9, DECK, Z_RAIL)                 # way/196795534
    flight(K, (BR_U1, 59.4), (63.3, 59.2), 1.6, DECK, zl)                      # way/274197521
    landing(K, 63.3, 65.1, 58.4, 63.6, zl)
    pier(K, 64.2, 61.0, zl - 0.35, 0.25)
    flight(K, (63.3, 62.7), (56.8, 63.0), 1.6, zl, Z_RAIL)
    # switchback ramp (way/274197522): two legs and a turn landing
    flight(K, (BR_U0, 59.6), (10.5, 63.3), 2.2, DECK, zl, steps=False)
    landing(K, 8.0, 10.5, 62.2, 67.4, zl)
    flight(K, (10.5, 66.2), (55.0, 63.6), 2.2, zl, Z_RAIL, steps=False)
    for u in (44.0, 33.0, 22.0):
        f = (u - BR_U0) / (10.5 - BR_U0)
        pier(K, u, 59.6 + 3.7 * f, DECK + (zl - DECK) * f - 0.35, 0.2)
        g = (u - 10.5) / (55.0 - 10.5)
        pier(K, u, 66.2 - 2.6 * g, zl + (Z_RAIL - zl) * g - 0.35, 0.2)
    pier(K, 9.25, 64.8, zl - 0.35, 0.25)
    # SW bridge (way/270483740) over the SB lanes to the bus loop
    deck(K, -92.3, V_S, (2,), {BR_U1: [(-53.4, -51.4)], BR_U0: [(-53.4, -51.5), (-91.5, -86.5)]})
    for v in (-9.2, -30.0, -49.0, -71.0, -91.3):
        pier(K, 55.0, v, DECK - DECK_T)
    flight(K, (BR_U0, -52.45), (47.2, -51.9), 1.9, DECK, zl)                  # way/23457818
    landing(K, 45.6, 47.2, -52.9, -50.9, zl)
    pier(K, 46.4, -51.9, zl - 0.35, 0.25)
    flight(K, (45.6, -51.6), (39.6, -51.1), 1.9, zl, Z_RAIL)                  # way/1330535433
    with K.tinted((0.85, 0.85, 0.85)):                                       # link to the elevator
        box(K, "lo", CONC, BR_U1, 59.6, -53.4, -51.4, DECK - DECK_T, DECK, bottom=CONC, skip=(1, 3))
    K.poly("lo", PAVE, rect(BR_U1, 59.6, -53.4, -51.4), DECK)
    for i, w in enumerate(ak.walls(rect(59.6, 64.6, -54.6, -50.2))):          # elevator node/2754981751
        if i == 3:                                   # NW face: street-level lift door [OSM entrance node
            lift_door(K, w)                          # 1.2 m off the face at v -51.5; door inferred]
            continue
        w.quad(K, "lo", CONC, 0, w.L, Z_FOUND, Z_PLAT)
        foot(K, w, CONC, DROP, z=Z_FOUND)
        glazed(K, w, Z_PLAT, 10.5, [DECK])
    hip(K, 59.6, 64.6, -54.6, -50.2, 10.5, 11.9, 2.2, 2.2, "u")               # City 3D roof 12.42 m
    # SW end switchback stair (ways 1330535424, 270483741) [layout inferred]
    flight(K, (BR_U0, -87.3), (47.2, -87.3), 1.6, DECK, zl)
    landing(K, 45.4, 47.2, -91.8, -86.2, zl)
    pier(K, 46.3, -89.0, zl - 0.35, 0.25)
    flight(K, (47.2, -90.7), (BR_U0, -90.7), 1.6, zl, Z_RAIL)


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
    station(K)
    bridges(K)
    check_envelope(K)
    return K


def lift_door(K, w):
    """Bus-loop elevator tower NW face: one lift door at street level (z -0.5), beside the deck link."""
    a, b, z = 1.7, 2.9, Z_RAIL + 0.02
    top = z + 2.7
    foot(K, w, CONC, DROP, z=Z_FOUND)
    for u0, u1 in ((0, a), (b, w.L)):
        w.quad(K, "lo", CONC, u0, u1, Z_FOUND, Z_PLAT)
        glazed(K, w, Z_PLAT, 10.5, [DECK], u0=u0, u1=u1)
    w.quad(K, "lo", CONC, a, b, Z_FOUND, z)
    glazed(K, w, top, 10.5, [DECK], u0=a, u1=b)
    ak.entrance(K, w, a, b, z=z, doors=1, leaf=1.0, head=z + 2.4, top=top, recess=0.3, glass=GLASS,
                frame=(METAL, TEAL), wall=(METAL, TEAL), stone=CONC)


_BW = ak.walls(rect(51.3, 58.7, V_S, V_N))          # block B walls: 0 SW face, 2 NE face
_WA = ak.walls(rect(26.2, 42.0, V_S, V_N))          # hall A: 3 = NW end
_WT = ak.walls(rect(59.6, 64.6, -54.6, -50.2))      # lift tower: 3 = NW face
CAMERAS |= {
    "ent_bridge_SW": (((*_BW[0].p(3.7, 9.0, 0)[:2], 8.4), (*_BW[0].p(3.7, 0, 0)[:2], 8.0), 24.0), (1024, 640)),
    "ent_bridge_NE": (((*_BW[2].p(3.7, 9.0, 0)[:2], 8.4), (*_BW[2].p(3.7, 0, 0)[:2], 8.0), 24.0), (1024, 640)),
    "ent_hall": (((*_WA[3].p(4.5, 10.0, 0)[:2], 1.2), (*_WA[3].p(4.5, 0, 0)[:2], 1.5), 28.0), (1024, 640)),
    "ent_lift": (((*_WT[3].p(2.3, 8.0, 0)[:2], 1.2), (*_WT[3].p(2.3, 0, 0)[:2], 1.2), 26.0), (1024, 640)),
}


def street_ground():
    """shortcut: mk.bake_ao and mk.render_setup put the ground at z = 0, but this model's street is
    at z = -0.5 (viewer contract); wrap both to lower it. Drop when modelkit takes a ground height."""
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
            23457818, 1330535433, 1330535424, 270483741, 1459372749, TRACK_NE, TRACK_SW)


def main(render=True):
    street_ground()
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Brentwood station", osm_ways=[f"way/{w}" for w in OSM_WAYS],
                  notes="Footprints from OSM (ODbL), see refpack/REFS.md. Street/top of rail at z = -0.5, "
                        "platform top 0.99 m over rail; heights from City of Calgary 3D Buildings "
                        "(struct 1371964, 1371963) and photos; bridge deck level from stair step counts.")


if __name__ == "__main__":
    main()
