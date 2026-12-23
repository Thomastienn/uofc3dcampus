"""ART_NATURE_MYSTERY: "Nature, an Eternal Mystery", Reinhard Skoracki, 2011: 16 ft bronze of a
standing male figure whose head and torso are hidden in a dark folded sheet (a tent of flat triangles), with a
branch and two green leaves on top; round concrete plinth. South plaza of EEEL
(OSM node/10139147844). References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_NATURE_MYSTERY/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; z = 0 ground; origin = centroid_latlon below.
"""

import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import blobkit as bk  # noqa: E402
import figurekit as fk  # noqa: E402
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402
from blobkit import face, hull, pipe, ring  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE

O ={"centroid_latlon": [51.0807665, -114.1301634], "osm": {"id": "node/10139147844"}}
REFS = 0                        # committable reference photos in refs/ (all photos are view-only)
EXTRA = {"name": "Nature, an Eternal Mystery", "artist": "Reinhard Skoracki"}

# ---------------------------------------------------------------- BUILD ----
# heights scaled from refs nature_hkg (from the south) and nature_et (from the west): 1 px = 7.15 mm in both [seen]
BRONZE = (0.60, 0.70, 0.62)     # sRGB tint on `grey_mid`: grey-green patina of the legs [seen]
PLANE = (0.95, 0.98, 0.90)      # sRGB tint on `grey_dark` (52, 56, 62): near-black patina of the folded sheet [seen]
STEM = (0.62, 0.60, 0.56)       # sRGB tint on `grey_mid`: branch, bare dark bronze [seen]
LEAF, LEAF2 = (0.24, 0.50, 0.40), (0.36, 0.66, 0.56)    # sRGB tint on `neutral`: verdigris, the two halves of a leaf [seen]
HEIGHT = 4.9                    # 16 ft [seen, Herringer Kiss Gallery]
SPAN = 1.8
PLINTH = 0.52                   # [seen]
K = 1.9                         # the figure is about twice life size [seen]
TRIS = {"hi": 2300, "md": 700, "lo": 220}


def legs():
    """Standing man from the waist down, weight on his right leg; what is above is hidden in the sheet [seen]."""
    z = lambda h: PLINTH + h * K
    hips = (0.17, 0.02, z(0.93)), (-0.17, 0.02, z(0.95))
    parts = [fk.loft([((0, 0.03, z(0.90)), .30, .20), ((0, 0.04, z(1.0)), .30, .21), ((0, 0.02, z(1.15)), .25, .17), ((0, 0, z(1.35)), .28, .18)], (1, 0, 0))]
    parts += [fk.ball((0.14, 0.13, z(0.93)), (.17, .15, .17)), fk.ball((-0.14, 0.13, z(0.94)), (.17, .15, .17))]
    parts += fk.leg(hips[0], (0.23, -0.10, z(0.49)), (0.25, 0.06, z(0.085)), (0.33, -0.27, z(0.03)), (0.97, 0.22, 0), K)
    parts += fk.leg(hips[1], (-0.18, -0.03, z(0.50)), (-0.16, 0.07, z(0.085)), (-0.25, -0.26, z(0.03)), (0.97, -0.22, 0), K)
    for hx, tx, sg in ((0.25, 0.33, 1), (-0.16, -0.25, -1)):                  # toes
        for i in range(5):
            o = (i - 2) * 0.034
            parts.append(fk.loft([((tx + o, -0.22 + 0.02 * abs(i - 1.5), z(0.022)), .017, .017), ((tx + o * 1.05, -0.31 + 0.02 * abs(i - 1.5), z(0.016)), .016, .014)], (1, 0, 0)))
    return parts


def sheet(B, pts, t=0.045):
    """Flat piece of the folded sheet, t thick."""
    p = np.array(pts, float)
    n = np.cross(p[1] - p[0], p[2] - p[0])
    n = n / np.linalg.norm(n) * t / 2
    hull(B, [q + n for q in p] + [q - n for q in p], "grey_dark", PLANE)


def leaf(B, a, b, w, droop, up, n):
    """Serrated leaf from its stalk a to its tip b, w wide, folded a little along the midrib; both faces."""
    a, b, up = (np.asarray(q, float) for q in (a, b, up))
    d = b - a
    side = np.cross(d, up)
    side /= np.linalg.norm(side)
    nn = np.cross(side, d) / np.linalg.norm(d)
    mid = [a + d * t + nn * droop * 4 * t * (1 - t) for t in np.linspace(0, 1, n + 1)]
    for sg, tint in ((1, LEAF), (-1, LEAF2)):
        rim = [mid[i] + side * sg * w / 2 * math.sin(math.pi * (i / n) ** 0.8) ** 0.8 * (1.07 if i % 2 else 0.95) + nn * 0.03 for i in range(1, n)]
        rim = [mid[0]] + rim + [mid[-1]]
        for i in range(n):
            q = [mid[i], mid[i + 1], rim[i + 1], rim[i]]
            q = [q[0], q[1], q[2]] if i == 0 else q[:3] if i == n - 1 else q
            for f in (1, -1):
                face(B, [v + nn * f * 0.004 for v in q][::f], "neutral", tint, out=tuple(nn * f))


