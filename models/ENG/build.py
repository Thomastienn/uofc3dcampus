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
REFS = 1                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# ref1: full frame of the Jgcab photo (768 x 469). mk.fit_camera diverges on its 5 nearly
# coplanar points, so the camera was fitted with its height fixed at 1.7 m (rms 7.6 px; the
# points are listed in refpack/REFS.md).
CAMERAS = {"ref1_jgcab": (((113.4, -99.6, 1.7), (37.2, -72.9, 19.8), 21.5), (768, 469))}


# -------------------------------------------------------------------- BUILD ----
# Engineering Block G (2016 courtyard infill, Diamond Schmitt + Gibbs Gage). Heights from the
# DSAI E-W section (scale-checked against the plan width) and photo ratios; see refpack/REFS.md.
STOREY = 4.6
ROOF = 4 * STOREY               # 18.4 main roof
PARA = 0.8                      # cream parapet, top 19.2
HEIGHT = 22.8                   # atrium skylight top
BOX_TOP = 22.5                  # set-back cream penthouse with the solar array
GLASS_TOP = 3 * STOREY          # floors 1-3 glazed on the south face, floor 4 + parapet cream
CREAM = (1.0, 0.96, 0.74)       # cream_precast tinted to the pale gold metal panels
GREY = (0.82, 0.82, 0.8)        # walls against the old blocks (unseen)

# Upper floors: plan F04 (x -23..36.4); the west strip x -23..-16.5 is glazed only to floor 3
# (aerial dark strip, ref1 setback). Its north end at y 45.8 meets Block C.
MAIN = [(-16.5, -8.9), (36.4, -8.9), (36.4, 46.2), (31.0, 46.2), (31.0, 48.1), (23.2, 48.1),
        (23.2, 45.8), (-16.5, 45.8)]
WEST = [(-23.0, -8.9), (-16.5, -8.9), (-16.5, 45.8), (-23.0, 45.8)]
BOX = [(-15.0, -4.6), (35.0, -4.6), (35.0, 17.4), (-15.0, 17.4)]     # aerial, 4.3 m back from S
ATRIUM = [(-14.4, 31.2), (28.7, 31.2), (28.7, 42.9), (-14.4, 42.9)]     # plan F03/F04 hole
PAVILION = [(25.2, -27.1), (35.0, -27.1), (35.0, -8.9), (25.2, -8.9)]   # OSM, SE glass entry
LINK = [(-19.2, -25.4), (-19.2, -8.9), (-23.3, -8.9), (-26.0, -22.0), (-26.0, -25.4)]  # OSM SW link


def south(W):
    return W.n[1] < -0.9


def build():
    B = mk.Builder()
    rng = random.Random(1)
    main, west = mk.ring(MAIN), mk.ring(WEST)
    for W in mk.walls(B, main):
        if south(W):
            for z0, z1, t, tint in mk.storeys(0, GLASS_TOP, 3, "glass_blue"):
                W.quad(0, None, z0, z1, t, tint=mk.jitter(rng, 0.92, 1.0))
        else:
            W.quad(0, None, 0, GLASS_TOP, "cream_precast", tint=GREY, stack=True)
        W.quad(0, None, GLASS_TOP, ROOF + PARA, "cream_precast", tint=CREAM, stack=True)
    inr = mk.parapet(B, main, ROOF, h=PARA, t=0.3, outer=None, inner="cream", cap="metal_light",
                     roof="roof_membrane")
    for W in mk.walls(B, west):
        if W.L < 7 or south(W):         # short S end + the W wall: glazed
            for z0, z1, t, tint in mk.storeys(0, GLASS_TOP, 3, "glass_blue"):
                W.quad(0, None, z0, z1, t, tint=mk.jitter(rng, 0.92, 1.0))
        else:
            W.quad(0, None, 0, GLASS_TOP, "cream_precast", tint=GREY, stack=True)
    B.poly(west, GLASS_TOP, "glass_black")
    # atrium skylight: glazed clerestory walls and a glass roof
    mk.extrude(B, mk.ring(ATRIUM), [(ROOF, HEIGHT, "curtain_clear")], roof="glass_pale")
    # mechanical units on the middle roof (aerial)
    for cx, cy, w, d in ((-3.0, 24.0, 10.0, 5.0), (13.0, 24.0, 6.0, 4.0), (-8.0, 28.0, 4.0, 3.0)):
        mk.prism(B, mk.rect(cx, cy, w, d), ROOF, ROOF + 2.0, "louvre_mech", top="metal_light")
    # cream penthouse over the south half, louvre band on its south face, solar array on top
    for W in mk.walls(B, mk.ring(BOX)):
        W.quad(0, None, ROOF, BOX_TOP, "cream_precast", tint=CREAM, stack=True)
        if south(W):
            W.quad(6.0, 40.0, ROOF + 0.8, ROOF + 2.6, "louvre_mech", off=0.02, tint=(0.8, 0.68, 0.45))
    B.poly(mk.ring(BOX), BOX_TOP, "roof_membrane")
    B.poly(mk.rect(10.0, 6.5, 44.0, 18.0), BOX_TOP + 0.3, "grey_dark")
    # SE glass entry pavilion over the sunken theatre stair
    pav = mk.ring(PAVILION)
    for W in mk.walls(B, pav):
        for z0, z1, t, tint in mk.storeys(0, GLASS_TOP, 3, "curtain_clear"):
            W.quad(0, None, z0, z1, t)
        W.quad(0, None, GLASS_TOP, GLASS_TOP + 0.8, "dark_band")
    B.poly(pav, GLASS_TOP + 0.8, "glass_pale")
    # SW two-storey glazed link to Block E
    link = mk.ring(LINK)
    mk.extrude(B, link, mk.storeys(0, 2 * STOREY, 2, "glass_pale") + [(2 * STOREY, 2 * STOREY + 0.8, "dark_band")],
               roof="roof_membrane", rng=rng, jit=(0.92, 1.0))
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm="way/452550147", name="Engineering Block G")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
