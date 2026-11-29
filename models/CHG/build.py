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
    # Qyd aerial crop, oblique from the SSW; too blurry for point picking, so a manual camera.
    "ref1_qyd_aerial": (((-119.0, -444.0, 386.0), (2.0, 0.0, 5.0), 250.0), (750, 475)),
    # view-only: dbo789 2008 photo from the CHD tower, looking NNW; Esri vertical view
    "vo_flickr_2400495490": (((38.0, -62.0, 24.0), (7.0, 39.0, 0.0), 30.0), (1024, 768)),
    "vo_esri": (((0.0, -0.5, 900.0), (0.0, 0.0, 0.0), 450.0), (768, 768)),
}


# -------------------------------------------------------------------- BUILD ----
# University Theatre (Craigie Hall Block G). Board-formed grey concrete, nearly blank walls.
# Footprint: plan floor 01 outline (data/layout.json placement; matches OSM way/4976659
# "University Theatre" at IoU ~0.88), cut 5 cm short of the CHF floor 01/02 outlines.
FP = [
    (10.79, 14.07), (12.67, 15.11), (15.39, 8.77), (19.45, 3.06), (17.66, 2.07), (27.78, -15.62),
    (28.19, -15.4), (28.41, -15.79), (13.84, -24.02), (13.62, -23.63), (14.01, -23.4), (9.59, -15.66),
    (4.26, -18.15), (4.17, -16.89), (-1.54, -17.8), (-1.27, -16.58), (-7.0, -15.88), (-6.42, -14.81),
    (-10.16, -11.81), (-23.65, -19.43), (-25.64, -15.95), (-29.61, -8.69), (-15.8, -0.9), (-16.1, 2.1),
    (-17.34, 2.16), (-15.0, 7.41), (-16.2, 7.8), (-12.5, 12.21), (-13.54, 12.92), (-8.68, 16.21),
    (-13.1, 23.94), (-13.5, 23.72), (-13.73, 24.11), (0.85, 32.34), (1.07, 31.95), (0.67, 31.72),
]
# Stage house + backstage box, NE side (Esri roof parapet line + 2008 rooftop photo), City 3D max.
STAGE = [
    (12.67, 15.11), (15.39, 8.77), (19.45, 3.06), (17.66, 2.07), (27.78, -15.62), (28.19, -15.4),
    (28.41, -15.79), (13.84, -24.02), (13.62, -23.63), (14.01, -23.4), (9.59, -15.66), (8.9, -15.98),
    (-3.59, 29.83), (0.85, 32.34), (1.07, 31.95), (0.67, 31.72), (10.79, 14.07),
]
# Auditorium fan (plan seating, Esri semicircular roof), minus a 5 cm gap to STAGE.
HALL = [
    (4.26, -18.15), (4.17, -16.89), (-1.54, -17.8), (-1.27, -16.58), (-4.7, -16.16), (-7.94, -13.59),
    (-10.89, -9.75), (-12.84, -5.05), (-13.5, 0.0), (-12.84, 5.05), (-10.89, 9.75), (-7.79, 13.79),
    (-3.75, 16.89), (-0.48, 18.24), (8.86, -16.0),
]

Z_GRADE = -0.8      # ground falls ~1 m to the SE (City 3D: 1109.30 N, 1108.27 SE)
Z_LOW = 8.0         # lobby, north office arm, W link to CHF: 2 storeys (OSM building:levels=2)
Z_HALL = 9.5        # auditorium roof [inferred]
Z_STAGE = 11.0      # OSM height=11.5; City rooftop ~11.9 m above z 0; 2008 photo SE face ~10-11 m
HEIGHT = Z_STAGE
CONC = (0.70, 0.75, 0.75)   # grey-green board-formed concrete


def build():
    fp, stage, hall = mk.ring(FP), mk.ring(STAGE), mk.ring(HALL)
    B = mk.Builder()
    rng = random.Random(7)
    bands = [(Z_GRADE, 0.0, "concrete_board", CONC), (0.0, Z_LOW - 0.4, "concrete_board", CONC),
             (Z_LOW - 0.4, Z_LOW, "dark_band", (0.75, 0.75, 0.75))]
    mk.extrude(B, fp, bands, roof="roof_membrane", rng=rng, jit=(0.93, 1.0))
    mk.extrude(B, hall, [(Z_LOW, Z_HALL - 0.4, "concrete_board", CONC),
                         (Z_HALL - 0.4, Z_HALL, "dark_band", (0.75, 0.75, 0.75))], roof="roof_membrane", rng=rng, jit=(0.9, 1.0))
    mk.extrude(B, stage, [(Z_LOW, Z_STAGE - 0.4, "concrete_board", CONC),
                          (Z_STAGE - 0.4, Z_STAGE, "dark_band", (0.75, 0.75, 0.75))], roof="roof_membrane", rng=rng, jit=(0.9, 1.0))
    W = mk.walls(B, fp)
    for w in W:
        ax, ay = w.a[0], w.a[1]
        bx, by = ax + w.d[0] * w.L, ay + w.d[1] * w.L
        # north office arm (rooms 122-125 / 222A-C): punched windows on both storeys [inferred]
        if min(ay, by) > 14.0 and w.L > 3.0:
            for z0 in (0.0, 4.0):
                w.quad(0.6, w.L - 0.6, z0 + 0.1, z0 + 3.9, "precast_punched_25", off=0.03, tint=CONC)
        # SE stage face: loading door [seen 2008 photo]
        if abs(ax - 13.84) < 0.1 and abs(ay + 24.02) < 0.1:
            w.quad(11.6, 14.4, Z_GRADE, 3.6, "garage_door", off=0.03, fit=True)
        # W curved lobby face: theatre entrance [inferred]
        if abs(ax + 15.0) < 0.1 and abs(ay - 7.41) < 0.1:
            w.quad(0.3, w.L - 0.3, 0.0, 3.6, "storefront", off=0.03)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         footprint="plan floor 01 outline (data/layout.json), cross-checked with OSM way/4976659 University Theatre (ODbL), IoU ~0.88",
                         notes="Craigie Hall Block G = University Theatre; stops 5 cm short of CHF; stage box extent and hall height inferred")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
