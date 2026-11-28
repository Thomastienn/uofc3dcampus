"""CCIT (Calgary Centre for Innovative Technology) mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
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
# ref1: Qyd oblique aerial (CC BY 2.5), crop of the full image, looking north at the south faces.
REF1_PTS = [  # model xyz -> pixel in refs/ref1_qyd_aerial.jpg (690 x 450)
    ((-7.46, -48.98, 0.0), (245, 388)),     # wing SE corner, ground
    ((-7.46, -48.98, 14.4), (245, 300)),    # wing SE corner, parapet top
    ((-25.6, -48.6, 20.0), (145, 262)),     # penthouse strip SW top
    ((-14.9, -48.6, 20.0), (198, 262)),     # penthouse strip SE top
    ((-7.0, -1.52, 9.9), (300, 152)),       # low block SW top
    ((11.2, 2.1, 14.4), (385, 128)),        # high bay SW top
    ((33.4, 2.1, 14.4), (505, 128)),        # high bay SE top
    ((-31.51, -52.05, 0.0), (95, 415)),     # SW stair tower, ground
]
# far camera from the SSE, ~36 deg down (bearing 170 deg from the target), see build() notes
REF1_CAM = ((285.0, -1601.5, 1183.6), (4.0, -8.0, 8.0), 470.0)
CAMERAS = {}


# -------------------------------------------------------------------- BUILD ----
# Massing (refpack/REFS.md): OSM footprint split into
#   TALL  west wing + neck + NW block, 3 storeys (floor 03 plan, shifted -24.2, -0.68 m onto OSM)
#   LOW   south/east ring of the east block, 2 storeys (floors 01-02)
#   HB    high-bay volume over the floor 01/02 slab hole, raised to the wing roof (aerial oblique)
#   P1    4th-level penthouse strip on the wing + box on the NW block (P1 plan, shifted -21.4, -5.67 m)
# Rings below are OSM way/270493215 (ODbL) clipped with shapely, rounded to 1 cm.
S = 4.5                         # storey height: ref1 face heights (wing ~14.4 m to parapet top)
Z2, Z3 = 2 * S, 3 * S
PAR = 0.9
Z4 = Z3 + 6.0                   # penthouse roof (ref1: ~5.7 m above the wing parapet)
HEIGHT = Z4 + 0.5

TALL = [(-23.67, 29.72), (-2.55, 29.66), (-2.55, 2.4), (-7.0, 2.4), (-7.0, -1.52), (-7.3, -1.52),
        (-7.46, -48.98), (-24.91, -48.92), (-24.93, -52.06), (-31.51, -52.05), (-31.38, -10.79),
        (-27.37, -10.81), (-27.33, 4.77), (-23.76, 4.74)]
HB = [(11.2, 2.1), (33.4, 2.1), (33.4, 17.44), (32.04, 17.44), (32.08, 30.81), (22.33, 30.81),
      (22.33, 29.07), (11.2, 29.12)]
LOW = [(8.0, 29.13), (11.2, 29.12), (11.2, 2.1), (33.4, 2.1), (33.4, 17.44), (45.79, 17.4),
       (45.78, 13.7), (37.34, 13.72), (37.28, -1.67), (-7.0, -1.52), (-7.0, 2.4), (-2.55, 2.4),
       (-2.55, 19.12), (7.97, 19.08)]
P1 = [(-25.6, -48.6), (-14.9, -48.6), (-14.9, 2.7), (-3.5, 2.7), (-3.5, 17.35), (-17.0, 17.35),
      (-17.0, 5.4), (-25.6, 5.4)]

CREAM = (0.97, 0.95, 0.89)      # light cream precast
GLASS = (1.0, 1.0, 1.0)


def wall_at(B, ring, p, q):
    """Wall of a CCW ring whose ends are nearest p and q (either order)."""
    best = min(mk.walls(B, ring), key=lambda W: min(
        (abs(W.a[0] - p[0]) + abs(W.a[1] - p[1])) + (abs(W.p(W.L, 0, 0)[0] - q[0]) + abs(W.p(W.L, 0, 0)[1] - q[1])),
        (abs(W.a[0] - q[0]) + abs(W.a[1] - q[1])) + (abs(W.p(W.L, 0, 0)[0] - p[0]) + abs(W.p(W.L, 0, 0)[1] - p[1]))))
    return best


def block(B, ring, z_top, top_band, rng):
    """Storeys of punched precast up to Z2 or Z3, optional blank band, parapet, membrane roof."""
    n = 3 if z_top >= Z3 else 2
    bands = mk.storeys(0, n * S, n, "precast_punched_25", CREAM)
    if top_band:
        bands = mk.storeys(0, Z2, 2, "precast_punched_25", CREAM) + [(Z2, z_top, top_band, CREAM)]
    mk.extrude(B, ring, bands, roof=None, rng=rng, jit=(0.94, 1.0))
    mk.parapet(B, ring, z_top, h=PAR, t=0.3, outer="cream_precast", inner="cream_precast",
               cap="grey_mid", roof="roof_membrane")


def build():
    B = mk.Builder()
    rng = random.Random(1)
    tall, low, hb, p1 = mk.ring(TALL), mk.ring(LOW), mk.ring(HB), mk.ring(P1)

    block(B, tall, Z3, None, rng)
    block(B, low, Z2, None, rng)
    block(B, hb, Z3, "cream_precast", rng)

    # wing south end: full-height glazing in front of the penthouse strip [seen, ref1]
    W = wall_at(B, tall, (-7.46, -48.98), (-24.91, -48.92))
    u0, u1 = sorted((W.u_of((-25.6, -48.95)), W.u_of((-14.9, -48.95))))
    for i in range(3):
        W.quad(u0, u1, i * S, (i + 1) * S, "curtain_grey", off=0.04)
    W.quad(u0, u1, Z3, Z3 + PAR, "curtain_grey", off=0.04)
    # SW stair tower (juts 3 m south): glazed, lit [seen, ref1]
    for p, q in (((-24.91, -48.92), (-24.93, -52.06)), ((-24.93, -52.06), (-31.51, -52.05))):
        W = wall_at(B, tall, p, q)
        for i in range(3):
            W.quad(0, W.L, i * S, (i + 1) * S, "curtain_grey", off=0.04)

    # penthouse: metal panels, glazed south end flush with the wing glazing
    mk.extrude(B, p1, [(Z3, Z4, "metal_panel_h", (0.95, 0.95, 0.95))], roof=None)
    mk.parapet(B, p1, Z4, h=0.5, t=0.25, outer="metal_panel_h", inner="metal_panel_h",
               cap="grey_mid", roof="roof_membrane")
    W = wall_at(B, p1, (-25.6, -48.6), (-14.9, -48.6))
    W.quad(0, W.L, Z3, Z4 + 0.5, "curtain_grey", off=0.04)

    # rooftop mechanical units on the NW block [seen, aerial]
    for cx, cy, w, d in ((-15.0, 25.0, 9.0, 4.5), (-7.5, 24.0, 4.0, 6.0)):
        mk.prism(B, mk.rect(cx, cy, w, d), Z3, Z3 + 2.2, "louvre_mech", top="roof_membrane")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm="way/270493215", name="Calgary Centre for Innovative Technology",
                         notes="Plan sheets 03 and P1 misplaced in layout.json (03 ~25 m east); "
                               "corrected in build.py. Heights from one oblique aerial; north and east faces inferred.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        # shortcut: hand-set far camera (the crop is ~100 m of a 2235 px aerial, so nearly
        # orthographic); the point fit drifts to a near camera with rms ~15 px, so REF1_PTS are only a check.
        w, px = zip(*REF1_PTS)
        print("ref1 check rms", mk.fit_camera(w, px, (690, 450), guess=REF1_CAM)["rms_px"])
        CAMERAS["ref1_qyd_aerial"] = (REF1_CAM, (690, 450))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
