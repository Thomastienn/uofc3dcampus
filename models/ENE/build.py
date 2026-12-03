"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                        # committable reference photos in refs/

# -------------------------------------------------------------------- BUILD ----
# Engineering Block E (1964). OSM way/270493221 only: data/ENE.json has no plan geometry and no
# layout placement. Three parts (see refpack/REFS.md):
#   north wing  y > -14.9: sawtooth W face, 3 window rows, roof 9.7 [lidar], 3.6 m under END's roof
#   south part  y < -14.9: 3 window rows over z 0, roof 13.3 [lidar]
#   upper box   over the S half of the south part, set back ~4 m from W and ~3 m from E: roof 19.1
#               [lidar]; hidden from the S by ENF's P1 box
# The cream "SCHULICH" end wall with the loading door seen from the W parking lot is ENF's W end,
# not ENE (KartaView 105702079/81, renders/view_only/ctx_*).
# NRCan HRDEM 2020 DSM: flat 1125.24 m asl over 797 m2 = 9.7 above z 0 (viewer base 1115.5) [lidar]
N_ROOF = 9.7
S_ROOF = 13.3                   # south part roof, DSM flat 1128.84 m asl over 441 m2 [lidar]
BOX_TOP = 19.1                  # upper box roof, DSM flat 1134.64 m asl over 228 m2 [lidar]
PARA = 0.6
HEIGHT = BOX_TOP
BEIGE = (0.86, 0.82, 0.75)      # beige-grey precast with vertical piers
CREAM = (0.88, 0.83, 0.76)      # smooth cream-beige panels
CUT = -14.9                     # N edge of the south part (Esri roof step, ENG link lands on it)

SRC = [tuple(p) for p in O["osm_footprint"][:-1]]
i = SRC.index((4.23, -14.86))
# OSM nodes shared with ENG (its link and W edge), moved 8-12 cm into ENE to keep >= 5 cm off ENG's glb
MOVE = {(8.86, -11.51): (8.78, -11.43), (4.23, -12.59): (4.23, -12.51)}
NORTH_RING = [MOVE.get(p, p) for p in SRC[:i + 1]]      # (-7.74, -14.93) .. (4.23, -14.86), closed along CUT
SOUTH_RING = [SRC[0]] + [(x, y - 0.12) for x, y in SRC[i:i + 3]] + SRC[i + 3:]   # N edge E of x 4.2 under the ENG link


def ys(x):                      # y of the S wall (-7.73, -58.84)..(19.35, -58.47), 0.35 m inside it
    return -58.84 + (x + 7.73) * 0.37 / 27.08 + 0.35


BOX_RING = [(-3.7, ys(-3.7)), (16.1, ys(16.1)), (16.1, -39.4), (-3.7, -39.4)]

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# ref1: KartaView 105702077 (768 x 576) from the W parking lot, set by hand against the ENF/ENE
# context render (work/ctx.py, not committed): ENF's W end at the right edge, ENE's W face behind trees.
# Eye 1.6 m over the W lot (grade -5.0 [lidar]).
CAMERAS = {"ref1_kv_sw": (((-91.0, -43.0, -3.4), (8.03, -56.92, 14.95), 40.0), (768, 576)),
           # near-vertical view for the view-only Esri roof cmp (x -20..30, y -65..48)
           "vo_top": (((5.0, -8.5, 1000.0), (5.0, -8.49, 0.0), 720.0), (300, 676))}


def grade(W):
    """Lowest DTM grade 1.5 m outside wall W [lidar, z from 1115.5 asl]; walls reach it (buried below it is fine)."""
    x, y = W.p(W.L / 2, 0, 0)[:2]
    if y < CUT:                                 # south part: W lot -5.4, E lane -1.8, S / N courtyard edge -5.0
        return -5.5 if x < 0 else (-1.8 if x > 19 else -5.0)
    return -4.5 if x > 4 else (-2.9 if y > 30 else -2.1)   # north wing: E courtyard, NW end, W lane


def footing(W):
    """Wall from grade up to z 0: a window storey where a full B1 is exposed (W lot, E courtyard), else a plinth."""
    g = grade(W)
    if g < -4:
        punched(W, g, 0, 1)
    else:
        W.quad(0, None, g, 0, "concrete", tint=BEIGE)


def on_cut(W):
    return abs(W.a[1] - CUT) < 0.1 and abs(W.d[1]) < 0.01


def punched(W, z0, z1, n):
    for a, b, t, tint in mk.storeys(z0, z1, n, "precast_punched_40", BEIGE):
        W.quad(0, None, a, b, t, tint=tint)


def build():
    B = mk.Builder()
    north, south = mk.ring(NORTH_RING), mk.ring(SOUTH_RING)
    for W in mk.walls(B, north):
        if on_cut(W):
            continue                                    # inside the south part
        footing(W)
        punched(W, 0, N_ROOF, 3)
        W.quad(0, None, N_ROOF, N_ROOF + PARA, "cream_precast", tint=BEIGE)
    mk.parapet(B, north, N_ROOF, h=PARA, t=0.3, outer=None, inner="concrete", cap="grey_mid", roof="roof_membrane")
    for W in mk.walls(B, south):
        if on_cut(W) and min(W.a[0], W.p(W.L, 0, 0)[0]) < -7:  # W of x 4.2 the north wing covers it up to its parapet
            W.quad(0, None, N_ROOF + PARA, S_ROOF + PARA, "cream_precast", tint=BEIGE)
            continue
        footing(W)
        punched(W, 0, S_ROOF, 3)
        W.quad(0, None, S_ROOF, S_ROOF + PARA, "cream_precast", tint=BEIGE)
    mk.parapet(B, south, S_ROOF, h=PARA, t=0.3, outer=None, inner="concrete", cap="grey_mid", roof="roof_membrane")
    mk.prism(B, mk.ring(BOX_RING), S_ROOF, BOX_TOP, "cream_precast", top="roof_membrane", tint=CREAM)
    # rooftop units on the south part, N of the box (Esri, lean-corrected)
    mk.prism(B, mk.rect(11.2, -37.5, 6.0, 2.5), S_ROOF, S_ROOF + 1.5, "louvre_mech", top="metal_light")
    return mk.finish(B, CODE)


_bake_ao = mk.bake_ao


def bake_ao(obj, samples=64):
    """shortcut: modelkit's AO ground plane sits at z 0; lift the model so it meets the lowest grade (-5.5),
    else the B1 storey on the W lot bakes black. Feet on higher grade get no contact shadow."""
    obj.location.z += 5.5
    try:
        _bake_ao(obj, samples)
    finally:
        obj.location.z -= 5.5


mk.bake_ao = bake_ao


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         osm="way/270493221", name="Engineering Block E")
    if render:
        ground = mk.render_setup()[0]
        ground.location.z = -1.8                      # E lane, the highest wall foot (grade())
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        ground.location.z = -5.0                      # W lot, where ref1 stands
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
