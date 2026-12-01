"""STN_BRENTWOOD (Brentwood CTrain station) mobile exterior on the shared trim sheet.
Pipeline: models/_tools/TEMPLATE.md, adapted for a station (no floor plans: every footprint is
OpenStreetMap, saved raw in refpack/osm_overpass.json; see refpack/REFS.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/STN_BRENTWOOD/build.py"); result = ns["main"]()
Outputs: STN_BRENTWOOD.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.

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
import mathutils  # noqa: E402
import modelkit as mk  # noqa: E402
import numpy as np  # noqa: E402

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

# Cameras: name -> ((loc, target, lens_mm), (w, h)). View-only photos: renders go to renders/view_only/.
CAMERAS = {
    "view_only/p5_bridge_nw": ((P(52.9, 22.0, 8.6), P(-47.0, 16.0, 18.6), 28.0), (768, 512)),
    "view_only/p2_sw_bridge": ((P(54.0, -30.0, 8.6), P(-27.9, 27.4, 2.3), 41.0), (768, 572)),
    "view_only/p1_entrance": ((P(55.0, 13.0, 8.3), P(55.0, 0.0, 10.6), 25.0), (768, 572)),
    "view_only/top": (((P(5.0, -10.0, 0)[0], P(5.0, -10.0, 0)[1] - 1, 1300.0), (*P(5.0, -10.0, 0)[:2], 0.0), 300.0), (640, 640)),
}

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

TEAL = (0.30, 0.55, 0.55)       # painted steel frames, railings (neutral x tint)
YELLOW = (0.93, 0.78, 0.38)     # gable panels (2026 photo)
GRANITE = (0.85, 0.72, 0.72)    # red granite base (brick_red x tint)
W = (1, 1, 1)


def tface(B, pts, tile, tint=W, facing=None):
    """Quad (p0 p1 bottom, p2 p3 top) or triangle (p0 p1 base, apex) on a trim tile at real
    scale along p0-p1; V stretched over the face (sloped roofs, stairs, railings)."""
    if tile in mk.TRIM["swatches"]:
        uvs = B.uv_flat(tile, pts)
    else:
        b, t = B.strip(tile)
        L = math.dist(pts[0], pts[1]) / mk.TRIM["tiles"][tile]["width_m"]
        uvs = [(0, b), (L, b), (L, t), (0, t)] if len(pts) == 4 else [(0, b), (L, b), (L / 2, t)]
    B.face(pts, uvs, tint, facing)


def rect(u0, u1, v0, v1):
    return [P(u0, v0, 0)[:2], P(u1, v0, 0)[:2], P(u1, v1, 0)[:2], P(u0, v1, 0)[:2]]


def box(B, u0, u1, v0, v1, z0, z1, side, top=None, bottom=None, tint=W):
    r = rect(u0, u1, v0, v1)
    mk.extrude(B, r, [(z0, z1, side, tint)], roof=None)
    if top:
        B.poly(r, z1, top, tint=tint)
    if bottom:
        B.poly(r, z0, bottom, up=False, tint=tint)


def slab(B, a, b, w, za, zb, t=0.35, top="concrete", side="grey_mid", bottom="grey_mid"):
    """Sloped slab (stair flight, ramp) from a to b (u, v), walking surface za -> zb."""
    du, dv = b[0] - a[0], b[1] - a[1]
    L = math.hypot(du, dv)
    nu, nv = -dv / L * w / 2, du / L * w / 2              # half-width, to the left of a->b
    aL, aR = (a[0] + nu, a[1] + nv), (a[0] - nu, a[1] - nv)
    bL, bR = (b[0] + nu, b[1] + nv), (b[0] - nu, b[1] - nv)
    tface(B, [P(*aR, za), P(*bR, zb), P(*bL, zb), P(*aL, za)], top, facing=(0, 0, 1))
    tface(B, [P(*aR, za - t), P(*bR, zb - t), P(*bL, zb - t), P(*aL, za - t)], bottom, facing=(0, 0, -1))
    tface(B, [P(*aR, za - t), P(*bR, zb - t), P(*bR, zb), P(*aR, za)], side, facing=vec(-nu, -nv))
    tface(B, [P(*bL, zb - t), P(*aL, za - t), P(*aL, za), P(*bL, zb)], side, facing=vec(nu, nv))
    for (p, q, z, s) in ((aL, aR, za, -1), (bR, bL, zb, 1)):
        tface(B, [P(*p, z - t), P(*q, z - t), P(*q, z), P(*p, z)], side, facing=vec(du * s, dv * s))


def rail(B, a, b, za, zb, h=1.1, tint=TEAL, post=4.0):
    """Open railing a -> b (u, v), base za -> zb: kick plate, top rail and posts, all
    double-faced (backface culling). The gap between them stays open."""
    du, dv = b[0] - a[0], b[1] - a[1]
    L = math.hypot(du, dv)
    nu, nv = -dv / L * 0.03, du / L * 0.03
    eu, ev = du / L * 0.04, dv / L * 0.04
    for s in (1, -1):
        p, q = (a[0] + s * nu, a[1] + s * nv), (b[0] + s * nu, b[1] + s * nv)
        for z0, z1 in ((0.0, 0.18), (h - 0.1, h)):
            tface(B, [P(*p, za + z0), P(*q, zb + z0), P(*q, zb + z1), P(*p, za + z1)], "neutral", tint, facing=vec(s * nu, s * nv))
        for i in range(int(L // post) + 1):
            f = min(i * post / L, 1.0)
            c = (p[0] + du * f, p[1] + dv * f)
            zc = za + (zb - za) * f
            tface(B, [P(c[0] - eu, c[1] - ev, zc), P(c[0] + eu, c[1] + ev, zc), P(c[0] + eu, c[1] + ev, zc + h), P(c[0] - eu, c[1] - ev, zc + h)],
                  "neutral", tint, facing=vec(s * nu, s * nv))


def flight(B, a, b, w, za, zb, rails=True):
    slab(B, a, b, w, za, zb)
    if rails:
        du, dv = b[0] - a[0], b[1] - a[1]
        L = math.hypot(du, dv)
        nu, nv = -dv / L * w / 2, du / L * w / 2
        for s in (1, -1):
            rail(B, (a[0] + s * nu, a[1] + s * nv), (b[0] + s * nu, b[1] + s * nv), za, zb)


def hip(B, s0, s1, t0, t1, ze, zr, ins0, ins1, axis, tile, tint=W, end_tile=None, end_tint=W):
    """Hip roof over s0..s1 x t0..t1, ridge along s (axis 'u' or 'v') at mid t, ze -> zr;
    ins0/ins1 = ridge inset at the s ends (0 = vertical gable end, built with end_tile)."""
    Q = (lambda s, t, z: P(s, t, z)) if axis == "u" else (lambda s, t, z: P(t, s, z))
    F = (lambda s, t, z: vec(s, t, z)) if axis == "u" else (lambda s, t, z: vec(t, s, z))
    tc = (t0 + t1) / 2
    r0, r1 = s0 + ins0, s1 - ins1
    tface(B, [Q(s0, t0, ze), Q(s1, t0, ze), Q(r1, tc, zr), Q(r0, tc, zr)], tile, tint, F(0, -1, 1))
    tface(B, [Q(s1, t1, ze), Q(s0, t1, ze), Q(r0, tc, zr), Q(r1, tc, zr)], tile, tint, F(0, 1, 1))
    for s, r, d, ins in ((s0, r0, -1, ins0), (s1, r1, 1, ins1)):
        et, ec = (tile, tint) if ins > 0 else (end_tile or tile, end_tint)
        tface(B, [Q(s, t0, ze), Q(s, t1, ze), Q(r, tc, zr)], et, ec, F(d, 0, 1))


def platform(B):
    us = [U_NW, -60, -40, -20, 0, 20, 40, U_SE]
    sw = [(u, track_v(T_SW, u) + EDGE) for u in us]
    ne = [(u, track_v(T_NE, u) - EDGE) for u in us]
    ring = [P(u, v, 0)[:2] for u, v in sw + ne[::-1]]
    mk.extrude(B, mk.ring(ring), [(Z_FOUND, Z_PLAT, "concrete", (0.9, 0.9, 0.9))], roof=None)
    # top: 0.6 m yellow safety strips along both edges, concrete between
    sw_in = [(u, v + 0.6) for u, v in sw]
    ne_in = [(u, v - 0.6) for u, v in ne]
    for a, b, tile, tint in ((sw, sw_in, "neutral", YELLOW), (ne_in, ne, "neutral", YELLOW), (sw_in, ne_in, "concrete", W)):
        B.poly(mk.ring([P(u, v, 0)[:2] for u, v in a + b[::-1]]), Z_PLAT, tile, tint=tint)


def canopy(B):
    """Barrel-vault glass canopy on teal posts over the SE half (OSM shelter way/206186312)."""
    u0, u1 = -26.06, 26.2
    us = np.linspace(u0, u1, 9)
    vs = max(track_v(T_SW, u) for u in us) + EDGE + 0.35     # stays > ENV from the track
    vn = min(track_v(T_NE, u) for u in us) - EDGE - 0.35
    ze, rise, n = Z_PLAT + 3.2, 1.0, 6
    prof = [(vs + (vn - vs) * i / n, ze + rise * (1 - (2 * i / n - 1) ** 2)) for i in range(n + 1)]
    for (va, za), (vb, zb) in zip(prof, prof[1:]):
        tface(B, [P(u0, va, za), P(u1, va, za), P(u1, vb, zb), P(u0, vb, zb)], "curtain_green", W, (0, 0, 1))
        tface(B, [P(u0, va, za), P(u1, va, za), P(u1, vb, zb), P(u0, vb, zb)], "neutral", TEAL, (0, 0, -1))
    for v, s in ((vs, -1), (vn, 1)):               # eave fascia, both faces
        for f in (s, -s):
            tface(B, [P(u0, v, ze - 0.45), P(u1, v, ze - 0.45), P(u1, v, ze), P(u0, v, ze)], "neutral", TEAL, vec(0, f))
    for u in np.arange(u0 + 1.5, u1, 7.1):
        for v in (vs + 0.6, vn - 0.6):
            box(B, u - 0.12, u + 0.12, v - 0.12, v + 0.12, Z_PLAT, ze - 0.45, "neutral", tint=TEAL)
    box(B, u0, u0 + 0.15, vs, vn, ze - 0.45, ze, "neutral", tint=TEAL)  # NW end beam


def station(B):
    """Glass station hall (OSM way/206186310) between the tracks, stairs and escalators inside."""
    z_eave_a, z_eave_b, z_apex = 9.4, 12.8, 16.37   # apex: City 3D Buildings rooftop 16.87 m over TOR
    base = Z_PLAT + 0.6
    # hall A (NW): one glass storey, lean-to glass roof all round, glass clerestory, hip roof
    z_aisle, z_clere, z_top, vi = Z_PLAT + 4.3, Z_PLAT + 5.8, Z_PLAT + 8.4, 2.5
    mk.extrude(B, rect(U_A, U_T, V_S, V_N), [(Z_PLAT, base, "brick_red", GRANITE), (base, z_aisle, "glass_pale")], roof=None)
    o = [(U_A, V_S), (U_T, V_S), (U_T, V_N), (U_A, V_N)]
    i = [(U_A + 2.0, -vi), (U_T, -vi), (U_T, vi), (U_A + 2.0, vi)]
    for k, f in ((0, vec(0, -1, 1)), (2, vec(0, 1, 1)), (3, vec(-1, 0, 1))):    # SE side butts block T
        a, b = o[k], o[(k + 1) % 4]
        c, d = i[(k + 1) % 4], i[k]
        tface(B, [P(*a, z_aisle), P(*b, z_aisle), P(*c, z_clere), P(*d, z_clere)], "curtain_green", W, f)
    mk.extrude(B, rect(U_A + 2.0, U_T, -vi, vi), [(z_clere, z_top, "glass_pale")], roof=None)
    hip(B, U_A + 2.0, U_T, -vi, vi, z_top, z_top + 1.4, 2.5, 0, "u", "curtain_green")
    # block T (escalators up to the bridge) and wing C: full-height glass, hip roofs
    for u0, u1 in ((U_T, U_B0), (U_B1, U_SE)):
        mk.extrude(B, rect(u0, u1, V_S, V_N), [(Z_PLAT, base, "brick_red", GRANITE),
                                                (base, (base + z_eave_a) / 2, "glass_pale"),
                                                ((base + z_eave_a) / 2, z_eave_a, "glass_pale")], roof=None)
    hip(B, U_T, U_B0, V_S, V_N, z_eave_a, z_eave_a + 1.8, 4.5, 0, "u", "curtain_green")
    hip(B, V_S, V_N, U_B1, U_SE, z_eave_a, z_eave_a + 1.4, 1.85, 1.85, "v", "curtain_green")
    # gable block B: bridge entrances on the NE and SW faces
    for Wl in mk.walls(B, mk.ring(rect(U_B0, U_B1, V_S, V_N))):
        Wl.quad(0, None, Z_PLAT, base, "brick_red", tint=GRANITE)
        Wl.quad(0, None, base, DECK, "glass_pale")
        entrance = abs(Wl.d[0] * UX[0] + Wl.d[1] * UX[1]) > 0.7     # wall runs along u: an entrance face
        if not entrance:
            Wl.quad(0, None, DECK, z_eave_b, "glass_pale", stack=False)
            continue
        uc = Wl.u_of(P(55.0, 0, 0))
        k = Wl.u_of(P(56.0, 0, 0))
        y0, y1 = sorted((Wl.u_of(P(U_B0, 0, 0)), k))
        g0, g1 = sorted((k, Wl.u_of(P(U_B1, 0, 0))))
        Wl.quad(y0, y1, DECK, z_eave_b, "neutral", tint=YELLOW)
        Wl.quad(g0, g1, DECK, z_eave_b, "glass_pale")
        Wl.quad(uc - 1.6, uc + 1.6, DECK, DECK + 3.3, "neutral", off=0.03, tint=(0.6, 0.42, 0.38))
        Wl.quad(uc - 0.9, uc + 0.9, DECK, DECK + 2.4, "glass_black", off=0.06)
    hip(B, V_S, V_N, U_B0, U_B1, z_eave_b, z_apex, 0, 0, "v", "curtain_green", end_tile="neutral", end_tint=YELLOW)
    # elevator shaft through the hall roof (OSM way/1459372749)
    box(B, 44.31, 47.86, -2.64, 1.35, 10.0, 12.9, "louvre_mech", tint=(0.8, 0.85, 0.85))
    box(B, 44.11, 48.06, -2.84, 1.55, 12.9, 13.3, "grey_dark", top="grey_dark")


def bridges(B):
    def deck(v0, v1):
        box(B, BR_U0, BR_U1, v0, v1, DECK - DECK_T, DECK, "white", top="concrete", bottom="grey_mid", tint=(0.85, 0.85, 0.85))
        for u in (BR_U0, BR_U1):
            rail(B, (u, v0), (u, v1), DECK, DECK, 1.2)

    def pier(u, v, z1, s=0.5):
        box(B, u - s, u + s, v - s, v + s, Z_FOUND, z1, "concrete", tint=(0.88, 0.88, 0.88))

    # NE bridge (way/206186313) over the NB lanes, to Brentwood Village
    deck(V_N, 60.5)
    for v in (10.5, 38.0, 59.5):
        pier(55.0, v, DECK - DECK_T)
    flight(B, (BR_U1, 34.85), (71.2, 34.1), 1.9, DECK, Z_RAIL)                 # way/196795534
    zl = (DECK + Z_RAIL) / 2
    flight(B, (BR_U1, 59.4), (63.3, 59.2), 1.6, DECK, zl)                      # way/274197521
    box(B, 63.3, 65.1, 58.4, 63.6, zl - 0.35, zl, "grey_mid", top="concrete", bottom="grey_mid")
    pier(64.2, 61.0, zl - 0.35, 0.25)
    flight(B, (63.3, 62.7), (56.8, 63.0), 1.6, zl, Z_RAIL)
    # switchback ramp (way/274197522): two legs and a turn landing
    flight(B, (BR_U0, 59.6), (10.5, 63.3), 2.2, DECK, zl)
    box(B, 8.0, 10.5, 62.2, 67.4, zl - 0.35, zl, "grey_mid", top="concrete", bottom="grey_mid")
    flight(B, (10.5, 66.2), (55.0, 63.6), 2.2, zl, Z_RAIL)
    for u in (44.0, 33.0, 22.0):
        f = (u - BR_U0) / (10.5 - BR_U0)
        pier(u, 59.6 + 3.7 * f, DECK + (zl - DECK) * f - 0.35, 0.2)
        g = (u - 10.5) / (55.0 - 10.5)
        pier(u, 66.2 - 2.6 * g, zl + (Z_RAIL - zl) * g - 0.35, 0.2)
    pier(9.25, 64.8, zl - 0.35, 0.25)
    # SW bridge (way/270483740) over the SB lanes to the bus loop
    deck(-92.3, V_S)
    for v in (-9.2, -30.0, -49.0, -71.0, -91.3):
        pier(55.0, v, DECK - DECK_T)
    flight(B, (BR_U0, -52.45), (47.2, -51.9), 1.9, DECK, zl)                  # way/23457818
    box(B, 45.6, 47.2, -52.9, -50.9, zl - 0.35, zl, "grey_mid", top="concrete", bottom="grey_mid")
    pier(46.4, -51.9, zl - 0.35, 0.25)
    flight(B, (45.6, -51.6), (39.6, -51.1), 1.9, zl, Z_RAIL)                  # way/1330535433
    box(B, BR_U1, 59.6, -53.4, -51.4, DECK - DECK_T, DECK, "white", top="concrete", bottom="grey_mid", tint=(0.85, 0.85, 0.85))
    mk.extrude(B, rect(59.6, 64.6, -54.6, -50.2), [(Z_FOUND, Z_PLAT, "concrete"), (Z_PLAT, DECK, "glass_pale"),
                                                    (DECK, 10.5, "glass_pale")], roof=None)   # elevator node/2754981751
    hip(B, 59.6, 64.6, -54.6, -50.2, 10.5, 11.9, 2.2, 2.2, "u", "curtain_green")   # City 3D roof 12.42 m
    # SW end switchback stair (ways 1330535424, 270483741) [layout inferred]
    flight(B, (BR_U0, -87.3), (47.2, -87.3), 1.6, DECK, zl)
    box(B, 45.4, 47.2, -91.8, -86.2, zl - 0.35, zl, "grey_mid", top="concrete", bottom="grey_mid")
    pier(46.3, -89.0, zl - 0.35, 0.25)
    flight(B, (47.2, -90.7), (BR_U0, -90.7), 1.6, zl, Z_RAIL)


def shelter(B):
    """Glass shelter on the NW platform extension (OSM way/1413454049)."""
    box(B, -64.85, -56.27, -1.0, 1.87, Z_PLAT, Z_PLAT + 2.5, "curtain_clear")
    box(B, -65.05, -56.07, -1.2, 2.07, Z_PLAT + 2.5, Z_PLAT + 2.7, "neutral", top="neutral", bottom="neutral", tint=TEAL)


def check_envelope(bm):
    """No vertex above the platform and under 4.5 m over the rail within ENV of a track."""
    segs = [(np.array(P(*a, 0)[:2]), np.array(P(*b, 0)[:2])) for t in (T_NE, T_SW) for a, b in zip(t, t[1:])]
    for v in bm.verts:
        x, y, z = v.co
        if not (Z_PLAT + 0.01 < z < Z_RAIL + 4.5):
            continue
        p = np.array((x, y))
        for a, b in segs:
            ab = b - a
            q = a + ab * np.clip((p - a) @ ab / (ab @ ab), 0, 1)
            assert np.linalg.norm(p - q) >= ENV - 1e-3, f"vertex {tuple(v.co)} inside the train envelope"


def build():
    B = mk.Builder()
    platform(B)
    canopy(B)
    shelter(B)
    station(B)
    bridges(B)
    check_envelope(B.bm)
    # shortcut: mk.bake_ao puts its ground plane at z = 0, so bake with the street lifted to z = 0
    # and drop the mesh back after; drop this if modelkit gets a ground-height argument.
    bmesh_translate(B, -Z_RAIL)
    obj = mk.finish(B, CODE)
    obj.data.transform(mathutils.Matrix.Translation((0, 0, Z_RAIL)))
    return obj


def bmesh_translate(B, dz):
    for v in B.bm.verts:
        v.co.z += dz


HEIGHT = 16.37                  # gable apex of block B


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         name="Brentwood station",
                         osm_ways=[f"way/{w}" for w in (PLATFORM, 206186310, 206186312, 1413454049, 206186313,
                                                        270483740, 196795534, 274197521, 274197522, 23457818,
                                                        1330535433, 1330535424, 270483741, 1459372749, TRACK_NE, TRACK_SW)],
                         notes="Footprints from OSM (ODbL), see refpack/REFS.md. Street/top of rail at z = -0.5, "
                               "platform top 0.99 m over rail; heights from City of Calgary 3D Buildings "
                               "(struct 1371964, 1371963) and photos; bridge deck level from stair step counts.")
    if render:
        mk.render_setup()
        obj.location.z = -Z_RAIL        # render ground is at z = -0.02: show the street level on it
        cx, cy, _ = P(10.0, -10.0, 0)
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((cx - 110, cy - 120, 85), (cx, cy, 2.0), 35.0))
        for name, (cam, size) in CAMERAS.items():
            loc, tgt, lens = cam
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), ((loc[0], loc[1], loc[2] - Z_RAIL), (tgt[0], tgt[1], tgt[2] - Z_RAIL), lens), size)
    return meta


if __name__ == "__main__":
    main()
