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
RED = (0.87, 0.20, 0.19)        # sRGB tint on `neutral`: signal red [seen]
BLADE = (0.22, 0.22, 0.24)      # black steel blades [seen]
HEIGHT = 3.9                    # top of the raised hand [inferred: ~2.3 x the people in ref skater]
SPAN = 2.8
R = 0.075                       # pipe radius [seen, against people]
YAW = 15.0                      # skating direction, degrees east of north [inferred, aerial outline]

# pipe paths in (s forward, t left, z up), traced from ref skater, a back view (t = -(photo x)): the eye is 1.65 m up,
# so the two blade contacts lie 3.2 m and 5.2 m away and the pipes run between those depths [seen; depth of the arms
# inferred]. A point given twice is a sharp mitred elbow.
PATHS = (
    ((-0.72, -0.90, 0.42), (-0.60, -0.72, 0.80), (-0.42, -0.36, 1.12), (-0.18, 0.02, 1.33), (0.02, 0.28, 1.46), (0.02, 0.28, 1.46),
     (0.08, 0.20, 1.78), (0.14, 0.00, 2.12), (0.20, -0.25, 2.37), (0.20, -0.25, 2.37),
     (0.26, -0.08, 2.68), (0.32, 0.24, 2.92), (0.36, 0.74, 3.05), (0.42, 0.98, 3.16), (0.48, 1.12, 3.32)),          # back leg, seat, back, neck
    ((0.12, 0.06, 2.02), (0.12, 0.06, 2.02), (0.40, -0.10, 1.62), (0.40, -0.10, 1.62), (0.72, -0.22, 1.15), (1.05, -0.30, 0.52)),   # front leg
    ((0.36, 0.72, 3.05), (0.50, 0.60, 3.32), (0.62, 0.30, 3.60), (0.70, 0.12, 3.70), (0.76, -0.10, 3.74), (0.80, -0.20, 3.70), (0.84, -0.28, 3.72)),  # raised arm
    ((0.36, 0.72, 3.05), (0.40, 0.72, 2.60), (0.48, 0.70, 2.14), (0.48, 0.70, 2.14), (0.62, 0.52, 2.46), (0.74, 0.26, 2.66)),       # lower arm
)
HANDS = (0, 2, 3)               # paths that end in a folded triangular plate: head, both hands [seen]
FEET = (((-0.72, -0.90, 0.42), (-0.55, -1.04), 0.0), ((1.05, -0.30, 0.52), (1.22, -0.45), 10.0))   # pipe end, blade middle (s, t), blade toe-up tilt
BLADE_YAW = -28.0               # blades turned out to the right of the way it skates [seen]
TIER = {"hi": (10, 2), "md": (6, 1), "lo": (4, 0)}  # pipe sides, Chaikin rounds


def P(s, t, z):
    a = math.radians(YAW)
    fx, fy = math.sin(a), math.cos(a)                    # forward
    return (s * fx - t * fy, s * fy + t * fx, z)


def smooth(pts, k):
    """k rounds of Chaikin corner cutting, ends and doubled points (elbows) kept."""
    runs, cur = [], [pts[0]]
    for q in pts[1:]:
        cur.append(q)
        if np.allclose(cur[-1], cur[-2]):
            runs.append(cur[:-1])
            cur = [q]
    runs.append(cur)
    out = []
    for run in runs:
        p = np.array(run, float)
        for _ in range(k if len(p) > 2 else 0):
            q = [p[0]]
            for a, b in zip(p, p[1:]):
                q += [0.75 * a + 0.25 * b, 0.25 * a + 0.75 * b]
            p = np.array(q + [p[-1]])
        out += list(p[1:] if out else p)
    return out


def hand(B, a, b):
    """The pipe's end flares into a triangular plate folded back over it."""
    d = (b - a) / np.linalg.norm(b - a)
    w = np.cross(d, (0, 0, 1))
    w /= np.linalg.norm(w)
    n = np.cross(w, d)
    tip, up, dn = b + 0.12 * d + 0.17 * n, b - 0.03 * d + 0.05 * n, b + 0.02 * d - 0.19 * n
    hull(B, [p + e * h * w for p, h in ((tip, 0.012), (up, R), (b - 0.05 * d, R), (dn, 0.012)) for e in (-1, 1)], "neutral", RED)


def foot(B, end, mid, tilt, tier):
    """Black boot: a wedge plate from the pipe's end to the heel, two struts and the long flat blade [seen]."""
    y, e = math.radians(BLADE_YAW), math.radians(tilt)
    f, side = np.array(P(math.cos(y), math.sin(y), 0)), np.array(P(-math.sin(y), math.cos(y), 0))
    top, c = np.array(P(*end)), np.array(P(*mid, 0.0))
    at = lambda q, z: c + f * q * math.cos(e) + np.array([0, 0, z + (q + 0.45) * math.sin(e)])
    hull(B, [at(q, z) + side * o for q, z in ((-0.45, 0.0), (0.40, 0.0), (0.47, 0.05), (0.45, 0.13), (-0.43, 0.13)) for o in (-0.022, 0.022)], "neutral", BLADE)
    heel, toe = at(-0.30, 0.13), at(0.06, 0.13)
    hull(B, [top + f * q + side * o + (0, 0, z) for q in (-R, R) for o in (-R, R) for z in (0, 0.06)] +
         [heel + side * o + f * q + (0, 0, 0.05) for o in (-0.02, 0.02) for q in (-0.03, 0.05)], "neutral", BLADE)
    pipe(B, [heel + (0, 0, 0.1), heel - (0, 0, 0.03)], 0.028, "neutral", BLADE, n=6 if tier == "hi" else 4)
    pipe(B, [top - (0, 0, 0.02), toe - (0, 0, 0.03)], 0.032, "neutral", BLADE, n=6 if tier == "hi" else 4)


def build(B, tier="hi"):
    sides, k = TIER[tier]
    for i, path in enumerate(PATHS):
        pts = smooth([P(*p) for p in path], k)
        pipe(B, pts, R, "neutral", RED, n=sides)
        if i in HANDS:
            hand(B, np.array(pts[-2]), np.array(pts[-1]))
    for end, mid, tilt in FEET:
        foot(B, end, mid, tilt, tier)
    for f in B.bm.faces:                                 # round pipes; the caps and plates stay flat
        if len(f.verts) == 4 and f.calc_area() < 0.06 and tier != "lo":
            f.smooth = True


CAMERAS = {"ref": (((-0.07, -4.13, 1.65), (0.0, 0.0, 2.0), 25.0), (640, 860)),
           "walk_e": (((9.0, 2.5, 1.6), (0.0, 0.0, 2.0), 30.0), (720, 960)),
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
