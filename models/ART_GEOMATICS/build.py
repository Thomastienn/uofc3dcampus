"""ART_GEOMATICS: the Geomatics monument in the Engineering south courtyard (OSM node/12247594857):
a dark globe on a tapered square granite pedestal with a light plaque on its north-east face.
Sizes measured from Street View panos (view only, nothing stored), about 15 %.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/ART_GEOMATICS/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon, the monument's centre at ground level.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import outdoor as od  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
ORIGIN = (51.079926, -114.131968)
STONE, GLOBE, PLAQUE = (0.36, 0.35, 0.33), (0.29, 0.28, 0.26), (0.55, 0.55, 0.52)  # [seen] shade ratios in bz
BASE, TOP, PED_H = 0.24, 0.15, 0.63      # pedestal half-widths at foot and top, height [seen]
FACE = 40.0                              # compass bearing of the plaque face normal, +-15 deg (panos disagree) [seen]
R = 0.20                                 # globe radius [seen]


def corner(h, k, z):
    """Corner k of the pedestal square with half-width h; faces point at FACE + 90 k degrees."""
    b = math.radians(FACE + 45 + 90 * k)
    return (h * math.sqrt(2) * math.sin(b), h * math.sqrt(2) * math.cos(b), z)


def pedestal(B):
    lo = [corner(BASE, k, -0.15) for k in range(4)]
    hi = [corner(TOP, k, PED_H) for k in range(4)]
    od.hexa(B, lo, hi, STONE)
    # plaque: 0.27 x 0.30 m on the sloped north-east face, 0.13 m below the top, standing 12 mm proud
    b = math.radians(FACE)
    n = (math.sin(b), math.cos(b))
    t = (n[1], -n[0])
    run = (BASE - TOP) / PED_H
    tilt = math.atan(run)
    out = (n[0] * math.cos(tilt), n[1] * math.cos(tilt), math.sin(tilt))
    def on_face(s, z, d=0.0):
        h = BASE - run * z
        return (n[0] * h + t[0] * s + out[0] * d, n[1] * h + t[1] * s + out[1] * d, z + out[2] * d)
    z1 = PED_H - 0.13
    z0 = z1 - 0.30
    q = lambda d: [on_face(-0.135, z0, d), on_face(0.135, z0, d), on_face(0.135, z1, d), on_face(-0.135, z1, d)]
    od.hexa(B, q(-0.005), q(0.012), PLAQUE)


def globe(B, rings=12, segs=20):
    cz = PED_H + R - 0.01
    p = lambda i, j: (R * math.sin(math.pi * i / rings) * math.cos(2 * math.pi * j / segs),
                      R * math.sin(math.pi * i / rings) * math.sin(2 * math.pi * j / segs),
                      cz - R * math.cos(math.pi * i / rings))
    for i in range(rings):
        for j in range(segs):
            q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]
            if i == 0:
                q = [q[0], q[2], q[3]]
            elif i == rings - 1:
                q = q[:3]
            c = [sum(v[k] for v in q) / len(q) for k in range(3)]
            od.face(B, q, GLOBE, (c[0], c[1], c[2] - cz))


def build(B):
    pedestal(B)
    globe(B)


def main(render=True):
    return od.pipeline(
        CODE, HERE, ORIGIN, "node/12247594857", build, PED_H + 2 * R,
        {"overview": ((2.2, 2.6, 1.6), (0.0, 0.0, 0.55), 35.0), "pano_bz": ((7.1, 10.0, 2.0), (0.0, 0.0, 0.6), 85.0)},
        {"name": "Geomatics monument (Engineering courtyard)",
         "note": "measured from Street View panos (view only), about 15 %; plaque text not modelled"},
        render=render, ground=od.mt.LAWN)


if __name__ == "__main__":
    main()
