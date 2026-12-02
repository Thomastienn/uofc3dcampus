"""STR_LINK_KNB: one-storey glazed link east of Kinesiology B (OSM way/35961873). Sources: refpack/REFS.md.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_LINK_KNB/build.py
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_service"))
import shed as sh  # noqa: E402
from shed import mk, rk  # noqa: E402

ROOF = 3.8                                      # above the terrain at the origin, +-0.5 m
FASCIA = 0.8
DARK = (0.24, 0.23, 0.22)
# edges that sit against KNB (south-west) and the building at the north-east end: no facade
HIDDEN = (((-3.73, -13.27), (-11.74, 0.58)), ((16.42, 7.97), (13.51, 13.0)))
# the roof in two parts: the brown corridor strip to the east, the greyer flat roof to the west [aerial]
CORRIDOR = [(-2.81, 5.75), (-1.86, 4.1), (13.51, 13.0), (15.02, 10.38), (16.42, 7.97), (0.24, -1.4), (0.98, -2.68)]
LOBBY = [(-11.74, 0.58), (-10.26, 1.43), (-6.08, 3.86), (-2.81, 5.75), (0.98, -2.68), (0.22, -3.12),
         (-1.22, -3.96), (-2.64, -4.77), (-4.73, -5.98), (-1.32, -11.88), (-3.73, -13.27)]


def hidden(W):
    b = W.p(W.L, 0, 0)[:2]
    return any(math.dist(W.a, p) + math.dist(b, q) < 1 or math.dist(W.a, q) + math.dist(b, p) < 1 for p, q in HIDDEN)


def build(B, site):
    Z = lambda t: t + rk.FILL - site.floor
    ring = mk.ring(site.ring)
    for W in mk.walls(B, ring):
        W.quad(0, None, -site.drop, Z(0.15), "neutral", tint=(0.55, 0.54, 0.52))
        W.quad(0, None, Z(0.15), Z(ROOF - FASCIA), "neutral" if hidden(W) else "curtain_grey",
               tint=DARK if hidden(W) else (1, 1, 1))
        W.quad(0, None, Z(ROOF - FASCIA), Z(ROOF), "neutral", tint=DARK)
    B.poly(mk.ring(LOBBY), Z(ROOF), "roof_gravel", tint=(1.0, 0.97, 0.92))
    B.poly(mk.ring(CORRIDOR), Z(ROOF), "roof_gravel", tint=(0.82, 0.68, 0.55))
    sh.uv_spread(B)


def main(render=True):
    site = rk.Site(HERE)
    return rk.run(site, build, ROOF + rk.FILL - site.floor, render=render,
                  notes="Glazed one-storey link; only its north-west face was seen at street level.")


if __name__ == "__main__":
    main()
