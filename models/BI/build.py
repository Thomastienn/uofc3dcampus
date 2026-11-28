"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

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


# -------------------------------------------------------------------- BUILD ----
# Biological Sciences (1972, D.S. Stevens & Partners): a 5-storey cream concrete lab block,
# about 77 x 62 m, rotated ~30 deg, with solid stair towers on the four corners and a square
# mechanical penthouse in the middle of the roof. See refpack/REFS.md.
STOREY = 4.5                    # lab floor-to-floor [inferred]; aerial window-row pitch ~5 m
ZB = -STOREY                    # B1 floor: B1 reads as a 6th window row on the SE/SW faces [aerial]
ZR = 5 * STOREY                 # roof of floor 05 (plans 01-05)
PAR = 1.0                       # parapet [inferred]
ZP = ZR + 4.0                   # penthouse roof (plan P1) [aerial: ~1 storey, low]
ZT = ZR + PAR + 1.5             # stair tower tops, just above the parapet [aerial, satellite]
HEIGHT = ZP

CREAM = (0.98, 0.90, 0.74)      # cream concrete [aerial]
# corner stair towers: OSM protrusion vertices (hull, nudged out 0.08 m to sit on the walls)
TOWERS = [
    [(-40.2, 9.8), (-41.0, 9.3), (-42.6, 10.8), (-43.1, 13.0), (-36.7, 16.5), (-35.8, 15.8), (-34.6, 14.9), (-34.0, 12.7)],
    [(13.5, 43.8), (13.2, 45.0), (19.3, 48.5), (20.7, 47.1), (21.2, 44.9), (20.2, 44.3)],
    [(44.2, 2.8), (48.0, -4.0), (49.1, -3.3), (50.6, -4.9), (51.0, -6.9), (45.0, -10.3), (44.4, -9.8)],
    [(-5.0, -37.9), (-4.9, -39.0), (-11.0, -42.6), (-12.7, -40.8), (-13.2, -38.8), (-12.5, -38.4)],
]


def hull(pts):
    pts = sorted(set(pts))
    cross = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, hi = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0:
            lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(hi) >= 2 and cross(hi[-2], hi[-1], p) <= 0:
            hi.pop()
        hi.append(p)
    return lo[:-1] + hi[:-1]


assert hull([(0, 0), (1, 0), (1, 1), (0, 1), (0.5, 0.5)]) == [(0, 0), (1, 0), (1, 1), (0, 1)]


def _pull_in(fit, dist=1800.0):
    """Near-orthographic fit lands far out (past clip_end): slide the camera along its view
    axis to `dist` m and scale the lens so the image barely changes (as in models/AB)."""
    loc, tgt = np.array(fit["loc"]), np.array(fit["target"])
    fwd = (tgt - loc) / np.linalg.norm(tgt - loc)
    d0 = float(-loc @ fwd)
    return {**fit, "loc": (loc + fwd * (d0 - dist)).tolist(), "target": (tgt + fwd * (d0 - dist)).tolist(),
            "lens": fit["lens"] * dist / d0}


# ref1: crop of the Commons campus aerial (from the SSW, high). Points: main-block corners
# (OSM face lines intersected) W/N/E at the stair-tower tops, S at the parapet, S/W/E at grade.
_W, _N, _E, _S = (-45.0, 10.6), (22.4, 48.9), (52.7, -5.1), (-13.9, -42.9)
CAMERAS["ref1_qyd_aerial"] = (_pull_in(mk.fit_camera(
    [(*_W, ZT), (*_N, ZT), (*_E, ZT), (*_S, ZR + PAR), (*_S, ZB), (*_W, ZB), (*_E, ZB)],
    [(55, 75), (157, 50), (238, 102), (128, 123), (133, 177), (60, 125), (230, 148)],
    (300, 200), guess=((-600, -1600, 1100), (0, 0, 0), 400))), (300, 200))


def build():
    fp = mk.ring(O["osm_footprint"])
    B = mk.Builder()
    rng = random.Random(1)
    # 6 window rows (B1 + 01-05): recessed horizontal strip windows in cream concrete [aerial]
    mk.extrude(B, fp, mk.storeys(ZB, ZR, 6, "ribbon_window", CREAM), roof=None, rng=rng, jit=(0.94, 1.0))
    mk.parapet(B, fp, ZR, h=PAR, t=0.3, outer="cream_precast", inner="cream_precast", cap="cream", roof="roof_membrane")
    # full-height concrete piers on the four main faces (OSM face lines W-S-E-N), ~6.5 m bays,
    # clear of the corner towers; rooted 1 m inside to bridge the small OSM wall steps [aerial]
    C = [_W, _S, _E, _N]
    for a, b in zip(C, C[1:] + C[:1]):
        W = mk.Wall(B, a, b)
        n = round(W.L / 6.5)
        for i in range(1, n):
            u = W.L * i / n
            if 6.0 < u < W.L - 6.0:
                W.box(u - 0.5, u + 0.5, ZB, ZR + PAR, -1.0, 0.4, "cream")
    # corner stair towers: solid cream concrete, a little above the parapet [aerial, satellite]
    for t in TOWERS:
        ring = mk.offset_ring(mk.ring(hull(t)), 0.08)
        mk.prism(B, ring, ZB, ZT, "cream_precast", top="roof_membrane", tint=CREAM)
    # central mechanical penthouse (plan P1), walls unseen [inferred: cream precast]
    ph = mk.ring(O["floors"]["P1"]["polygons"][0]["exterior"])
    mk.prism(B, ph, ZR, ZP, "cream_precast", top="roof_membrane", tint=tuple(c * 0.92 for c in CREAM))
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm=O["osm"]["id"], name="Biological Sciences")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
