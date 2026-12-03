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
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {
    "vo_hero": (((-21.0, -38.0, 5.4), (-15.0, -4.0, 12.0), 26.0), (768, 432)),     # view-only UCalgary hero
    "ref1_kv_ne": (((72.0, 80.0, 1.5), (94.5, -4.0, 4.0), 18.0), (768, 432)),     # KartaView 28332540
}


# -------------------------------------------------------------------- BUILD ----
# MEB (Mechanical Engineering Building, ex Petro-Canada, 1978). See refpack/REFS.md.
# Plan sheets F01-F06 sit on OSM way/23647433 (layout.json fixed; F02-F06 were ~13 m off before).
# F07 is still misplaced by ~(+6 m E, +12 m N). The rings below are OSM vertices plus plan features
# (F03 east end; F07 moved by (-6, -12.5)).
STOREY = 4.0
N_BAR = 6                       # L1-L6: hero photo shows L2-L6 above the S entrance grade (L1 below)
Z_BAR = N_BAR * STOREY          # 24.0
Z_WING = 8.0                    # high-bay lab wing, L1 double height + L2 offices at its S end
PARA = 0.6
Z_PH = 28.0                     # F07 mech penthouse top: City 3D roof max 1137.52 - E grade 1109.33 = 28.2
HEIGHT = Z_PH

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
# F06 (partial sheet, doubtful mpp) is not used: the hero photo shows L6 on the whole bar.
# Mechanical penthouse (F07 level): F07 shape (sheet scale doubtful) moved ~3 m north toward the
# lean-corrected satellite outline and kept inside the bar; contains the City 3D roof-max point
# (-4.2, -4.1).
PH = [(-8.5, -6.0), (9.4, -6.0), (9.4, 4.8), (6.5, 4.8), (6.5, 1.5), (-8.5, 1.5)]

BEIGE = (0.95, 0.91, 0.84)      # cream precast panels (photo: warm beige)
RED = (0.80, 0.10, 0.08)        # entrance portal (tinted neutral)


def wall_near(B, ring, pt):
    """Wall of ring whose midpoint is closest to pt."""
    ws = mk.walls(B, ring)
    return min(ws, key=lambda W: (W.p(W.L / 2, 0, 0)[0] - pt[0]) ** 2 + (W.p(W.L / 2, 0, 0)[1] - pt[1]) ** 2)


def build():
    B = mk.Builder()
    rng = random.Random(1)
    bar, wing, ph = (mk.ring(r) for r in (BAR, WING, PH))

    # bar L1-L5: precast with dark ribbon windows, one band per storey
    mk.extrude(B, bar, mk.storeys(0, Z_BAR, N_BAR, "ribbon_window", BEIGE), roof=None, rng=rng, jit=(0.93, 1.0))
    mk.parapet(B, bar, Z_BAR, h=PARA, outer="cream_precast", inner="cream", cap="cream", roof="roof_membrane")
    # mechanical penthouse: precast base, louvre band
    mk.extrude(B, ph, [(Z_BAR, Z_BAR + 1.6, "cream_precast", BEIGE), (Z_BAR + 1.6, Z_PH, "louvre_mech")],
               roof="roof_membrane")

    # lab wing: mostly blank precast, ribbon windows on L2 offices at the south end
    mk.extrude(B, wing, [(0, Z_WING, "cream_precast", BEIGE)], roof=None, rng=rng, jit=(0.9, 0.97))
    mk.parapet(B, wing, Z_WING, h=PARA, outer="cream_precast", inner="cream", cap="cream", roof="roof_membrane")
    ws = wall_near(B, wing, (39.0, -18.5))                     # wing south face
    ws.quad(0.3, ws.L - 0.3, 4.0, 7.8, "ribbon_window", off=0.03, tint=BEIGE)
    ws.quad(0.3, ws.L - 0.3, 0.2, 3.8, "ribbon_window", off=0.03, tint=BEIGE)
    we = wall_near(B, wing, (45.6, 10.0))                      # wing east face: loading doors
    B.tag = "md"                                               # LOD: loading doors and portal frame drop out of lo
    for u in (14.0, 30.0):
        we.quad(u, u + 4.0, 0.0, 4.5, "garage_door", off=0.03, fit=True)

    # entrance (L2 at grade on the south): red portal frame + glazed lobby, west block south face
    W = wall_near(B, bar, (-17.0, -3.7))
    u0, u1 = 0.6, 14.6                                         # red leg at the x -9.4 step (hero photo)
    B.tag = "lo"
    W.box(0.0, W.L - 0.05, 0.0, 4.0, 0.0, 5.0, "concrete")  # grade terrace (L1 below grade); 5 cm off the step wall
    W.quad(u0, u1, 4.0, 7.0, "storefront", off=0.03)
    B.tag = "md"
    W.box(u0 - 0.3, u1 + 0.3, 7.0, 7.9, 0.0, 0.6, "white")    # box() takes swatches only
    W.quad(u0 - 0.3, u1 + 0.3, 7.0, 7.9, "neutral", off=0.62, tint=RED)
    W.quad(u1 - 0.3, u1 + 0.3, 4.0, 7.0, "neutral", off=0.62, tint=RED)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                          notes="Rings use OSM + plan features (F03 east end; F07 penthouse sheet still misplaced, "
                                "shifted ~(-6, -12.5) m). Bar L1-L6 (24 m) from the view-only UCalgary photo; "
                                "penthouse top 28 m from City of Calgary 3D Buildings (struct 1006144). L1 exposed "
                                "only on the E (loading yard); L2 at grade on the N and S. One committable "
                                "KartaView photo (NE, wing E face).")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
