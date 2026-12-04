"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mathutils  # noqa: E402
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402
import numpy as np  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}
# ref1: Commons aerial crop (from S, high). Points: OSM face-line corners W/S/E/N at the deck
# rim (z = Z6 + 1.1) and S/E at grade; rms ~8.5 px. Near-orthographic, so it constrains the
# footprint and facade bands more than absolute heights.
_W, _S, _E, _N = (-64.6, -6.7), (-29.9, -67.6), (64.7, -14.3), (30.1, 46.7)
_ZD = 5 * 3.2 + 1.1


def _pull_in(fit, dist=1800.0):
    """Near-orthographic fit lands ~13 km out (past clip_end 3000): slide the camera along its
    view axis to `dist` m and scale the lens so the image barely changes."""
    loc, tgt = np.array(fit["loc"]), np.array(fit["target"])
    fwd = (tgt - loc) / np.linalg.norm(tgt - loc)
    d0 = float(-loc @ fwd)                              # depth of the model origin
    return {**fit, "loc": (loc + fwd * (d0 - dist)).tolist(), "target": (tgt + fwd * (d0 - dist)).tolist(),
            "lens": fit["lens"] * dist / d0}


CAMERAS["ref1_aerial_qyd"] = (_pull_in(mk.fit_camera(
    [(*_W, _ZD), (*_S, _ZD), (*_E, _ZD), (*_N, _ZD), (*_S, 0.0), (*_E, 0.0)],
    [(82, 163), (163, 253), (390, 193), (300, 82), (172, 300), (390, 233)],
    (560, 380), guess=((0, -1500, 1000), (0, 0, 0), 200))), (560, 380))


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

F06_SHIFT = (0.4, 0.55)         # residual: layout stair tie vs the mean F06-stair-box fit on the F05 notches
ANG = 29.4                      # long-axis bearing of the footprint, deg from +X
_C, _S = math.cos(math.radians(ANG)), math.sin(math.radians(ANG))
# Esri roof reads (registered on the deck rim). The image leans: the SW facade shows as a ~10 m strip
# for ~17 m of height, so roofs above the rim are pulled back 0.6 m per m along -t (parallax).
LEAN = 0.6
F06_NE = 6.8 - LEAN * (Z7 + 0.6 - (Z6 + 1.1))     # level 6 roof NE edge: 7 m inside the NE face on the image
DT7 = -LEAN * (ZR - (Z6 + 1.1))                     # level 7 box, monitors and stacks
F07_SHIFT = ((9.0 + DT7) * _C + 2.25 * _S, (9.0 + DT7) * _S - 2.25 * _C)   # box 9 m NE of F07 on the image, SE wall over level 6 SE wall
# F06 stair boxes and the residual shift that puts each on its F05 stair notch.
STAIR_SHIFT = [(1.1, 0.75), (1.2, -1.15), (0.9, -0.65), (-0.5, 1.15), (-0.7, 1.85), (0.2, 1.35)]
SPANDREL = (0.97, 0.95, 0.90)   # cream precast deck spandrels
BRONZE = (0.40, 0.31, 0.24)     # dark brown cladding of the Art Building (no matching tile: neutral tinted)


def shifted(ring, d):
    return [(x + d[0], y + d[1]) for x, y in ring]


def xy(t, n):
    """Long-axis frame (t toward NE, n toward NW) to model x, y."""
    return t * _C - n * _S, t * _S + n * _C


def stretch_ne(ring, dt):
    """Move the NE end of the F06 block (t > 34.8, south of the bridge root) dt along the long axis."""
    out = []
    for x, y in ring:
        t, n = x * _C + y * _S, -x * _S + y * _C
        out.append(xy(t + dt, n) if t > 34.8 and n < 25 else (x, y))
    return out


def sawtooth(B, t0, n0, length, w=3.2, h=1.8):
    """North-light roof monitor: vertical dark glazing on the NW side, roof sloping down to the SE."""
    a, b = t0 - length / 2, t0 + length / 2
    lo, hi = n0 - w / 2, n0 + w / 2
    P = lambda t, n, z: (*xy(t, n), z)
    nw, ne = mathutils.Vector((*xy(0, 1), 0)), mathutils.Vector((*xy(1, 0), 0))
    up = mathutils.Vector((*xy(0, -h), w)).normalized()
    glaze = [P(a, hi, ZR), P(b, hi, ZR), P(b, hi, ZR + h), P(a, hi, ZR + h)]
    B.face(glaze, B.uv_flat("glass_black", glaze), facing=nw)
    slope = [P(a, lo, ZR), P(b, lo, ZR), P(b, hi, ZR + h), P(a, hi, ZR + h)]
    B.face(slope, B.uv_flat("grey_dark", slope), facing=up)
    for t, f in ((a, -ne), (b, ne)):
        tri = [P(t, lo, ZR), P(t, hi, ZR), P(t, hi, ZR + h)]
        B.face(tri, B.uv_flat("grey_dark", tri), facing=f)


