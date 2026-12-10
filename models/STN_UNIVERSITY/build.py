"""STN_UNIVERSITY: University CTrain station (Calgary, Crowchild Trail NW median) with library PBR
materials in three LOD tiers (models/_tools/REMODEL.md); references in refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/STN_UNIVERSITY/build.py")["main"]()

No floor plans: every footprint comes from OpenStreetMap (refpack/osm_overpass.json, ODbL).
Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of platform way/206185225,
projected like the viewer (viewer/src/campus/model.ts). Street and top of rail are z = -0.5 (the viewer
stands trains, cars and trees at y = -0.5); foundations run down to z = -1.0.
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

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 0                        # committable reference photos in refs/ (all photos were view-only)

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
GROUND = -0.5           # street = top of rail
FOUND = -1.0            # foundations, piers and stair bases
PLAT = GROUND + 0.99    # S200 floor height above rail = platform top
DECK = 5.6              # bridge deck top = concourse floor (6.1 m above road and rail) [inferred]
GIRDER = 1.0            # deck structure depth -> underside 5.1 m above road and rail
RAIL_H = 1.1            # railing height
ENV_HALF, ENV_TOP = 1.5, GROUND + 4.5    # train dynamic envelope (half width, top)

# ----------------------------------------------------------- materials ----
CONC, PAVE, BRICK = "cf_concrete_grey", "cf_pavement", "cf_brick_red"
BLUE_M, WHITE, GLASS = "cf_ribbed_silver", "cf_trim_white", "cf_glass_clear"   # BLUE_M: blue-tinted roofs, siding
MUL, DARK = "cf_mullion_black", "cf_trim_dark"                                 # frames, railings: dark blue-grey paint [seen sv Jun 2026, commons ref2]; benches
LO_MERGE = {PAVE: CONC, WHITE: CONC, GLASS: BLUE_M, MUL: BLUE_M, DARK: BLUE_M}  # lo: concrete, brick, blue metal
BLUE = (0.5, 0.68, 1.0)             # blue metal roofs and siding (tints only darken)
YELLOW = (1.0, 0.8, 0.1)            # tactile strips on trim white
PLINTH = (0.8, 0.8, 0.8)


# ---------------------------------------------------------------- frame ----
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
# archkit has no sloped walkway, sloped railing or stair flight between two 3D points
# (ak.stairs / ak.railing work off one level), so these stay local.
def rect(s0, s1, v0, v1):
    """CCW ring of an (s, v) rectangle and its walls by side: 'n', 's' (along D), 'w', 'e' (along N)."""
    ring = mk.ring([P(s0, v0), P(s1, v0), P(s1, v1), P(s0, v1)])
    ws = {}
    for w in ak.walls(ring):
        a, b = float(np.dot(w.n, D)), float(np.dot(w.n, N))
        ws["s" if a > 0.7 else "n" if a < -0.7 else "e" if b > 0 else "w"] = w
    return ring, ws


def deck(K, ring, z0, z1, tag="lo"):
    """Walkway plate: concrete edges and soffit, paving on top."""
    with K.tinted(PLINTH):
        ak.prism(K, ring, z0, z1, CONC, tag=tag)
        K.poly(tag, CONC, ring, z0, up=False)
    K.poly(tag, PAVE, ring, z1)


def rail3(K, pts3, h=RAIL_H, post=1.5, t=0.05):
    """Sloped railing (hi): a t x t top bar following a 3D base polyline at +h, posts every ~post m."""
    up = np.array([0.0, 0.0, 1.0])
    for j, (a, b) in enumerate(zip(pts3[:-1], pts3[1:])):
        d = _unit(np.subtract(b[:2], a[:2]))
        n = np.array([d[1], -d[0], 0.0]) * t / 2                      # horizontal side offset
        ca, cb = ([q - n, q + n, q + n + up * t, q - n + up * t] for q in (np.add(a, (0, 0, h - t)), np.add(b, (0, 0, h - t))))
        for i, f in ((0, (0, 0, -1)), (1, n), (2, (0, 0, 1)), (3, -n)):
            K.face("hi", MUL, [ca[i], cb[i], cb[(i + 1) % 4], ca[(i + 1) % 4]], f)
        k = max(1, round(math.dist(a[:2], b[:2]) / post))
        for i in range(k + (j == len(pts3) - 2)):
            p = np.add(a, np.subtract(b, a) * i / k)
            w = ak.Wall(tuple(p[:2]), tuple(p[:2] + d * 0.04))
            w.box(K, "hi", MUL, -0.02, 0.02, p[2], p[2] + h - t, -0.02, 0.02, back=True)   # centred: off riser planes


def walkway(K, secs, thick, tag, floor=FOUND):
    """Sloped or curved walkway: secs = [(left, right)] 3D top-surface points in walking order;
    underside clamped to >= floor; railings (hi) on both edges."""
    lo = lambda p: (p[0], p[1], max(p[2] - thick, floor))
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


def column(K, c, w, d, z0, z1, angle=0.0, tag="md"):
    with K.tinted(PLINTH):
        ak.prism(K, mk.ring(mk.rect(c[0], c[1], w, d, angle)), z0, z1, CONC, tag=tag)


def hip(K, s0, s1, v0, v1, z0, rise, hip_s0=True, fascia=0.25):
    """Blue hip roof over the (s, v) rectangle, eaves at z0, white soffit (lo) and fascia (md);
    ridge along s. hip_s0=False: the north end stops flat against a taller wall (no gable face)."""
    h, vm, zr = (v1 - v0) / 2, (v0 + v1) / 2, z0 + rise
    r0, r1 = s0 + (h if hip_s0 else 0), s1 - h
    p = lambda s, v, z: (*P(s, v), z)
    with K.tinted(BLUE):
        K.face("lo", BLUE_M, [p(s0, v0, z0), p(s1, v0, z0), p(r1, vm, zr), p(r0, vm, zr)], (0, 0, 1))
        K.face("lo", BLUE_M, [p(s1, v1, z0), p(s0, v1, z0), p(r0, vm, zr), p(r1, vm, zr)], (0, 0, 1))
        K.face("lo", BLUE_M, [p(s1, v0, z0), p(r1, vm, zr), p(s1, v1, z0)], (*D, 0.5))
        if hip_s0:
            K.face("lo", BLUE_M, [p(s0, v0, z0), p(r0, vm, zr), p(s0, v1, z0)], (*-D, 0.5))
    ring, ws = rect(s0, s1, v0, v1)
    K.poly("lo", WHITE, ring, z0, up=False)
    for side, w in ws.items():
        if side != "n" or hip_s0:
            w.box(K, "md", WHITE, -0.05, w.L, z0 - fascia, z0, 0, 0.05, back=True)


def bench(K, s, v):
    """Platform bench (hi): seat, back, two legs, long side along s."""
    w = ak.Wall(P(s - 0.9, v), P(s + 0.9, v))
    w.box(K, "hi", DARK, 0, 1.8, PLAT + 0.42, PLAT + 0.47, -0.22, 0.22, back=True)
    w.box(K, "hi", DARK, 0, 1.8, PLAT + 0.47, PLAT + 0.85, 0.16, 0.21, back=True)
    for u in (0.12, 1.62):
        w.box(K, "hi", DARK, u, u + 0.06, PLAT, PLAT + 0.42, -0.2, 0.2, back=True)


# ---------------------------------------------------------------- BUILD ----
ZE = 8.7                # headhouse upper eave (~8.2 m above the platform, scaled from ref1/ref2) [seen]


def platform(K):
    ring = mk.ring(xy(PLATFORM))
    for a, m in ENV:                                         # stay >= 1.5 m from both tracks
        ring = clip(ring, a, m, ENV_HALF + 0.01)
    ring = mk.ring(ring)
    K.poly("lo", PAVE, ring, PLAT)
    with K.tinted(PLINTH):
        ak.prism(K, ring, FOUND, PLAT, CONC)
    ss = [sv(p)[0] for p in ring]
    s0, s1 = min(ss) + 0.3, max(ss) - 0.3
    with K.tinted(YELLOW):
        for side in (1, -1):                                 # tactile edge strips
            a, b = clampv(P(s0, 20 * side)), clampv(P(s1, 20 * side))
            k = -0.6 * side
            a2, b2 = (a[0] + N[0] * k, a[1] + N[1] * k), (b[0] + N[0] * k, b[1] + N[1] * k)
            K.poly("md", WHITE, mk.ring([a, b, b2, a2]), PLAT + 0.015)
    ak.railing(K, [clampv(p) for p in xy(1449726007)], PLAT, MUL, RAIL_H)    # across the north end
    return s1


def loc(w, s, v):
    """Wall-local u of the model point P(s, v)."""
    return float(np.dot(np.array(P(s, v)) - np.array(w.a), np.array(w.t)))


def south_door(K, w):
    """South end of the brick wing [OSM entrance node at s 32.5, v 0.2, 0.7 m off the wall; door inferred]:
    one glazed pair under a transom, dark frame [inferred]."""
    c = loc(w, 31.8, VC + 0.1)
    a, b = c - 1.1, c + 1.1
    top = PLAT + 2.6
    w.quad(K, "lo", BRICK, 0, a, PLAT, 3.3)
    w.quad(K, "lo", BRICK, b, w.L, PLAT, 3.3)
    w.quad(K, "lo", BRICK, a, b, top, 3.3)
    ak.entrance(K, w, a, b, z=PLAT, doors=2, leaf=0.95, head=PLAT + 2.2, top=top, recess=0.2, glass=GLASS,
                frame=MUL, wall=BRICK, stone=CONC)


def headhouse(K):
    """University station building (way/197609299): two-storey headhouse on the north 22 m of the
    island (upper storey = bridge-level concourse), single-storey brick wing to the south."""
    ss = [sv(p)[0] for p in xy(STATION)]
    sN, sS = min(ss), max(ss)                       # -7.5 .. 32.6 (OSM roof outline)
    sMid = 14.1                                     # end of the wide (two-storey) part in OSM
    # brick lower storey under the upper box, and the south wing (its north wall is inside the box)
    # grouped tall panes: ~2.2 m groups with thin mullions, nearly floor to eave [seen commons ref2, rhythm approximate]
    win = lambda w: ak.grid(ak.spaced(w.L, 2.2, 3.4, 1.0), [(PLAT + 0.5, PLAT + 2.2)])
    for (s0, s1, half), skip in (((sN + 0.3, sMid, 3.0), ""), ((sMid, sS - 0.8, 2.6), "n")):
        for side, w in rect(s0, s1, VC - half, VC + half)[1].items():
            if side == "w" and half == 3.0:     # lower-storey glazed door pair, right end of the headhouse part [seen commons ref2; leaf 0.9 inferred]
                c = loc(w, 11.3, VC - 3.0)
                a, b, top = c - 1.0, c + 1.0, PLAT + 2.4
                ops = win(w)
                for u0, u1 in ((0.0, a), (b, w.L)):
                    ak.punched(K, w, PLAT, 3.3, BRICK, [o for o in ops if u0 <= o[0] and o[1] <= u1], GLASS,
                               depth=0.12, mullion=1.1, sill=CONC, u0=u0, u1=u1)
                w.quad(K, "lo", BRICK, a, b, top, 3.3)
                ak.entrance(K, w, a, b, z=PLAT, doors=2, leaf=0.9, head=top - 0.3, top=top, recess=0.2, glass=GLASS,
                            frame=MUL, wall=BRICK, stone=CONC)
            elif side in "ew":
                ak.punched(K, w, PLAT, 3.3, BRICK, win(w), GLASS, depth=0.12, mullion=1.1, sill=CONC)
            elif side == "s" and half == 2.6:
                south_door(K, w)
            elif side != skip:
                w.quad(K, "lo", BRICK, 0, w.L, PLAT, 3.3)
    hip(K, sMid, sS, VC - 3.7, VC + 3.7, 3.3, 1.6, hip_s0=False)
    # upper storey: white band, blue siding, glazing from deck level (frames md, mullions hi), white band
    ring, ws = rect(sN + 0.3, sMid, VC - 3.9, VC + 3.9)
    z0, z1 = DECK + 0.1, ZE - 0.4
    for side, w in ws.items():
        holes = []
        if side == "n":     # bridge entrances [OSM nodes layer 1 at v -2.1 and 2.8 on this face; look inferred]
            holes = sorted((loc(w, sN + 0.3, v) - 1.0, loc(w, sN + 0.3, v) + 1.0) for v in (-2.1, 2.8))
        w.quad(K, "lo", WHITE, 0, w.L, 3.3, 3.8)
        edges = [0.0] + [x for h in holes for x in h] + [w.L]
        runs = list(zip(edges[::2], edges[1::2]))
        with K.tinted(BLUE):
            for a, b in runs:
                w.quad(K, "lo", BLUE_M, a, b, 3.8, z0)
            for a, b in holes:
                w.quad(K, "lo", BLUE_M, a, b, 3.8, DECK)
        for a, b in runs:
            ak.curtain(K, w, z0, z1, GLASS, MUL, a, b, mullion=b - a)
        ak.piers(K, w, [u for u, _ in ak.spaced(w.L, 0.0, 1.5, 0.7) if not any(a - 0.1 < u < b + 0.1 for a, b in holes)],
                 0.05, z0 + 0.06, z1 - 0.06, 0.08, MUL, tag="hi")
        w.quad(K, "lo", WHITE, 0, w.L, z1, ZE)
        if side == "w":     # recessed balcony band: white rail cap over the blue siding, north part [seen commons ref2, low confidence]
            w.box(K, "md", WHITE, 0.0, 0.4 * w.L, 4.55, 4.65, 0.0, 0.14)
        for a, b in holes:
            ak.entrance(K, w, a, b, z=DECK, doors=2, leaf=0.9, head=z1 - 0.4, top=z1, recess=0.25, glass=GLASS,
                        frame=MUL, wall=WHITE, stone=CONC)
    K.poly("lo", WHITE, ring, 3.3, up=False)       # soffit of the overhang
    hip(K, sN - 0.4, sMid + 0.7, VC - 5.0, VC + 5.0, ZE, 2.3)
    # west cross gable with the arched window [seen, ref2], a third of the way from the north end
    c, w, zp = sN + 0.3 + 8.2, 3.8, ZE + 2.2
    vo, west = VC - 5.0, (*-N, 0)
    vi = vo + (zp - ZE) / (2.3 / 5.0)
    p = lambda s, v, z: (*P(s, v), z)
    K.face("lo", WHITE, [p(c + w, vo + 0.05, ZE), p(c, vo + 0.05, zp), p(c - w, vo + 0.05, ZE)], west)
    K.face("lo", GLASS, [p(c + w * 0.8, vo, ZE), p(c, vo, zp - 0.4), p(c - w * 0.8, vo, ZE)], west)
    with K.tinted(BLUE):
        for k in (-1, 1):
            K.face("lo", BLUE_M, [p(c, vo - 0.3, zp), p(c, vi, zp), p(c + k * (w + 0.3), vi, ZE - 0.15),
                                  p(c + k * (w + 0.3), vo - 0.3, ZE - 0.15)], (0, 0, 1))


def shelter(K):
    """Glass waiting shelter (way/197609298): glass (lo), frames (md), blue hip roof."""
    s = [sv(p) for p in xy(SHELTER)[:-1]]
    s0, s1 = min(a for a, _ in s), max(a for a, _ in s)
    v0, v1 = min(b for _, b in s), max(b for _, b in s)
    for w in rect(s0, s1, v0, v1)[1].values():
        ak.curtain(K, w, PLAT, 2.9, GLASS, MUL, mullion=1.2, transoms=[PLAT + 0.9])
    hip(K, s0 - 0.3, s1 + 0.3, v0 - 0.3, v1 + 0.3, 2.9, 0.9)
    return s0, s1, (v0 + v1) / 2


def bridge(K):
    """Pedestrian bridge over both Crowchild carriageways and the tracks (man_made=bridge way/1329935728):
    deck, girders, railings, piers, west switchback stairs and spiral ramp, east stair and ramp."""
    pick = lambda *pts: [min(xy(BRIDGE), key=lambda q: math.dist(q, p)) for p in pts]   # snap to OSM nodes
    plate = pick((-28.0, -7.0), (-8.3, 3.0), (-8.8, 4.0), (-6.9, 5.0), (-5.2, 5.9), (-0.8, 8.0), (0.7, 8.8),
                 (2.5, 9.7), (3.0, 10.5), (24.8, 21.3), (27.3, 22.6), (25.4, 26.0), (23.4, 25.0), (1.4, 14.1),
                 (-11.8, 7.4), (-30.9, -2.1), (-36.1, -4.6), (-39.4, -6.3), (-44.4, -8.7), (-41.8, -13.7),
                 (-38.7, -12.0), (-33.8, -9.7), (-32.6, -9.3))
    deck(K, mk.ring(plate), DECK - GIRDER, DECK)
    n = {k: v for k, v in zip(("sw", "hh0", "hh1", "hh2", "hh3", "hh4", "hh5", "hh6", "se0", "el0", "el1", "el2",
                               "el3", "nm", "nw0", "nw1", "wl0", "wl1", "wl2", "wl3", "wl4", "wl5", "wl6"), plate)}
    for keys in (("el3", "nm", "nw0", "nw1", "wl0", "wl1"), ("wl2", "wl3"),    # north edge (stair B lands at wl2)
                 ("wl4", "wl5", "wl6", "sw", "hh0"), ("hh6", "se0", "el0"), ("el1", "el2")):
        ak.railing(K, [n[k] for k in keys], DECK, MUL, RAIL_H)
    # piers (main structure, lo): west landing, median between SB Crowchild and the west track, between
    # the east track and NB Crowchild, east landing [inferred positions, kept off the roads and the envelope]
    axis = math.degrees(math.atan2(n["el3"][1] - n["nw1"][1], n["el3"][0] - n["nw1"][0]))
    for c in ((-12.9, 4.8), (5.5, 13.8)):
        column(K, c, 0.9, 3.0, FOUND, DECK - GIRDER, axis, "lo")
    for c in ((-41.6, -10.6), (-34.6, -7.2), (25.6, 23.8)):
        column(K, c, 0.8, 0.8, FOUND, DECK - GIRDER, axis, "lo")

    # west switchback stair (steps ways 197609430/433 then 47470804/197609434) and its mid landing
    zm = (GROUND + DECK) / 2
    def mid(a, b):        # centre line of two parallel step ways: (bottom, top)
        return tuple(np.mean([xy(a)[0], xy(b)[0]], axis=0)), tuple(np.mean([xy(a)[-1], xy(b)[-1]], axis=0))
    a0, a1 = mid(197609430, 197609433)                     # bottom (ground, west) -> top (mid landing)
    b0, b1 = mid(47470804, 197609434)                      # bottom (mid landing) -> top (deck, west tip)
    flight(K, (*a0, GROUND), (*a1, zm), 3.0)
    flight(K, (*b0, zm), (*b1, DECK), 3.0)
    landing = pick((-36.1, -4.6), (-39.2, 1.7), (-40.3, 2.3), (-41.0, 2.5), (-41.5, 2.4), (-42.9, 1.8),
                   (-41.6, -1.9), (-39.4, -6.3))
    deck(K, mk.ring(landing), zm - 0.4, zm)
    ak.railing(K, pick((-36.1, -4.6), (-39.2, 1.7), (-41.0, 2.5), (-42.9, 1.8)), zm, MUL, RAIL_H)
    for c in ((-40.2, 1.0), (-38.4, -3.6)):
        column(K, c, 0.5, 0.5, FOUND, zm - 0.4)

    # spiral ramp (cycleway way/1329935727): 2 turns, clockwise down from the landing to the ground (lo)
    sp = np.array(xy(1329935727))
    C = sp.mean(axis=0)
    r_mid = float(np.mean(np.linalg.norm(sp - C, axis=1)))
    r_in, r_out = r_mid - 1.2, r_mid + 1.2
    a_top = math.atan2(*(sp[0] - C)[::-1])
    nseg, turns = 36, 2
    secs = []
    for i in range(nseg + 1):
        a = a_top - 2 * math.pi * turns * i / nseg
        z = DECK - (DECK - GROUND) * i / nseg
        cs, sn = math.cos(a), math.sin(a)
        secs.append(((C[0] + r_out * cs, C[1] + r_out * sn, z), (C[0] + r_in * cs, C[1] + r_in * sn, z)))  # clockwise: outer edge on the left
    walkway(K, secs, 0.35, "lo")
    # the spiral's top section ends on the landing's south edge (OSM), so no connector is needed
    for k in range(4):                                     # columns through both turns
        a = a_top - 2 * math.pi * (k + 0.5) / 4
        frac = ((a_top - a) / (2 * math.pi)) / turns       # first (upper) turn at this angle
        z_top = DECK - (DECK - GROUND) * frac - 0.35
        column(K, (C[0] + r_mid * math.cos(a), C[1] + r_mid * math.sin(a)), 0.5, 0.5, FOUND, z_top)

    # east stair north to Castle Road (steps way/206185226) and ramp south (way/19151034)
    st = xy(206185226)                                     # bottom (north) -> top (landing)
    flight(K, (*st[0], GROUND), (*st[1], DECK), 2.4)
    rp = xy(19151034)                                      # top (landing) -> bottom (south)
    walkway(K, straight((*rp[0], DECK), (*rp[1], GROUND), 2.6), 0.5, "lo")
    for f in (0.25, 0.55):
        c = np.add(rp[0], np.subtract(rp[1], rp[0]) * f)
        z = DECK - (DECK - GROUND) * f - 0.5
        column(K, c, 0.6, 1.6, FOUND, z, math.degrees(math.atan2(*(np.subtract(rp[1], rp[0]))[::-1])))


def railings(K):
    """Metal railings between the tracks north of the platform (barrier=fence ways), at track level."""
    for w in RAILINGS[:-1]:
        ak.railing(K, [clampv(p) for p in xy(w)], GROUND, MUL, RAIL_H)


def build():
    K = ak.Kit()
    s_end = platform(K)
    headhouse(K)
    s0, s1, vm = shelter(K)
    for s in (s0 - 2.5, s1 + 2.5, s1 + 12.0, s_end - 6.0):           # benches on the open platform [inferred]
        bench(K, s, vm)
    bridge(K)
    railings(K)
    check_envelope(K)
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
    "walk_sw": (((-60.0, -45.0, 1.2), (0.0, -5.0, 4.0), 24.0), (960, 540)),
    "map_ne": (((150.0, 120.0, 110.0), (0.0, -10.0, 0.0), 35.0), (960, 640)),
}
CAMERAS |= {
    "ent_N": (((*P(-7.2 - 9.0, 0.4), DECK + 1.7), (*P(-7.2, 0.4), DECK + 1.5), 26.0), (1024, 640)),
    "ent_Wd": (((*P(11.3, VC - 12.0), PLAT + 1.7), (*P(11.3, VC - 3.0), PLAT + 1.4), 26.0), (1024, 640)),
    "ent_S": (((*P(36.3, VC + 2.0), PLAT + 1.7), (*P(31.8, VC + 0.1), PLAT + 1.5), 26.0), (1024, 640)),
}
VIEWS = {   # cameras matched by eye to view-only photos: renders/view_only/, only with MK_CAMS
    "ref1_bridge_s": (((-16.0, -0.6, DECK + 1.6), (20.3, -35.0, DECK + 7.7), 28.0), (1280, 853)),
    # Street View UC Geospatial Jun 2026, https://www.google.com/maps/@51.0799289,-114.1237568,1123a,80y,90h,90t
    "sv_w_mid": ak.sv_cam((-114.1237568 - LON0) * KX, (51.0799289 - LAT0) * KY, GROUND + 2.0, 90, 0, 80, (1280, 577)),
    "ref2_west": (((-33.0, -16.0, 6.5), (3.6, -7.2, 5.0), 35.0), (720, 403)),
}


# ----------------------------------------------------------------- pipeline ----
def main(render=True):
    # modelkit's AO and render grounds sit at z = 0; our street is z = -0.5: lift each tier 0.5 m
    # while its AO bakes, and drop the render ground to street level (local wrappers, restored after).
    bake, setup = mk.bake_ao, mk.render_setup

    def bake_at_street(ob, *a, **kw):
        ob.location.z = -GROUND
        try:
            return bake(ob, *a, **kw)
        finally:
            ob.location.z = 0.0

    def setup_at_street(*a, **kw):
        objs = setup(*a, **kw)
        objs[0].location.z = GROUND + 0.02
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
                      levels={"street_and_rail_z": GROUND, "platform_z": PLAT, "deck_z": DECK,
                              "foundation_z": FOUND})
    finally:
        mk.bake_ao, mk.render_setup = bake, setup


if __name__ == "__main__":
    main()
