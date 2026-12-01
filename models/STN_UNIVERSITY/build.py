"""STN_UNIVERSITY: University CTrain station (Calgary, Crowchild Trail NW median) on the shared
trim sheet. Built from models/_tools/build_template.py; references in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/STN_UNIVERSITY/build.py"); result = ns["main"]()

No floor plans: every footprint comes from OpenStreetMap (refpack/osm_overpass.json, ODbL).
Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of platform way/206185225,
projected like the viewer (viewer/src/campus/model.ts). Street and top of rail are z = -0.5 (the viewer
stands trains, cars and trees at y = -0.5); foundations run down to z = -1.0.
"""

import json
import math
import os
import sys

import bmesh
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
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

BLUE = (0.42, 0.56, 0.78)           # blue metal roofs and siding (tints only darken)
ROOF_TINT = (0.48, 0.62, 0.86)
YELLOW = (1.0, 0.8, 0.1)
GREY_CONC = (0.85, 0.85, 0.85)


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


# -------------------------------------------------------------- helpers ----
def tface(B, pts, tile, tint=(1, 1, 1), facing=None, udir=None):
    """Planar polygon (3D pts) on a swatch, or on a stretchable tile: U at real scale along udir
    (default: the first edge), V spread across the face."""
    uvs = B.uv_flat(tile, pts)
    if uvs is None:
        T = mk.TRIM["tiles"][tile]
        b, t = B.strip(tile)
        Pm = np.array(pts, float)
        u = _unit(np.r_[udir, 0, 0][:3] if udir is not None else Pm[1] - Pm[0])
        nrm = _unit(np.cross(Pm[1] - Pm[0], Pm[2] - Pm[0]))
        w = np.cross(nrm, u)
        us = Pm @ u / T["width_m"]
        us -= math.floor(us.min())
        ws = Pm @ w
        fr = (ws - ws.min()) / (np.ptp(ws) or 1)
        uvs = [(float(a), b + float(k) * (t - b)) for a, k in zip(us, fr)]
    f = B.face([tuple(map(float, p)) for p in pts], uvs, tint, facing)
    if len(pts) > 4:
        bmesh.ops.triangulate(B.bm, faces=[f])


def _out(a, b):
    """Horizontal right-hand normal of a->b (outward for CCW rings)."""
    d = _unit(np.subtract(b[:2], a[:2]))
    return (float(d[1]), float(-d[0]), 0.0)


def rail(B, pts3, h=RAIL_H, tile="metal_light", t=0.05, tint=(1, 1, 1)):
    """Railing / thin wall along a 3D polyline (base points), both faces, t thick."""
    for a, b in zip(pts3[:-1], pts3[1:]):
        n = np.array(_out(a, b))
        for s in (1, -1):
            o = n * s * t / 2
            q = [np.add(a, o), np.add(b, o), np.add(b, o) + (0, 0, h), np.add(a, o) + (0, 0, h)]
            tface(B, q, tile, tint, facing=tuple(n * s))


def slab(B, sections, thick, top="concrete", side="white", bottom="grey_mid", rails=(True, True),
         side_tint=(1, 1, 1), floor=None):
    """Sloped or curved walkway: sections = [(left, right)] 3D top-surface points in walking order.
    floor: clamp the underside to >= floor."""
    lo = lambda p: (p[0], p[1], max(p[2] - thick, floor) if floor is not None else p[2] - thick)
    for (l0, r0), (l1, r1) in zip(sections[:-1], sections[1:]):
        tface(B, [r0, r1, l1, l0], top, facing=(0, 0, 1), udir=np.subtract(r0, l0))
        tface(B, [lo(l0), lo(l1), lo(r1), lo(r0)], bottom, facing=(0, 0, -1))
        dl = _out(l1, l0)                       # left edge faces away from the right edge
        tface(B, [lo(l1), lo(l0), l0, l1], side, side_tint, facing=dl)
        dr = _out(r0, r1)
        tface(B, [lo(r0), lo(r1), r1, r0], side, side_tint, facing=dr)
    if rails[0]:
        rail(B, [l for l, _ in sections])
    if rails[1]:
        rail(B, [r for _, r in sections])


