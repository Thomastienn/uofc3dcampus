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
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 3                        # committable reference photos in refs/

# -------------------------------------------------------------------- BUILD ----
# Massing (refpack/REFS.md): OSM footprint split into
#   WS    glazed west strip of the wing (x < -24.9, ends in the S "tower"), 0.1 m over the wing
#   TALL  rest of the wing + neck + NW block, B1 + 3 storeys (floor 03 plan, shifted +0.9, -0.27 m onto OSM)
#   EB    east block (old LOW ring + high bay over the floor 01/02 slab hole): B1 + 2 storeys; the
#         LiDAR roof is level over the whole block, so the high bay is not taller (ref1 read wrong)
#   P1    4th-level penthouse strip on the wing + box on the NW block (P1 plan, shifted +0.9, -0.25 m)
# Rings below are OSM way/270493215 (ODbL) clipped with shapely, rounded to 1 cm.
# z = 0 is floor 01 (data/floor_levels.json 5.9, flush with the ENG links). Heights from LiDAR
# (NRCan HRDEM 2020 DSM, datum 1110.74 m = z -4.46). B1 (floor at the old base) is exposed: the S
# parking lot, W and N sides are at its level (DTM -3.6..-4.6) and ref2 shows 4 window rows on the
# S face; on the E-block S side and the wing E side the ground is ~-1.5 (B1 half buried).
ZB = -4.5                       # B1 floor
ZG = -5.0                       # wall bottom: concrete plinth 0.5 m below the lowest ground (SW, -4.6)
G_SW, G_SE = -4.3, -3.3         # DTM at the wing S face corners (camera points)
S = 4.7                         # storey 01..03: roof 14.1 (DSM wing roof 18.6 above datum)
Z3 = 3 * S
PAR = 0.4                       # wing parapet top 14.5 (DSM edges 18.9-19.1)
Z_WS = 14.6                     # glazed west strip top (DSM 19.1)
Z4 = 18.9                       # penthouse roof (DSM 23.3); + 0.8 parapet = 19.7 (DSM edges 24.3)
Z_FIN = 20.3                    # white fin, just above the penthouse parapet (ref2/ref3)
SE = 3.9                        # E block storeys 01-02: roof 7.8 (DSM 12.2-12.3 over the whole block)
ZE = 2 * SE
HEIGHT = Z_FIN

TALL = [(-23.67, 29.72), (-2.55, 29.66), (-2.55, 2.4), (-7.0, 2.4), (-7.0, -1.52), (-7.3, -1.52),
        (-7.46, -48.98), (-24.91, -48.92), (-24.91, 4.75), (-23.76, 4.74)]
WS = [(-31.51, -52.05), (-24.93, -52.06), (-24.91, 4.75), (-27.33, 4.77), (-27.37, -10.81),
      (-31.38, -10.79)]
EB = [(8.0, 29.13), (11.2, 29.12), (22.33, 29.07), (22.33, 30.81), (32.08, 30.81), (32.04, 17.44),
      (33.4, 17.44), (45.79, 17.4), (45.78, 13.7), (37.34, 13.72), (37.28, -1.67), (-7.0, -1.52),
      (-7.0, 2.4), (-2.55, 2.4), (-2.55, 19.12), (7.97, 19.08)]
# S edge moved from -48.6 to -48.93: ref2/ref3 show the blue strip flush with the wing's S face
P1 = [(-25.6, -48.93), (-14.9, -48.93), (-14.9, 2.7), (-3.5, 2.7), (-3.5, 17.35), (-17.0, 17.35),
      (-17.0, 5.4), (-25.6, 5.4)]

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
# ref1: Qyd oblique aerial (CC BY 2.5), crop of the full image, looking north at the south faces.
REF1_PTS = [  # model xyz -> pixel in refs/ref1_qyd_aerial.jpg (690 x 450)
    ((-7.46, -48.98, G_SE), (245, 388)),    # wing SE corner, ground
    ((-7.46, -48.98, Z3 + PAR), (245, 300)),  # wing SE corner, parapet top
    ((-25.6, -48.6, Z4 + 0.8), (145, 262)),   # penthouse strip SW top
    ((-14.9, -48.6, Z4 + 0.8), (198, 262)),   # penthouse strip SE top
    ((-7.0, -1.52, ZE + 0.4), (300, 152)),    # low block SW top
    ((11.2, 2.1, ZE + 0.4), (385, 128)),      # E block, old high-bay SW top
    ((33.4, 2.1, ZE + 0.4), (505, 128)),      # E block, old high-bay SE top
    ((-31.51, -52.05, G_SW), (95, 415)),    # SW stair tower, ground
]
# far camera from the SSE, ~36 deg down (bearing 170 deg from the target), see build() notes
REF1_CAM = ((285.0, -1601.5, 1179.1), (4.0, -8.0, 3.5), 470.0)
CAMERAS = {}

