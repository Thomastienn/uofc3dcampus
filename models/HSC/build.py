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
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable reference photos in refs/ (none found)

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# No committable HSC photo exists, so there is no fitted camera. All three are hand-placed
# for view-only images; their renders and cmps stay uncommitted (renders/*.png,
# renders/view_only/). vo_hero = UCalgary hero (NE corner from the road south of Parking Lot 6),
# vo_kv_e = KartaView 34613666 (E face, N part, from the east road), vo_top = Esri aerial.
CAMERAS = {"vo_hero": (((116.0, 77.0, 1.6), (66.8, 68.3, 10.4), 22.0), (1500, 600)),
           "vo_kv_e": (((125.0, 15.0, 1.5), (79.7, 36.1, 4.1), 26.0), (1280, 720)),
           "vo_top": (((0.0, 0.0, 800.0), (0.0, 0.5, 0.0), 96.0), (1024, 1024))}


# -------------------------------------------------------------------- BUILD ----
# Heights read from the view-only photo proportions (refpack/REFS.md). The 1972 building
# uses interstitial service floors, hence the tall body for G1 + 01 + 02.
Z_BODY = 18.5                   # top of the beige precast body
Z_TOP = 29.5                    # top of the grey metal penthouse (plan level P1)
Z_PIER = 21.0                   # stair-tower piers, 2.5 m above the body (hero + KartaView)
Z_MECH = 24.5                   # NE block mechanical penthouse and rib screen top (inferred)
HEIGHT = Z_TOP
BEIGE = (0.80, 0.75, 0.70)      # cream precast tinted to the grey-tan beige in the photos
GREY_LO, GREY_HI = (0.80, 0.81, 0.82), (0.50, 0.50, 0.53)   # dark grey metal level (photos)

# Body bands from the E face, N part (KartaView 34613666, seen): ground windows, blank,
# second window row, dark louvre band (interstitial intakes), blank precast up to the roof.
BODY = [(0.0, 0.8, "cream_precast", BEIGE), (0.8, 3.6, "precast_punched_25", BEIGE),
        (3.6, 5.8, "cream_precast", BEIGE), (5.8, 8.6, "precast_punched_25", BEIGE),
        (8.6, 9.0, "cream_precast", BEIGE), (9.0, 13.5, "louvres", (0.42, 0.43, 0.45)),
        (13.5, Z_BODY, "cream_precast", BEIGE)]

# P1 penthouse ring: OSM ring inset 2 m minus the atrium strip and the NE mechanical block
# (aerial), simplified 2 m with shapely, rounded.
GREY_RING = [(-95.5, -30.3), (-66.7, 29.2), (-75.3, 33.3), (-59.8, 65.5), (25.2, 26.5),
             (27.8, 21.4), (57.6, 33.1), (30.5, -17.5), (20.2, -13.1), (-8.2, -72.2)]
# Glazed atrium strip, 10 m wide, along the party walls shared with HMRB (edges 13, 14; aerial).
ATRIUM = [(-61.4, 66.8), (-57.1, 75.8), (19.7, 39.2), (38.3, 77.7), (47.3, 73.3), (24.4, 25.9)]
# NE block (vertices 10-13): open mechanical yard behind a vertical-rib screen and a white
# penthouse with four fans (aerial). Screen runs along OSM edges 10, 11 and 12.
SCREEN_EDGES = (10, 11, 12)
MECH_BOX = (44.0, 38.0, 29.0, 18.0, -26.0)     # cx, cy, w (ESE), d (NNE), angle
# Silver supply duct on the P1 roof into the NE yard (aerial), 1.6 m square.
DUCT = [(-3.5, -34.6), (33.7, 20.2), (43.4, 26.1)]
# OSM ring vertex -> pier (m along the next edge, m along the previous edge, top z). Piers at
# 12 (NE corner, UCalgary sign) and 13 (HMRB junction tower) seen in the hero; the wide pier at
# the vertex 11 jog seen in KartaView; the others inferred from plan stair cores.
PIERS = {0: (8.0, 14.0, Z_PIER), 20: (9.0, 9.0, Z_PIER), 15: (9.0, 9.0, Z_PIER),
         13: (9.0, 9.0, Z_PIER), 12: (9.0, 9.0, Z_PIER), 8: (9.0, 9.0, Z_PIER),
         11: (8.0, 2.0, Z_BODY + 0.5)}
