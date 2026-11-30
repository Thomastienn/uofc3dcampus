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
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {
    # Qyd aerial crop from the S (refs/ref1_qyd_aerial.jpg, 768 x 512): main roof W and N corners
    # (z 9.2) and the four penthouse roof corners (z 13.0). rms 7.3 px; distance is loose.
    "ref1_qyd_aerial": (mk.fit_camera(
        [(-21.64, 19.47, 9.2), (-3.83, 25.6, 9.2), (-5.67, 6.11, 13.0), (3.47, 11.28, 13.0), (17.84, -12.85, 13.0),
         (8.34, -18.33, 13.0)],
        [(148, 190), (268, 163), (262, 205), (330, 188), (430, 300), (360, 328)], (768, 512)), (768, 512)),
}


# -------------------------------------------------------------------- BUILD ----
# Frame: CHE has no OSM ring, so the origin is the centroid of the CHE plan outlines (outlines.json).
# Footprint: floor 02 plan outline placed by data/layout.json (F01 is the same bar, minus the SW
# fins at the S end) minus the CHD and CHF floor 01/02 outlines grown by 5 cm, so the party walls
# stop 5 cm short of the siblings. Derivation: work/footprint.py (shapely, not committed). [plan]
E = [(3.23, 13.78), (3.64, 12.41), (4.75, 11.15), (5.15, 9.78), (6.25, 8.52), (6.65, 7.15), (7.06, 7.12),
     (8.18, 4.48), (8.53, 4.54), (9.69, 1.85), (10.85, 0.5), (11.2, -0.78), (10.9, -0.87), (12.44, -3.5),
     (12.42, -3.52), (14.46, -7.0), (13.96, -7.29), (14.87, -8.89), (15.41, -8.61), (17.91, -12.87),
     (16.77, -13.88), (1.88, -22.0), (-1.02, -16.72), (-1.4, -16.79), (-2.2, -15.39), (-1.95, -15.1),
     (-2.53, -14.1), (-2.9, -14.16), (-3.65, -12.84), (-4.04, -11.47), (-4.4, -11.53), (-5.16, -10.21),
     (-5.55, -8.84), (-5.91, -8.9), (-6.67, -7.58), (-7.06, -6.21), (-7.43, -6.27), (-8.18, -4.95),
     (-8.56, -3.58), (-8.93, -3.64), (-9.68, -2.32), (-10.08, -0.95), (-10.43, -1.0), (-11.24, 0.4),
     (-11.01, 0.68), (-11.59, 1.7), (-11.95, 1.64), (-12.7, 2.95), (-13.09, 4.33), (-13.45, 4.27),
     (-14.21, 5.58), (-14.61, 6.96), (-14.96, 6.9), (-15.71, 8.22), (-16.12, 9.59), (-16.47, 9.53),
     (-17.23, 10.85), (-17.62, 12.22), (-17.98, 12.16), (-18.73, 13.48), (-19.13, 14.85), (-19.49, 14.79),
     (-19.92, 16.49), (-21.64, 19.47), (-14.85, 23.3), (-14.94, 23.45), (-14.7, 23.59), (-15.0, 24.11),
     (-12.72, 25.4), (-10.4, 21.88), (-3.83, 25.6)]
# Penthouse: P1 plan outline, clipped 5 cm off CHD and inside E. [plan; height seen ref1, Esri]
P = [(8.34, -18.33), (-5.67, 6.11), (3.47, 11.28), (14.05, -7.18), (13.89, -7.27), (14.85, -8.96),
     (15.39, -8.67), (17.84, -12.85)]
# CHE half of the one-storey link to Reeve Theatre (OSM way/35961860): from 5 cm past RT's cut
# edge to 0-0.5 m inside the CHE wall (hidden), 0.37 m clear of CHF. [OSM; inferred walls]
LINK = [(-25.42, 10.95), (-22.08, 4.77), (-20.6, 5.58), (-15.36, 8.46), (-21.5, 19.3), (-24.51, 17.79),
        (-24.49, 11.49)]
# CHE half of the pedestrian bridge to the Art Building (OSM way/1323994778, building=bridge,
# min_level=1): landing W of the S end plus the deck, cut halfway between CHE and AB. [OSM, Esri]
BRIDGE = [(-11.09, -20.07), (-8.46, -18.59), (-6.64, -17.82), (-1.94, -15.08), (-1.72, -14.26),
          (2.48, -21.56), (-1.67, -23.95), (6.67, -38.56), (0.58, -40.49)]