def build():
    fp = mk.ring(O["osm_footprint"])
    f6 = O["floors"]["06"]["polygons"]
    block6 = mk.ring(stretch_ne(shifted(max(f6, key=lambda p: len(p["exterior"]))["exterior"], F06_SHIFT), F06_NE))
    stairs = [mk.ring(p["exterior"]) for p in f6 if len(p["exterior"]) == 5]
    box7 = mk.ring(shifted(O["floors"]["07"]["polygons"][0]["exterior"], F07_SHIFT))
    B = mk.Builder()
    rng = random.Random(1)

    # parkade: per deck a 1.1 m spandrel (slab edge + barrier) over a dark open band
    bands = []
    for i in range(5):
        z = i * PK
        bands += [(z, z + PK - 1.1, "dark_band"), (z + PK - 1.1, z + PK, "cream_precast", SPANDREL)]
    # level 1 is open at grade (vehicle and foot entrances on the OSM line) [SV Jul 2026, E entrance]:
    # its dark band sits 0.5 m back under the spandrel (deeper offsets self-intersect on the stair bumps).
    # No sill: it would lie on the terrain. lo keeps the flush band (3k budget).
    mk.extrude(B, fp, bands[1:], roof=None, rng=rng, jit=(0.93, 1.0))
    with mt.tier(B, "md"):
        inner = mk.offset_ring(fp, -0.5)
        mk.extrude(B, inner, [bands[0]], roof=None)
        B.ribbon(fp, inner, PK - 1.1, "concrete", up=False)
    with mt.tier(B, "lo_only"):
        mk.extrude(B, fp, [bands[0]], roof=None)
    mk.parapet(B, fp, Z6, h=1.1, t=0.25, outer="cream_precast", inner="concrete", cap="concrete", roof="concrete")

    # stair towers on the deck faces; the SE mid tower is glazed (dark) in the aerials
    with mt.tier(B, "md"):                      # LOD: lo drops stair towers and monitors (3k budget)
        for k, (ring, d) in enumerate(zip(stairs, STAIR_SHIFT)):
            r = mk.offset_ring(mk.ring(shifted(ring, (d[0], d[1]))), 0.3)
            mk.prism(B, r, 0.0, Z6 + 3.2, "curtain_grey" if k == 1 else "cream_precast", top="concrete",
                     tint=(1, 1, 1) if k == 1 else SPANDREL)

    # Art Building level 6 on the top deck, level 7 studio box over its SW part
    # level 6 reads as one more cream band over a dark window band (UCalgary aerial); only the box is brown
    mk.extrude(B, block6, [(Z6, Z7 - 1.4, "dark_band"), (Z7 - 1.4, Z7, "cream_precast", SPANDREL)],
               roof=None, rng=rng, jit=(0.93, 1.0))
    mk.parapet(B, block6, Z7, h=0.6, t=0.3, outer="cream_precast", inner="grey_mid", cap="grey_mid", roof="roof_membrane")
    mk.extrude(B, box7, [(Z7, ZR, "neutral", BRONZE)], roof=None, rng=rng, jit=(0.9, 1.0))
    mk.parapet(B, box7, ZR, h=0.6, t=0.3, outer="neutral", inner="grey_mid", cap="grey_mid", roof="roof_membrane")

    # sawtooth roof monitors, (t, n, length) read off the Esri roof [seen]: 4 long SW, 3 + 1 short NE
    with mt.tier(B, "md"):
        for t0, n0, ln in ((-12.5, -1.5, 16), (-12.0, -8.0, 16), (-11.5, -14.5, 16), (-11.5, -23.0, 16),
                           (8.0, 2.5, 12), (8.0, -2.5, 12), (8.5, -7.5, 12), (12.0, -13.5, 7)):
            sawtooth(B, t0 + DT7, n0, ln)
    # exhaust stacks near the box SW edge: the city rooftop high point (28.2 m) [seen, Esri + city]
    mk.prism(B, mk.rect(*xy(-27.0 + DT7, 7.0), 3.0, 6.0, ANG), ZR, HEIGHT, "louvre_mech", top="grey_mid")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         notes="OSM way/4970205 footprint (ODbL); F06 outline shifted (0.4, 0.55) m onto the F05 stair notches; level 7 box, monitors and level 6 NE end from Esri roof with parallax correction; total height from City of Calgary 3D Buildings, storey split inferred")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
