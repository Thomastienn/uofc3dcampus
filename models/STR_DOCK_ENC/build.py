"""STR_DOCK_ENC: saw-tooth loading-dock canopy on the west side of Engineering C (OSM way/1323546557).
Sources: refpack/REFS.md.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_DOCK_ENC/build.py

z = 0 is the ENC F01 level (the flat terrain here), as in models/ENC.
shortcut: the real dock yard is at ENC B1 (about -4.5 m), under the viewer's flat ground, so only the
canopy and the top of its posts show; add the dock platform if the terrain gets that depression.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_service"))
import shed as sh  # noqa: E402
from shed import mk, rk  # noqa: E402

TOP, UNDER = 2.5, 1.8                   # under the ENC middle parapet (2.7), as the aerial roofs read
EAST = 5.65                             # 5 cm off the ENC wall
POSTS = ((1.1, -25.6), (-4.35, -13.3), (-4.4, -2.1), (-4.2, 8.9), (1.1, 15.4))


def build(B, site):
    Z = lambda t: t + rk.FILL - site.floor
    ring = mk.ring([(min(x, EAST), y) for x, y in site.ring])
    for W in mk.walls(B, ring):
        W.quad(0, None, Z(UNDER), Z(TOP), "neutral", tint=(0.88, 0.89, 0.88))
    B.poly(ring, Z(TOP), "roof_membrane", tint=(0.93, 0.93, 0.92))
    B.poly(ring, Z(UNDER), "neutral", up=False, tint=(0.22, 0.23, 0.25))
    for x, y in POSTS:
        mk.prism(B, mk.rect(x, y, 0.25, 0.25), -site.drop, Z(UNDER), "metal_light", top="metal_light")
    sh.uv_spread(B)


def main(render=True):
    site = rk.Site(HERE)
    return rk.run(site, build, TOP + rk.FILL - site.floor, render=render,
                  notes="Loading-dock canopy on posts; the dock yard below the viewer ground is not modelled.")


if __name__ == "__main__":
    main()
