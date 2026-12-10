"""AB (Art Building and Parkade) exterior on archkit with library PBR materials
(models/_tools/REMODEL.md). Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/AB/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: AB.blend, AB.glb (hi), AB_md.glb, AB_lo.glb, meta.json, renders/. Facts: refpack/REFS.md.

Entrances (OSM nodes not queried: Overpass blocked; positions from osm_doors.py snapped to the
footprint ring, see refpack/REFS.md). Door positions [seen: OSM]; main + bike look [seen sv Jul 2026]:
  main  N tip, entrance=yes level 0 + level 1 (edge 39 u 0.0 / edge 37 u 3.2): ~2-storey dark glazed lobby
        front, 2 leaves, dark frames, flush concrete apron, no steps, covered link above on 2 square
        pillars with a dark slatted soffit [seen sv Jul 2026: sv_main_wide, sv_main_z, sv_main_b]
  bike  E, entrance=secondary "Secured bicycle parking" (edge 18): 1 glazed leaf, dark frame, recessed in
        the dark ground band, no canopy/steps [seen sv Jul 2026: sv_bike_z]
  stairs W (edge 54), SW-mid (edge 48), NE-mid (edge 29): entrance=staircase, door=hinged; look [inferred]
        (no photo: trees block every pano)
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
LO_MERGE = {"cf_trim_dark": "cf_glass_dark", "cf_mullion_black": "cf_glass_dark",
            "cf_rooftop_mech": "cf_glass_dark", "cf_concrete_grey": "cf_precast_cream"}

CREAM, DARK, CONC, GLASS = "cf_precast_cream", "cf_trim_dark", "cf_concrete_grey", "cf_glass_dark"
BROWN, MUL, MECH = "cf_brick_brown", "cf_mullion_black", "cf_rooftop_mech"

# ref1: Commons aerial crop (from S, high). Points: OSM face-line corners W/S/E/N at the deck
# rim (z = Z6 + 1.1) and S/E at grade; rms ~8.5 px. Near-orthographic, so it constrains the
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
# Art Building and Parkade (1987): 5 open parking decks + roof deck (level 6), the Art
# Building on the deck: level 6 block (plan F06) and a level 7 studio box (plan F07) with
# roof monitors. See refpack/REFS.md.
# Heights: City of Calgary 3D Buildings struct 1383018: ground 1102.92-1106.53, rooftop 1131.19 m
# (28.3 m over the low SW ground, at the box SW edge / exhaust stacks). Split [inferred].
PK = 3.2                        # parkade floor-to-floor [inferred]
Z6 = 5 * PK                     # level 6 floor = top parking deck
Z7 = Z6 + 5.0                   # level 6 storey (art studios) [inferred]
ZR = Z7 + 4.5                   # level 7 roof [inferred]
HEIGHT = 28.2                   # top of the exhaust stacks = city rooftop elevation - low ground
SP = 1.1                        # deck spandrel (slab edge + barrier) [seen]
REC = 0.5                       # open band sits this far behind the spandrel face [seen SV Jul 2026 E entrance]

F06_SHIFT = (0.4, 0.55)         # residual: layout stair tie vs the mean F06-stair-box fit on the F05 notches
ANG = 29.4                      # long-axis bearing of the footprint, deg from +X
_C, _SN = math.cos(math.radians(ANG)), math.sin(math.radians(ANG))
# Esri roof reads (registered on the deck rim). The image leans: the SW facade shows as a ~10 m strip
# for ~17 m of height, so roofs above the rim are pulled back 0.6 m per m along -t (parallax).
LEAN = 0.6
F06_NE = 6.8 - LEAN * (Z7 + 0.6 - (Z6 + 1.1))     # level 6 roof NE edge: 7 m inside the NE face on the image
DT7 = -LEAN * (ZR - (Z6 + 1.1))                     # level 7 box, monitors and stacks
F07_SHIFT = ((9.0 + DT7) * _C + 2.25 * _SN, (9.0 + DT7) * _SN - 2.25 * _C)   # box 9 m NE of F07 on the image, SE wall over level 6 SE wall
# F06 stair boxes and the residual shift that puts each on its F05 stair notch.
STAIR_SHIFT = [(1.1, 0.75), (1.2, -1.15), (0.9, -0.65), (-0.5, 1.15), (-0.7, 1.85), (0.2, 1.35)]
SPANDREL = (0.97, 0.95, 0.90)   # cream precast deck spandrels
BROWN_T = (0.62, 0.60, 0.58)    # dark brown cladding of the Art Building: brown brick darkened

# Entrances by footprint edge: (u0, u1, doors, leaf, recess). Hole z 0..2.1 = the open level-1 band;
# the main one is 2 decks tall (ENT_DECKS) [seen sv Jul 2026].
ENT_DECKS = {39: 2}
FRONT = (37, 38, 40)           # N face edges collinear with the main door edge: glazed flanking panels [seen sv Jul 2026]
LINK_Z = 2 * PK                 # underside of the covered link over the main entrance [seen sv Jul 2026]
ENT = {39: (0.2, 2.63, 2, 0.95, REC),       # main, N tip: lobby front between its piers
       18: (0.05, 1.15, 1, 0.8, 0.3),       # secured bicycle parking, E
       54: (0.4, 2.0, 1, 0.9, 0.3),         # stair W
       48: (0.3, 1.4, 1, 0.8, 0.3),         # stair SW-mid
       29: (3.0, 4.5, 1, 0.9, 0.3)}         # stair NE-mid
RING = mk.ring(O["osm_footprint"])
WALLS = ak.walls(RING)


def eye(i, u, out, du=0.0, z=1.7, tz=1.6):
    w = WALLS[i]
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


CAMERAS["ref1_aerial_qyd"] = (_pull_in(mk.fit_camera(
    [(*_W, Z6 + 1.1), (*_S, Z6 + 1.1), (*_E, Z6 + 1.1), (*_N, Z6 + 1.1), (*_S, 0.0), (*_E, 0.0)],
    [(82, 163), (163, 253), (390, 193), (300, 82), (172, 300), (390, 233)],
    (560, 380), guess=((0, -1500, 1000), (0, 0, 0), 200))), (560, 380))
def _ll(lat, lon):
    return ((lon - LON0) * 111320 * math.cos(math.radians(LAT0)), (lat - LAT0) * 110540)


# Street View main entrance, view-only (renders/view_only/); eye z = 2.5 m over the N tip ground [inferred]
VIEWS["sv_main_z"] = ak.sv_cam(*_ll(51.0761539, -114.1301745), 2.5, 154, 0, 35, (1280, 577))
VIEWS["sv_main_wide"] = ak.sv_cam(*_ll(51.0761539, -114.1301745), 2.5, 150, 0, 80, (1280, 577))
CAMERAS |= {"ent_N": eye(39, 1.4, 12.0, 4.0), "ent_E": eye(18, 0.6, 8.0, 3.0), "ent_W": eye(54, 1.2, 8.0, 3.0),
            "ent_SWmid": eye(48, 0.85, 8.0, 3.0), "ent_NEmid": eye(29, 3.75, 8.0, 3.0)}


def shifted(ring, d):
    return [(x + d[0], y + d[1]) for x, y in ring]


def xy(t, n):
    """Long-axis frame (t toward NE, n toward NW) to model x, y."""
    return t * _C - n * _SN, t * _SN + n * _C


def stretch_ne(ring, dt):
    """Move the NE end of the F06 block (t > 34.8, south of the bridge root) dt along the long axis."""
    out = []
    for x, y in ring:
        t, n = x * _C + y * _SN, -x * _SN + y * _C
        out.append(xy(t + dt, n) if t > 34.8 and n < 25 else (x, y))
    return out


def sawtooth(K, t0, n0, length, w=3.2, h=1.8):
    """North-light roof monitor: vertical dark glazing on the NW side, roof sloping down to the SE."""
    a, b = t0 - length / 2, t0 + length / 2
    lo, hi = n0 - w / 2, n0 + w / 2
    P = lambda t, n, z: (*xy(t, n), z)
    nw, ne = (*xy(0, 1), 0), (*xy(1, 0), 0)
    up = (*xy(0, -h), w)
    K.face("md", GLASS, [P(a, hi, ZR), P(b, hi, ZR), P(b, hi, ZR + h), P(a, hi, ZR + h)], nw)
    K.face("md", CONC, [P(a, lo, ZR), P(b, lo, ZR), P(b, hi, ZR + h), P(a, hi, ZR + h)], up)
    for t, f in ((a, tuple(-c for c in ne)), (b, ne)):
        K.face("md", CONC, [P(t, lo, ZR), P(t, hi, ZR), P(t, hi, ZR + h)], f)


def segs(L, hole):
    """u ranges of 0..L left after cutting the hole (u0, u1)."""
    if not hole:
        return [(0, L)]
    return [(a, b) for a, b in ((0, hole[0]), (hole[1], L)) if b - a > 0.02]


def deck_facade(K, i, w):
    ent = ENT.get(i)
    for d in range(5):
        if i in FRONT and d < 2:
            continue                                                # glazed lobby flank, built in build()
        z0 = d * PK
        zb, zt = z0 + PK - SP, z0 + PK + (SP if d == 4 else 0)       # top deck: spandrel carries the barrier
        hole = ent and d < ENT_DECKS.get(i, 1) and ent[:2]
        for a, b in segs(w.L, hole):
            w.quad(K, "lo_only", DARK, a, b, z0, zb)                 # flat open band, replaced by the recess
            w.quad(K, "md", DARK, a, b, z0, zb, -REC)
        for a, b in segs(w.L, hole):
            w.quad(K, "lo", CREAM, a, b, zb, zt)
            w.box(K, "md", CREAM, a, b, zb, zt, -REC, 0.06)            # spandrel stands proud of the lo face
    if w.L >= 6:                                                    # round columns behind the spandrels [seen KartaView]
        n = int(w.L // 7.2) + 1
        for k in range(n):
            u = w.L * (k + 0.5) / n
            if i in FRONT or (ent and ent[0] - 0.8 < u < ent[1] + 0.8):
                continue
            ak.cylinder(K, w.p(u, -0.2, 0)[:2], 0.28, 0, Z6, CONC, n=8, tag="hi")


def build():
    K = ak.Kit()
    K.tint[CREAM] = SPANDREL
    for i, w in enumerate(WALLS):
        deck_facade(K, i, w)
    ak.parapet(K, RING, Z6, SP, CREAM, CONC, CONC, t=0.25)
    for i, (u0, u1, doors, leaf, rec) in ENT.items():
        if i == 39:     # ~2-storey dark glazed lobby, transom bars, link overhead on 2 square pillars, slatted soffit
            ak.entrance(K, WALLS[i], u0, u1, z=0.0, doors=doors, leaf=leaf, head=2.4, top=LINK_Z, recess=rec,
                        glass=GLASS, frame=MUL, wall=DARK, stone=CONC)
            continue
        ak.entrance(K, WALLS[i], u0, u1, z=0.0, doors=doors, leaf=leaf, head=2.0, top=2.1, recess=rec, glass=GLASS,
                    frame=MUL, wall=DARK, stone=CONC)

    # covered link over the lobby front: concrete slab, dark slatted (cedar) soffit, 2 square pillars at the front edge
    for i in (37, 38, 39, 40):
        w = WALLS[i]
        w.box(K, "md", CONC, 0, w.L, LINK_Z, LINK_Z + 0.7, 0, 2.6, bottom="cf_cedar")
        if i in FRONT:
            ak.curtain(K, w, 0, LINK_Z, GLASS, MUL, mullion=1.6)
    for i, u in ((37, 0.0), (40, WALLS[40].L - 0.6)):
        WALLS[i].box(K, "md", CONC, u, u + 0.6, 0, LINK_Z, 1.9, 2.5, back=True)

    # stair towers on the deck faces: dark glazed [seen vo aerial: k 1; seen sv Jul 2026: k 2 E end, k 5 by the
    # main entrance]; k 0, 3, 4 cream [inferred, no photo]
    f6 = O["floors"]["06"]["polygons"]
    stairs = [mk.ring(p["exterior"]) for p in f6 if len(p["exterior"]) == 5]
    for k, (ring, d) in enumerate(zip(stairs, STAIR_SHIFT)):
        r = mk.offset_ring(mk.ring(shifted(ring, d)), 0.3)
        ak.prism(K, r, 0.0, Z6 + 3.2, GLASS if k in (1, 2, 5) else CREAM, CONC, tag="md")

    # Art Building level 6 on the top deck: one more cream band over a dark window band (UCalgary aerial)
    block6 = mk.ring(stretch_ne(shifted(max(f6, key=lambda p: len(p["exterior"]))["exterior"], F06_SHIFT), F06_NE))
    for w in ak.walls(block6):
        ak.curtain(K, w, Z6, Z7 - 1.4, GLASS, MUL, mullion=3.0)
        w.quad(K, "lo", CREAM, 0, w.L, Z7 - 1.4, Z7 + 0.6)
        ak.band(K, w, Z7 - 1.4, Z7 - 1.2, 0.08, CREAM)
    ak.parapet(K, block6, Z7, 0.6, CREAM, CONC, CONC, t=0.3)
    # level 7 studio box, dark brown cladding [seen vo]
    box7 = mk.ring(shifted(O["floors"]["07"]["polygons"][0]["exterior"], F07_SHIFT))
    with K.tinted(BROWN_T):
        for w in ak.walls(box7):
            w.quad(K, "lo", BROWN, 0, w.L, Z7, ZR + 0.6)
            if w.L > 4:
                ak.piers(K, w, [u0 + 0.2 for u0, _ in ak.spaced(w.L, 0.4, 3.0, 1.0)], 0.4, Z7 + 0.1, ZR - 0.1, 0.06, BROWN)
    ak.parapet(K, box7, ZR, 0.6, BROWN, CONC, CONC, t=0.3)

    # sawtooth roof monitors, (t, n, length) read off the Esri roof [seen]: 4 long SW, 3 + 1 short NE
    for t0, n0, ln in ((-12.5, -1.5, 16), (-12.0, -8.0, 16), (-11.5, -14.5, 16), (-11.5, -23.0, 16),
                       (8.0, 2.5, 12), (8.0, -2.5, 12), (8.5, -7.5, 12), (12.0, -13.5, 7)):
        sawtooth(K, t0 + DT7, n0, ln)
    # exhaust stacks near the box SW edge: the city rooftop high point (28.2 m) [seen, Esri + city]
    ak.prism(K, mk.rect(*xy(-27.0 + DT7, 7.0), 3.0, 6.0, ANG), ZR, HEIGHT, MECH, MECH)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Art Building and Parkade",
                  notes="OSM way/4970205 footprint (ODbL); F06 outline shifted (0.4, 0.55) m onto the F05 stair notches; level 7 box, monitors and level 6 NE end from Esri roof with parallax correction; total height from City of Calgary 3D Buildings, storey split inferred; entrances at OSM entrance nodes (positions via osm_doors.py, look inferred)")


if __name__ == "__main__":
    main()
