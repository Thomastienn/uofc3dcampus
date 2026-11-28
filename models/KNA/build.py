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

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
# No fit: the one committable photo (aerial) is too coarse to pick 6 sure points on KNA.
CAMERAS = {}


# -------------------------------------------------------------------- BUILD ----
# Massing rings in the model frame (m, +X east, +Y north), derived once with shapely from
# outlines.json + OSM (ODbL): courtyard = way/1320026143, RED/GOLD = building:part ways
# 749349006 / 749349007, F2 = floor 02 plan outline shifted (-32.95, +0.6) m onto the
# floor 01 / B1 pool wing (its layout.json placement is off by its centroid offset), cleaned and
# clipped to OSM. ROOF0/ROOF1 = OSM footprint minus the courtyard, split in two simple polygons.
COURT = [(-6.4, 61.3), (14.8, 73.3), (18.8, 66.3), (-2.4, 54.2)]
F2 = [(-9.0, 70.8), (-0.3, 55.8), (-18.8, 45.2), (-6.6, 24.2), (-24.6, 13.7), (-10.7, -10.2), (-13.6, -11.7), (-7.2, -23.1), (-30.1, -35.2), (-31.2, -35.8), (-30.7, -36.7), (-34.4, -38.8), (-68.2, 19.3), (-69.5, 18.6), (-72.8, 24.3), (-71.4, 25.1), (-75.8, 32.6)]
RED = [(21.5, -37.2), (10.0, -43.7), (7.3, -38.5), (8.7, -37.7), (-8.0, -9.0), (28.7, 11.8), (47.8, -21.2), (22.0, -36.0)]
GOLD = [(28.7, 11.8), (51.2, 24.5), (65.5, -0.4), (67.8, 0.8), (72.7, -8.1), (47.8, -21.2)]
ROOF0 = [(19.4, 89.7), (26.7, 76.8), (27.0, 75.7), (16.8, 69.8), (14.8, 73.3), (-6.4, 61.3), (-4.3, 57.7), (-76.8, 15.8), (-78.5, 18.7), (-77.1, 19.7), (-83.5, 30.9), (-28.5, 62.2), (-35.4, 74.7), (-3.2, 93.0), (3.9, 80.9)]
ROOF1 = [(30.3, 64.6), (26.8, 60.5), (23.5, 63.4), (22.7, 62.5), (34.3, 41.9), (33.3, 41.4), (44.1, 22.2), (50.6, 26.1), (65.7, -0.0), (67.9, 1.2), (73.1, -8.2), (58.5, -16.5), (58.1, -15.8), (48.2, -21.4), (22.3, -36.2), (22.4, -37.0), (9.9, -44.1), (6.9, -38.4), (8.2, -37.6), (-8.2, -9.2), (-13.2, -11.8), (-6.8, -23.2), (-40.2, -42.4), (-31.2, -58.3), (-28.8, -58.9), (-26.9, -57.9), (-23.5, -58.6), (-22.2, -60.4), (-23.1, -63.4), (-24.9, -64.5), (-28.0, -63.7), (-28.8, -62.2), (-32.6, -61.2), (-76.8, 15.8), (-4.3, 57.7), (-3.2, 55.6), (-2.4, 54.2), (18.8, 66.3), (16.8, 69.8), (27.0, 75.7)]

Z1 = 5.0                        # one-storey base (gym-building ground floor) [inferred]
Z_F2 = 9.5                      # pool hall + north office bar, 2 storeys [plan: floor 02]
Z_GYM = 10.5                    # Red / Gold gym boxes, double height [inferred]
HEIGHT = Z_GYM
SANDSTONE = (0.88, 0.76, 0.70)   # tint: buff brick towards the pink-tan sandstone [view-only photo]
TAN = (0.80, 0.74, 0.68)          # tint: gym masonry, tan-brown in the aerial [ref1]


def facing(W):
    """Compass bearing of a wall's outward normal (0 = north, 90 = east)."""
    return math.degrees(math.atan2(W.n[0], W.n[1])) % 360


def build():
    fp = mk.ring(O["osm_footprint"])
    B = mk.Builder()
    rng = random.Random(1)
    # base storey: light precast with punched windows, dark fascia
    mk.extrude(B, fp, [(0, 3.8, "precast_punched_25"), (3.8, Z1, "dark_band")], roof=None, rng=rng, jit=(0.9, 1.0))
    for r in (ROOF0, ROOF1):
        B.poly(mk.ring(r), Z1, "roof_gravel")
    # courtyard (way/1320026143): inward walls, paved floor
    court = mk.ring(COURT)
    for W in mk.walls(B, court[::-1]):
        W.quad(0, None, 0, 3.8, "ribbon_window")
        W.quad(0, None, 3.8, Z1, "dark_band")
    B.poly(court, 0.02, "concrete")
    # pool hall + north bar: Paskapoo sandstone faked with tinted buff brick (no sandstone tile)
    # [inferred]; gyms: tan masonry boxes with a clerestory band [aerial, inferred clerestory]
    mk.extrude(B, mk.ring(F2), [(Z1, Z_F2 - 0.8, "brick_buff", SANDSTONE), (Z_F2 - 0.8, Z_F2, "dark_band")], roof="roof_membrane", rng=rng, jit=(0.92, 1.0))
    for r in (RED, GOLD):
        mk.extrude(B, mk.ring(r), [(Z1, 6.7, "brick_buff", TAN), (6.7, Z_GYM - 0.6, "ribbon_window"), (Z_GYM - 0.6, Z_GYM, "dark_band")], roof="roof_membrane", rng=rng, jit=(0.88, 1.0))
    # main entrance on the longest east-facing base wall (University Court side) [inferred]
    east = max((W for W in mk.walls(B, fp) if 45 <= facing(W) <= 135), key=lambda W: W.L)
    mid = east.L / 2
    east.quad(mid - 9, mid + 9, 0, 4.5, "storefront", off=0.03)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                          notes="Heights inferred (no free ground photos): base 5.0 m, pool hall + north bar 9.5 m, Red/Gold gyms 10.5 m. OSM height=27.5 not used. Courtyard way/1320026143, gym parts way/749349006, way/749349007 (ODbL).")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
