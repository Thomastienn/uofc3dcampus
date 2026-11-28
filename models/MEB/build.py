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
CAMERAS = {}


# -------------------------------------------------------------------- BUILD ----
# MEB (Mechanical Engineering Building, ex Petro-Canada, 1978). See refpack/REFS.md.
# Plan sheets F02-F07 are misplaced vs OSM way/23647433 (IoU < 0.2): they sit ~(+2..+6 m E,
# +12.5..+13.5 m N) of the F01/OSM frame at the same scale. The rings below are OSM vertices
# plus plan features moved by those offsets (F02 +(2,-12.5), F03-F05 +(-6,-13.5), F06/F07 +(-6,-12.5)).
STOREY = 4.0
N_BAR = 5                       # L1-L5 over the stepped bar (L1 exposed N/E, L2 at grade on S)
Z_BAR = N_BAR * STOREY          # 20.0
Z_WING = 8.0                    # high-bay lab wing, L1 double height + L2 offices at its S end
PARA = 0.6
HEIGHT = Z_BAR + STOREY + PARA  # L6 west block parapet top = 24.6

FP = O["osm_footprint"]
# Stepped bar, L1-L5: OSM north/west/south edges; east end from F03 (stair/office over the wing).
def clean(pts, min_edge=0.6, min_cross=0.05):
    """Drop OSM micro-steps and collinear vertices so the mitred parapet offset stays simple."""
    pts = [tuple(p) for p in pts]
    changed = True
    while changed:
        changed = False
        for i in range(len(pts)):
            a, b, c = pts[i - 1], pts[i], pts[(i + 1) % len(pts)]
            short = ((b[0] - c[0]) ** 2 + (b[1] - c[1]) ** 2) ** 0.5 < min_edge
            cross = abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]))
            if short or cross < min_cross * max(1e-9, ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** 0.5):
                del pts[i]
                changed = True
                break
    return pts


BAR = clean(FP[1:35] + [(32.75, -12.5), (31.0, -12.5), (31.0, -6.5), (27.03, -6.5)])
# Lab wing, N-S along the east (OSM).
WING = FP[33:40]
# L6: west block (F06, snapped to the OSM west/north faces, east edge at x -3).
L6W = clean([(-30.18, 9.73), (-30.26, 6.38), (-27.41, 6.36), (-27.35, 3.92), (-24.52, 3.8), (-24.52, -3.77),
       (-2.95, -3.7), (-2.93, 7.5), (-6.01, 7.46), (-5.86, 13.8), (-23.85, 13.91), (-23.84, 12.38),
       (-24.22, 12.02), (-24.27, 9.82)])
# L6 east service strip (F06 second polygon), trimmed to the bar.
L6E = [(12.0, -11.5), (27.0, -11.5), (27.0, -15.5), (32.7, -15.5), (32.7, -13.5), (30.0, -13.5),
       (30.0, -7.5), (27.0, -7.5), (27.0, -8.5), (12.0, -8.5)]
# Mechanical penthouse (F07, sheet scale doubtful) on the bar roof, clipped at x -2.95 so it
# abuts the L6 west block instead of overlapping it.
PH = [(10.0, -7.5), (10.0, 0.5), (12.0, 0.5), (12.0, 3.5), (7.0, 3.5), (7.0, 1.5), (-2.95, 1.5), (-2.95, -3.7),
      (-6.0, -3.7), (-6.0, -7.5)]

BEIGE = (0.95, 0.91, 0.84)      # cream precast panels (photo: warm beige)
RED = (0.80, 0.10, 0.08)        # entrance portal (tinted neutral)


def wall_near(B, ring, pt):
    """Wall of ring whose midpoint is closest to pt."""
    ws = mk.walls(B, ring)
    return min(ws, key=lambda W: (W.p(W.L / 2, 0, 0)[0] - pt[0]) ** 2 + (W.p(W.L / 2, 0, 0)[1] - pt[1]) ** 2)


def build():
    B = mk.Builder()
    rng = random.Random(1)
    bar, wing, l6w, l6e, ph = (mk.ring(r) for r in (BAR, WING, L6W, L6E, PH))

    # bar L1-L5: precast with dark ribbon windows, one band per storey
    mk.extrude(B, bar, mk.storeys(0, Z_BAR, N_BAR, "ribbon_window", BEIGE), roof=None, rng=rng, jit=(0.93, 1.0))
    mk.parapet(B, bar, Z_BAR, h=PARA, outer="cream_precast", inner="cream", cap="cream", roof="roof_membrane")
    # L6 west block and east service strip
    mk.extrude(B, l6w, [(Z_BAR, Z_BAR + STOREY, "ribbon_window", BEIGE)], roof=None, rng=rng, jit=(0.93, 1.0))
    mk.parapet(B, l6w, Z_BAR + STOREY, h=PARA, outer="cream_precast", inner="cream", cap="cream", roof="roof_membrane")
    mk.prism(B, l6e, Z_BAR, Z_BAR + 3.5, "cream_precast", top="roof_membrane", tint=BEIGE)
    # mechanical penthouse: precast base, louvre band
    mk.extrude(B, ph, [(Z_BAR, Z_BAR + 1.6, "cream_precast", BEIGE), (Z_BAR + 1.6, Z_BAR + 4.0, "louvre_mech")],
               roof="roof_membrane")

    # lab wing: mostly blank precast, ribbon windows on L2 offices at the south end
    mk.extrude(B, wing, [(0, Z_WING, "cream_precast", BEIGE)], roof=None, rng=rng, jit=(0.9, 0.97))
    mk.parapet(B, wing, Z_WING, h=PARA, outer="cream_precast", inner="cream", cap="cream", roof="roof_membrane")
    ws = wall_near(B, wing, (39.0, -18.5))                     # wing south face
    ws.quad(0.3, ws.L - 0.3, 4.0, 7.8, "ribbon_window", off=0.03, tint=BEIGE)
    ws.quad(0.3, ws.L - 0.3, 0.2, 3.8, "ribbon_window", off=0.03, tint=BEIGE)
    we = wall_near(B, wing, (45.6, 10.0))                      # wing east face: loading doors
    for u in (14.0, 30.0):
        we.quad(u, u + 4.0, 0.0, 4.5, "garage_door", off=0.03, fit=True)

    # entrance (L2 at grade on the south): red portal frame + glazed lobby, west block south face
    W = wall_near(B, bar, (-17.0, -3.7))
    u0, u1 = 1.0, 8.0
    W.box(u0 - 1.0, u1 + 3.0, 0.0, 4.0, 0.0, 5.0, "concrete")  # grade terrace: L1 is below grade here
    W.quad(u0, u1, 4.0, 7.0, "storefront", off=0.03)
    W.box(u0 - 0.3, u1 + 0.3, 7.0, 7.9, 0.0, 0.6, "white")    # box() takes swatches only
    W.quad(u0 - 0.3, u1 + 0.3, 7.0, 7.9, "neutral", off=0.62, tint=RED)
    W.quad(u1 - 0.3, u1 + 0.3, 4.0, 7.0, "neutral", off=0.62, tint=RED)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                          notes="Plan sheets F02-F07 misplaced vs OSM (IoU<0.2); rings use OSM + plan features "
                                "shifted ~(-6, -13.5) m. L1 exposed N/E, below grade on the S (entrance at L2). "
                                "No committable exterior photos found; massing from plans, satellite (view-only) "
                                "and one view-only UCalgary photo.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
