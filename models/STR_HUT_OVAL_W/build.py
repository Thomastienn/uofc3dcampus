"""STR_HUT_OVAL_W: white block service building west of the Olympic Oval (OSM way/605381836).
Sources: refpack/REFS.md.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_HUT_OVAL_W/build.py

Heights below are metres above the terrain at the origin (the street side is up to 3.6 m lower).
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_service"))
import shed as sh  # noqa: E402
from shed import mk, rk  # noqa: E402

ROOF = 4.5
WHITE = (0.90, 0.91, 0.89)
GRILLE = (0.72, 0.67, 0.55)             # neutral: tan screen [seen]
PIPE = (0.55, 0.27, 0.20)
DARK = (0.25, 0.26, 0.28)
SW, SE, NE, NW = (1.85, -11.52), (9.28, -7.09), (-1.85, 11.53), (-9.28, 7.08)


def fan(B, W, u, z, r, depth=0.5, n=8):
    """Round wall exhaust: a drum standing out of the wall."""
    ring = [(u + r * math.cos(2 * math.pi * i / n), z + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
    for (ua, za), (ub, zb) in zip(ring, ring[1:] + ring[:1]):
        pts = [W.p(ua, 0.0, za), W.p(ub, 0.0, zb), W.p(ub, depth, zb), W.p(ua, depth, za)]
        out = ((ua + ub) / 2 - u)
        B.face(pts, B.uv_flat("metal_light", pts), facing=(W.d[0] * out, W.d[1] * out, (za + zb) / 2 - z))
    for (ua, za), (ub, zb) in zip(ring, ring[1:] + ring[:1]):
        pts = [W.p(u, depth, z), W.p(ua, depth, za), W.p(ub, depth, zb)]
        B.face(pts, B.uv_flat("grey_mid", pts), facing=(*W.n, 0))


def build(B, site):
    Z = lambda t: t + rk.FILL - site.floor          # real height -> build frame
    ring = mk.ring(site.ring)
    mk.extrude(B, ring, [(-site.drop, Z(ROOF), "neutral", WHITE)], roof=None)
    mk.parapet(B, ring, Z(ROOF) - 0.3, h=0.3, t=0.25, outer=None, inner="metal_light", cap="metal_light", roof=None)
    B.poly(mk.offset_ring(ring, -0.25), Z(ROOF) - 0.3, "roof_gravel", tint=(1.0, 0.90, 0.80))

    west = mk.Wall(B, NW, SW)                       # street face, u from the north end
    back = lambda s: west.L - s                     # s = metres from the south-west corner
    for s0, s1 in ((3.1, 8.4), (12.6, 19.5)):       # two tall louvred grilles
        sh.slab(west, back(s1), back(s0), Z(-0.2), Z(2.55), "neutral", 0.06, tint=GRILLE)
        for k in range(1, 5):
            u = back(s1) + (s1 - s0) * k / 5
            sh.slab(west, u - 0.04, u + 0.04, Z(-0.15), Z(2.5), "neutral", 0.09, tint=(0.86, 0.84, 0.76))
        sh.slab(west, back(s1) + 0.1, back(s0) - 0.1, Z(1.1), Z(1.2), "neutral", 0.12, tint=(0.86, 0.84, 0.76))
    for s in (11.2, 21.0):
        fan(B, west, back(s), Z(2.4), 0.45)
    west.box(back(10.9), back(10.8), Z(2.0), Z(ROOF + 0.15), 0.05, 0.15, "brick")        # red-brown pipe
    sh.slab(west, back(2.75), back(2.6), -site.drop, Z(4.2), "neutral", 0.08, tint=(0.66, 0.68, 0.68))

    south = mk.Wall(B, SW, SE)
    fan(B, south, 1.8, Z(2.4), 0.55)
    south.box(7.2, 7.6, Z(3.25), Z(3.55), 0.0, 0.25, "grey_dark")                         # wall light
    south.box(3.8, 4.9, -site.drop, Z(0.0), 0.0, 0.4, "concrete")                         # concrete stub

    ax = (0.447, -0.894)                            # roof axis, north to south
    for cx, cy, along, across in ((-2.55, 6.9, 2.6, 2.1), (-0.75, 3.65, 2.6, 2.1), (2.4, -4.5, 4.1, 2.6)):
        curb = mk.rect(cx, cy, along, across, math.degrees(math.atan2(ax[1], ax[0])))
        mk.prism(B, curb, Z(ROOF) - 0.3, Z(ROOF) + 0.15, "neutral", top="glass_black", tint=DARK)
    mx, my = 3.2, -6.5                              # roof mast, red-brown
    mk.prism(B, mk.rect(mx, my, 0.12, 0.12), Z(ROOF) - 0.3, Z(9.5), "brick", top="brick")
    sh.uv_spread(B)


CAMERAS = {}


def main(render=True):
    site = rk.Site(HERE)
    # pose of the viewed (not committed) street panorama, for a comparison render
    Z = lambda t: t + rk.FILL - site.floor
    x, y = 4.1, -37.7
    yaw = math.radians(354)
    CAMERAS["view_only/s"] = (((x, y, Z(2.0)), (x + 30 * math.sin(yaw), y + 30 * math.cos(yaw), Z(2.0)), 49.5), (768, 461))
    return rk.run(site, build, 9.5 + rk.FILL - site.floor, cameras=CAMERAS, render=render,
                  notes="One-storey painted block building on a slope; the street (west) face is taller.")


if __name__ == "__main__":
    main()
