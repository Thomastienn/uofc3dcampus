"""HSC (Health Sciences Centre, Foothills campus) mobile exterior on the shared trim sheet.
Built from models/_tools/build_template.py; references in refpack/REFS.md (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable reference photos in refs/ (none found)

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# No committable HSC photo exists, so there is no fitted camera. vo_hero is a hand-placed
# guess for the view-only UCalgary photo (refs/view_only/vo_uc_hero.jpg, 1500 x 600); its
# render and cmp stay uncommitted (renders/*.png, renders/view_only/).
CAMERAS = {"vo_hero": (((1.7, -124.2, 1.6), (3.1, -74.2, 10.4), 16.0), (1500, 600))}


# -------------------------------------------------------------------- BUILD ----
# Heights read from the view-only photo proportions (refpack/REFS.md). The 1972 building
# uses interstitial service floors, hence the tall body for G1 + 01 + 02.
Z_BODY = 18.5                   # top of the beige precast body
Z_TOP = 29.5                    # top of the grey metal penthouse (plan level P1)
Z_PIER = 30.0                   # corner stair-tower piers, just above the penthouse roof
HEIGHT = Z_PIER
BEIGE = (0.87, 0.84, 0.79)      # cream precast tinted towards the photographed beige
GREY_LO, GREY_HI = (0.86, 0.87, 0.88), (0.66, 0.67, 0.69)

# Body bands from the S face (seen): ground windows, blank, slot-window storey, blank,
# dark louvre band (interstitial intakes), blank up to the roof.
BODY = [(0.0, 4.2, "precast_punched_25", BEIGE), (4.2, 7.0, "cream_precast", BEIGE),
        (7.0, 10.8, "precast_punched_25", BEIGE), (10.8, 12.5, "cream_precast", BEIGE),
        (12.5, 16.0, "louvres", (0.42, 0.43, 0.45)), (16.0, Z_BODY, "cream_precast", BEIGE)]

# P1 penthouse ring: OSM ring simplified (2 m) and inset 2 m with shapely, rounded; the two
# jog points of the E-face notch were dropped.
GREY_RING = [(-8.3, -72.1), (-95.5, -30.3), (-66.7, 29.2), (-75.3, 33.3), (-56.1, 73.1),
             (20.7, 36.6), (39.2, 75.0), (70.7, 60.0), (30.5, -17.5), (20.4, -13.0)]
# OSM ring vertex -> pier size (m along the next edge, m along the previous edge); SE seen.
PIERS = {0: (8.0, 14.0), 20: (9.0, 9.0), 15: (9.0, 9.0), 13: (9.0, 9.0), 12: (9.0, 9.0), 8: (9.0, 9.0)}
RECESS = 1                              # OSM edge (E face, S part) with recessed bays (seen)


def unit(a, b):
    d = ((b[0] - a[0]), (b[1] - a[1]))
    n = (d[0] ** 2 + d[1] ** 2) ** 0.5
    return (d[0] / n, d[1] / n)


def build():
    fp = mk.ring(O["osm_footprint"])
    assert len(fp) == 22, len(fp)       # edge numbering in REFS.md assumes the 22-edge ring
    B = mk.Builder()
    rng = random.Random(1)
    W = mk.walls(B, fp)
    for i, w in enumerate(W):
        if i == RECESS:
            continue
        for z0, z1, tile, tint in BODY:
            k = rng.uniform(0.95, 1.0)
            w.quad(0, None, z0, z1, tile, tint=tuple(c * k for c in tint), stack=True)
    # E face (S part): deep recessed bays between beige piers, dark glazing in the recesses.
    w = W[RECESS]
    w.quad(0, None, 0.0, Z_BODY, "curtain_grey", tint=(0.75, 0.75, 0.78), stack=True)
    u = 6.0
    while u + 5.0 < w.L - 4.0:
        w.box(u, u + 5.0, 0.0, Z_BODY, 0.0, 2.5, "cream")
        u += 9.0
    B.poly(fp, Z_BODY, "roof_membrane")
    # Grey metal penthouse (P1), set back 2 m.
    g = mk.ring(GREY_RING)
    mk.extrude(B, g, [(Z_BODY, Z_BODY + 3.0, "metal_panel_h", GREY_LO),
                      (Z_BODY + 3.0, Z_TOP, "metal_panel_h", GREY_HI)], roof="roof_membrane")
    # Corner stair-tower piers, 0.5 m proud of both faces, just above the penthouse top.
    n = len(fp)
    for i, (wb, wa) in PIERS.items():
        v, a, b = fp[i], fp[i - 1], fp[(i + 1) % n]
        ua, ub = unit(v, a), unit(v, b)
        c = (v[0] + (wb / 2 - 0.5) * ub[0] + (wa / 2 - 0.5) * ua[0],
             v[1] + (wb / 2 - 0.5) * ub[1] + (wa / 2 - 0.5) * ua[1])
        ang = math.degrees(math.atan2(ub[1], ub[0]))
        mk.prism(B, mk.ring(mk.rect(c[0], c[1], wb, wa, ang)), 0.0, Z_PIER, "cream_precast",
                 top="roof_membrane", tint=BEIGE)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
