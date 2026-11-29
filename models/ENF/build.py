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
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# No committable photo of ENF exists, so both cameras are for view-only cmps:
#   vo_top: near-vertical view matching refs/view_only/vo_esri_enf.jpg cropped to native
#           px (167..875, 292..708) = x -40..45, y -25..25 (8.33 px/m).
#   vo_gec_south: long-lens view matching the GEC south elevation rendering (1050 x 525,
#           building 12.0 px/m, ground 116 px below centre).
CAMERAS = {"vo_top": (((2.5, 0.0, 1000.0), (2.5, 0.01, 0.0), 423.5), (708, 416)),
           "vo_gec_south": (((2.4, -400.0, 9.7), (2.4, 0.0, 9.7), 164.6), (1050, 525))}


# -------------------------------------------------------------------- BUILD ----
# Engineering Block F (1982). Footprint = OSM way/270493220 (plans 02/03/B1 match it at IoU
# 0.94-0.96, no offset needed). 3 storeys above ground (01-03) plus a partial penthouse P1
# whose outline comes from the P1 plan. ENE's tall south block stands on the OSM nodes of
# ENF's north edge (x -5.6..21.5), so that edge is pulled 5 cm south to avoid shared faces.
STOREY = 4.0                    # [inferred]: plan default; Esri lean ~11 m, GEC elevation ~13.5 m to the cornice
ROOF = 3 * STOREY               # 12.0
PARA = 0.6
EAST_PH = ROOF + 4.2            # P1 east box (Esri lean ~14.5 m, longest shadow)
WEST_PH = ROOF + 3.4            # P1 west strip + W stair (shorter shadow than the east box)
HEIGHT = EAST_PH
BEIGE = (0.86, 0.82, 0.75)      # same tint as ENE's precast
SHARED = [(-5.6, 10.1), (21.5, 10.4)]   # OSM nodes shared with ENE's south block

# P1 plan (refpack/plans/P1.png): east box and the west strip with the W stair tower
PH_EAST = [(-1.8, -6.9), (17.1, -6.9), (17.1, 9.55), (-1.8, 9.55)]
PH_WEST = [(-21.15, -6.82), (-1.85, -6.85), (-1.85, 0.84), (-20.5, 0.86), (-20.5, 2.82),
           (-27.6, 2.83), (-27.6, -1.49), (-21.14, -1.51)]


def footprint():
    pts = []
    for x, y in O["osm_footprint"]:
        if any(abs(x - a) < 0.3 and abs(y - b) < 0.3 for a, b in SHARED):
            y -= 0.05
        pts.append((x, y))
    return mk.ring(pts)


def build():
    B = mk.Builder()
    fp = footprint()
    for W in mk.walls(B, fp):
        long_side = abs(W.d[0]) > abs(W.d[1]) and W.L > 5.0
        if long_side:       # N and S faces: punched windows between precast piers
            for z0, z1, t, tint in mk.storeys(0, ROOF, 3, "precast_punched_40", BEIGE):
                W.quad(0, None, z0, z1, t, tint=tint)
            W.quad(0, None, ROOF, ROOF + PARA, "cream_precast", tint=BEIGE)
        else:               # E and W ends, stair bumps: blank precast [inferred]
            W.quad(0, None, 0, ROOF + PARA, "cream_precast", tint=BEIGE, stack=True)
    mk.parapet(B, fp, ROOF, h=PARA, t=0.3, outer=None, inner="concrete", cap="grey_mid",
               roof="roof_membrane")
    mk.prism(B, mk.ring(PH_WEST), ROOF, WEST_PH, "precast_punched_25", top="roof_membrane", tint=BEIGE)
    mk.prism(B, mk.ring(PH_EAST), ROOF, EAST_PH, "cream_precast", top="roof_membrane", tint=BEIGE)
    # rooftop units on the east box (Esri: a cluster of small fans near its N half)
    mk.prism(B, mk.rect(7.0, 4.0, 7.0, 3.0), EAST_PH, EAST_PH + 1.0, "louvre_mech", top="metal_light")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm="way/270493220", name="Engineering Block F")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
