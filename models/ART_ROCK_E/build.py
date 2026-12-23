"""ART_ROCK_E: one of "The Rocks", the limestone glacial erratics students have painted since 1968
(first outside MacEwan Hall, moved during the Swann Mall works), on the lawn on Swann Mall's east end, between HNSC and Science A
(node/13137113868). References in refpack/REFS.md. A block nearly as tall as wide, and the small stone beside it:
red, with one face black under pale chalk marks (Sep 2026). The words and figures painted on it are left off.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_ROCK_E/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; z = 0 ground; origin = centroid_latlon below.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import blobkit as bk  # noqa: E402
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402
import rockkit as rk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE

O ={"centroid_latlon": [51.0784161, -114.128438], "osm": {"id": "node/13137113868"}}
REFS = 0                        # committable reference photos in refs/ (none found)
EXTRA = {"name": "The Rock (painted)", "note": "placed on the Esri aerial position of the painted rock, 2.1 m NNE of the OSM node"}

# ---------------------------------------------------------------- BUILD ----
HEIGHT = 1.55                   # [seen, UC Geospatial Sep 2026 pano 51.0784545,-114.1285007 h134]
SPAN = 3.6
RED, ORANGE, BLACK, PALE, SILVER = (0.8, 0.13, 0.11), (0.85, 0.3, 0.14), (0.1, 0.11, 0.13), (0.86, 0.9, 0.93), (0.72, 0.7, 0.68)
TRIS = {"hi": (1900, 420), "md": (600, 160), "lo": (180, 60)}   # the block, the small stone
FRONT = 134.0                   # the black face looks north-west, to the mall: degrees CCW from east [seen]
# corners in (out of the black face, left as seen from it, up): plan 1.9 x 1.6 m [seen, aerial]
BLOCK = ((0.78, -0.72, 0), (0.8, 0.66, 0), (0.74, 0.7, 1.12), (0.72, -0.72, 1.2), (0.45, 0.5, 1.5), (0.4, -0.5, 1.53), (-0.5, 0.45, 1.42),
         (-0.55, -0.6, 1.45), (-0.95, 0.6, 0), (-1.0, -0.62, 0), (-0.85, 0.65, 1.05), (-0.9, -0.7, 1.1), (-0.1, 0.9, 0), (-0.1, -0.92, 0), (-0.1, 0.82, 1.1), (-0.1, -0.88, 1.15))
SMALL = ((0.36, -0.42, 0), (0.4, 0.36, 0), (0.33, 0.45, 0.45), (0.28, -0.34, 0.56), (-0.35, 0.36, 0), (-0.38, -0.4, 0), (-0.3, 0.3, 0.5), (-0.3, -0.36, 0.62))
SMALL_AT = (1.95, 0.7)          # east, north of the block [seen, aerial]


def turn(p, at=(0, 0)):
    a = math.radians(FRONT)
    return (at[0] + p[0] * math.cos(a) - p[1] * math.sin(a), at[1] + p[0] * math.sin(a) + p[1] * math.cos(a), p[2])


def back(p):
    """Model point -> (out, left, up) of the block."""
    a = math.radians(FRONT)
    return (p[0] * math.cos(a) + p[1] * math.sin(a), -p[0] * math.sin(a) + p[1] * math.cos(a), p[2])


def panel(p):
    """The black face, brushed up to a wandering edge."""
    o, l, z = back(p)
    w = 0.05 * rk.fbm(p, 0.3, 3)
    return min(o - 0.52, 0.64 - abs(l) + w, 1.16 - z + w)


def chalk(B, v, f):
    """Pale brush marks on the black face: a ringed figure, two arcs of dabs and a wavy line down each side [seen; the words are left off]."""
    out = turn((1, 0, 0))
    at = lambda l, z: turn((0.8, l, z))                     # noqa: E731
    draw = lambda pts, w, closed=False: rk.stroke(B, v, f, [at(*p) for p in pts], out, w, PALE, closed)     # noqa: E731
    draw([(0.08 + 0.17 * math.cos(a), 0.92 + 0.14 * math.sin(a)) for a in (2 * math.pi * i / 14 for i in range(14))], 0.022, True)
    draw([(0.06, 0.78), (0.03, 0.62), (0.07, 0.46)], 0.02)
    draw([(0.03, 0.62), (-0.06, 0.47)], 0.02)
    for r in (0.36, 0.47):
        for k in range(9):
            a = math.radians(-155 + 16 * k)
            l, z = r * math.cos(a), 0.72 + r * math.sin(a)
            draw([(l - 0.025, z), (l + 0.025, z)], 0.045)
    for s in (-1, 1):
        draw([(s * (0.56 + 0.02 * math.sin(k * 1.9)), 0.25 + 0.075 * k) for k in range(11)], 0.016)


def build(B, tier):
    hi = tier == "hi"
    big, small = TRIS[tier]
    shade = lambda p: 0.94 + 0.2 * rk.fbm(p, 0.12, 9)       # noqa: E731
    worn = [(lambda p: 1.6 * min(rk.fbm(p, 0.4, 6, 2) - 0.1, -8 * panel(p)), ORANGE),
            (lambda p: 2.2 * min(rk.fbm(p, 0.16, 12, 2) - 0.12, (p[2] - 1.15) * 5), SILVER)]
    v, f = rk.boulder([turn(p) for p in BLOCK], big, rough=0.035, seed=2, edge=22, lump=0.4)
    rk.add(B, v, f, [(None, RED), (panel, BLACK)], worn if hi else (), shade, crisp=tier != "lo")
    if hi:
        chalk(B, v, f)
    v, f = rk.boulder([turn(p, SMALL_AT) for p in SMALL], small, rough=0.03, seed=8, edge=18)
    rk.add(B, v, f, [(None, RED)], [(lambda p: 2 * min(rk.fbm(p, 0.14, 5, 2) - 0.1, (p[2] - 0.35) * 5), SILVER)] if hi else (), shade)


CAMERAS = {"walk": (((-4.4, 4.3, 2.1), (0.3, -0.2, 0.7), 35.0), (640, 480))}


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
