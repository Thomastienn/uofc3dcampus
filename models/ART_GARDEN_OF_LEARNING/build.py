"""ART_GARDEN_OF_LEARNING: "Garden of Learning" (Katie Ohe, 1996), a kinetic stainless steel
sculpture west of the Administration Building (OSM node/2762619790): a ring with a spoked
pattern lying on a round pad, and three bowls on the ring carrying a tall bundle of blades, a
looped ribbon and a spinning disc. References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_GARDEN_OF_LEARNING/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = the OSM node (centre of the ring, within
0.4 m in the Esri aerial), z = 0 = lawn.
"""

import math
import os
import sys

import bmesh
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 0                        # committable reference photos in refs/ (all view-only)
O = {"centroid_latlon": [51.0778737, -114.12756], "osm": {"id": "node/2762619790"}}

R_PAD = 3.4             # light concrete pad (aerial: ~6.8 m across) [seen]
R_RING = 2.6            # steel ring (aerial: ~5.2 m across) [seen]
HEIGHT = 4.2            # top of the blade bundle (~3.5x the bowl height in the photos) [inferred]
STEEL = "metal_light"
T = 0.03


def uv(B, tile):
    u, v = mk.TRIM["swatches"][tile]["uv"]
    return (u, 1 - v)


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def face(B, pts, tint=(1, 1, 1), facing=None, tile=STEEL):
    f = B.face([tuple(map(float, p)) for p in pts], [uv(B, tile)] * len(pts), tint, facing)
    if len(pts) > 4:
        bmesh.ops.triangulate(B.bm, faces=[f])


def strip(B, left, right, tint=(1, 1, 1)):
    """Thin blade between two polylines, both faces."""
    for a0, a1, b0, b1 in zip(left[:-1], left[1:], right[:-1], right[1:]):
        q = np.array([a0, a1, b1, b0])
        n = unit(np.cross(q[1] - q[0], q[3] - q[0]))
        face(B, q, tint, tuple(n))
        face(B, (q - n * T)[::-1], tint, tuple(-n))


def circ(c, r, z, n, a0=0.0):
    return [(c[0] + r * math.cos(a0 + 2 * math.pi * i / n), c[1] + r * math.sin(a0 + 2 * math.pi * i / n), z) for i in range(n)]


def pad(B):
    ring = circ((0, 0), R_PAD, 0.0, 16)
    face(B, [(x, y, 0.06) for x, y, _ in ring], (0.85, 0.85, 0.85), (0, 0, 1), tile="white")
    for i in range(16):
        a, b = ring[i], ring[(i + 1) % 16]
        face(B, [(*a[:2], -0.2), (*b[:2], -0.2), (*b[:2], 0.06), (*a[:2], 0.06)], (0.85, 0.85, 0.85),
             (a[0] + b[0], a[1] + b[1], 0), tile="white")


def ring_tube(B, n=20, h=0.16, w=0.14):
    """Steel ring lying on the pad: outer, top and inner faces."""
    zo, zt = 0.06, 0.06 + h
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        p = lambda a, r, z: (r * math.cos(a), r * math.sin(a), z)
        ro, ri = R_RING + w / 2, R_RING - w / 2
        face(B, [p(a0, ro, zo), p(a1, ro, zo), p(a1, ro, zt), p(a0, ro, zt)], facing=p((a0 + a1) / 2, 1, 0))
        face(B, [p(a0, ri, zt), p(a1, ri, zt), p(a1, ro, zt), p(a0, ro, zt)], facing=(0, 0, 1))
        face(B, [p(a0, ri, zo), p(a1, ri, zo), p(a1, ri, zt), p(a0, ri, zt)], facing=p((a0 + a1) / 2, -1, 0))


def spokes(B):
    """Flat bars inside the ring (star pattern seen in the aerial and the photos)."""
    pts = [(R_RING * math.cos(math.radians(a)), R_RING * math.sin(math.radians(a))) for a in range(0, 360, 45)]
    for i in range(8):
        a, b = np.array(pts[i]), np.array(pts[(i + 3) % 8])
        n = unit((a - b)[::-1] * (1, -1)) * 0.05
        z = 0.1
        face(B, [(*(a + n), z), (*(b + n), z), (*(b - n), z), (*(a - n), z)], (0.9, 0.9, 0.92), (0, 0, 1))


