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
REFS = 3                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {"view_hero_nnw": (((-25.0, 95.0, 1.7), (8.0, 35.0, 17.0), 20.0), (750, 300)),
           "view_east": (((140.0, -20.0, 40.0), (0.0, 0.0, 15.0), 30.0), (640, 400))}


# -------------------------------------------------------------------- BUILD ----
# Slab frame from OSM way/487856208: s along the long axis (63.7 deg from east, NNE), t across
# it towards ESE, origin at the OSM vertex (-36.27, -20.07) on the west face. See refpack/REFS.md.
TH = math.radians(63.7)
U = (math.cos(TH), math.sin(TH))
NV = (math.sin(TH), -math.cos(TH))
P0 = (-36.27, -20.07)
G1 = 4.5                        # ground storey (colonnade on the west face)
BAND = 3.4                      # G1A..04A: nine equal bands (lab + interstitial levels)
ROOF = G1 + 9 * BAND            # 35.1
PARA = 1.0
ATRIUM = G1 + 5 * BAND          # 21.5, atrium roof [inferred from interior photos]
ANNEX = 8.0                     # SE annex, G1 + 01 [plan], height [inferred]
HEIGHT = ROOF + PARA + 4.0      # top of the north penthouse
GREY = (0.62, 0.65, 0.70)       # grey metal-panel tint on ribbon_window / metal_panel_h
GLASS = (0.85, 0.92, 0.95)


def st(s, t):
    return (P0[0] + U[0] * s + NV[0] * t, P0[1] + U[1] * s + NV[1] * t)


def srect(s0, s1, t0, t1):
    return mk.ring([st(s0, t0), st(s1, t0), st(s1, t1), st(s0, t1)])


def bar_ring():
    """Lab bar: OSM ring with the atrium and SE annex cut off at t = 28.8 [plan, floors 01-04]."""
    return mk.ring([(-58.12, -66.54), (-36.68, -77.24), (-31.07, -65.47), (-25.79, -67.82),
                    (-10.81, -35.72), st(-2.8, 28.8), (24.96, 38.77), (26.18, 41.36), (21.28, 43.56),
                    (23.24, 47.52), (15.32, 52.31), (5.43, 59.45), (2.99, 54.67), (1.03, 55.31),
                    (-36.27, -20.07), (-37.31, -23.31)])


def facade(W, rng):
    """Tile per wall from its outward normal and its position along the slab."""
    nx, ny = W.n
    b = (W.a[0] + W.d[0] * W.L, W.a[1] + W.d[1] * W.L)
    north = nx * U[0] + ny * U[1] > 0.7
    west = -(nx * NV[0] + ny * NV[1]) > 0.7
    sa = (W.a[0] - P0[0]) * U[0] + (W.a[1] - P0[1]) * U[1]
    sb = (b[0] - P0[0]) * U[0] + (b[1] - P0[1]) * U[1]
    upper = [(G1 + i * BAND, G1 + (i + 1) * BAND) for i in range(9)]

    def bands(u0, u1, tile, tint):
        for z0, z1 in upper:
            W.quad(u0, u1, z0, z1, tile, tint=tuple(c * mk.jitter(rng, 0.94, 1.0)[0] for c in tint))
        W.quad(u0, u1, ROOF, ROOF + PARA, "metal_panel_h", tint=GREY)

    if north or (west and min(sa, sb) > 80):          # glass north end [seen hero]
        W.quad(0, None, 0, G1, "storefront", tint=(0.8, 0.85, 0.9))
        bands(0, None, "glass_blue", GLASS)
    elif west:
        if sa > 80:                                   # long west wall, s 84 -> 0 [seen hero]
            g = sa - 76.0                              # glass corner wrap, then panel, then glass bands
            W.quad(0, g + 12.0, 0, G1, "storefront", tint=(0.8, 0.85, 0.9))
            W.quad(g + 12.0, None, 0, G1, "storefront", off=-1.5, tint=(0.8, 0.85, 0.9))  # colonnade
            for u in range(int(g) + 15, int(W.L) - 2, 9):
                W.box(u, u + 0.6, 0, G1, -1.5, 0.0, "white")
            W.hquad(g + 12.0, W.L, -1.5, 0.0, G1, "white", up=False)
            bands(0, g, "glass_blue", GLASS)
            bands(g, g + 12.0, "ribbon_window", GREY)
            bands(g + 12.0, None, "curtain_green", (0.85, 0.92, 0.95))
        else:                                          # C-wing west face [inferred: same glass bands]
            W.quad(0, None, 0, G1, "storefront", tint=(0.8, 0.85, 0.9))
            bands(0, None, "curtain_green", (0.85, 0.92, 0.95))
    else:                                              # east and south faces [inferred]
        W.quad(0, None, 0, G1, "metal_panel_h", tint=GREY, stack=True)
        bands(0, None, "ribbon_window", GREY)


def build():
    B = mk.Builder()
    rng = random.Random(1)
    bar = bar_ring()
    for W in mk.walls(B, bar):
        facade(W, rng)
    mk.parapet(B, bar, ROOF, h=PARA, outer=None, inner="metal_light", cap="metal_light", roof="roof_gravel")

    # Atrium between the bar and HMRB/HSC: glass walls, membrane roof with two skylight strips.
    atr = mk.ring([(10.45, -26.39), (38.87, 32.92), (36.0, 33.97), (24.96, 38.77), st(15.0, 28.8)])
    for W in mk.walls(B, atr):
        if abs(W.d[0] * U[0] + W.d[1] * U[1]) > 0.95 \
                and abs((W.a[0] - P0[0]) * NV[0] + (W.a[1] - P0[1]) * NV[1] - 28.8) < 0.5:
            continue                                   # shared wall with the bar
        W.quad(0, None, 0, ATRIUM, "curtain_clear", tint=GLASS, stack=True)
    B.poly(atr, ATRIUM, "roof_membrane")
    for t0 in (32.0, 38.5):
        B.poly(srect(17.0, 78.0, t0, t0 + 3.0), ATRIUM + 0.4, "glass_pale")

    # SE annex (GB00B) [plan], 2 storeys [inferred].
    anx = mk.ring([(-10.81, -35.72), (11.23, -46.77), (19.08, -30.49), (10.45, -26.39), st(15.0, 28.8), st(-2.8, 28.8)])
    for W in mk.walls(B, anx):
        W.quad(0, None, 0, G1, "storefront", tint=(0.8, 0.85, 0.9))
        W.quad(0, None, G1, ANNEX, "metal_panel_h", tint=GREY, stack=True)
    B.poly(anx, ANNEX, "roof_membrane")

    # Roof: stair/elevator penthouses [plan P1] and lab exhaust stacks [seen ref1, positions inferred].
    mk.prism(B, srect(80.5, 86.5, 4.0, 22.0), ROOF, ROOF + PARA + 4.0, "metal_panel_h", tint=GREY)
    mk.prism(B, srect(-8.0, -1.0, 4.0, 20.0), ROOF, ROOF + PARA + 3.0, "metal_panel_h", tint=GREY)
    mk.prism(B, srect(-48.0, -42.0, 4.0, 18.0), ROOF, ROOF + PARA + 3.0, "metal_panel_h", tint=GREY)
    for s in (12, 16, 20, 24, 44, 48, 52, 56):
        mk.prism(B, srect(s, s + 0.9, 13.0, 13.9), ROOF, ROOF + 5.0, "metal_light", top="grey_dark")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