Z_GRADE = -1.0      # ground falls ~1.5 m N to S (City 3D ground 1108.8 N, 1106.9 SE) [city]
Z1 = 4.35           # F02 floor, Craigie Hall storey as fitted on CHC [inferred]
Z_ROOF = 8.7        # main roof, 2 storeys [seen ref1: two storeys of fins]
PAR = 0.5
Z_PH = 12.7         # penthouse roof, about 4 m over the main roof [seen ref1, Esri shadow]
Z_LINK = 3.9        # link roof, same as RT's half (RT Z_BASE) [RT]
Z_BR0, Z_BR1 = Z1 - 0.6, Z1 + 3.6   # bridge soffit and roof, deck on F02 (OSM level=1, F02 corridor) [inferred]
HEIGHT = Z_PH + 0.3

CREAM = (0.93, 0.91, 0.86)
BAY = (0.55, 0.56, 0.58)     # dark grey angled infill panels between the fins [seen vo_uc_southcourt]
BRICK = (0.62, 0.50, 0.42)   # RT link brick, matching RT


def build():
    B = mk.Builder()
    rng = random.Random(1)
    fp = mk.ring(E)
    # Main bar: sawtooth long walls = white precast fins (short faces) and dark angled bays with
    # one window per storey; plain cream precast on the straight end walls. [seen NE, SW; ends inferred]
    for W in mk.walls(B, fp):
        W.quad(0, None, Z_GRADE, 0.0, "concrete_board", tint=(0.8, 0.8, 0.78))
        if W.L < 0.75:
            W.quad(0, None, 0.0, Z_ROOF + PAR, "cream_precast", tint=CREAM)
        elif W.L < 3.0:
            k = rng.uniform(0.93, 1.0)
            for z0, z1 in ((0.0, Z1), (Z1, Z_ROOF)):
                W.quad(0, None, z0, z1, "precast_punched_40", tint=tuple(c * k for c in BAY))
            W.quad(0, None, Z_ROOF, Z_ROOF + PAR, "cream_precast", tint=CREAM)
        else:
            W.quad(0, None, 0.0, Z_ROOF + PAR, "cream_precast", tint=CREAM)
    mk.parapet(B, fp, Z_ROOF, h=PAR, t=0.3, outer=None, inner="metal_light", cap="cream", roof="roof_gravel")
    # Penthouse: plain cream box with a louvre band [seen ref1 massing; louvres inferred]
    ph = mk.ring(P)
    for W in mk.walls(B, ph):
        W.quad(0, None, Z_ROOF, Z_PH - 1.2, "cream_precast", tint=CREAM)
        W.quad(0, None, Z_PH - 1.2, Z_PH + 0.3, "louvre_mech" if W.L > 8 else "cream_precast", tint=CREAM)
    mk.parapet(B, ph, Z_PH, h=0.3, t=0.25, outer=None, inner="metal_light", cap="cream", roof="roof_membrane")
    # Link half: brick with a dark fascia, gravel roof, as RT models its half [inferred from RT]
    lk = mk.ring(LINK)
    for W in mk.walls(B, lk):
        W.quad(0, None, Z_GRADE, 3.4, "brick_buff", tint=BRICK)
        W.quad(0, None, 3.4, Z_LINK + 0.4, "dark_band")
    mk.parapet(B, lk, Z_LINK, h=0.4, t=0.3, outer=None, inner="grey_dark", cap="grey_dark", roof="roof_gravel")
    # Bridge half: glazed walkway under a cream fascia, concrete soffit [inferred]
    br = mk.ring(BRIDGE)
    for W in mk.walls(B, br):
        W.quad(0, None, Z_BR0, Z1 + 0.6, "cream_precast", tint=CREAM)
        W.quad(0, None, Z1 + 0.6, Z1 + 2.8, "ribbon_window")
        W.quad(0, None, Z1 + 2.8, Z_BR1, "cream_precast", tint=CREAM)
    B.poly(br, Z_BR0, "concrete", up=False)
    B.poly(br, Z_BR1, "roof_membrane")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         name="Craigie Hall Block E", osm_link="way/35961860 (CHE half)",
                         osm_bridge="way/1323994778 (CHE half)",
                         notes="Footprint from the F02 plan outline (layout.json), cut 5 cm short of CHD and CHF; storey heights inferred from CHC and the Qyd aerial; City 3D has one structure for all of Craigie Hall")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