RECESS = 12                             # OSM edge 12 (NE block, NNE face) with recessed bays (seen)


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
    n = len(fp)
    for i, w in enumerate(W):
        if i == RECESS:
            continue
        for z0, z1, tile, tint in BODY:
            k = rng.uniform(0.95, 1.0)
            w.quad(0, None, z0, z1, tile, tint=tuple(c * k for c in tint), stack=True)
    # NE block NNE face: deep recessed bays between beige piers, dark glazing in the recesses.
    w = W[RECESS]
    w.quad(0, None, 0.0, Z_BODY, "curtain_grey", tint=(0.75, 0.75, 0.78), stack=True)
    a, b = fp[RECESS], fp[RECESS + 1]
    d = unit(a, b)
    u = 6.0
    while u + 5.0 < w.L - 4.0:                  # 5 m beige piers standing 2.5 m proud
        c = (a[0] + (u + 2.5) * d[0] + 1.25 * d[1], a[1] + (u + 2.5) * d[1] - 1.25 * d[0])
        ang = math.degrees(math.atan2(d[1], d[0]))
        mk.prism(B, mk.ring(mk.rect(c[0], c[1], 5.0, 2.5, ang)), 0.0, Z_BODY, "cream_precast",
                 top="roof_membrane", tint=BEIGE)
        u += 9.0
    B.poly(fp, Z_BODY, "roof_membrane", tint=(0.8, 0.81, 0.82))
    # Grey metal penthouse (P1), set back 2 m.
    g = mk.ring(GREY_RING)
    mk.extrude(B, g, [(Z_BODY, Z_BODY + 3.0, "metal_panel_h", GREY_LO),
                      (Z_BODY + 3.0, Z_TOP, "metal_panel_h", GREY_HI)], roof="roof_membrane")
    B.poly(mk.ring(ATRIUM), Z_BODY + 0.05, "glass_pale")
    for i in SCREEN_EDGES:                  # rib screen on the parapet line, both sides
        a, b = fp[i], fp[(i + 1) % n]
        for p, q in ((a, b), (b, a)):
            mk.Wall(B, p, q).quad(0, None, Z_BODY, Z_MECH, "ribbed_metal", tint=(0.85, 0.86, 0.88))
    cx, cy, w_, d_, ang_ = MECH_BOX
    mk.prism(B, mk.ring(mk.rect(cx, cy, w_, d_, ang_)), Z_BODY, Z_BODY + 5.0, "metal_panel_h",
             top="roof_membrane", tint=(0.95, 0.95, 0.95))
    for a, b in zip(DUCT, DUCT[1:]):
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        z0 = Z_TOP if b != DUCT[-1] else Z_BODY + 5.0
        ang = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
        mk.prism(B, mk.ring(mk.rect(m[0], m[1], math.dist(a, b), 1.6, ang)), z0, z0 + 1.6,
                 "metal_light", top="metal_light")
    # Corner stair-tower piers, 0.5 m proud of both faces, ~4 m above the body.
    for i, (wb, wa, zt) in PIERS.items():
        v, a, b = fp[i], fp[i - 1], fp[(i + 1) % n]
        ua, ub = unit(v, a), unit(v, b)
        c = (v[0] + (wb / 2 - 0.5) * ub[0] + (wa / 2 - 0.5) * ua[0],
             v[1] + (wb / 2 - 0.5) * ub[1] + (wa / 2 - 0.5) * ua[1])
        ang = math.degrees(math.atan2(ub[1], ub[0]))
        mk.prism(B, mk.ring(mk.rect(c[0], c[1], wb, wa, ang)), 0.0, zt, "cream_precast",
                 top="roof_membrane", tint=BEIGE)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
