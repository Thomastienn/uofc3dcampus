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
REFS = 0                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {
    # View-only check against the CANA photo (refs/view_only/vo_cana_15-0001.jpg): mk.fit_camera on
    # 7 roof/base corners, rms 18.9 px. The camera lands 12 m below z = 0, so the 1990 photo is
    # probably cropped/rescaled or taken from a lower lot. Raised to eye height here (a camera
    # under the ground plane renders black); view-only, so it renders into renders/view_only/.
    "view_only/vo_cana": (((-130.2, 190.4, 2.0), (-98.8, 152.0, 3.7), 77.0), (1084, 450)),
}


# -------------------------------------------------------------------- BUILD ----
# University Research Centre (URC), ex Esso / Imperial Oil Research Centre (CANA, 1990).
# Footprint: OSM way/23647430. The plan sheets are stretched about 7 % in y against OSM and
# the Esri imagery (plan N edge +3 m, S edge -4 m), so OSM rules; plan-only features are mapped
# with y_osm = 0.9365 * y_plan + 0.52 (fit on the overall N/S extents). See refpack/REFS.md.
STOREY = 4.2                    # [inferred] lab building; 4 storeys [seen] (CANA photo)
N = 4
Z_ROOF = N * STOREY             # 16.8
PARAPET = 1.2
HEIGHT = Z_ROOF + PARAPET + 0.8  # red frames / entrance tower top out above the parapet
RED = (0.85, 0.13, 0.12)        # neutral x RED: the red portal frames

# 4-storey office + lab block: OSM ring minus the 1-storey S annex and SW shed.
MAIN = [(-51.5, 51.0), (-52.0, -4.4), (-48.5, -4.4), (-21.0, -3.9), (-21.0, 2.3), (-17.8, 2.3),
        (-17.8, 0.0), (-8.4, 0.0), (-8.4, -9.0), (1.8, -9.0), (1.8, -11.8), (12.2, -11.8),
        (12.2, -9.0), (17.6, -9.0), (21.5, -8.9), (21.5, -7.5), (40.4, -7.5), (40.4, -14.2),
        (45.2, -14.2), (45.2, -12.4), (68.2, -12.3), (68.2, 33.4), (44.5, 33.4), (44.5, 38.9),
        (20.6, 38.9), (20.6, 45.8), (-21.0, 45.8), (-21.0, 51.0)]
# 1-storey S annex (labs / plant) [plan F01 only] and SW shed [OSM, Esri roof]; heights [inferred].
ANNEX = [(-19.9, -3.9), (-19.9, -15.8), (-13.9, -15.8), (-13.8, -23.4), (-4.1, -23.4),
         (-4.1, -34.5), (17.7, -34.5), (17.6, -9.0)]
SHED = [(-48.5, -4.4), (-48.4, -27.7), (-56.8, -27.5), (-56.9, -7.1), (-51.2, -7.1), (-51.1, -4.5)]
# Glazed atrium roofs (Esri imagery, inside the plan F02-F04 voids) and roof plant boxes.
SKYLIGHTS = [(-44, -23, 32, 36), (-20, 19, 25, 31), (22.5, 43, 18.6, 23), (47, 64, 14, 17.7)]
PLANT = [(-33, -25, 13, 20, 2.5), (20, 27, 4, 10, 2.5), (44, 55, -5, 2, 2.5),
         (0, 4, 4, 17, 2.0), (-19, -7.5, 14, 17.7, 1.8)]


def box_xy(x0, x1, y0, y1):
    return mk.ring([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])


def red_prism(B, ring, z0, z1):
    mk.prism(B, ring, z0, z1, "neutral", top=None, tint=RED)
    B.poly(ring, z1, "neutral", tint=RED)


