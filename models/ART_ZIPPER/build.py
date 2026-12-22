"""ART_ZIPPER: "Zipper", Katie Ohe, 1975: a kinetic sculpture of chrome-plated steel, a tall closed loop
whose two sides carry stacked discs that interleave like zipper teeth; each side turns on its own, and
spun it looks like a zipper running up or down. Students spin it for luck before exams (engineering
students are warned it does the opposite). The real piece stands in the Science Theatres foyer (OSM
node/12254026413, inside ST); this model stands outdoors on the lawn beside ST's north entrance
(OSM entrance 51.0799779, -114.1270671), 4.5 m W and 2.5 m N of it, off the footway.
No "name" in meta.json: keep it that way, so it gets no label, search entry or POI (map/places/poi.ts).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_ZIPPER/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; z = 0 ground; origin = centroid_latlon below.
"""

import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402
from blobkit import box, hull, pipe, ring  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE

O ={"centroid_latlon": [51.0800008, -114.1271321], "osm": {"id": "node/12254026413"}}
REFS = 0                        # committable reference photos in refs/ (none: the photos are view-only)
EXTRA = {"artist": "Katie Ohe", "note": (
    "Looks: waymarking.com wmEKJQ photo (chrome loop, stacked "
    "discs, stone plinth); story: discover.ucalgary.ca/portal/landmarks, news.ucalgary.ca katie-ohe-sculpture-in-motion, "
    "thegauntlet.ca. Real piece is in the ST foyer (OSM node/12254026413); placed outdoors on the lawn 4.5 m W, 2.5 m N "
    "of ST's north entrance (OSM entrance 51.0799779, -114.1270671). Sizes inferred from the photo (bench for scale)")}

# ---------------------------------------------------------------- BUILD ----
HEIGHT = 1.98                   # loop top [inferred: ~2.5 bench backs in the waymarking photo]
SPAN = 0.72
PLINTH = (0.72, 0.14)           # dark stone block: side, height [seen, size inferred]
PLATE = (0.6, 0.03)             # steel plate on the stone [seen]
A, R = 0.10, 0.03               # loop: half width (leg centre lines), tube radius [inferred]
DISC_R, DISC_T, PITCH = 0.12, 0.06, 0.13   # teeth: rounded beads, radius, thickness, spacing per side [inferred]
YAW = 0.0                       # loop plane runs east-west, faces the lawn and the entrance
STONE = (0.42, 0.42, 0.44)      # tint on `concrete`: dark grey granite


def build(B):
    a = math.radians(YAW)
    rot = lambda p: (p[0] * math.cos(a) - p[1] * math.sin(a), p[0] * math.sin(a) + p[1] * math.cos(a), p[2])
    hull(B, box((0, 0, PLINTH[1] / 2), (PLINTH[0],) * 2 + (PLINTH[1],), YAW), "concrete", STONE)
    z = PLINTH[1]
    sink = 0.005                                                 # each part dips into the one below: no glued faces
    hull(B, box((0, 0, z - sink + PLATE[1] / 2), (PLATE[0],) * 2 + (PLATE[1],), YAW), "metal_light", (0.8, 0.8, 0.8))
    z += PLATE[1] - 2 * sink
    zb, zt = 0.30 + R + A, HEIGHT - R - A                       # semicircle centres
    pipe(B, [(0, 0, z), (0, 0, zb - A + 0.01)], R * 0.9, "metal_light", n=6)   # pivot stub into the loop
    # closed loop in the x-z plane, from mid right leg round (both ends straight up, so the rings match and
    # remove_doubles welds the seam)
    pts = [(A, 0, (zb + zt) / 2)]
    pts += [(A * math.cos(t), 0, zt + A * math.sin(t)) for t in np.linspace(0, math.pi, 7)]
    pts += [(-A * math.cos(t), 0, zb - A * math.sin(t)) for t in np.linspace(0, math.pi, 7)]
    pipe(B, [rot(p) for p in pts + [pts[0]]], R, "metal_light", n=6, caps=False)
    for side, off in ((-1, 0.0), (1, PITCH / 2)):               # teeth: the two sides interleave
        for zc in np.arange(zb + 0.02 + off, zt + 0.01, PITCH):
            c = (side * A, 0, zc)
            pts = [p for dz, k in ((-0.5, 0.75), (0, 1), (0.5, 0.75)) for p in ring(c, DISC_R * k, zc + dz * DISC_T, 8, math.pi / 8)]
            hull(B, [rot(p) for p in pts], "metal_light")


CAMERAS = {"front": (((0.0, -3.2, 1.3), (0.0, 0.0, 1.0), 35.0), (480, 720))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, CODE)
    mt.stand(obj, mt.LAWN)
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods, **EXTRA)
    if render:
        mk.render_setup()[0].location.z = mt.LAWN
        r = max(HEIGHT, SPAN) * 2.2
        mk.render(os.path.join(OUT, "renders", "overview.png"),
                  ((-r * 0.75, -r * 0.95, r * 0.6), (0.0, 0.0, HEIGHT * 0.4), 35.0), (960, 640))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