def build(B, tier):
    m = {"hi": 28, "md": 14, "lo": 8}[tier]
    rim = 0.02
    hull(B, ring((0, 0), 0.8, 0, m) + ring((0, 0), 0.8, PLINTH - rim, m) + ring((0, 0), 0.8 - rim, PLINTH, m), "concrete")
    for f in B.bm.faces:
        if tier != "lo" and len(f.verts) == 4 and f.calc_area() > 0.05 and abs(f.normal.z) < 0.1:
            f.smooth = True
    v, f = fk.sculpt(legs(), TRIS[tier], voxel=0.013)
    bk.add(B, v, f, lambda c, n: BRONZE, "grey_mid")
    # the sheet: a square folded to a tall tent over head and body, its corners hanging at different heights [seen from
    # the south, west and north]; each side is creased from the apex down, so it reads as two flat faces
    A = (-0.09, 0.12, 4.52)
    L, R = (-0.76, -0.07, 3.02), (0.73, -0.47, 1.97)                     # south face, one flat triangle
    W, D = (-0.36, 0.93, 2.62), (-0.60, -0.02, 2.26)                     # west face: the far corner, the low corner under L
    sheet(B, [A, L, R])
    sheet(B, [A, D, (-0.52, 0.34, 2.36)])
    sheet(B, [A, (-0.52, 0.34, 2.36), W])
    sheet(B, [(-0.12, 0.22, 4.40), (-0.50, 0.62, 2.60), (-0.44, 0.88, 2.70)], 0.03)      # narrow pleat over the west face
    sheet(B, [A, W, (0.34, 0.34, 2.20)])                                 # north-east side
    sheet(B, [A, (0.34, 0.34, 2.20), R])
    sheet(B, [(-0.02, 0.05, 4.10), (0.72, -0.34, 2.05), (0.40, 0.12, 2.12)], 0.03)       # inner layer along the south edge
    # branch: rises out of the west crease, forks above the apex [seen, nature_et_leaves]
    n = {"hi": 7, "md": 5, "lo": 3}[tier]
    pts = [(-0.30, 0.20, 3.86), (-0.27, 0.20, 4.10), (-0.20, 0.21, 4.36), (-0.17, 0.24, 4.52), (-0.15, 0.17, 4.70), (-0.14, 0.12, 4.90)]
    pipe(B, pts[:4], 0.030, "grey_mid", STEM, n=n)
    pipe(B, pts[3:], 0.021, "grey_mid", STEM, n=n)
    pipe(B, [(-0.17, 0.24, 4.51), (-0.17, 0.32, 4.60), (-0.17, 0.42, 4.65)], 0.018, "grey_mid", STEM, n=n)    # twig
    if tier != "lo":
        pipe(B, [(-0.17, 0.31, 4.585), (-0.17, 0.40, 4.575)], 0.013, "grey_mid", STEM, n=5)
        pipe(B, [(-0.22, 0.21, 4.30), (-0.25, 0.31, 4.33)], 0.014, "grey_mid", STEM, n=5)
        pipe(B, [(-0.20, 0.21, 4.36), (-0.16, 0.12, 4.44)], 0.014, "grey_mid", STEM, n=5)
    k = {"hi": 14, "md": 6, "lo": 4}[tier]
    leaf(B, (-0.25, 0.30, 4.33), (-0.34, 0.60, 4.44), 0.27, 0.02, (-1, 0, 0.1), k)
    leaf(B, (-0.16, 0.12, 4.43), (-0.05, -0.20, 4.80), 0.21, 0.03, (-0.9, 0.2, 0.4), k)


CAMERAS = {"south": (((0.0, -7.5, 1.65), (0.0, 0.0, 2.5), 40.0), (560, 900)),      # as the gallery photo
           "west": (((-7.0, 0.9, 1.65), (0.0, 0.1, 2.5), 40.0), (560, 900)),
           "leaves": (((-3.2, 0.3, 3.6), (-0.1, 0.1, 4.45), 50.0), (560, 560)),
           "walk_s": (((-1.5, -7.0, 1.6), (0.0, 0.0, 2.6), 35.0), (640, 960))}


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
