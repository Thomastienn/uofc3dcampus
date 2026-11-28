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
REFS = 2                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {
    # guessed (no clear corners to fit): N wing NW face from the NW, phone camera
    "ref1_badger_n": (((-60.0, 140.0, 1.6), (-5.0, 45.0, 8.0), 26.0), (768, 576)),
    # guessed: crop of a high oblique aerial from the SSE
    "ref2_qyd_aerial_crop": (((484.0, -1196.0, 860.0), (54.0, -41.0, 5.0), 200.0), (840, 520)),
}


# -------------------------------------------------------------------- BUILD ----
# Massing from refpack/plans (F01-F04) + OSM way/816331036; heights [inferred] from
# ref1 (2015 N wing) and storey counts in the plans. See refpack/REFS.md.
S1 = 4.5                        # ground storey (recessed glazed base in ref1)
S2 = 9.0                        # roof of the 2-storey podium (F02 outline)
S3 = 13.0                       # F03 roofs: N wing and SE office strip
S4 = 17.0                       # F04 roof (N wing vertical expansion, 2015-16)
FH = 14.5                       # fieldhouse (gym hall with the F02 running track) roof
PAR = 0.6
HEIGHT = S4 + PAR + 2.5         # top of the N wing penthouse
BEIGE = (0.96, 0.90, 0.78)      # cream precast, warm
AXIS = 29.7                     # building grid angle (deg CCW from +X)


def floor_ring(level, i=0):
    return mk.ring(O["floors"][level]["polygons"][i]["exterior"])


def block(B, ring, z0, z1, n, tile, rng, roof="roof_membrane"):
    """Storey bands z0..z1 on ring, parapet and roof on top."""
    mk.extrude(B, ring, mk.storeys(z0, z1, n, tile, BEIGE), roof=None, rng=rng, jit=(0.9, 1.0))
    mk.parapet(B, ring, z1, h=PAR, t=0.3, outer="cream_precast", inner="cream_precast",
               cap="grey_mid", roof=roof)


def build():
    fp = mk.ring(O["osm_footprint"])
    B = mk.Builder()
    rng = random.Random(1)
    # ground storey on the whole OSM footprint; 1-storey parts (S lobe) keep this roof
    block(B, fp, 0.0, S1, 1, "ribbon_window", rng, roof="roof_gravel")
    # 2nd storey: F02 outline (holes = track void / atria, roofed over by the fieldhouse)
    block(B, floor_ring("02"), S1, S2, 1, "precast_punched_25", rng, roof="roof_gravel")
    # fieldhouse: tall blank box over the track hall [inferred height]
    fh = mk.rect(-29.4, -20.6, 97.0, 50.5, AXIS)
    mk.extrude(B, fh, [(S2, FH, "cream_precast", BEIGE)], roof=None, rng=rng, jit=(0.85, 0.95))
    mk.parapet(B, fh, FH, h=PAR, t=0.3, outer="cream_precast", inner="cream_precast",
               cap="grey_mid", roof="roof_membrane")
    # SE office strip (F03 poly 0) and N wing (F03 poly 1, F04 polys)
    block(B, floor_ring("03", 0), S2, S3, 1, "ribbon_window", rng)
    block(B, floor_ring("03", 1), S2, S3, 1, "ribbon_window", rng)
    block(B, floor_ring("04", 0), S3, S4, 1, "ribbon_window", rng)
    block(B, floor_ring("04", 1), S3, S4, 1, "ribbon_window", rng)
    # mechanical penthouse on the N wing [inferred]
    mk.prism(B, mk.rect(19.0, 32.0, 16.0, 9.0, AXIS), S4, S4 + PAR + 2.5, "louvre_mech",
             top="roof_membrane", tint=(0.85, 0.85, 0.85))
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm='way/816331036', name='Kinesiology Block B')
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
