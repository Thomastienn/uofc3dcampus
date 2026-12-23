"""ART_GARDEN_OF_LEARNING: "Garden of Learning" (Katie Ohe, 1996), a kinetic stainless steel
sculpture west of the Administration Building (OSM node/2762619790): a pipe ring with crossing
bars lying on a round concrete pad, and three bowls on the ring carrying a sheaf of five tall stems, a long
bent loop and a tilted wheel; each turns. References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_GARDEN_OF_LEARNING/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = the OSM node (centre of the ring, within
0.4 m in the Esri aerial), z = 0 = lawn.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import blobkit as bk  # noqa: E402
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 0                        # committable reference photos in refs/ (all view-only)
O = {"centroid_latlon": [51.0778737, -114.12756], "osm": {"id": "node/2762619790"}}

R_PAD = 3.45            # light concrete pad (aerial: 6.9 m across) [seen]
R_RING = 2.5            # pipe ring (aerial: 5.1 m across) [seen]
HEIGHT = 5.1            # tip of the longest stem, scaled by the bowls in the photos [seen]
BOWL, RIM = 0.72, 0.98  # bowl radius (aerial 1.5 m across), height of its rim [seen]
STEEL, WARM = "metal_light", (0.93, 0.87, 0.8)      # brushed stainless, a little bronze in every photo [seen]
# bars inside the ring, ends in fractions of its radius (east, north) [seen, aerial]
BARS = ((-0.72, 0.55, -0.05, 0), (-0.95, 0.15, -0.31, 0.32), (-0.13, 0.67, -0.35, 0.19), (-0.09, 0.9, 0.36, 0.04), (0.36, 0.52, 0.17, -0.15),
        (0.65, 0.63, 0.17, -0.15), (0.65, 0.63, 0.93, -0.19), (0.93, -0.19, 0.36, 0.11), (-0.97, -0.22, 0.17, 0.07), (-0.57, -0.22, -0.27, -0.52),
        (-0.64, -0.7, -0.01, -0.37), (-0.01, -0.15, -0.05, -0.95), (-0.01, -0.59, 0.76, 0.04), (0.13, -0.93, 0.61, -0.26))
# stems left to right along their row: (sideways reach of the tip, height above the rim) [seen]
STEMS = ((-0.7, 2.5), (-0.36, 3.05), (0.86, 4.12), (0.94, 3.4), (0.86, 2.5))
FINE = {"hi": (36, 8, 20, 7), "md": (20, 5, 12, 4), "lo": (12, 3, 8, 2)}      # round a ring, round a pipe, round a bowl, along a stem


def pad(B, n):
    out, inn = bk.ring((0, 0), R_PAD, 0.13, n), bk.ring((0, 0), R_RING, 0.13, n)
    bk.face(B, bk.ring((0, 0), R_RING, 0.12, n), "concrete", (0.46, 0.4, 0.36), out=(0, 0, 1))      # dark gravel inside the ring [seen]
    for i in range(n):
        j = (i + 1) % n
        bk.face(B, [inn[i], out[i], out[j], inn[j]], "concrete", out=(0, 0, 1))
        bk.face(B, [(*out[i][:2], 0), (*out[j][:2], 0), out[j], out[i]], "concrete", (0.9, 0.9, 0.9), out=(*out[i][:2], 0))


def bowl(B, c, n):
    """Round-bottomed bowl on a short stem, closed at the rim."""
    m = n // 4
    rings = [bk.ring(c, BOWL * math.sin(t), RIM - 0.68 * math.cos(t), n) for t in (math.pi / 2 * k / m for k in range(1, m + 1))]
    foot = (c[0], c[1], RIM - 0.68)
    for i in range(n):
        j = (i + 1) % n
        for q in [[foot, rings[0][j], rings[0][i]]] + [[a[i], a[j], b[j], b[i]] for a, b in zip(rings, rings[1:])]:
            f = B.face(q, B.uv_flat(STEEL, q), WARM, tuple(sum(p[k] for p in q) / len(q) - (*c, RIM)[k] for k in range(3)))
            f.smooth = True
    bk.face(B, rings[-1], STEEL, (0.8, 0.76, 0.7), out=(0, 0, 1))
    bk.tubing(B, [(*c, 0.1), (*c, RIM - 0.6)], 0.1, STEEL, WARM, max(4, n // 2))


def stems(B, c, fine):
    """A sheaf of five pipes, straight, then bending out of the row [seen]."""
    row = math.radians(65)
    for k, (reach, h) in enumerate(STEMS):
        x0 = (k - 2) * 0.115
        pts = []
        for i in range(fine[3] + 1):
            t = i / fine[3]
            s = x0 + (reach - x0) * max(0.0, (t - 0.45) / 0.55) ** 2
            pts.append((c[0] + s * math.cos(row), c[1] + s * math.sin(row), RIM + h * t))
        bk.tubing(B, pts, 0.055, STEEL, WARM, fine[1])


def loop(B, c, fine):
    """A long closed loop bent up at both ends, one end higher [seen]."""
    a = math.radians(45)
    pts = []
    for i in range(fine[0]):
        t = 2 * math.pi * i / fine[0]
        x, y = 1.35 * math.cos(t), 0.42 * math.sin(t)
        pts.append((c[0] + x * math.cos(a) - y * math.sin(a), c[1] + x * math.sin(a) + y * math.cos(a), RIM + 0.14 + (1.2 if x > 0 else 0.42) * (x / 1.35) ** 2))
    bk.tubing(B, pts, 0.055, STEEL, WARM, fine[1], closed=True)
    bk.tubing(B, [(*c, RIM), (*c, RIM + 0.16)], 0.09, STEEL, WARM, fine[1])
    bk.tubing(B, [(c[0] + 0.42 * s * math.sin(a), c[1] - 0.42 * s * math.cos(a), RIM + 0.14) for s in (-1, 1)], 0.04, STEEL, WARM, fine[1])


def wheel(B, c, fine, r=1.02):
    """A ring with crossing bars, tilted about 9 degrees on a post [seen]."""
    at = lambda x, y: (c[0] + x * r, c[1] + y * r, RIM + 0.3 + 0.16 * r * x)       # noqa: E731
    bk.tubing(B, [at(math.cos(t), math.sin(t)) for t in (2 * math.pi * i / fine[0] for i in range(fine[0]))], 0.05, STEEL, WARM, fine[1], closed=True)
    for x0, y0, x1, y1 in ((-0.9, 0.43, 0.7, -0.71), (-0.3, 0.95, -0.12, -0.12), (0.8, 0.6, -0.12, -0.12), (0.25, 0.2, 0.98, -0.15), (-0.98, -0.2, 0.0, -0.2), (-0.35, -0.2, -0.1, -0.98)):
        bk.tubing(B, [at(x0, y0), at(x1, y1)], 0.03, STEEL, WARM, max(3, fine[1] - 3))
    bk.tubing(B, [(*c, RIM), (*c, RIM + 0.3)], 0.07, STEEL, WARM, fine[1])


def build(B, tier):
    fine = FINE[tier]
    pad(B, fine[0])
    bk.tubing(B, bk.ring((0, 0), R_RING, 0.23, fine[0]), 0.12, STEEL, WARM, fine[1], closed=True)
    for x0, y0, x1, y1 in BARS:
        bk.tubing(B, [(x0 * R_RING, y0 * R_RING, 0.2), (x1 * R_RING, y1 * R_RING, 0.2)], 0.06, STEEL, WARM, max(3, fine[1] - 2))
    for az, part in ((180, stems), (66, wheel), (-52, loop)):           # bearings of the bowls [seen, aerial]
        c = (R_RING * math.cos(math.radians(az)), R_RING * math.sin(math.radians(az)))
        bowl(B, c, fine[2])
        part(B, c, fine)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=4000, max_bytes=250_000):
    mk.reset()
    bud, lods = bk.export(build, CODE, OUT, max_tris, max_bytes, post=mt.stand)      # hi/md/lo glbs + <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         name="Garden of Learning", artist="Katie Ohe", year=1996)
    if render:
        mk.render_setup()[0].location.z = mt.LAWN
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((-9.0, -10.0, 5.5), (0.0, 0.0, 1.2), 35.0), (960, 640))
        # roughly the view of the view-only waymarking photos (from the south-west, low)
        mk.render(os.path.join(OUT, "renders", "view_only", "wm_sw.png"), ((-3.0, -9.5, 1.6), (0.0, 0.0, 1.3), 30.0), (700, 480))
    return meta


if __name__ == "__main__":
    main()
