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
REFS = 3                        # committable reference photos in refs/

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
#   WS    glazed west strip of the wing (x < -24.9, ends in the S "tower"), taller than the wing
#   TALL  rest of the wing + neck + NW block, 3 storeys (floor 03 plan, shifted -24.2, -0.68 m onto OSM)
#   LOW   south/east ring of the east block, 2 storeys (floors 01-02)
#   HB    high-bay volume over the floor 01/02 slab hole, raised to the wing roof (aerial oblique)
#   P1    4th-level penthouse strip on the wing + box on the NW block (P1 plan, shifted -21.4, -5.67 m)
# Rings below are OSM way/270493215 (ODbL) clipped with shapely, rounded to 1 cm.
# Heights from KartaView ref2/ref3 (S face, ratios to the 3-storey grey part, see REFS.md).
S = 4.5                         # storey height
Z2, Z3 = 2 * S, 3 * S
PAR = 2.3                       # tall blank band above floor 3: wing top 15.8 m (ref2/ref3, +-1.5 m)
Z_WS = 17.2                     # glazed west strip top (ref2/ref3: 1.09 x wing top)
Z4 = 20.4                       # penthouse roof; + 0.5 parapet = 20.9 m (ref2/ref3: 1.32 x wing top)
Z_FIN = 21.5                    # white fin between the glazing and the blue strip (1.36 x)
HEIGHT = Z_FIN

TALL = [(-23.67, 29.72), (-2.55, 29.66), (-2.55, 2.4), (-7.0, 2.4), (-7.0, -1.52), (-7.3, -1.52),
        (-7.46, -48.98), (-24.91, -48.92), (-24.91, 4.75), (-23.76, 4.74)]
WS = [(-31.51, -52.05), (-24.93, -52.06), (-24.91, 4.75), (-27.33, 4.77), (-27.37, -10.81),
      (-31.38, -10.79)]
HB = [(11.2, 2.1), (33.4, 2.1), (33.4, 17.44), (32.04, 17.44), (32.08, 30.81), (22.33, 30.81),
      (22.33, 29.07), (11.2, 29.12)]
LOW = [(8.0, 29.13), (11.2, 29.12), (11.2, 2.1), (33.4, 2.1), (33.4, 17.44), (45.79, 17.4),
       (45.78, 13.7), (37.34, 13.72), (37.28, -1.67), (-7.0, -1.52), (-7.0, 2.4), (-2.55, 2.4),
       (-2.55, 19.12), (7.97, 19.08)]
# S edge moved from -48.6 to -48.93: ref2/ref3 show the blue strip flush with the wing's S face
P1 = [(-25.6, -48.93), (-14.9, -48.93), (-14.9, 2.7), (-3.5, 2.7), (-3.5, 17.35), (-17.0, 17.35),
      (-17.0, 5.4), (-25.6, 5.4)]

PANEL = (0.80, 0.83, 0.87)      # light grey metal panel cladding (ref2, ref3)
BLUE = (0.30, 0.45, 0.85)       # blue ribbed metal of the S strip (ref2, ref3)


# ref2/ref3: KartaView (CC BY-SA 4.0) from the parking lot S of the wing, 768 x 576 full frames.
REF2_PTS = [  # model xyz -> pixel in refs/ref2_kv_s.jpg
    ((-31.51, -52.05, 0.0), (272, 472)),     # glazed strip SW corner, ground
    ((-31.51, -52.05, Z_WS), (283, 216)),    # glazed strip SW corner, top
    ((-24.93, -52.06, Z_WS), (348, 216)),    # glazed strip SE corner, top
    ((-24.7, -49.38, Z_FIN), (360, 171)),    # white fin top
    ((-14.9, -48.93, Z4 + 0.5), (494, 182)),  # blue strip SE top
    ((-14.9, -48.98, Z3 + PAR), (494, 252)),  # grey part SW top
    ((-7.46, -48.98, Z3 + PAR), (588, 252)),  # wing SE corner, top
    ((-7.46, -48.98, 0.0), (588, 451)),      # wing SE corner, ground
]
REF3_PTS = [  # model xyz -> pixel in refs/ref3_kv_ssw.jpg
    ((-31.51, -52.05, 0.0), (360, 470)),
    ((-31.51, -52.05, Z_WS), (362, 313)),
    ((-24.93, -52.06, Z_WS), (407, 313)),
    ((-24.7, -49.38, Z_FIN), (411, 280)),
    ((-14.9, -48.93, Z4 + 0.5), (498, 288)),
    ((-14.9, -48.98, Z3 + PAR), (500, 330)),
    ((-7.46, -48.98, Z3 + PAR), (560, 330)),
    ((-7.46, -48.98, 0.0), (560, 467)),
]
REF2_GUESS = ((-39.0, -96.0, 1.8), (-18.0, -50.0, 8.0), 26.0)
# ref3: the S face is nearly planar and far, so the fit slides along the lens/distance valley
# (camera underground); hand-set from GPS (-40, -128), 32 mm, pitched up 13 deg.
REF3_CAM = ((-40.0, -128.0, 1.7), (-28.3, -48.9, 20.8), 32.0)