PANEL = (0.80, 0.83, 0.87)      # light grey metal panel cladding (ref2, ref3)
BLUE = (0.30, 0.45, 0.85)       # blue ribbed metal of the S strip (ref2, ref3)


# ref2/ref3: KartaView (CC BY-SA 4.0) from the parking lot S of the wing, 768 x 576 full frames.
REF2_PTS = [  # model xyz -> pixel in refs/ref2_kv_s.jpg
    ((-31.51, -52.05, G_SW), (272, 472)),    # glazed strip SW corner, ground
    ((-31.51, -52.05, Z_WS), (283, 216)),    # glazed strip SW corner, top
    ((-24.93, -52.06, Z_WS), (348, 216)),    # glazed strip SE corner, top
    ((-24.7, -49.38, Z_FIN), (360, 171)),    # white fin top
    ((-14.9, -48.93, Z4 + 0.8), (494, 182)),  # blue strip SE top
    ((-14.9, -48.98, Z3 + PAR), (494, 252)),  # grey part SW top
    ((-7.46, -48.98, Z3 + PAR), (588, 252)),  # wing SE corner, top
    ((-7.46, -48.98, G_SE), (588, 451)),     # wing SE corner, ground
]
REF3_PTS = [  # model xyz -> pixel in refs/ref3_kv_ssw.jpg
    ((-31.51, -52.05, G_SW), (360, 470)),
    ((-31.51, -52.05, Z_WS), (362, 313)),
    ((-24.93, -52.06, Z_WS), (407, 313)),
    ((-24.7, -49.38, Z_FIN), (411, 280)),
    ((-14.9, -48.93, Z4 + 0.8), (498, 288)),
    ((-14.9, -48.98, Z3 + PAR), (500, 330)),
    ((-7.46, -48.98, Z3 + PAR), (560, 330)),
    ((-7.46, -48.98, G_SE), (560, 467)),
]
# ref2: with the ground points on the sloping lot (B1 level) the 8-point fit slides underground like
# ref3, so it is hand-set too: eye 1.7 m over the DTM (-3.5) at (-39, -96); REF2_PTS stay a check.
REF2_CAM = ((-39.0, -96.0, -1.8), (-18.0, -50.0, 3.9), 26.0)
# ref3: the S face is nearly planar and far, so the fit slides along the lens/distance valley
# (camera underground); hand-set from GPS (-40, -128), eye 1.7 m over the DTM (-4.0), 32 mm, pitched up 13 deg.
REF3_CAM = ((-40.0, -128.0, -2.3), (-28.3, -48.9, 16.8), 32.0)

def wall_at(B, ring, p, q):
    """Wall of a CCW ring whose ends are nearest p and q (either order)."""
    best = min(mk.walls(B, ring), key=lambda W: min(
        (abs(W.a[0] - p[0]) + abs(W.a[1] - p[1])) + (abs(W.p(W.L, 0, 0)[0] - q[0]) + abs(W.p(W.L, 0, 0)[1] - q[1])),
        (abs(W.a[0] - q[0]) + abs(W.a[1] - q[1])) + (abs(W.p(W.L, 0, 0)[0] - p[0]) + abs(W.p(W.L, 0, 0)[1] - p[1]))))
    return best


def block(B, ring, z_top, s, rng):
    """Concrete plinth, B1 and storeys (height s) of punched panel cladding up to z_top, parapet, membrane roof."""
    bands = ([(ZG, ZB, "concrete", PANEL), (ZB, 0, "precast_punched_25", PANEL)] +
             mk.storeys(0, z_top, round(z_top / s), "precast_punched_25", PANEL))
    mk.extrude(B, ring, bands, roof=None, rng=rng, jit=(0.94, 1.0))
    mk.parapet(B, ring, z_top, h=PAR, t=0.3, outer="stucco", inner="stucco",
               cap="grey_mid", roof="roof_membrane")