def straight(a, b, w):
    """Straight flight/ramp sections from centre a to centre b (3D), width w."""
    d = _unit(np.subtract(b[:2], a[:2]))
    n = np.array([-d[1], d[0]]) * w / 2
    return [((a[0] + n[0], a[1] + n[1], a[2]), (a[0] - n[0], a[1] - n[1], a[2])),
            ((b[0] + n[0], b[1] + n[1], b[2]), (b[0] - n[0], b[1] - n[1], b[2]))]


def column(B, c, w, d, z0, z1, angle=0.0, tile="concrete", tint=GREY_CONC):
    mk.extrude(B, mk.ring(mk.rect(c[0], c[1], w, d, angle)), [(z0, z1, tile, tint)], roof=None)


def hip(B, s0, s1, v0, v1, z0, rise, tile="metal_seam", tint=ROOF_TINT, hip_s0=True, hip_s1=True, fascia=0.25):
    """Hip roof over the (s, v) rectangle, eaves at z0 with a white fascia; ridge along s.
    A non-hipped end gets a gable."""
    box_walls(B, s0, s1, v0, v1, [(z0 - fascia, z0, "white")])
    h = (v1 - v0) / 2
    vm = (v0 + v1) / 2
    r0, r1 = s0 + (h if hip_s0 else 0), s1 - (h if hip_s1 else 0)
    p = lambda s, v, z: (*P(s, v), z)
    zr = z0 + rise
    tface(B, [p(s0, v0, z0), p(s1, v0, z0), p(r1, vm, zr), p(r0, vm, zr)], tile, tint, facing=(0, 0, 1), udir=D)   # west slope
    tface(B, [p(s1, v1, z0), p(s0, v1, z0), p(r0, vm, zr), p(r1, vm, zr)], tile, tint, facing=(0, 0, 1), udir=D)   # east slope
    for s, r, k in ((s0, r0, -1), (s1, r1, 1)):
        face = (float(D[0] * k), float(D[1] * k), 0.0 if r == s else 0.5)
        tri = [p(s, v0, z0), p(r, vm, zr), p(s, v1, z0)] if k < 0 else [p(s, v1, z0), p(r, vm, zr), p(s, v0, z0)]
        tface(B, tri, tile if r != s else "white", tint if r != s else (1, 1, 1), facing=face, udir=N)
    B.poly([P(s0, v0), P(s1, v0), P(s1, v1), P(s0, v1)], z0 - fascia, "white", up=False)   # soffit


def box_walls(B, s0, s1, v0, v1, bands):
    """Walls of an (s, v) rectangle, bands [(z0, z1, tile[, tint])]."""
    ring = mk.ring([P(s0, v0), P(s1, v0), P(s1, v1), P(s0, v1)])
    mk.extrude(B, ring, bands, roof=None)
    return ring


# ---------------------------------------------------------------- BUILD ----
HEIGHT = 11.0           # main ridge of the headhouse roof
ZE = 8.7                # headhouse upper eave (~8.2 m above the platform, scaled from ref1/ref2) [seen]


def platform(B):
    ring = mk.ring(xy(PLATFORM))
    for a, m in ENV:                                         # stay >= 1.5 m from both tracks
        ring = clip(ring, a, m, ENV_HALF + 0.01)
    ring = mk.ring(ring)
    B.poly(ring, PLAT, "concrete")
    mk.extrude(B, ring, [(FOUND, PLAT, "concrete", (0.78, 0.78, 0.78))], roof=None)
    ss = [sv(p)[0] for p in ring]
    s0, s1 = min(ss) + 0.3, max(ss) - 0.3
    for side in (1, -1):                                     # yellow tactile edge strips
        a, b = clampv(P(s0, 20 * side)), clampv(P(s1, 20 * side))
        k = -0.6 * side
        a2, b2 = (a[0] + N[0] * k, a[1] + N[1] * k), (b[0] + N[0] * k, b[1] + N[1] * k)
        B.poly([a, b, b2, a2] if side < 0 else [a, a2, b2, b], PLAT + 0.01, "neutral", tint=YELLOW)
    rail(B, [(*clampv(p), PLAT) for p in xy(1449726007)])    # railing across the north end


