"""ART_ROCK_DC: the upright painted rock on the lawn north of the Dining Centre patio (node/12259750121).
A tall jagged stone: purple towards the patio, bare dark grey at the back, as in Google Street View (May 2026). The paint
changes all the time and the lettering is left off.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/ART_ROCK_DC/build.py

Frame: +X east, +Y north, +Z up, metres; origin = the OSM node. built standing on z = 0, then put on the drawn lawn (mktiers.stand).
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
O = {"centroid_latlon": [51.0760746, -114.1341301], "osm": {"id": "node/12259750121"}}
HEIGHT = 1.35                   # [seen, SV, against the traffic cone; +-15 %]
PURPLE, DEEP, WHITE, STONE = (0.5, 0.27, 0.56), (0.4, 0.2, 0.47), (0.88, 0.85, 0.9), (0.27, 0.28, 0.31)
TRIS = {"hi": 2200, "md": 650, "lo": 200}
VIEW = 21.0                     # heading of the Street View picture the corners were read from
# corners in (right, away, up) of that picture: a broad foot, one steep shoulder, a small blunt tip left of the middle [seen; depth inferred]
CORNERS = ((-0.52, -0.3, 0), (-0.1, -0.4, 0), (0.3, -0.4, 0), (0.44, 0.1, 0), (-0.42, 0.34, 0), (0.1, 0.42, 0), (-0.42, -0.24, 0.55), (0.28, -0.32, 0.6),
           (0.52, 0.1, 0.42), (0.44, 0.22, 0.72), (-0.27, -0.16, 1.05), (0.12, -0.2, 1.06), (0.24, 0.08, 0.98), (-0.13, -0.1, 1.36), (0.06, -0.12, 1.36),
           (0.05, 0.06, 1.34), (-0.12, 0.06, 1.33), (-0.32, 0.22, 0.8), (0.15, 0.34, 0.8))
LOZENGE = [(0.04, -0.4, 0.86), (0.15, -0.4, 0.62), (0.05, -0.4, 0.34), (-0.07, -0.4, 0.62)]


def turn(p):
    a = math.radians(VIEW)
    return (p[0] * math.cos(a) + p[1] * math.sin(a), -p[0] * math.sin(a) + p[1] * math.cos(a), p[2])


def bare(p):
    """> 0 on the far side, right of the steep edge: dark stone that was not painted [seen]."""
    a = math.radians(VIEW)
    r, d = p[0] * math.cos(a) - p[1] * math.sin(a), p[0] * math.sin(a) + p[1] * math.cos(a)
    return 0.62 * r + 0.78 * d - 0.1 + 0.1 * p[2] + 0.05 * rk.fbm(p, 0.3, 7)


def build(B, tier):
    hi = tier == "hi"
    v, f = rk.boulder([turn(p) for p in CORNERS], TRIS[tier], rough=0.03, seed=5, edge=34, lump=0.25)
    wear = [(lambda p: 1.5 * min(rk.fbm(p, 0.3, 4, 2) + 0.05, -9 * bare(p)), DEEP),
            (lambda p: 2.0 * min(rk.fbm(p, 0.13, 17, 2) - 0.12, 9 * bare(p) + 0.6), WHITE)]
    rk.add(B, v, f, [(None, PURPLE), (bare, STONE)], wear if hi else (), shade=lambda p: 0.92 + 0.22 * rk.fbm(p, 0.1, 9), crisp=tier != "lo")
    if hi:                                              # the white lozenge; the figures and the star are left off
        rk.stroke(B, v, f, [turn(p) for a, b in zip(LOZENGE, LOZENGE[1:] + LOZENGE[:1]) for p in (a, tuple((x + y) / 2 for x, y in zip(a, b)))],
                  turn((0, -1, 0.25)), 0.026, WHITE, closed=True)


def main(render=True, max_tris=4000, max_bytes=250_000):
    mk.reset()
    bud, lods = bk.export(build, CODE, OUT, max_tris, max_bytes, post=mt.stand)      # hi/md/lo glbs + <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, 0, lods=lods,
                         name="The Rock (painted, Dining Centre)", note="at the OSM node; shape, size and paint from Google Street View (May 2026)",
                         credit="(c) OpenStreetMap contributors")
    if render:
        mk.render_setup()[0].location.z = mt.LAWN
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((-1.6, -4.2, 2.0), (0.0, 0.0, 0.45), 28.0), (640, 440))
    print("MODEL", meta)
    return meta


if __name__ == "__main__":
    main()
