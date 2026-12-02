"""RAOL (Rothney Astrophysical Observatory Lab) mobile exterior on the shared trim sheet: the lab with
its two roof domes, plus the shipping container and 3.3 m dish beside it. Sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; runpy.run_path("/abs/models/RAOL/build.py")["main"]()
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_far"))
import farkit as fk  # noqa: E402
from farkit import mk  # noqa: E402

ROOF_Z, PARAPET = 4.2, 0.6                  # one storey over the (flat) map ground [seen N, approx]
# OSM rectangle with the north entrance recess of plan F01
RING = [(-14.31, -7.84), (12.43, -7.77), (12.42, 5.69), (-7.5, 5.66), (-7.5, 4.3), (-8.9, 4.3),
        (-8.9, 5.65), (-14.31, 5.63)]

BRICK = (0.46, 0.40, 0.37)                  # dark brown brick [seen]
FASCIA = (0.30, 0.24, 0.21)
DOOR_RED = (0.72, 0.34, 0.28)
WHITE = (0.95, 0.95, 0.93)

BIG, BIG_R = (5.9, -1.3), 5.5               # 1.8 m telescope dome [seen aerial]
SMALL, SMALL_R, SMALL_Z = (-10.9, -5.2), 1.95, 6.65


def window(W, u, z, w, h):
    W.quad(u - 0.08, u + w + 0.08, z - 0.08, z + h + 0.08, "neutral", off=0.04, tint=WHITE)
    W.quad(u, u + w, z, z + h, "glass_black", off=0.07)


def lab(B):
    ring = mk.ring(RING)
    fk.skirt(B, ring)
    mk.extrude(B, ring, [(0, ROOF_Z - 0.2, "brick_red", BRICK)], roof=None)
    mk.parapet(B, ring, ROOF_Z, h=PARAPET, t=0.25, outer=None, inner="grey_dark", cap="grey_dark",
               roof="roof_gravel")
    for W in mk.walls(B, ring):
        W.quad(0, None, ROOF_Z - 0.2, ROOF_Z + PARAPET, "neutral", tint=FASCIA)
        nx, ny = W.n
        at = lambda x: W.u_of((x, W.a[1]))
        if ny > 0.7 and W.L > 15:                           # north: red door and a window row [seen]
            u = at(4.7)
            W.quad(u - 0.55, u + 0.55, 0, 2.4, "neutral", off=0.05, tint=DOOR_RED)
            for x in (3.0, 1.4, -0.2, -2.0, -3.8):
                window(W, at(x) - 0.4, 0.9, 0.8, 1.9)
        elif ny > 0.7 and abs(W.L - 1.4) < 0.1:             # back of the entrance recess
            W.quad(0.15, W.L - 0.15, 0, 2.5, "glass_black", off=0.05)
        elif ny < -0.7:                                     # south: white-framed windows [seen]
            for x in (-4.5, -2.6, -0.7, 1.2, 3.1, 7.0):
                window(W, at(x) - 0.55, 1.1, 1.1, 1.5)
        elif nx < -0.7 and W.L > 10:                        # west: tall grey panel door [seen]
            W.quad(2.0, 4.6, 0, 3.6, "ribbed_metal", off=0.05, tint=(0.72, 0.74, 0.76))
            window(W, 8.5, 1.1, 0.9, 1.5)
        elif nx > 0.7 and W.L > 10:                         # east [inferred]
            W.quad(5.0, 6.1, 0, 2.3, "neutral", off=0.05, tint=(0.5, 0.5, 0.5))


def domes(B):
    fk.cylinder(B, BIG, BIG_R - 0.1, ROOF_Z, 5.9, "metal_panel_h", (0.70, 0.72, 0.74), n=24)
    fk.cylinder(B, BIG, BIG_R + 0.05, 5.8, 6.0, "grey_mid", n=24, top="grey_mid")
    fk.dome(B, BIG, BIG_R, 6.0, n=24, rings=6)
    for side in (-0.75, 0.75):                              # the two rails of the closed shutter [seen]
        fk.slit(B, (BIG[0] + side, BIG[1] - side * 0.36), BIG_R - 0.05, 6.0, 200, 0.22, "grey_mid", back=45)
    fk.cylinder(B, SMALL, SMALL_R - 0.1, ROOF_Z, SMALL_Z, "metal_seam", (0.85, 0.87, 0.89), n=16)
    fk.cylinder(B, SMALL, SMALL_R + 0.1, 5.7, 5.9, "grey_mid", n=16, top="grey_mid")
    fk.dome(B, SMALL, SMALL_R, SMALL_Z, n=16, rings=4)
    fk.slit(B, SMALL, SMALL_R, SMALL_Z, 290, 0.8, "glass_black", steps=6)


def beside(B):
    # grey shipping container and the low enclosure south-west of the lab [seen]
    fk.box(B, mk.rect(-20.6, -2.0, 6.0, 2.6, 20.0), 2.6, "metal_seam", (0.88, 0.89, 0.90))
    fk.box(B, mk.rect(-27.2, -5.0, 6.0, 3.4, 20.0), 1.5, "metal_seam", (0.62, 0.65, 0.66))
    fk.dish(B, (19.2, -14.5), 1.65, 2.9, 180, 55)           # 3.3 m radio dish [seen aerial]
    # antenna mast with a small drum by the north entrance [seen]
    fk.cylinder(B, (-6.4, 4.9), 0.09, ROOF_Z, 9.2, "grey_mid", n=6, top="grey_mid")
    mk.prism(B, mk.rect(-6.4, 5.05, 0.8, 0.2), 7.3, 8.1, "white", top="white")


def build(B):
    lab(B)
    domes(B)
    beside(B)


def main(render=True):
    meta = fk.run(HERE, build, 6.0 + BIG_R, name="Rothney Astrophysical Observatory Lab", refs=1, render=render,
                  cameras={"ref1_rao_w": (fk.rao_camera(fk.RAOL_IN_RAOIC), fk.RAO_REF),
                           "vo_n": (((-20.0, 36.0, 4.5), (-1.0, 0.0, 4.5), 30.0), (900, 600)),
                           "vo_sw": (((-48.0, -48.0, 34.0), (-2.0, -3.0, 2.0), 40.0), (900, 600))},
                  overview=((-46.0, -50.0, 34.0), (-2.0, -3.0, 3.0), 35.0),
                  notes="Rothney Astrophysical Observatory, Priddis. Two roof domes, with the container, low enclosure "
                        "and 3.3 m dish beside the lab. Modelled as one storey: the walk-out basement windows on the "
                        "south slope are not shown because the map ground there is flat. East face inferred.")
    print(meta)
    return meta


if __name__ == "__main__":
    main()