def headhouse(B):
    """University station building (way/197609299): two-storey headhouse on the north 22 m of the
    island (upper storey = bridge-level concourse), single-storey brick wing to the south."""
    ss = [sv(p)[0] for p in xy(STATION)]
    sN, sS = min(ss), max(ss)                       # -7.5 .. 32.6 (OSM roof outline)
    sMid = 14.1                                     # end of the wide (two-storey) part in OSM
    # lower storey under the upper box, and the south wing
    box_walls(B, sN + 0.3, sMid, VC - 3.0, VC + 3.0, [(PLAT, 3.3, "brick_punched_red")])
    box_walls(B, sMid, sS - 0.8, VC - 2.6, VC + 2.6, [(PLAT, 3.3, "brick_punched_red")])
    hip(B, sMid, sS, VC - 3.7, VC + 3.7, 3.3, 1.6, hip_s0=False)
    # upper storey: blue siding band, glazing from deck level, white fascia
    sb0, sb1, half = sN + 0.3, sMid, 3.9
    box_walls(B, sb0, sb1, VC - half, VC + half,
              [(3.3, 3.8, "white"), (3.8, DECK + 0.1, "metal_seam", BLUE), (DECK + 0.1, ZE - 0.4, "glass_pale"),
               (ZE - 0.4, ZE, "white")])
    B.poly([P(sb0, VC - half), P(sb1, VC - half), P(sb1, VC + half), P(sb0, VC + half)], 3.3, "white", up=False)
    hip(B, sN - 0.4, sMid + 0.7, VC - 5.0, VC + 5.0, ZE, 2.3)
    # west cross gable with the arched window [seen, ref2]
    c, w, zp = sb0 + 8.2, 3.8, ZE + 2.2           # gable bay a third of the way from the north end [seen ref2]
    vo = VC - 5.0
    slope = 2.3 / 5.0
    vi = vo + (zp - ZE) / slope
    p = lambda s, v, z: (*P(s, v), z)
    tface(B, [p(c + w, vo + 0.05, ZE), p(c, vo + 0.05, zp), p(c - w, vo + 0.05, ZE)], "white",
          facing=(*(-N), 0))
    tface(B, [p(c + w * 0.8, vo, ZE), p(c, vo, zp - 0.4), p(c - w * 0.8, vo, ZE)], "glass_pale",
          facing=(*(-N), 0), udir=D)
    for k in (-1, 1):
        q = [p(c, vo - 0.3, zp), p(c, vi, zp), p(c + k * (w + 0.3), vi, ZE - 0.15), p(c + k * (w + 0.3), vo - 0.3, ZE - 0.15)]
        tface(B, q if k > 0 else q[::-1], "metal_seam", ROOF_TINT, facing=(0, 0, 1), udir=N)


def shelter(B):
    """Glass waiting shelter with a blue hip roof (way/197609298)."""
    pts = xy(SHELTER)[:-1]
    s = [sv(p) for p in pts]
    s0, s1 = min(a for a, _ in s), max(a for a, _ in s)
    v0, v1 = min(b for _, b in s), max(b for _, b in s)
    box_walls(B, s0, s1, v0, v1, [(PLAT, 2.9, "glass_pale")])
    hip(B, s0 - 0.3, s1 + 0.3, v0 - 0.3, v1 + 0.3, 2.9, 0.9)


