"""ART_SPEED_SKATER: "Le Patineur de vitesse" (The Speed Skater), Germain Bergeron: a red bent-pipe
"scribble" figure on two black skate blades, east of the Olympic Oval (OSM node/2762720970).
References in refpack/REFS.md. The origin is where the Esri aerial shows the red figure, 15 m NE of
the OSM node, on the grass strip east of the paved plaza (a 2018 photo still shows it on the plaza).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_SPEED_SKATER/build.py"); result = ns["main"]()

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
from blobkit import hull, pipe  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE

O ={"centroid_latlon": [51.0769664, -114.1345229], "osm": {"id": "node/2762720970"}}
REFS = 0                        # committable reference photos in refs/ (all photos are view-only)
EXTRA = {"name": "Speed Skater (Le Patineur de vitesse)", "artist": "Germain Bergeron",
         "note": "placed on the Esri aerial position, 15.3 m NE of the OSM node"}

# ---------------------------------------------------------------- BUILD ----
RED = (0.86, 0.17, 0.15)        # sRGB tint on `neutral`: signal red [seen]
BLADE = (0.22, 0.22, 0.24)      # black steel blades [seen]
HEIGHT = 4.0                    # top of the raised hand [inferred: ~2.3 x the people in ref skater]
SPAN = 2.8
R = 0.08                        # pipe radius [seen, ~0.16 m against people]
YAW = 15.0                      # skating direction, degrees east of north [inferred, aerial outline]

# pipe paths in (s forward, t left, z up). [seen, ref skater]: both blades point along the camera
# axis, so the photo is a back view: t = -(photo x), z from photo y; s (depth) [inferred, perspective
# of the two blade ground contacts ~1.5 m apart]. Push leg out to the right, raised arm, head forward.
PATHS = (
    ((-0.8, -1.0, 0.4), (-0.55, -0.55, 0.9), (-0.3, 0.0, 1.34), (-0.1, 0.49, 1.68), (0.0, 0.24, 2.07),
     (0.1, -0.03, 2.56), (0.2, 0.3, 2.99), (0.3, 0.73, 3.23), (0.35, 0.98, 3.38)),     # push leg, torso
    ((0.0, 0.21, 2.1), (0.2, 0.09, 1.71), (0.4, -0.01, 1.34), (0.55, -0.08, 1.04), (0.7, -0.15, 0.5)),  # front leg
    ((0.35, 0.98, 3.38), (0.45, 0.79, 3.63), (0.55, 0.43, 3.9), (0.6, 0.06, 3.99), (0.6, -0.09, 3.95)),  # raised arm
    ((0.35, 0.98, 3.38), (0.55, 1.31, 3.59), (0.6, 1.41, 3.66)),                                  # head
    ((0.35, 0.98, 3.38), (0.35, 0.96, 2.93), (0.4, 0.93, 2.35), (0.5, 0.7, 2.62), (0.6, 0.49, 2.93)),  # lower arm
)
TIPS = (2, 3, 4)                # paths ending in a flat barbed arrowhead [seen]
BLADES = (((-0.8, -1.0), 0.4, 15.0), ((0.7, -0.15), 0.5, -10.0))  # (s, t) foot, sole height, tilt
TIER = {"hi": (8, 3), "md": (6, 2), "lo": (4, 0)}  # pipe sides, Chaikin rounds


def P(s, t, z):
    a = math.radians(YAW)
    fx, fy = math.sin(a), math.cos(a)                    # forward
    return (s * fx - t * fy, s * fy + t * fx, z)


def smooth(pts, k):
    """k rounds of Chaikin corner cutting, ends kept."""
    p = np.array(pts, float)
    for _ in range(k):
        q = [p[0]]
        for a, b in zip(p, p[1:]):
            q += [0.75 * a + 0.25 * b, 0.25 * a + 0.75 * b]
        p = np.array(q + [p[-1]])
    return p


def arrow(B, a, b):
    """Flat barbed tip at b, pointing a -> b, in the plane holding the pipe and z."""
    d = (b - a) / np.linalg.norm(b - a)
    w = np.cross(d, (0, 0, 1))
    w = w / (np.linalg.norm(w) or 1)
    n = np.cross(d, w)
    tip, base = b + 0.18 * d, b - 0.1 * d
    pts = [tip, base + 0.14 * n, base - 0.14 * n]
    hull(B, [p + e * 0.025 * w for p in pts for e in (-1, 1)], "neutral", RED)


def build(B, tier="hi"):
    sides, k = TIER[tier]
    for i, path in enumerate(PATHS):
        pts = smooth([P(*p) for p in path], k)
        pipe(B, pts, R, "neutral", RED, n=sides)
        if i in TIPS:
            arrow(B, pts[-2], pts[-1])
    for (s, t), z, tilt in BLADES:
        k = math.radians(tilt)
        pts = []
        for ds in (-0.45, 0.45):                         # 0.9 m blade plate, tilted
            for dz in (-z, 0.05):
                for dt in (-0.03, 0.03):
                    pts.append(P(s + ds * math.cos(k), t + dt, max(0.0, z + dz + ds * math.sin(k))))
        hull(B, pts, "neutral", BLADE)


CAMERAS = {"walk_e": (((9.0, 2.5, 1.6), (0.0, 0.0, 2.0), 30.0), (720, 960)),
           "back": (((-1.5, -6.0, 1.6), (0.0, 0.0, 2.0), 40.0), (600, 800))}   # ~ref skater view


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
