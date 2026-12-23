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
import blobkit as bk  # noqa: E402
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402
from blobkit import box, hull, ring, tubing  # noqa: E402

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
STONE_H, GAP, PLATE_H = 0.07, 0.02, 0.07     # rough granite slab, shadow gap, dark polished steel plate [seen, sizes inferred]
A, R = 0.125, 0.05              # loop: half width (leg centre lines), tube radius [seen, against the loop height]
DISC_R, PITCH = 0.112, 0.085    # teeth: thin sharp-edged discs, radius, spacing per side [seen]
FINE = {"hi": (10, 8, 14, 1), "md": (6, 4, 8, 2), "lo": (4, 3, 5, 3)}       # round the tube, along a bend, round a disc, every nth pitch
YAW = 0.0                       # loop plane runs east-west, faces the lawn and the entrance
STONE = (0.5, 0.5, 0.51)        # tint on `concrete`: grey granite
DARK = (0.4, 0.4, 0.42)         # tint on `metal_light`: the plate


def build(B, tier):
    n, arc, sides, skip = FINE[tier]
    a = math.radians(YAW)
    rot = lambda p: (p[0] * math.cos(a) - p[1] * math.sin(a), p[0] * math.sin(a) + p[1] * math.cos(a), p[2])
    z = 0
    for side, h, sw, tint in ((SPAN, STONE_H, "concrete", STONE), (SPAN - 0.12, GAP, "glass_black", (0.3, 0.3, 0.3)), (SPAN - 0.02, PLATE_H, "metal_light", DARK)):
        hull(B, box((0, 0, z + h * 0.4), (side, side, h * 0.8), YAW) + box((0, 0, z + h / 2), (side - 0.025, side - 0.025, h), YAW), sw, tint)
        z += h
    zb, zt = z + 0.05 + R + A, HEIGHT - R - A                   # semicircle centres
    tubing(B, [(0, 0, z - 0.01), (0, 0, zb - A)], R * 0.7, "metal_light", n=n)      # pivot into the loop
    pts = [(A * math.cos(t), 0, zt + A * math.sin(t)) for t in np.linspace(0, math.pi, arc + 1)]
    pts += [(-A * math.cos(t), 0, zb - A * math.sin(t)) for t in np.linspace(0, math.pi, arc + 1)]
    tubing(B, [rot(p) for p in pts], R, "metal_light", n=n, closed=True)
    for side, off in ((-1, 0.0), (1, PITCH / 2)):               # teeth: the two sides interleave
        for zc in np.arange(zb + 0.02 + off, zt + 0.01, PITCH * skip):
            rows = [ring((side * A, 0), r, zc + dz * skip, sides) for r, dz in ((R * 0.9, -0.024), (DISC_R, -0.006), (DISC_R, 0.006), (R * 0.9, 0.024))]
            for lo, hi in zip(rows, rows[1:]):
                for i in range(sides):
                    j = (i + 1) % sides
                    q = [rot(p) for p in (lo[i], lo[j], hi[j], hi[i])]
                    B.face(q, B.uv_flat("metal_light", q), (1, 1, 1))


CAMERAS = {"front": (((-1.5, -2.9, 1.5), (0.0, 0.0, 0.95), 40.0), (480, 720))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=4000, max_bytes=250_000):
    mk.reset()
    bud, lods = bk.export(build, CODE, OUT, max_tris, max_bytes, post=mt.stand)      # hi/md/lo glbs + <CODE>.blend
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
