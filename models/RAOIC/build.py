"""RAOIC (Rothney Astrophysical Observatory Interpretive Centre) mobile exterior on the shared trim
sheet, with the telescope dome, its sheds and the roll-off roof shed beside it. Sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; runpy.run_path("/abs/models/RAOIC/build.py")["main"]()
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_far"))
import farkit as fk  # noqa: E402
from farkit import mk  # noqa: E402

O = mk.load_outlines("RAOIC", os.path.join(HERE, "refpack", "plans", "outlines.json"))
H_N, H_S = 6.8, 4.4             # single-slope roof, high at the north end [seen, heights approx]

METAL = (0.80, 0.83, 0.86)      # horizontal grey steel cladding [seen]
ROOF = (0.80, 0.83, 0.85)       # grey standing-seam roof [seen]
WOOD = (0.62, 0.36, 0.25)       # red-brown wood cladding [seen S, E inferred]
SHED = (0.88, 0.89, 0.90)
WHITE = (0.96, 0.96, 0.95)

DOME = (21.1, -14.2)            # telescope dome east of the centre [seen aerial]
SHEDS = ((16.9, 20.8, -12.4, -6.2, 2.8), (20.6, 23.4, -10.9, -7.5, 2.6))     # x0, x1, y0, y1, h
ROLLOFF = (-1.4, -23.7, 4.0, 3.2)                                            # centre, size


def roof_z(y):
    ys = [p[1] for p in O["osm_footprint"]]
    return H_S + (H_N - H_S) * (y - min(ys)) / (max(ys) - min(ys))


def centre(B):
    ring = mk.ring(O["osm_footprint"])
    fk.skirt(B, ring)
    for W in mk.walls(B, ring):
        nx, ny = W.n
        wood = ny < -0.7 or (nx > 0.7 and W.L > 1.5)
        tile, tint = ("concrete_board", WOOD) if wood else ("metal_panel_h", METAL)
        za, zb = roof_z(W.p(0, 0, 0)[1]), roof_z(W.p(W.L, 0, 0)[1])
        fk.wpoly(W, [(0, 0), (W.L, 0), (W.L, zb), (0, za)], tile, tint)
        if not wood:                                        # pale horizontal bands every 0.9 m [seen]
            for k in range(7):
                z = 0.7 + 0.9 * k
                lo, hi = 0.0, W.L                           # the part of the wall tall enough for this band
                if abs(zb - za) > 1e-3:
                    cut = min(max((z + 0.65 - za) / (zb - za), 0.0), 1.0) * W.L
                    lo, hi = (cut, W.L) if zb > za else (0.0, cut)
                elif za < z + 0.65:
                    continue
                W.quad(lo, hi, z, z + 0.32, "metal_light", off=0.04)
        if ny < -0.7:                                       # south end: white door and a window [seen]
            W.quad(2.0, 3.1, 0.12, 2.35, "neutral", off=0.06, tint=WHITE)
            W.quad(7.0, 8.6, 1.1, 2.3, "glass_black", off=0.06)
        elif nx > 0.7 and 8 < W.L < 12:                     # east, south part: entrance [inferred]
            W.quad(W.L - 3.4, W.L - 1.2, 0.12, 2.6, "storefront", off=0.06, fit=True)
            for u in (1.5, 4.0):
                W.quad(u, u + 1.4, 1.0, 2.4, "glass_black", off=0.06)
    top = [(x, y, roof_z(y) + 0.02) for x, y in ring]
    fk.sheet(B, top, "metal_seam", ROOF, facing=fk.UP, u=(0, 1, 0), v=(1, 0, 0))
    for i, a in enumerate(top):                             # metal eave trim around the roof
        b = top[(i + 1) % len(top)]
        W = mk.Wall(B, a[:2], b[:2])
        fk.wpoly(W, [(0, a[2] - 0.28), (W.L, b[2] - 0.28), (W.L, b[2] + 0.04), (0, a[2] + 0.04)],
                 "neutral", (0.62, 0.64, 0.66), off=0.08)


def beside(B):
    x, y = DOME
    fk.skirt(B, fk.circle(DOME, 2.65, 20))
    fk.cylinder(B, DOME, 2.65, 0, 3.0, "metal_seam", (0.92, 0.93, 0.95))
    fk.cylinder(B, DOME, 2.78, 2.9, 3.1, "grey_mid", top="grey_mid")
    fk.dome(B, DOME, 2.7, 3.1)
    fk.slit(B, DOME, 2.7, 3.1, 0, 1.1, "glass_black")         # open shutter facing north [seen]
    for x0, x1, y0, y1, h in SHEDS:
        fk.box(B, mk.rect((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0), h, "metal_seam", SHED)
    north = mk.Wall(B, (23.4, -7.5), (20.8, -7.5))
    north.quad(0.8, 1.8, 0, 2.1, "grey_dark", off=0.05)
    cx, cy, w, d = ROLLOFF                                    # white roll-off roof shed on its pad [seen]
    walls = fk.gable(B, cx, cy, w, d, 0.0, 2.5, 3.3, "metal_panel_h", (0.97, 0.97, 0.95),
                     "metal_seam", SHED, over=0.15)
    walls[3].quad(0.8, d - 0.8, 0, 2.2, "neutral", off=0.05, tint=(0.80, 0.80, 0.79))


def build(B):
    centre(B)
    beside(B)


def main(render=True):
    meta = fk.run(HERE, build, H_N + 0.05, name="Rothney Astrophysical Observatory Interpretive Centre", refs=1,
                  render=render,
                  cameras={"ref1_rao_w": (fk.rao_camera(), fk.RAO_REF),
                           "vo_sw": (((-45.0, -62.0, 38.0), (6.0, -9.0, 1.0), 40.0), (900, 600))},
                  overview=((-48.0, -52.0, 34.0), (6.0, -9.0, 1.0), 35.0),
                  notes="Rothney Astrophysical Observatory, Priddis. Includes the neighbouring telescope dome, its "
                        "sheds and the roll-off shed. East face openings and heights are approximate or inferred. "
                        "No concrete pads or fence.")
    print(meta)
    return meta


if __name__ == "__main__":
    main()
