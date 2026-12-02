"""OL (Olympus Hall) mobile exterior on the shared trim sheet. Sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; runpy.run_path("/abs/models/OL/build.py")["main"]()

Frame and terrain: models/_residence/reskit.py; shared parts: models/_residence/olympic.py.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_residence"))
import reskit as rk  # noqa: E402
from reskit import mk  # noqa: E402
import olympic as ol  # noqa: E402

EAVE, RIDGE_Z = 8.7, 11.1               # 3-storey wings [seen]
N_EAVE, TOP = 11.5, 13.0                # taller north wing: 4 levels, 13 m [osm, seen]
# roof ridges along the wings [seen aerial]
RIDGE = [(-23.6, -27.7), (-6.4, -36.5), (11.9, -4.9), (-3.85, 22.4)]
N_RIDGE = [(-2.4, 23.2), (18.6, 35.35)]
HALF, N_HALF = 8.6, 9.2
SPLIT = ((5.8, 18.4), (-12.7, 22.4))    # footprint vertices where the north wing starts
ENTRY, ENTRY_DIR = (13.1, 12.7), (0.86, 0.50)       # corner under the north wing [seen photo + aerial]
BAYS = ((15.3, 6.05), (20.55, -3.25))               # wall midpoints with a bay left of the entrance [seen]


def build(B, site):
    ring = site.ring
    i, j = (min(range(len(ring)), key=lambda k: math.dist(ring[k], p)) for p in SPLIT)
    assert i < j
    north, main = ring[i:j + 1], ring[j:] + ring[:i + 1]
    seam = lambda W: abs(W.L - math.dist(*SPLIT)) < 0.1
    porch_wall = lambda W: math.dist(W.p(W.L / 2, 0, 0)[:2], ENTRY) < 1.0
    site.plinth(B)
    ol.walls(B, main, EAVE, skip=lambda W: seam(W) or porch_wall(W), bayed=BAYS)
    ol.walls(B, north, N_EAVE, skip=seam)
    for W in mk.walls(B, mk.ring(north)):
        if seam(W):                                 # the step above the lower roof
            W.quad(0, None, EAVE - 0.1, N_EAVE, "neutral", tint=ol.STUCCO)
    for W in mk.walls(B, mk.ring(main)):
        if porch_wall(W):
            W.quad(0, None, 0, ol.STOREY, "brick_buff", tint=ol.BRICK, stack=True)
            W.quad(0, None, ol.STOREY, EAVE, "neutral", tint=ol.STUCCO)
            for s in (1, 2):
                for u in (W.L * 0.27, W.L * 0.73):
                    ol.window(W, u, s * ol.STOREY + 0.95)
    ol.cap(B, main, EAVE)
    ol.cap(B, north, N_EAVE)
    ol.roof(B, RIDGE, HALF, EAVE, RIDGE_Z)
    ol.roof(B, N_RIDGE, N_HALF, N_EAVE, TOP)
    ol.porch(B, site, ENTRY, ENTRY_DIR)


NOTES = ("OSM: 4 levels, 13 m: modelled as a 4-level north wing with 3-storey wings elsewhere. Bay and "
         "window positions are generated from the footprint. z=0 is the terrain under the origin; "
         "the ground floor is at ground_floor_z.")


def main(render=True):
    site = rk.Site(HERE)
    # hand-placed to the committed photo: on its KartaView heading (231), 10 m nearer than the GPS fix
    x, y, z = 36.8, 18.9, site.ground(36.8, 18.9) + 1.7
    h = math.radians(231)
    cam = ((x, y, z), (x + 30 * math.sin(h), y + 30 * math.cos(h), z + 2.0), 28.0)
    meta = rk.run(site, build, TOP, cameras={"ref1_ol_e": (cam, (768, 432))}, refs=1, name="Olympus Hall",
                  notes=NOTES, render=render)
    print(meta)
    return meta


if __name__ == "__main__":
    main()
