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
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {
    "ref1_kv_e": (((29.0, -38.9, 1.5), (-1.0, -40.2, 5.6), 26.0), (768, 432)),   # hand-placed: corner and horizon matched
    # Hand-placed: the photo is perspective-corrected (shifted lens, verticals parallel,
    # horizon low), which a centred pinhole cannot fit (DLT/LM rms > 20 px).
    "view_only/vo_hero": (((29.0, 38.0, 1.6), (15.0, 12.0, 7.5), 17.0), (768, 512)),
}


# -------------------------------------------------------------------- BUILD ----
# Heating Plant (Central Heating and Cooling Plant), 1966 + 1970/73 expansions, cogeneration
# addition and new exterior about 2011. Blocks are OSM way/271935039 split along roof joints
# read from satellite imagery (refpack/REFS.md). Heights: City of Calgary 3D Buildings
# (struct 1401348) gives roof max 13.2 m above grade at the NE corner; the rest is estimated
# from satellite shadows and photos.
GREEN = (0.27, 0.60, 0.45)      # on metal_panel_h (grey 180): mid green panels [seen hero]
GREEN_D = (0.20, 0.42, 0.30)    # darker green band on neutral (236)
RED = (0.72, 0.12, 0.15)        # on neutral: red panels [seen hero]
H_N, H_M, H_E, H_C, H_S = 13.2, 11.5, 9.6, 7.6, 9.0
PAR = 0.6                       # parapet (included in the heights above)

N = [(-32.5, 34.1), (19.2, 34.1), (19.3, 21.7), (20.1, 21.7), (20.1, 16.3), (-31.0, 16.3),
     (-31.0, 21.4), (-32.4, 21.4)]                                    # tall hall + cogen addition
M = [(-31.0, 16.3), (6.4, 16.3), (6.4, -6.8), (-31.0, -6.8)]          # old boiler hall
E = [(6.4, 16.3), (14.6, 16.3), (14.7, -14.5), (6.4, -14.5)]          # 2-storey office strip
P = [(14.7, -5.6), (19.3, -5.5), (19.3, -14.5), (14.7, -14.5)]        # low E annex
C = [(-12.0, -6.8), (6.4, -6.8), (6.4, -14.5), (-12.0, -14.5)]        # low link
S = [(-15.7, -14.5), (16.0, -14.5), (16.0, -37.0), (-15.7, -37.0)]    # south hall
STACK = (-37.4, 24.7, 3.5, 1.6, 30.0)   # x, y, base r, top r, height: tapered stack


def facing(W):
    """Compass letter of a wall's outward normal."""
    nx, ny = W.n
    return ("E" if nx > 0 else "W") if abs(nx) > abs(ny) else ("N" if ny > 0 else "S")


def panels(W, z0, z1, tile="metal_panel_h", tint=(1, 1, 1)):
    W.quad(0, None, z0, z1, tile, tint=tint, stack=True)


def block(B, ring, h, rng, wall_fn, upper_only=False):
    """Walls by wall_fn(W, h, rng), then parapet cap and membrane roof."""
    for W in mk.walls(B, mk.ring(ring)):
        W.upper_only = upper_only
        wall_fn(W, h, rng)
    mk.parapet(B, mk.ring(ring), h - PAR, h=PAR, outer=None, inner="metal_light",
               cap="grey_mid", roof="roof_membrane")


def hall_wall(W, h, rng):
    """Tall hall: base band, louvre band to just under the roof, green cap [seen hero, E face].
    Band heights from ratios along the hero's vertical edges (base 6.2-7.4 m, louvres to
    12.75 m). Red base only on the cogen addition's long E face [seen]; doors [seen hero];
    other faces green [inferred]."""
    j = mk.jitter(rng, 0.93, 1.0)[0]
    g = tuple(c * j for c in GREEN)
    f = facing(W)
    if f == "S":                     # only shows above the lower blocks
        panels(W, 0, h, tint=g)
        return
    if f == "E" and W.L > 10:        # u runs S to N
        W.quad(0, None, 0, 6.6, "neutral", tint=tuple(c * j for c in RED))
        W.quad(2.5, 8.0, 0, 6.0, "garage_door", off=0.03, tint=RED, fit=True)
        W.quad(10.6, 11.6, 0, 2.3, "garage_door", off=0.03, tint=RED, fit=True)
    else:
        panels(W, 0, 6.6, tint=g)
        if f == "E":                 # red man door in the green bump
            W.quad(2.0, 3.1, 0, 2.3, "garage_door", off=0.03, tint=RED, fit=True)
    W.quad(0, None, 6.6, 12.6, "louvre_mech", tint=(0.55, 0.57, 0.56), stack=True)
    panels(W, 12.6, h, tint=g)


def old_wall(W, h, rng):
    """Re-clad old plant: concrete base, green bands around light panels [seen KartaView E]."""
    j = mk.jitter(rng, 0.94, 1.0)[0]
    if not W.upper_only:
        W.quad(0, None, 0, 4.2, "concrete_board", tint=(j, j, j), stack=True)
    W.quad(0, None, 4.2, 4.9, "neutral", tint=tuple(c * j for c in GREEN_D))
    panels(W, 4.9, h - 1.0, tint=(j, j, j))
    W.quad(0, None, h - 1.0, h, "neutral", tint=tuple(c * j for c in GREEN_D))


def office_wall(W, h, rng):
    """2-storey office strip: green panels with strip windows [seen hero, far]."""
    j = mk.jitter(rng, 0.93, 1.0)[0]
    for z in (0.0, 4.0):
        W.quad(0, None, z, z + 3.8, "ribbon_window", tint=tuple(c * j for c in GREEN), stack=True)
    W.quad(0, None, 7.8, h, "neutral", tint=tuple(c * j for c in GREEN_D))


def stack(B, x, y, r0, r1, h, n=12):
    """Tapered round stack [seen satellite: 7 m base disc, 3 m flue, 34 m shadow]."""
    ring = lambda r, z: [(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n), z)
                         for i in range(n)]
    lo, hi = ring(r0, 0.0), ring(r1, h)
    for i in range(n):
        k = (i + 1) % n
        pts = [lo[i], lo[k], hi[k], hi[i]]
        B.face(pts, B.uv_flat("metal_light", pts), (0.92, 0.92, 0.92))
    B.poly([(p[0], p[1]) for p in ring(r1, h)], h, "grey_dark")


def build():
    B = mk.Builder()
    rng = random.Random(1)
    block(B, N, H_N, rng, hall_wall)
    block(B, M, H_M, rng, old_wall)
    # South hall: upper storey overhangs a concrete base set back 1 m [seen KartaView E].
    mk.inset_band(B, mk.ring(S), 0, 4.2, 1.0, "concrete_board", soffit="white", sill="concrete")
    block(B, S, H_S, rng, old_wall, upper_only=True)
    block(B, C, H_C, rng, old_wall)
    block(B, E, H_E, rng, office_wall)
    # Low annex on the E side, light roof [seen satellite]; walls [inferred].
    mk.extrude(B, mk.ring(P), [(0, 4.0, "concrete_board"), (4.0, 4.5, "neutral", GREEN_D)],
               roof="roof_gravel")
    stack(B, *STACK)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, STACK[4], bud, REFS, lods=lods)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, H_N))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