def wall_at(B, ring, pt):
    """Wall of ring whose segment passes nearest pt, and pt's u along it."""
    best = min(mk.walls(B, ring), key=lambda W: abs((pt[0] - W.a[0]) * W.n[0] + (pt[1] - W.a[1]) * W.n[1])
               + 10 * max(0.0, -W.u_of(pt), W.u_of(pt) - W.L))
    return best, best.u_of(pt)


def red_portal(B, ring, y0, y1, x_wall):
    """Full-height red frame round a glazed stair slot on an E or W end wall [seen W, E inferred]."""
    W, u0 = wall_at(B, ring, (x_wall, y0))
    u1 = W.u_of((x_wall, y1))
    u0, u1 = min(u0, u1), max(u0, u1)
    W.quad(u0, u1, 0.0, Z_ROOF + PARAPET, "curtain_grey", off=0.03, stack=False)
    for ua, ub in ((u0 - 0.9, u0), (u1, u1 + 0.9)):
        red_prism(B, mk.ring([W.p(ua, 0, 0)[:2], W.p(ub, 0, 0)[:2], W.p(ub, 1.6, 0)[:2], W.p(ua, 1.6, 0)[:2]]),
                  0.0, HEIGHT)
    red_prism(B, mk.ring([W.p(u0, 0, 0)[:2], W.p(u1, 0, 0)[:2], W.p(u1, 1.6, 0)[:2], W.p(u0, 1.6, 0)[:2]]),
              HEIGHT - 1.2, HEIGHT)


def build():
    B = mk.Builder()
    rng = random.Random(1)
    main = mk.ring(MAIN)
    # white precast panels with ribbon windows, larger windows on the top storey [seen N, W]
    bands = mk.storeys(0, 3 * STOREY, 3, "ribbon_window") + [(3 * STOREY, Z_ROOF, "precast_punched_40")]
    mk.extrude(B, main, bands, roof=None, rng=rng, jit=(0.93, 1.0))
    mk.parapet(B, main, Z_ROOF, h=PARAPET, outer="cream_precast", inner="white", cap="white", roof="roof_membrane")
    for x0, x1, y0, y1 in SKYLIGHTS:
        mk.prism(B, box_xy(x0, x1, y0, y1), Z_ROOF, Z_ROOF + 0.8, "metal_light", top="curtain_grey")
    for x0, x1, y0, y1, h in PLANT:
        mk.prism(B, box_xy(x0, x1, y0, y1), Z_ROOF, Z_ROOF + h, "louvre_mech", top="metal_light", tint=(0.9, 0.9, 0.9))

    # N entrance: glazed stair/entrance tower (plan F02 bump) with low red portal arches [seen]
    tower = box_xy(9.4, 14.0, 44.0, 49.5)
    mk.prism(B, tower, 0.0, HEIGHT, "curtain_grey", top="metal_light")
    red_prism(B, box_xy(7.0, 8.0, 49.5, 54.0), 0.0, 5.0)
    red_prism(B, box_xy(15.4, 16.4, 49.5, 54.0), 0.0, 5.0)
    red_prism(B, box_xy(7.0, 16.4, 53.0, 54.0), 4.2, 5.0)
    red_portal(B, main, 29.0, 38.0, -51.8)   # W end [seen CANA photo + Esri]
    red_portal(B, main, 11.0, 20.0, 68.2)    # E end [Esri red roof edge; face inferred]

    # 1-storey annex and shed [inferred heights]
    annex = mk.ring(ANNEX)
    mk.extrude(B, annex, [(0, 5.0, "ribbon_window", (0.95, 0.95, 0.95))], roof=None)
    mk.parapet(B, annex, 5.0, h=0.8, outer="cream_precast", inner="white", cap="white", roof="roof_membrane")
    shed = mk.ring(SHED)
    mk.extrude(B, shed, [(0, 4.5, "cream_precast", (0.9, 0.9, 0.9))], roof="roof_membrane")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm="way/23647430", notes="ex Esso/Imperial Oil Research Centre (1990); no free photos, view-only refs")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