def wall_at(B, ring, p, q):
    """Wall of a CCW ring whose ends are nearest p and q (either order)."""
    best = min(mk.walls(B, ring), key=lambda W: min(
        (abs(W.a[0] - p[0]) + abs(W.a[1] - p[1])) + (abs(W.p(W.L, 0, 0)[0] - q[0]) + abs(W.p(W.L, 0, 0)[1] - q[1])),
        (abs(W.a[0] - q[0]) + abs(W.a[1] - q[1])) + (abs(W.p(W.L, 0, 0)[0] - p[0]) + abs(W.p(W.L, 0, 0)[1] - p[1]))))
    return best


def block(B, ring, z_top, top_band, rng):
    """Storeys of punched panel cladding up to Z2 or Z3, optional blank band, parapet, membrane roof."""
    n = 3 if z_top >= Z3 else 2
    bands = mk.storeys(0, n * S, n, "precast_punched_25", PANEL)
    if top_band:
        bands = mk.storeys(0, Z2, 2, "precast_punched_25", PANEL) + [(Z2, z_top, top_band, PANEL)]
    mk.extrude(B, ring, bands, roof=None, rng=rng, jit=(0.94, 1.0))
    mk.parapet(B, ring, z_top, h=PAR, t=0.3, outer="stucco", inner="stucco",
               cap="grey_mid", roof="roof_membrane")


def build():
    B = mk.Builder()
    rng = random.Random(1)
    tall, ws, low, hb, p1 = mk.ring(TALL), mk.ring(WS), mk.ring(LOW), mk.ring(HB), mk.ring(P1)

    block(B, tall, Z3, None, rng)
    block(B, low, Z2, None, rng)
    block(B, hb, Z3, "stucco", rng)

    # glazed west strip, full height on every face [seen S and W ends, ref2/ref3 + kv 201/203]
    mk.extrude(B, ws, mk.storeys(0, Z_WS - 0.4, 4, "glass_blue", (0.6, 0.7, 0.9)), roof=None)
    mk.parapet(B, ws, Z_WS - 0.4, h=0.4, t=0.2, outer="metal_panel_h", inner="metal_panel_h",
               cap="white", roof="roof_membrane")

    # wing south face: 2.5 m glazed column + blue ribbed strip in front of the penthouse [seen ref2/ref3]
    W = wall_at(B, tall, (-7.46, -48.98), (-24.91, -48.92))
    ug, ub, ue = (W.u_of((x, -48.95)) for x in (-24.91, -22.4, -14.9))
    (g0, g1), (b0, b1) = sorted((ug, ub)), sorted((ub, ue))
    W.quad(g0, g1, 0, Z3 + PAR, "glass_blue", off=0.04, stack=True)
    for i in range(3):
        W.quad(b0, b1, i * S, (i + 1) * S, "metal_panel_h", off=0.04, tint=BLUE)
    W.quad(b0, b1, Z3, Z3 + PAR, "metal_panel_h", off=0.04, tint=BLUE)
    uf = W.u_of((-24.7, -48.95))
    W.box(min(uf, ug), max(uf, ug), 0, Z_FIN, 0.0, 0.4, "white")        # white fin

    # penthouse: light metal panels; S end blue, flush with the wing face below
    mk.extrude(B, p1, [(Z3, Z4, "metal_panel_h", (0.95, 0.95, 0.95))], roof=None)
    mk.parapet(B, p1, Z4, h=0.5, t=0.25, outer="metal_panel_h", inner="metal_panel_h",
               cap="grey_mid", roof="roof_membrane")
    W = wall_at(B, p1, (-25.6, -48.93), (-14.9, -48.93))
    ug = W.u_of((-22.4, -48.93))
    W.quad(min(ug, W.u_of((-25.6, -48.93))), max(ug, W.u_of((-25.6, -48.93))), Z3, Z4 + 0.5,
           "glass_blue", off=0.04, stack=True)
    W.quad(min(ug, W.u_of((-14.9, -48.93))), max(ug, W.u_of((-14.9, -48.93))), Z3, Z4 + 0.5,
           "metal_panel_h", off=0.04, tint=BLUE)

    # rooftop mechanical units on the NW block [seen, aerial]
    for cx, cy, w, d in ((-15.0, 25.0, 9.0, 4.5), (-7.5, 24.0, 4.0, 6.0)):
        mk.prism(B, mk.rect(cx, cy, w, d), Z3, Z3 + 3.0, "louvre_mech", top="roof_membrane")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm="way/270493215", name="Calgary Centre for Innovative Technology",
                         notes="Plan sheets 03 and P1 misplaced in layout.json (03 ~25 m east); "
                               "corrected in build.py. Heights from KartaView S-face photos (ratios); north and east faces inferred.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        # shortcut: hand-set far camera (the crop is ~100 m of a 2235 px aerial, so nearly
        # orthographic); the point fit drifts to a near camera with rms ~15 px, so REF1_PTS are only a check.
        w, px = zip(*REF1_PTS)
        print("ref1 check rms", mk.fit_camera(w, px, (690, 450), guess=REF1_CAM)["rms_px"])
        CAMERAS["ref1_qyd_aerial"] = (REF1_CAM, (690, 450))
        w, px = zip(*REF2_PTS)
        fit = mk.fit_camera(w, px, (768, 576), guess=REF2_GUESS)
        print("ref2 rms", fit["rms_px"])
        CAMERAS["ref2_kv_s"] = (fit, (768, 576))
        CAMERAS["ref3_kv_ssw"] = (REF3_CAM, (768, 576))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