def bowl(B, c, r=0.65, z_rim=1.05, n=10):
    """Hemispherical bowl on a short stem standing on the ring; flat lid at the rim."""
    rings = [(r * math.sin(t), z_rim - r * math.cos(t)) for t in (0.0, 0.6, 1.1, math.pi / 2)]
    for (r0, z0), (r1, z1) in zip(rings[:-1], rings[1:]):
        lo, hi = circ(c, r0, z0, n), circ(c, r1, z1, n)
        for i in range(n):
            j = (i + 1) % n
            q = [lo[i], lo[j], hi[j], hi[i]] if r0 > 0.01 else [lo[i], hi[j], hi[i]]
            face(B, q, facing=(math.cos(2 * math.pi * (i + 0.5) / n), math.sin(2 * math.pi * (i + 0.5) / n), -0.3))
    face(B, circ(c, r, z_rim, n), (0.85, 0.85, 0.88), (0, 0, 1))
    stem = circ(c, 0.1, 0, 4, math.pi / 4)
    for i in range(4):
        a, b = stem[i], stem[(i + 1) % 4]
        face(B, [(*a[:2], 0.1), (*b[:2], 0.1), (*b[:2], z_rim - r + 0.05), (*a[:2], z_rim - r + 0.05)],
             facing=(a[0] + b[0] - 2 * c[0], a[1] + b[1] - 2 * c[1], 0))


def blades(B, c):
    """Tall bundle of grass-like blades, curling outwards at the top."""
    for k, (az, h, lean) in enumerate(((0, HEIGHT, 0.25), (72, 3.6, 0.7), (144, 3.9, 0.5), (216, 3.3, 0.8), (288, 3.0, 0.9))):
        d = np.array([math.cos(math.radians(az)), math.sin(math.radians(az)), 0])
        s = np.cross((0, 0, 1), d) * 0.07
        line = [np.array([c[0], c[1], 1.0]) + d * (0.08 + lean * (i / 4) ** 2) + (0, 0, (h - 1.0) * i / 4) for i in range(5)]
        strip(B, [p - s for p in line], [p + s for p in line])


def loop(B, c, az=30):
    """Ribbon looped up from the bowl rim (handle shape, ~2.6 m high)."""
    d = np.array([math.cos(math.radians(az)), math.sin(math.radians(az)), 0])
    w = np.array([0, 0, 0]) + np.cross((0, 0, 1), d) * 0.09
    pts = [np.array([c[0], c[1], 1.0]) + d * 0.5 * math.cos(t) + (0, 0, 1.55 * math.sin(t)) for t in np.linspace(0, math.pi, 11)]
    strip(B, [p - w for p in pts], [p + w for p in pts])


def disc(B, c, r=0.85, z=1.2, n=12):
    """Flat spinning disc on the third bowl, tilted ~8 degrees."""
    tilt = math.radians(8)
    top = [(x, y, z + (x - c[0]) * math.tan(tilt)) for x, y, _ in circ(c, r, 0, n)]
    bot = [(x, y, zz - 0.06) for x, y, zz in top]
    face(B, top, facing=(0, 0, 1))
    face(B, bot[::-1], (0.8, 0.8, 0.82), (0, 0, -1))
    for i in range(n):
        j = (i + 1) % n
        face(B, [bot[i], bot[j], top[j], top[i]], facing=(top[i][0] + top[j][0] - 2 * c[0], top[i][1] + top[j][1] - 2 * c[1], 0))


def build():
    B = mk.Builder()
    pad(B)
    ring_tube(B)
    spokes(B)
    # bowls on the ring: blades west (long shadow in the aerial), disc north-north-west, loop south-east
    at = lambda az: (R_RING * math.cos(math.radians(az)), R_RING * math.sin(math.radians(az)))
    for az, part in ((180, blades), (100, disc), (-40, loop)):
        c = at(az)
        bowl(B, c)
        part(B, c)
    return B


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    obj = mk.finish(build(), CODE)
    mt.stand(obj, mt.LAWN)
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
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
