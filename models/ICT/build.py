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

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 5                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {
    # hand-solved from 3 points (SW top corner, NW top corner, SW corner at the F02 line):
    # W face + S end from the SW, ground, looking up ~23 deg
    "ref_d155": (((-56.0, -40.0, 1.6), (-18.0, -12.0, 21.0), 28.0), (768, 512)),
    # hand-solved from the horizon and the SE corner: E face over the E wedge, from an
    # upper window to the E
    "ref_badger": (((67.0, -5.0, 12.0), (18.7, -24.3, 15.3), 35.0), (768, 576)),
}


# -------------------------------------------------------------------- BUILD ----
# Massing from refpack/plans (F01-F07, P1) + OSM way/1174102420; see refpack/REFS.md.
# Tower F01-F07 on the F03 outline, 2-storey W wing (F02 west of the tower), 1-storey
# E lecture wedge (F01/OSM east of the tower), mechanical penthouse spine (P1).
G = 5.0                         # ground storey F01 (taller colonnade row in d155) [inferred]
ST = 4.0                        # upper storey height [inferred: no sections]
N = 7                           # tower storeys F01-F07 [plan]
TOP = G + (N - 1) * ST          # tower roof
PAR = 1.0                       # tower parapet
PH = TOP + 4.5                  # penthouse roof (P1)
STAIR = TOP + 6.0               # stair shafts rising above the penthouse [seen d138]
WING = G + ST                   # W wing roof (F01-F02)
WEDGE = 6.0                     # E lecture wedge roof [inferred height]
HEIGHT = STAIR
SILVER = (0.93, 0.94, 0.96)     # aluminium panel cladding
TAN = (1.0, 0.95, 0.88)         # tan ground-face block (E wedge, d139)
GREEN = (0.88, 1.0, 0.95)
PALE = (0.92, 0.98, 0.96)       # long-face curtain grid: pale green glass, silver caps

TOWER = [(14.9, -23.3), (15.1, 22.0), (10.5, 22.0), (10.5, 28.0), (5.7, 28.0), (5.7, 33.1),
         (0.6, 33.1), (0.6, 30.5), (-8.0, 30.5), (-8.0, 28.0), (-12.7, 28.0), (-12.7, 24.5),
         (-17.2, 24.5), (-17.2, 22.1), (-22.1, 22.1), (-22.1, -14.3), (-21.7, -14.3),
         (-21.7, -23.0), (-18.6, -23.0), (-18.6, -25.8), (-14.2, -25.8), (-14.2, -29.6),
         (-12.8, -29.6), (-12.8, -34.4), (-7.5, -34.4), (-7.5, -31.8), (1.0, -31.8),
         (1.0, -29.3), (5.8, -29.3), (5.8, -25.8), (10.2, -25.8), (10.2, -23.3)]
WWING = [(-22.1, 5.9), (-22.1, 22.1), (-25.8, 22.1), (-25.8, 34.4), (-26.8, 34.4), (-26.8, 37.6),
         (-54.2, 37.6), (-54.2, 34.4), (-55.3, 34.4), (-55.3, 22.1), (-67.0, 22.1), (-67.0, 18.6),
         (-58.4, 16.3), (-58.7, 15.0)]
EWEDGE = [(14.9, -22.3), (21.7, -22.2), (21.7, -25.9), (28.4, -25.9), (28.4, -27.6), (38.6, -27.6),
          (38.6, -26.0), (45.3, -25.9), (45.3, -22.3), (48.9, -22.4), (48.9, -18.9), (50.9, -16.6),
          (51.3, -12.6), (54.1, -12.6), (54.1, -13.1), (62.9, -12.9), (62.9, -6.8), (54.0, -6.9),
          (54.0, -7.4), (52.7, -7.4), (36.2, -3.4), (17.9, 1.2), (15.0, 1.9)]
STAIRS = [(-12.8, -7.5, -34.4, -29.6), (0.6, 5.7, 28.0, 33.1)]   # x0, x1, y0, y1 [plan]


def in_stair(x, y):
    return any(x0 - 0.1 <= x <= x1 + 0.1 and y0 - 0.1 <= y <= y1 + 0.1 for x0, x1, y0, y1 in STAIRS)


def tower(B, rng):
    ring = mk.ring(TOWER)
    for W in mk.walls(B, ring):
        mx, my = W.p(W.L / 2, 0, 0)[:2]
        glass = not in_stair(mx, my) and (abs(W.n[0]) > 0.7 or W.L < 3.5)
        long_face = abs(W.n[0]) > 0.7 and W.L > 8
        for i in range(N):
            z0, z1 = (0, G) if i == 0 else (G + (i - 1) * ST, G + i * ST)
            if glass:
                k = rng.uniform(0.9, 1.0) * (0.8 if i == 0 else 1.0)    # ground storey in shade
                tile, tint = ("glass_pale", PALE) if long_face else ("curtain_green", GREEN)
                W.quad(0, None, z0, z1, tile, tint=tuple(c * k for c in tint))
            else:
                W.quad(0, None, z0, z1, "metal_panel_h", tint=SILVER, stack=True)
    mk.parapet(B, ring, TOP, h=PAR, t=0.3, outer="metal_panel_h", inner="metal_light",
               cap="metal_light", roof="roof_membrane")


def build():
    B = mk.Builder()
    rng = random.Random(1)
    tower(B, rng)
    # mechanical penthouse spine and SW shaft (P1) [plan], silver [inferred]
    for poly in O["floors"]["P1"]["polygons"]:
        mk.prism(B, mk.ring(poly["exterior"]), TOP, PH, "metal_panel_h", top="roof_membrane",
                 tint=SILVER)
    for x0, x1, y0, y1 in STAIRS:                       # stair shafts above the penthouse
        mk.prism(B, mk.rect((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0), PH, STAIR,
                 "metal_panel_h", top="metal_light", tint=SILVER)
    # W wing: 2 storeys [plan], cladding [inferred]
    ww = mk.ring(WWING)
    mk.extrude(B, ww, [(0, G, "ribbon_window", (0.88, 0.9, 0.93)), (G, WING, "ribbon_window", (0.88, 0.9, 0.93))], roof=None,
               rng=rng, jit=(0.9, 1.0))
    mk.parapet(B, ww, WING, h=0.8, t=0.3, outer="metal_panel_h", inner="metal_light",
               cap="metal_light", roof="roof_gravel")
    # E lecture wedge: 1 tall storey, tan block, glazed N diagonal face [seen aerial, badger]
    ew = mk.ring(EWEDGE)
    for W in mk.walls(B, ew):
        if W.n[1] > 0.5 and W.L > 15:
            W.quad(0, None, 0, WEDGE, "curtain_green", tint=GREEN)
        else:
            W.quad(0, None, 0, WEDGE, "brick_buff", tint=TAN, stack=True)
    mk.parapet(B, ew, WEDGE, h=0.6, t=0.3, outer="metal_panel_h", inner="metal_light",
               cap="metal_light", roof="roof_gravel")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm="way/1174102420", name="Information and Communication Technology")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