def build():
    B = mk.Builder()
    rng = random.Random(1)
    tall, ws, eb, p1 = mk.ring(TALL), mk.ring(WS), mk.ring(EB), mk.ring(P1)

    block(B, tall, Z3, S, rng)
    block(B, eb, ZE, SE, rng)

    # glazed west strip, full height on every face [seen S and W ends, ref2/ref3 + kv 201/203]
    mk.extrude(B, ws, [(ZG, ZB, "concrete", PANEL)] +
               mk.storeys(ZB, Z_WS - 0.4, 4, "glass_blue", (0.6, 0.7, 0.9)), roof=None)
    mk.parapet(B, ws, Z_WS - 0.4, h=0.4, t=0.2, outer="metal_panel_h", inner="metal_panel_h",
               cap="white", roof="roof_membrane")

    # wing south face: 2.5 m glazed column + blue ribbed strip in front of the penthouse [seen ref2/ref3]
    W = wall_at(B, tall, (-7.46, -48.98), (-24.91, -48.92))
    ug, ub, ue = (W.u_of((x, -48.95)) for x in (-24.91, -22.4, -14.9))
    (g0, g1), (b0, b1) = sorted((ug, ub)), sorted((ub, ue))
    W.quad(g0, g1, ZB, Z3 + PAR, "glass_blue", off=0.04, stack=True)
    for z0, z1 in ((ZB, 0), (0, S), (S, 2 * S), (2 * S, Z3)):
        W.quad(b0, b1, z0, z1, "metal_panel_h", off=0.04, tint=BLUE)
    W.quad(b0, b1, Z3, Z3 + PAR, "metal_panel_h", off=0.04, tint=BLUE)
    uf = W.u_of((-24.7, -48.95))
    W.box(min(uf, ug), max(uf, ug), ZG, Z_FIN, 0.0, 0.4, "white")        # white fin

    # penthouse: light metal panels; S end blue, flush with the wing face below
    mk.extrude(B, p1, [(Z3, Z4, "metal_panel_h", (0.95, 0.95, 0.95))], roof=None)
    mk.parapet(B, p1, Z4, h=0.8, t=0.25, outer="metal_panel_h", inner="metal_panel_h",
               cap="grey_mid", roof="roof_membrane")
    W = wall_at(B, p1, (-25.6, -48.93), (-14.9, -48.93))
    ug = W.u_of((-22.4, -48.93))
    W.quad(min(ug, W.u_of((-25.6, -48.93))), max(ug, W.u_of((-25.6, -48.93))), Z3, Z4 + 0.8,
           "glass_blue", off=0.04, stack=True)
    W.quad(min(ug, W.u_of((-14.9, -48.93))), max(ug, W.u_of((-14.9, -48.93))), Z3, Z4 + 0.8,
           "metal_panel_h", off=0.04, tint=BLUE)

    # rooftop mechanical units on the NW block [seen, aerial]
    for cx, cy, w, d in ((-15.0, 25.0, 9.0, 4.5), (-7.5, 24.0, 4.0, 6.0)):
        mk.prism(B, mk.rect(cx, cy, w, d), Z3, Z3 + 2.2, "louvre_mech", top="roof_membrane")  # DSM 20.5-21
    return mk.finish(B, CODE)


_bake_ao, _render_setup = mk.bake_ao, mk.render_setup


def bake_ao(obj, samples=64):
    """shortcut: modelkit's AO ground plane sits at z 0; lift the model so B1 (ZB, the low-side grade) sits on it, as ENB does."""
    obj.location.z -= ZB
    try:
        _bake_ao(obj, samples)
    finally:
        obj.location.z += ZB


def render_setup(*a, **kw):
    objs = _render_setup(*a, **kw)
    objs[0].location.z = ZB                       # render ground at the B1 / parking-lot grade
    return objs


mk.bake_ao, mk.render_setup = bake_ao, render_setup


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         osm="way/270493215", name="Calgary Centre for Innovative Technology",
                         notes="Plan sheets 03 and P1 nudged ~0.9 m onto OSM in build.py. z 0 = floor 01; exposed B1 + plinth down to the LiDAR ground; heights from LiDAR DSM 2020, S-face details from KartaView photos; north and east faces inferred.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        # shortcut: hand-set far camera (the crop is ~100 m of a 2235 px aerial, so nearly
        # orthographic); the point fit drifts to a near camera with rms ~15 px, so REF1_PTS are only a check.
        w, px = zip(*REF1_PTS)
        print("ref1 check rms", mk.fit_camera(w, px, (690, 450), guess=REF1_CAM)["rms_px"])
        CAMERAS["ref1_qyd_aerial"] = (REF1_CAM, (690, 450))
        w, px = zip(*REF2_PTS)
        print("ref2 check rms", mk.fit_camera(w, px, (768, 576), guess=REF2_CAM)["rms_px"])
        CAMERAS["ref2_kv_s"] = (REF2_CAM, (768, 576))
        CAMERAS["ref3_kv_ssw"] = (REF3_CAM, (768, 576))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