def bridge(B):
    """Pedestrian bridge over both Crowchild carriageways and the tracks (man_made=bridge way/1329935728):
    deck, girders, railings, piers, west switchback stairs and spiral ramp, east stair and ramp."""
    pick = lambda *pts: [min(xy(BRIDGE), key=lambda q: math.dist(q, p)) for p in pts]   # snap to OSM nodes
    deck = pick((-28.0, -7.0), (-8.3, 3.0), (-8.8, 4.0), (-6.9, 5.0), (-5.2, 5.9), (-0.8, 8.0), (0.7, 8.8),
                (2.5, 9.7), (3.0, 10.5), (24.8, 21.3), (27.3, 22.6), (25.4, 26.0), (23.4, 25.0), (1.4, 14.1),
                (-11.8, 7.4), (-30.9, -2.1), (-36.1, -4.6), (-39.4, -6.3), (-44.4, -8.7), (-41.8, -13.7),
                (-38.7, -12.0), (-33.8, -9.7), (-32.6, -9.3))
    ring = mk.ring(deck)
    B.poly(ring, DECK, "concrete")
    B.poly(ring, DECK - GIRDER, "grey_mid", up=False)
    for W in mk.walls(B, ring):
        W.quad(0, None, DECK - GIRDER, DECK, "cream_precast", tint=GREY_CONC)
    n = {k: v for k, v in zip(("sw", "hh0", "hh1", "hh2", "hh3", "hh4", "hh5", "hh6", "se0", "el0", "el1", "el2",
                               "el3", "nm", "nw0", "nw1", "wl0", "wl1", "wl2", "wl3", "wl4", "wl5", "wl6"), deck)}
    d3 = lambda *keys: [(*n[k], DECK) for k in keys]
    rail(B, d3("el3", "nm", "nw0", "nw1", "wl0", "wl1"))     # north edge (stair B lands at wl2)
    rail(B, d3("wl2", "wl3"))
    rail(B, d3("wl4", "wl5", "wl6", "sw", "hh0"))             # south edge to the headhouse
    rail(B, d3("hh6", "se0", "el0"))
    rail(B, d3("el1", "el2"))
    # piers: west landing, median between SB Crowchild and the west track, between the east track
    # and NB Crowchild, east landing [inferred positions, kept off the roads and the envelope]
    axis = math.degrees(math.atan2(n["el3"][1] - n["nw1"][1], n["el3"][0] - n["nw1"][0]))
    for c in ((-12.9, 4.8), (5.5, 13.8)):
        column(B, c, 0.9, 3.0, FOUND, DECK - GIRDER, axis)
    for c in ((-41.6, -10.6), (-34.6, -7.2), (25.6, 23.8)):
        column(B, c, 0.8, 0.8, FOUND, DECK - GIRDER, axis)

    # west switchback stair (steps ways 197609430/433 then 47470804/197609434) and its mid landing
    zm = (GROUND + DECK) / 2
    def mid(a, b):        # centre line of two parallel step ways: (bottom, top)
        return tuple(np.mean([xy(a)[0], xy(b)[0]], axis=0)), tuple(np.mean([xy(a)[-1], xy(b)[-1]], axis=0))
    a0, a1 = mid(197609430, 197609433)                     # bottom (ground, west) -> top (mid landing)
    b0, b1 = mid(47470804, 197609434)                      # bottom (mid landing) -> top (deck, west tip)
    slab(B, straight((*a0, GROUND), (*a1, zm), 3.0), 0.4, floor=FOUND)
    slab(B, straight((*b0, zm), (*b1, DECK), 3.0), 0.4)
    landing = mk.ring(pick((-36.1, -4.6), (-39.2, 1.7), (-40.3, 2.3), (-41.0, 2.5), (-41.5, 2.4), (-42.9, 1.8),
                           (-41.6, -1.9), (-39.4, -6.3)))
    B.poly(landing, zm, "concrete")
    B.poly(landing, zm - 0.4, "grey_mid", up=False)
    mk.extrude(B, landing, [(zm - 0.4, zm, "white")], roof=None)
    rail(B, [(*q, zm) for q in pick((-36.1, -4.6), (-39.2, 1.7), (-41.0, 2.5), (-42.9, 1.8))])
    for c in ((-40.2, 1.0), (-38.4, -3.6)):
        column(B, c, 0.5, 0.5, FOUND, zm - 0.4)

    # spiral ramp (cycleway way/1329935727): 2 turns, clockwise down from the landing to the ground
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
    slab(B, secs, 0.35, floor=FOUND)
    # the spiral's top section ends on the landing's south edge (OSM), so no connector is needed
    for k in range(4):                                     # columns through both turns
        a = a_top - 2 * math.pi * (k + 0.5) / 4
        frac = ((a_top - a) / (2 * math.pi)) / turns       # first (upper) turn at this angle
        z_top = DECK - (DECK - GROUND) * frac - 0.35
        column(B, (C[0] + r_mid * math.cos(a), C[1] + r_mid * math.sin(a)), 0.5, 0.5, FOUND, z_top)

    # east stair north to Castle Road (steps way/206185226) and ramp south (way/19151034)
    st = xy(206185226)                                     # bottom (north) -> top (landing)
    slab(B, straight((*st[1], DECK), (*st[0], GROUND), 2.4), 0.4, floor=FOUND)
    rp = xy(19151034)                                      # top (landing) -> bottom (south)
    ramp = straight((*rp[0], DECK), (*rp[1], GROUND), 2.6)
    slab(B, ramp, 0.5, floor=FOUND)
    for f in (0.25, 0.55):
        c = np.add(rp[0], np.subtract(rp[1], rp[0]) * f)
        z = DECK - (DECK - GROUND) * f - 0.5
        column(B, c, 0.6, 1.6, FOUND, z, math.degrees(math.atan2(*(np.subtract(rp[1], rp[0]))[::-1])))


