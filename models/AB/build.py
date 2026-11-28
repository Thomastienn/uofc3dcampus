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
_ZD = 5 * 3.1 + 1.1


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
PK = 3.1                        # parkade floor-to-floor [inferred]
Z6 = 5 * PK                     # level 6 floor = top parking deck
Z7 = Z6 + 5.0                   # level 6 storey (art studios) [inferred]
ZR = Z7 + 4.5                   # level 7 roof [inferred]
HEIGHT = ZR + 1.2               # top of the roof monitors

F06_SHIFT = (0.0, -17.8)        # F06 sheet is misplaced ~18 m north (stair boxes vs F05)
# F06 stair boxes and the shift that puts each on its F05 stair notch.
STAIR_SHIFT = [(0.7, -17.6), (0.8, -19.5), (0.5, -19.0), (-0.9, -17.2), (-1.1, -16.5), (-0.2, -17.0)]
SPANDREL = (0.97, 0.95, 0.90)   # cream precast deck spandrels
BRONZE = (0.40, 0.31, 0.24)     # dark brown cladding of the Art Building (no matching tile: neutral tinted)


def shifted(ring, d):
    return [(x + d[0], y + d[1]) for x, y in ring]


def build():
    fp = mk.ring(O["osm_footprint"])
    f6 = O["floors"]["06"]["polygons"]
    block6 = mk.ring(shifted(max(f6, key=lambda p: len(p["exterior"]))["exterior"], F06_SHIFT))
    stairs = [mk.ring(p["exterior"]) for p in f6 if len(p["exterior"]) == 5]
    box7 = mk.ring(O["floors"]["07"]["polygons"][0]["exterior"])
    B = mk.Builder()
    rng = random.Random(1)

    # parkade: per deck a 1.1 m spandrel (slab edge + barrier) over a dark open band
    bands = []
    for i in range(5):
        z = i * PK
        bands += [(z, z + PK - 1.1, "dark_band"), (z + PK - 1.1, z + PK, "cream_precast", SPANDREL)]
    mk.extrude(B, fp, bands, roof=None, rng=rng, jit=(0.93, 1.0))
    mk.parapet(B, fp, Z6, h=1.1, t=0.25, outer="cream_precast", inner="concrete", cap="concrete", roof="concrete")

    # stair towers on the deck faces; the SE mid tower is glazed (dark) in the aerials
    for k, (ring, d) in enumerate(zip(stairs, STAIR_SHIFT)):
        r = mk.offset_ring(mk.ring(shifted(ring, (d[0], d[1]))), 0.3)
        mk.prism(B, r, 0.0, Z6 + 3.2, "curtain_grey" if k == 1 else "cream_precast", top="concrete",
                 tint=(1, 1, 1) if k == 1 else SPANDREL)

    # Art Building level 6 on the top deck, level 7 studio box over its SW part
    mk.extrude(B, block6, [(Z6, Z7, "neutral", BRONZE)], roof=None, rng=rng, jit=(0.9, 1.0))
    mk.parapet(B, block6, Z7, h=0.6, t=0.3, outer="neutral", inner="grey_mid", cap="grey_mid", roof="roof_membrane")
    mk.extrude(B, box7, [(Z7, ZR, "neutral", BRONZE)], roof=None, rng=rng, jit=(0.9, 1.0))
    mk.parapet(B, box7, ZR, h=0.6, t=0.3, outer="neutral", inner="grey_mid", cap="grey_mid", roof="roof_membrane")

    # roof monitors: 2 columns x 4 rows of dark skylight bars along the long (ENE) axis [seen, aerials]
    ang = 29.4                                          # long-axis bearing of the footprint, deg from +X
    c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    for n0 in (-26.0, -4.0):
        for m0 in (-22.0, -13.0, -4.0, 5.0):
            cx, cy = n0 * c - m0 * s, n0 * s + m0 * c
            mk.prism(B, mk.rect(cx, cy, 14.0, 3.0, ang), ZR, HEIGHT, "grey_dark", top="glass_black")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         notes="OSM way/4970205 footprint (ODbL); F06 outline shifted (0, -17.8) m; storey heights inferred")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
