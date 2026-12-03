"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import os
import runpy
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402
from lettering import letters  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 3                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# ref1-3: KartaView frames (768 x 432) from the road S/SE of ENF. One joint least-squares fit
# (work/fit.py, not committed): camera yaw/pitch/focal per photo, GPS position free (+-3 m),
# shared heights; 13 points (roof corners, penthouse corners, SW base), rms 5.5 px.
#   ref1 (223126595): S + E faces from the SE.   ref2 (173110145): S face and SW corner.
#   ref3 (208484197): E face and SE corner from the plaza road.
# The fitted cameras sit at z -0.9 (road below the lawn), under the z 0 render ground, so they
# are lifted 1.0 m for the renders: the building shows ~1 m (8-13 px) low in the cmps.
# vo_top: near-vertical view matching refs/view_only/vo_esri_top.jpg cropped to native
#   px (400..1160, 420..800) = x -30..46, y 18..-20 (10 px/m).
CAMERAS = {"ref1_kv_se": (((49.7, -55.6, 0.10), (-0.7, 29.6, 14.2), 30.9), (768, 432)),
           "ref2_kv_se": (((41.1, -50.0, 0.10), (-43.0, 2.9, 11.7), 31.8), (768, 432)),
           "ref3_kv_s": (((50.7, -61.0, 0.10), (42.3, 38.5, 6.2), 23.0), (768, 432)),
           "vo_top": (((8.0, -1.0, 1000.0), (8.0, -0.99, 0.0), 473.7), (760, 380))}


# -------------------------------------------------------------------- BUILD ----
# Engineering Block F (1982). Footprint = OSM way/270493220 (plans 02/03/B1 match it at IoU
# 0.94-0.96, no offset needed). 3 storeys above grade (01-03; the S half of 01 is the top of a
# double-height B1 lab, hence the blank ground storey on the S face) plus a partial penthouse
# P1 from the P1 plan. ENE's taller south block stands on the OSM nodes of ENF's north edge
# (x -5.6..21.5): that edge is pulled 5 cm south and gets no facade (hidden by ENE).
# Heights from the joint photo fit (ground at the S face = z 0, as F01).
F02, F03 = 4.6, 9.2             # window rows: sills ~5.8 and ~10.7 in ref2
ROOF = 13.4
PARA = 0.6                      # parapet top 14.0 (fit 14.0)
TOP = ROOF + PARA
EAST_PH = 19.4                  # P1 east box (fit 19.4)
WEST_PH = 17.9                  # P1 west strip + W stair (fit 17.9)
HEIGHT = EAST_PH + 1.0          # top of the rooftop fans
BEIGE = (0.84, 0.83, 0.80)      # grey-beige precast: ref1 sunlit wall ratio 1 : 0.965 : 0.86
SHARED = [(-5.6, 10.1), (21.5, 10.4)]   # OSM nodes shared with ENE's south block
BAY, PIER, PIER_D = 3.0, 0.45, 0.35     # precast piers on the long faces (ref1/ref2, plans)

# P1 plan (refpack/plans/P1.png): east box and the west strip with the W stair tower; the stair
# part is clipped 0.1 m inside the W bump of the footprint (the plan overhangs it by ~0.7 m).
PH_EAST = [(-1.8, -6.9), (17.1, -6.9), (17.1, 9.55), (-1.8, 9.55)]
PH_WEST = [(-21.15, -6.82), (-1.85, -6.85), (-1.85, 0.84), (-20.5, 0.86), (-20.5, 2.1),
           (-26.7, 2.1), (-26.7, -1.6), (-21.14, -1.6)]


def footprint():
    pts = []
    for x, y in O["osm_footprint"]:
        if any(abs(x - a) < 0.3 and abs(y - b) < 0.3 for a, b in SHARED):
            y -= 0.05
        pts.append((x, y))
    return mk.ring(pts)


def shared(W):
    return all(any(abs(p[0] - a) < 0.3 and abs(p[1] - b + 0.05) < 0.3 for a, b in SHARED) for p in (W.a, W.p(W.L, 0, 0)))


def build():
    B = mk.Builder()
    fp = footprint()
    for W in mk.walls(B, fp):
        if shared(W):
            continue        # against ENE's taller south block
        if abs(W.d[0]) > abs(W.d[1]) and W.L > 5.0:
            # N and S faces: blank ground storey, two rows of punched windows, piers every 3 m
            W.quad(0, None, 0, F02, "cream_precast", tint=BEIGE, stack=True)
            W.quad(0, None, F02, F03, "precast_punched_25", tint=BEIGE)
            W.quad(0, None, F03, ROOF + 0.2, "precast_punched_25", tint=BEIGE)
            W.quad(0, None, ROOF + 0.2, TOP, "cream_precast", tint=BEIGE)
            for k in range(1, int(W.L / BAY + 0.5)):
                u = k * W.L / round(W.L / BAY)
                W.box(u - PIER / 2, u + PIER / 2, 0, TOP, 0, PIER_D, "cream")
        else:               # E and W ends, stair bumps: blank precast (E face seen)
            W.quad(0, None, 0, TOP, "cream_precast", tint=BEIGE, stack=True)
    # school name high on the blank E face (ref1, 2026 survey), plain text: the round gear logo is not drawn
    E = max((W for W in mk.walls(B, fp) if W.n[0] > 0.9), key=lambda W: W.L)
    for text, z, h in (("Schulich", 10.2, 0.8), ("School of Engineering", 9.2, 0.45)):
        letters(B, text, E.p(E.L / 2, 0.03, z), h, right=E.d, tint=(0.25, 0.28, 0.38), max_w=6.0)
    mk.parapet(B, fp, ROOF, h=PARA, t=0.3, outer=None, inner="concrete", cap="grey_mid",
               roof="roof_membrane")
    mk.prism(B, mk.ring(PH_WEST), ROOF, WEST_PH, "cream_precast", top="roof_membrane", tint=BEIGE)
    mk.prism(B, mk.ring(PH_EAST), ROOF, EAST_PH, "cream_precast", top="roof_membrane", tint=BEIGE)
    # rooftop fans on the east box (Esri: a cluster of small units on its N half)
    mk.prism(B, mk.rect(6.0, 5.0, 9.0, 5.0), EAST_PH, EAST_PH + 1.0, "louvre_mech", top="metal_light")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    runpy.run_path(os.path.join(HERE, "..", "KA", "build.py"))["keep_blend"](OUT)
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
