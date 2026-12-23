"""ART_SPIRE: "Spire" (the Paperclip), Charles R. (Bob) Boyce, 1987-88: red steel pipe over the walk
to the north entrance of the Olympic Oval (OSM node/2762720973 = base of the tower). Five hairpins of one pipe size fan out
along the walk, each leaning further than the last: the tallest hangs with its ends cut off in the air, the lowest reaches out to the
long legs. A cross bar ties each one's legs. Sizes solved from four photos (refpack/REFS.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_SPIRE/build.py"); result = ns["main"]()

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

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE

O ={"centroid_latlon": [51.0779009, -114.1352516], "osm": {"id": "node/2762720973"}}
REFS = 0                        # committable reference photos in refs/ (all photos are view-only)
EXTRA = {"name": "Spire (the Paperclip)", "artist": "Charles R. Boyce"}

# ---------------------------------------------------------------- BUILD ----
RED = (0.86, 0.17, 0.15)        # sRGB tint on `neutral` (236): ~ (203, 40, 35) signal red [seen]
SPAN = 14.0
HEIGHT = 18.4                   # [seen, solved from the photos; the web says 20 m, LiDAR peaks at 19 m]
R = 0.21                        # pipe radius [seen]
AXIS = 327.0                    # heading of the walk the frames straddle, degrees from north [seen, panos and aerials]
# hairpins in the vertical plane of the walk, u metres along AXIS: (apex u, apex z, foot u, foot half-spread, foot z, cross bar z) [seen]
FRAMES = ((-3.75, 8.2, 14.95, 12.9, 0.0, 4.9), (-3.15, 11.8, 8.0, 7.2, 0.0, 6.2), (-0.7, 15.4, 3.5, 4.65, 0.0, 8.2),
          (2.75, 17.7, -0.9, 2.95, 0.0, 9.7), (5.9, 18.4, -2.4, 1.3, 4.95, 12.4))
BEND = 0.42                     # radius of the hairpin bend, pipe centre [seen]
SIDES = {"hi": (12, 8), "md": (7, 4), "lo": (4, 2)}     # round the pipe, along a bend


def at(u, v, z):
    """(along the walk, right of it, up) -> model."""
    a = math.radians(AXIS)
    return np.array([u * math.sin(a) + v * math.cos(a), u * math.cos(a) - v * math.sin(a), z])


def build(B, tier):
    n, arc = SIDES[tier]
    for ua, za, uf, w, zf, zb in FRAMES:
        top, foot = np.array([ua, za - R]), np.array([uf, zf])
        run = np.linalg.norm(foot - top)
        down = (foot - top) / run                           # along the lean, in (u, z)
        phi = math.atan2(w, run - BEND)                     # the legs touch the bend at +-turn from "down"
        turn = phi + math.acos(BEND / math.hypot(w, run - BEND))
        bend = [math.pi - (math.pi - turn) * k / arc for k in range(-arc, arc + 1)]
        plane = [(run, -w)] + [(BEND + BEND * math.cos(a), -BEND * math.sin(a)) for a in bend[::-1]] + [(run, w)]
        pts = [at(*(top + down * s)[:1], v, (top + down * s)[1]) for s, v in plane]
        if zf == 0:                                         # into the ground, straight on
            pts[0], pts[-1] = (q + (q - p) * 0.5 / (p[2] - q[2]) for p, q in ((pts[1], pts[0]), (pts[-2], pts[-1])))
        bk.tubing(B, pts, R, "neutral", RED, n)
        t = (za - R - zb) / (za - R - zf)                   # the bar sits on the legs at height zb
        u, half = ua + (uf - ua) * t, w * (t * run - BEND) / (run - BEND)
        bk.tubing(B, [at(u, -half, zb), at(u, half, zb)], R * 0.8, "neutral", RED, n)


CAMERAS = {"walk_s": (((11.4, -17.4, 2.7), (3.0, -4.6, 8.0), 60.0), (640, 640)), "walk_n": (((-21.5, 33.0, 1.7), (0.0, 0.0, 8.0), 50.0), (960, 640))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=4000, max_bytes=250_000):
    mk.reset()
    bud, lods = bk.export(build, CODE, OUT, max_tris, max_bytes, post=lambda ob: mt.stand(ob, mt.PATH))      # hi/md/lo glbs + <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods, **EXTRA)
    if render:
        mk.render_setup()[0].location.z = mt.PATH
        r = max(HEIGHT, SPAN) * 2.2
        mk.render(os.path.join(OUT, "renders", "overview.png"),
                  ((-r * 0.75, -r * 0.95, r * 0.6), (0.0, 0.0, HEIGHT * 0.4), 35.0), (960, 640))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