def railings(B):
    """Metal railings between the tracks north of the platform (barrier=fence ways), at track level."""
    for w in RAILINGS[:-1]:
        rail(B, [(*clampv(p), GROUND) for p in xy(w)])


def build():
    B = mk.Builder()
    platform(B)
    headhouse(B)
    shelter(B)
    bridge(B)
    railings(B)
    check_envelope(B)
    return B


def check_envelope(B):
    """No vertex below 4.5 m above rail may sit within 1.5 m of a track centre line (OSM polylines)."""
    tracks = [np.array(xy(w)) for w in (TRK_W, TRK_E)]
    bad = []
    for v in B.bm.verts:
        if v.co.z >= ENV_TOP - 1e-3:
            continue
        p = np.array(v.co[:2])
        for t in tracks:
            a, b = t[:-1], t[1:]
            ab = b - a
            k = np.clip(np.einsum("ij,ij->i", p - a, ab) / np.einsum("ij,ij->i", ab, ab), 0, 1)
            if np.min(np.linalg.norm(p - a - ab * k[:, None], axis=1)) < ENV_HALF - 1e-3:
                bad.append(tuple(round(c, 2) for c in v.co))
    assert not bad, f"geometry inside the train envelope: {bad[:8]}"


# ---------------------------------------------------------------- cameras ----
CAMERAS = {
    "walk_sw": (((-60.0, -45.0, 1.2), (0.0, -5.0, 4.0), 24.0), (960, 540)),
    "map_ne": (((150.0, 120.0, 110.0), (0.0, -10.0, 0.0), 35.0), (960, 640)),
}
VIEW_ONLY = {   # cameras matched by eye to view-only photos: renders/view_only/, never committed
    "ref1_bridge_s": (((-16.0, -0.6, DECK + 1.6), (20.3, -35.0, DECK + 7.7), 28.0), (1280, 853)),
    "ref2_west": (((-33.0, -16.0, 6.5), (3.6, -7.2, 5.0), 35.0), (720, 403)),
}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    B = build()
    # mk.bake_ao puts its ground plane at z = 0; our street is z = -0.5, so bake 0.5 m higher
    for v in B.bm.verts:
        v.co.z -= GROUND
    obj = mk.finish(B, CODE)
    for v in obj.data.vertices:
        v.co.z += GROUND
    obj.data.update()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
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
    if render:
        ground, _ = mk.render_setup()
        ground.location.z = GROUND + 0.02           # render ground at street level
        overview = ((-120.0, -110.0, 80.0), (0.0, -8.0, 3.0), 35.0)
        mk.render(os.path.join(OUT, "renders", "overview.png"), overview, (960, 640))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
        for name, (cam, size) in VIEW_ONLY.items():
            mk.render(os.path.join(OUT, "renders", "view_only", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
