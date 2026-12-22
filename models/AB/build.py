"""AB (Art Building and Parkade) exterior on archkit with library PBR materials
(models/_tools/REMODEL.md). Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/AB/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: AB.blend, AB.glb (hi), AB_md.glb, AB_lo.glb, meta.json, renders/. Facts: refpack/REFS.md.

2026-12-21: facades from Street View Jul 2026 (deep cream spandrels, square columns, glazed stair towers, closed
N tower at the bridge), roof and block outlines from LiDAR 2020 and the Sep 2026 aerial.

Entrances (OSM nodes not queried: Overpass blocked; positions from osm_doors.py, see refpack/REFS.md).
Door positions [seen: OSM]; main + bike look [seen sv Jul 2026]:
  main  N tower, entrance=yes level 0 + level 1, under the bridge: tall dark glazed lobby front, 2 leaves,
        dark frames, flush concrete apron, no steps, behind a concrete frame (2 square pillars and a beam)
        that carries the bridge [seen sv_main_z, sv_W_zoom]
  bike  E, entrance=secondary "Secured bicycle parking": 1 glazed leaf, dark frame, recessed in
        the dark ground band, no canopy/steps [seen sv_bike_z]
  stairs W, SW-mid, NE-mid: entrance=staircase, door=hinged, in the glazed front of stair towers 3, 4, 5;
        look [inferred] (no photo: trees block every pano)
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402
import numpy as np  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                        # committable reference photos in refs/
CAMERAS = {}
VIEWS = {}
LAT0, LON0 = 51.0754985, -114.1301478   # model frame origin (SHOTS.md)
LO_MERGE = {"cf_glass_clear": "cf_trim_dark", "cf_mullion_bronze": "cf_trim_dark",
            "cf_rooftop_mech": "cf_precast_cream", "cf_concrete_grey": "cf_precast_cream"}

CREAM, DARK, CONC, GLASS = "cf_precast_cream", "cf_trim_dark", "cf_concrete_grey", "cf_glass_clear"
SIDING, MUL, MECH = "cf_concrete_board", "cf_mullion_bronze", "cf_rooftop_mech"
TINT = {CREAM: (0.97, 0.95, 0.90),      # precast in sun 223,209,165; in shade 161,155,111 [seen sv Jul 2026]
        DARK: (0.60, 0.52, 0.42),       # unlit deck behind the spandrels, brown-black [seen sv_bike_z]
        GLASS: (0.55, 0.46, 0.36),      # brown-tinted glass, 55,56,49 [seen sv_bike_z]
        CONC: (0.95, 0.93, 0.85),       # gravel roofs and terrace pavers, 155,150,133 [seen aerial Sep 2026]
        SIDING: (0.75, 0.69, 0.60)}     # brown horizontal siding of the Art Building [seen sv_W_mid; ref1]

# ref1: Commons aerial crop (from S, high). Points: OSM face-line corners W/S/E/N at the deck
# rim and S/E at grade; rms ~8.5 px. Near-orthographic, so it constrains the
# footprint and facade bands more than absolute heights.
_W, _S, _E, _N = (-64.6, -6.7), (-29.9, -67.6), (64.7, -14.3), (30.1, 46.7)


def _pull_in(fit, dist=1800.0):
    """Near-orthographic fit lands ~13 km out (past clip_end 3000): slide the camera along its
    view axis to `dist` m and scale the lens so the image barely changes."""
    loc, tgt = np.array(fit["loc"]), np.array(fit["target"])
    fwd = (tgt - loc) / np.linalg.norm(tgt - loc)
    d0 = float(-loc @ fwd)                              # depth of the model origin
    return {**fit, "loc": (loc + fwd * (d0 - dist)).tolist(), "target": (tgt + fwd * (d0 - dist)).tolist(),
            "lens": fit["lens"] * dist / d0}


# -------------------------------------------------------------------- BUILD ----
# Art Building and Parkade (1987): 5 open parking decks + roof deck (level 6), the Art Building on the deck:
# level 6 block (plan F06) and a level 7 studio box with roof monitors. Heights [lidar 2020]: top deck 16.2,
# stair towers 19.2, level 6 and N tower roof 20.7, level 7 roof 25.2, monitors 26.2-27.5.
Z6, Z7, ZR = 16.2, 20.7, 25.2
RIM, STAIR_TOP, BLOCK_TOP = 17.1, 19.2, 21.2
# Cream spandrels (bottom, top), about 1.9 m each; the open gap is about 1.2 m on the middle decks and
# taller under the top deck and at the ground [seen sv_bike, sv_W_mid, sv_main_z].
SPANDRELS = [(2.2, 4.1), (5.3, 7.2), (8.4, 10.3), (11.5, 13.4), (15.2, RIM)]
PROUD, REC = 0.06, 0.5          # spandrel face and dark deck wall, from the footprint line
BR_SOFFIT = 8.0                 # underside of BR_AB_CHE, which lands on the N tower [CHE Z_BR0]

ANG = 29.4                      # long-axis bearing of the footprint, deg from +X
_C, _SN = math.cos(math.radians(ANG)), math.sin(math.radians(ANG))
F06_SHIFT = (0.4, 0.55)         # residual: layout stair tie vs the mean F06-stair-box fit on the F05 notches
# F06 stair boxes: residual shift that puts each on its F05 stair notch, and the edge direction (t, n) of its
# glazed front: long outer side, except E, where the short end is glazed [seen: 0, 1 ref1 + aerial 2026; 2 sv_bike;
# 5 sv_main_z; 3, 4 inferred]. 1 has a cream pier in the last third of its front [seen ref1].
STAIRS = [((1.1, 0.75), (0, -1)), ((1.2, -1.15), (0, -1)), ((0.9, -0.65), (1, 0)), ((-0.5, 1.15), (0, 1)),
          ((-0.7, 1.85), (0, 1)), ((0.2, 1.35), (0, 1))]
STAIR_DOORS = {3: (0.4, 2.0, 0.9), 4: (0.7, 1.8, 0.8), 5: (4.6, 6.1, 0.9)}     # u0, u1, leaf on the front


def xy(t, n):
    """Long-axis frame (t toward NE, n toward NW) to model x, y."""
    return t * _C - n * _SN, t * _SN + n * _C


def tn(x, y):
    return x * _C + y * _SN, -x * _SN + y * _C


def straight(ring, tol=0.12):
    """Ring without the vertices that lie on the line between their neighbours."""
    out = list(ring)
    i = 0
    while i < len(out):
        a, p, b = out[i - 1], out[i], out[(i + 1) % len(out)]
        off = abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / math.dist(a, b)
        if off < tol:
            out.pop(i)
            i = max(i - 1, 0)
        else:
            i += 1
    return out


RING = straight(mk.ring(O["osm_footprint"]))
WALLS = ak.walls(RING)


def wall_at(p):
    """Footprint wall that starts at (or nearest to) point p."""
    return min(WALLS, key=lambda w: math.dist(w.a, p))


# N tower: the 9.5 m square bump of the footprint where the bridge lands
W_NE, W_NW, W_SW = wall_at((17.13, 42.16)), wall_at((12.41, 50.43)), wall_at((4.14, 45.76))
TOWER = [W_NE.a, W_NW.a, W_SW.a, wall_at((8.89, 37.45)).a]
IN_TOWER = {wall_at(p).a for p in ((15.89, 41.46), (17.13, 42.16), (12.41, 50.43), (4.14, 45.76), (8.89, 37.45))}
MAIN = (3.61, 6.04)             # main entrance on W_NW: hole u0, u1; 7.5 m tall
MAIN_TOP = 7.5
W_BIKE = wall_at((62.01, -9.54))
BIKE = (0.05, 1.15)

_f6 = [p["exterior"] for p in O["floors"]["06"]["polygons"]]


def stair_walls(k):
    """Walls of stair tower k and the index of its glazed front."""
    (d, (ft, fn)) = STAIRS[k]
    box = [r for r in _f6 if len(r) == 5][k]
    ws = ak.walls(mk.offset_ring(mk.ring([(x + d[0], y + d[1]) for x, y in box]), 0.3))
    nx, ny = xy(ft, fn)
    return ws, max(range(4), key=lambda i: ws[i].n[0] * nx + ws[i].n[1] * ny)


def _block6():
    """Level 6 block: F06 outline on the F05 stair notches, without the N tower; NE and SE edges moved to the
    LiDAR roof edge."""
    out = []
    for x, y in mk.ring(max(_f6, key=len)):
        t, n = tn(x + F06_SHIFT[0], y + F06_SHIFT[1])
        if n > 25 and not 29 < t < 35:                           # tower corners
            continue
        out.append(xy(t + (3.1 if t > 34.8 and n < 25 else 0), n - (3.2 if n < -36 else 0)))
    return mk.ring(out)


BLOCK6 = _block6()
BOX7 = [xy(t, n) for t, n in ((-39.5, -39.5), (16.2, -39.5), (16.2, 20.0), (-39.5, 20.0), (-39.5, 10.9), (-42.5, 10.9),
                              (-42.5, 6.3), (-39.5, 6.3))]                                          # [lidar]
# north-light monitors (t, n, length, width) and rooftop units (t, n, along t, along n, height) [lidar + aerial 2026]
MONITORS = [(-21.5, 0.7, 16.5, 4.0), (-19.7, -5.7, 19.5, 4.0), (-20.3, -11.9, 21.5, 4.0), (-19.7, -20.6, 20.0, 4.6),
            (0.0, 4.4, 13.0, 3.0), (-0.6, 0.9, 13.5, 3.0), (-0.5, -4.0, 14.0, 3.2), (3.0, -11.5, 7.5, 3.6)]
UNITS = [(-26.0, -34.4, 3.0, 5.5, 1.2), (-16.8, -35.2, 2.4, 4.6, 0.8), (-3.7, -31.0, 3.4, 5.5, 1.4), (8.2, -29.0, 3.0, 5.0, 1.3)]


def eye(w, u, out, du=0.0, z=1.7, tz=1.6):
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


CAMERAS["ref1_aerial_qyd"] = (_pull_in(mk.fit_camera(
    [(*_W, 17.1), (*_S, 17.1), (*_E, 17.1), (*_N, 17.1), (*_S, 0.0), (*_E, 0.0)],
    [(82, 163), (163, 253), (390, 193), (300, 82), (172, 300), (390, 233)],
    (560, 380), guess=((0, -1500, 1000), (0, 0, 0), 200))), (560, 380))


def _ll(lat, lon):
    return ((lon - LON0) * 111320 * math.cos(math.radians(LAT0)), (lat - LAT0) * 110540)


# Street View main entrance, view-only (renders/view_only/); eye z = 2.5 m over the N tip ground [inferred]
VIEWS["sv_main_z"] = ak.sv_cam(*_ll(51.0761539, -114.1301745), 2.5, 154, 0, 35, (1280, 577))
VIEWS["sv_main_wide"] = ak.sv_cam(*_ll(51.0761539, -114.1301745), 2.5, 150, 0, 80, (1280, 577))
# E end from the lawn (bicycle door, E stair tower)
VIEWS["sv_bike"] = ak.sv_cam(*_ll(51.0754905, -114.1290257), 2.4, 240, 0, 80, (1280, 577))
VIEWS["sv_bike_z"] = ak.sv_cam(*_ll(51.0754905, -114.1290257), 2.4, 235, 0, 35, (1280, 577))
# SE face over the hedge from 24 Ave NW
VIEWS["sv_SE"] = ak.sv_cam(*_ll(51.0745313, -114.1298669), 2.4, 330, 5, 80, (1280, 577))
CAMERAS |= {"ent_N": eye(W_NW, 4.8, 12.0, 4.0), "ent_E": eye(W_BIKE, 0.6, 8.0, 3.0)}
for _k, _n in ((3, "ent_W"), (4, "ent_SWmid"), (5, "ent_NEmid")):
    _ws, _f = stair_walls(_k)
    CAMERAS[_n] = eye(_ws[_f], sum(STAIR_DOORS[_k][:2]) / 2, 9.0, 3.0)


def spandrels(K):
    """Decks: cream spandrel bands mitred at the corners, with a dark joint at mid height, over dark gaps with
    square columns behind the spandrel line, about 10 m apart [seen sv_bike, sv_bike_z, sv_main_z]."""
    face, back = mk.offset_ring(RING, PROUD), mk.offset_ring(RING, -REC)
    gaps = [(a, b) for a, b in zip([0.0] + [t for _, t in SPANDRELS], [b for b, _ in SPANDRELS])]
    m = len(RING)
    for i, w in enumerate(WALLS):
        if w.a in IN_TOWER:
            continue
        j = (i + 1) % m
        wf, wb = ak.Wall(face[i], face[j]), ak.Wall(back[i], back[j])
        hole = BIKE if w is W_BIKE else None
        for d, (za, zb) in enumerate(gaps):
            for a, b in ([(0, hole[0]), (hole[1], w.L)] if hole and d == 0 else [(0, w.L)]):
                w.quad(K, "lo_only", DARK, a, b, za, zb)
                if hole and d == 0:
                    w.quad(K, "md", DARK, a, b, za, zb, -REC)
                else:
                    wb.quad(K, "md", DARK, 0, wb.L, za, zb)
        for zb, zt in SPANDRELS:
            zm = (zb + zt) / 2
            wf.quad(K, "lo_only", CREAM, 0, wf.L, zb, zt)
            for a, b in ((zb, zm - 0.02), (zm + 0.02, zt)):
                wf.quad(K, "md", CREAM, 0, wf.L, a, b)
            wf.quad(K, "md", DARK, 0, wf.L, zm - 0.08, zm + 0.08, -0.03)
            for z, up in ((zb, -1), (zt, 1)):
                if z != RIM:                                    # the rim has its coping
                    K.face("md", CREAM, [(*face[i], z), (*face[j], z), (*back[j], z), (*back[i], z)], (0, 0, up))
        if w.L < 6:
            continue
        n = max(1, round(w.L / 10.5))
        for k in range(n + 1):
            u = 0.4 + k * (w.L - 0.8) / n
            for d, (za, zb) in enumerate(gaps):
                if hole and d == 0 and u - 0.35 < hole[1]:
                    continue
                w.quad(K, "lo_only", CREAM, u - 0.35, u + 0.35, za, zb, 0.02)
                w.quad(K, "md", CREAM, u - 0.35, u + 0.35, za, zb, -0.1)
                for s in (-1, 1):
                    K.face("md", CREAM, [w.p(u + s * 0.35, -0.1, za), w.p(u + s * 0.35, -REC, za), w.p(u + s * 0.35, -REC, zb),
                                         w.p(u + s * 0.35, -0.1, zb)], (s * w.t[0], s * w.t[1], 0))


def glazed(K, w, u0, u1, z0, z1, cols, row, cap, hole=None):
    """Tower glazing: brown glass in a bronze grid of `cols` lights and `row` m rows under a solid dark cap row.
    hole = (u0, u1, top): left open at z0 for ak.entrance."""
    zc = z1 - cap
    rows = [z0 + (zc - z0) * k / round((zc - z0) / row) for k in range(1, round((zc - z0) / row))]
    pitch = (u1 - u0) / cols
    parts = [(u0, u1, z0)] if not hole else [(u0, hole[0], z0), (hole[1], u1, z0), (hole[0], hole[1], hole[2])]
    for a, b, za in parts:
        ak.curtain(K, w, za, zc, GLASS, MUL, a, b, mullion=pitch, transoms=[z for z in rows if z > za + 0.4])
    w.quad(K, "lo", DARK, u0, u1, zc, z1)


def sawtooth(K, t0, n0, length, w, h):
    """North-light roof monitor: vertical dark glazing on the NW side, brown ribbed roof sloping down to the SE."""
    a, b = t0 - length / 2, t0 + length / 2
    lo, hi = n0 - w / 2, n0 + w / 2
    P = lambda t, n, z: (*xy(t, n), z)
    nw, ne = (*xy(0, 1), 0), (*xy(1, 0), 0)
    up = (*xy(0, -h), w)
    K.face("lo", GLASS, [P(a, hi, ZR), P(b, hi, ZR), P(b, hi, ZR + h), P(a, hi, ZR + h)], nw)
    K.face("lo", SIDING, [P(a, lo, ZR), P(b, lo, ZR), P(b, hi, ZR + h), P(a, hi, ZR + h)], up)
    for t, f in ((a, tuple(-c for c in ne)), (b, ne)):
        K.face("lo", SIDING, [P(t, lo, ZR), P(t, hi, ZR), P(t, hi, ZR + h)], f)


def tower(K):
    """N tower: closed stair and lift tower that takes the bridge and rises 8 m over it. Brown glass on the road
    (NW) and NE sides, blank jointed concrete on the SW side [seen sv_W_zoom, sv_W_mid, sv_E_near2, sv_main_z]."""
    glazed(K, W_NE, 0, W_NE.L, 0, BLOCK_TOP, 8, 1.5, 1.5)
    glazed(K, W_NW, 0, W_NW.L, 0, BLOCK_TOP, 8, 1.5, 1.5, hole=(*MAIN, MAIN_TOP))
    W_SW.quad(K, "lo", CREAM, 0, W_SW.L, 0, BLOCK_TOP)
    for k in range(1, 23):
        W_SW.quad(K, "hi", DARK, 0, W_SW.L, k * 0.92 - 0.015, k * 0.92 + 0.015, 0.02)
    for w in WALLS:                                            # short returns to the decks
        if w.a in IN_TOWER and w not in (W_NE, W_NW, W_SW):
            w.quad(K, "lo", CREAM, 0, w.L, 0, BLOCK_TOP)
    ak.entrance(K, W_NW, *MAIN, z=0.0, doors=2, leaf=0.95, head=2.4, top=MAIN_TOP, recess=REC, glass=GLASS, frame=MUL,
                wall=DARK, stone=CONC)
    um = sum(MAIN) / 2                                          # concrete frame under the end of the bridge
    for s in (-1, 1):
        a, b = sorted((um + s * 1.7, um + s * 2.25))
        W_NW.box(K, "md", CREAM, a, b, 0, BR_SOFFIT - 0.02, 1.9, 2.45, back=True)
    W_NW.box(K, "md", CREAM, um - 1.7, um + 1.7, BR_SOFFIT - 0.7, BR_SOFFIT - 0.03, 1.95, 2.4, back=True)


def build():
    K = ak.Kit()
    K.tint.update(TINT)
    spandrels(K)
    ak.parapet(K, [p for p in RING if p not in TOWER], Z6, RIM - Z6, CREAM, CREAM, CONC, t=0.25, lip=PROUD + 0.03)
    ak.entrance(K, W_BIKE, *BIKE, z=0.0, doors=1, leaf=0.8, head=2.0, top=SPANDRELS[0][0], recess=0.3, glass=GLASS,
                frame=MUL, wall=DARK, stone=CONC)
    tower(K)

    for k in range(6):
        ws, front = stair_walls(k)
        for i, w in enumerate(ws):
            if i != front:
                w.quad(K, "lo", CREAM, 0, w.L, 0, STAIR_TOP)
                continue
            u1 = w.L * 0.7 if k == 1 else w.L
            door = STAIR_DOORS.get(k)
            glazed(K, w, 0, u1, 0, STAIR_TOP, max(2, round(u1 / 1.55)), 1.37, 1.2, hole=door and (*door[:2], 2.4))
            w.quad(K, "lo", CREAM, u1, w.L, 0, STAIR_TOP)
            if door:
                ak.entrance(K, w, *door[:2], z=0.0, doors=1, leaf=door[2], head=2.1, top=2.4, recess=0.3, glass=GLASS,
                            frame=MUL, wall=DARK, stone=CONC)
        ak.parapet(K, [w.a for w in ws], STAIR_TOP - 0.3, 0.3, CREAM, CREAM, CONC, t=0.25)

    # Art Building level 6 on the top deck and level 7 box: brown horizontal siding [seen sv_W_mid NW face Jul 2026; ref1]
    for w in ak.walls(BLOCK6):
        if tn(*w.p(w.L / 2, 0, 0)[:2])[1] < 28:                 # the neck runs into the N tower
            siding(K, w, Z6, BLOCK_TOP)
    ak.parapet(K, BLOCK6, Z7, BLOCK_TOP - Z7, SIDING, DARK, CONC, t=0.3)
    ak.parapet(K, TOWER, Z7 + 0.02, BLOCK_TOP - Z7 + 0.02, CREAM, DARK, CONC, t=0.3)
    for i, w in enumerate(ak.walls(BOX7)):
        siding(K, w, Z7, ZR + 0.4, 0.9, [(27.5, 33.5)] if i == 0 else ())  # one window group over the SE-mid tower
        with K.tinted((0.82, 0.80, 0.78)):                      # darker, slightly proud upper band [seen sv_SE]
            w.box(K, "lo", SIDING, -0.1, w.L + 0.1, 23.6, ZR + 0.3, 0, 0.1)
    ak.parapet(K, BOX7, ZR, 0.4, SIDING, DARK, CONC, t=0.3)

    for t0, n0, ln, wd in MONITORS:
        sawtooth(K, t0, n0, ln, wd, 1.6 if t0 > -10 else 2.2)
    for t0, n0, a, b, h in UNITS:
        ak.prism(K, mk.rect(*xy(t0, n0), a, b, ANG), ZR, ZR + h, MECH, MECH, tag="hi")
    ak.prism(K, mk.rect(*xy(34.0, -34.4), 4.0, 3.0, ANG), Z7, Z7 + 1.0, MECH, MECH, tag="hi")
    return K


def siding(K, w, z0, z1, sill=2.0, us=()):
    """Brown siding wall with windows 1.6 m tall over u ranges `us`; NW faces have paired windows about 7 m
    apart [one seen sv_W_mid, rhythm inferred]."""
    nw = w.n[0] * -_SN + w.n[1] * _C > 0.9
    us = ak.spaced(w.L, 2.6, 7.0, 1.5) if nw and w.L > 6 else us
    if us:
        ops = [(a, b, z0 + sill, z0 + sill + 1.6) for a, b in us]
        ak.punched(K, w, z0, z1, SIDING, ops, GLASS, 0.15, mullion=1.3, frame=MUL)
    else:
        w.quad(K, "lo", SIDING, 0, w.L, z0, z1)


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Art Building and Parkade",
                  notes="OSM way/4970205 footprint (ODbL); heights, level 7 box, monitors and level 6 edges from NRCan HRDEM LiDAR (2020) and the Sep 2026 aerial; F06 outline shifted (0.4, 0.55) m onto the F05 stair notches; facades from UC Geospatial Street View (Jul 2026); entrances at OSM entrance nodes (positions via osm_doors.py, stair door look inferred)")


if __name__ == "__main__":
    main()
