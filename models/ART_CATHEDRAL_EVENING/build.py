"""ART_CATHEDRAL_EVENING: "Cathedral Evening" (Douglas Bentham, 1981-87), lacquered welded steel,
85 x 172 x 114 in (2.16 m high, 4.37 m wide, 2.90 m deep), on the lawn at the edge of the trees
south of the walkway to University CTrain station (OSM node/2762720961). References in
refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_CATHEDRAL_EVENING/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = the OSM node, z = 0 = lawn. Silhouette only: a
row of upright rust-brown plates, a tall back-left plate and slanted plates sloping down to the
right, as in the view-only Calgary Public Art Guide photo. The long side faces south-west to the
open lawn (the trees are north and east of it in the aerial) [inferred].
"""

import math
import os
import random
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 0                        # committable reference photos in refs/ (all view-only)
O = {"centroid_latlon": [51.0796011, -114.1235592], "osm": {"id": "node/2762720961"}}

HEIGHT = 2.16           # 85 in (artist's CV) [seen]
ROT = 30.0              # long axis, degrees CCW from east: the front faces south-south-east..south-west [inferred]
TILE = "brick"          # closest swatch to dark rust-brown lacquered steel; tinted per plate


def uv(B):
    u, v = mk.TRIM["swatches"][TILE]["uv"]
    return (u, 1 - v)


def P(x, y, z):
    """(x along the sculpture, y towards the back, z) -> model xyz."""
    r = math.radians(ROT)
    return (x * math.cos(r) - y * math.sin(r), x * math.sin(r) + y * math.cos(r), z)


def slab(B, rng, x0, x1, y, z0, z1, t=0.05, yaw=0.0, tilt=0.0, z1b=None):
    """Upright steel plate x0..x1 at depth y, t thick; yaw turns it about z, tilt leans it back,
    z1b: top height at the x1 end (a sloping top edge)."""
    k = rng.uniform(0.85, 1.0)
    tint = (0.62 * k, 0.78 * k, 0.88 * k)    # brick (150, 78, 60) -> dark rust ~ (93, 61, 53)
    z1b = z1 if z1b is None else z1b
    cx = (x0 + x1) / 2
    cy, sy = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
    lean = math.tan(math.radians(tilt))

    def q(x, d, z):
        dx = x - cx
        return P(cx + dx * cy - d * sy, y + dx * sy + d * cy + z * lean, z)

    zt = lambda x: z1 + (z1b - z1) * (x - x0) / (x1 - x0)
    front = [q(x0, 0, z0), q(x1, 0, z0), q(x1, 0, zt(x1)), q(x0, 0, zt(x0))]
    back = [q(x1, t, z0), q(x0, t, z0), q(x0, t, zt(x0)), q(x1, t, zt(x1))]
    c = np.mean(front + back, axis=0)
    quads = [front, back,
             [back[1], front[0], front[3], back[2]], [front[1], back[0], back[3], front[2]],   # ends
             [front[3], front[2], back[3], back[2]]]                                         # top edge
    for quad in quads:
        B.face(quad, [uv(B)] * 4, tint, tuple(np.mean(quad, axis=0) - c))


def plate(B, rng, pts):
    """Slanted plate from local (x, y, z) corners, both faces."""
    k = rng.uniform(0.8, 0.95)
    tint = (0.62 * k, 0.78 * k, 0.88 * k)
    a = np.array([P(*p) for p in pts])
    n = np.cross(a[1] - a[0], a[2] - a[0])
    n = n / np.linalg.norm(n)
    B.face([tuple(v) for v in a], [uv(B)] * len(a), tint, tuple(n))
    B.face([tuple(v) for v in (a - n * 0.04)[::-1]], [uv(B)] * len(a), tint, tuple(-n))


def build():
    B = mk.Builder()
    rng = random.Random(7)
    # tall back-left plates (2.16 m) and the left front panel
    slab(B, rng, -2.18, -1.55, 0.3, -0.05, HEIGHT, yaw=-80)
    slab(B, rng, -2.15, -1.25, 0.95, -0.05, HEIGHT - 0.05, z1b=1.85)
    slab(B, rng, -2.15, -1.6, -1.15, -0.05, 1.5)
    # slanted plates falling from the top left towards the middle (the "roof")
    plate(B, rng, [(-1.75, -0.2, 2.1), (0.45, -0.3, 1.5), (0.5, 0.6, 1.4), (-1.7, 0.9, 2.0)])
    plate(B, rng, [(-1.0, -0.4, 1.7), (0.6, -0.4, 1.05), (0.6, 0.3, 1.2), (-0.9, 0.3, 1.85)])
    # front row of upright plates, 1.0-1.4 m, slightly turned
    for x0, x1, h, yaw, y in ((-1.5, -1.05, 1.3, 4, -1.2), (-1.0, -0.6, 1.05, -6, -1.05), (-0.55, -0.1, 1.25, 8, -1.25),
                              (-0.05, 0.4, 1.15, -10, -1.0), (0.45, 0.85, 1.0, 5, -1.3), (0.9, 1.3, 1.0, -4, -1.1)):
        slab(B, rng, x0, x1, y, -0.05, h, yaw=yaw)
    # middle and back fill
    slab(B, rng, -1.2, 0.4, 0.2, -0.05, 1.45, yaw=3, z1b=1.2)
    slab(B, rng, 0.3, 1.0, -0.4, -0.05, 1.35)
    # right-hand low wall with a sloping top, and the leaning strut
    slab(B, rng, 1.25, 2.18, -0.6, -0.05, 1.05, yaw=-25, z1b=0.85)
    plate(B, rng, [(2.1, -0.75, 0.0), (2.25, -0.75, 0.0), (2.0, -0.6, 1.05), (1.95, -0.6, 1.05)])
    return B


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    obj = mk.finish(build(), CODE)
    mt.stand(obj, mt.LAWN)
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         name="Cathedral Evening", artist="Douglas Bentham", year=1987)
    if render:
        mk.render_setup()[0].location.z = mt.LAWN
        mk.render(os.path.join(OUT, "renders", "overview.png"), (P(-4.0, -7.0, 3.5), (0.0, 0.0, 0.9), 35.0), (960, 640))
        # roughly the view of the view-only Calgary Public Art Guide photo (front, slightly from the left)
        mk.render(os.path.join(OUT, "renders", "view_only", "cpag.png"), (P(-0.6, -9.0, 1.3), P(0.0, 0.0, 1.0), 35.0), (768, 511))
    return meta


if __name__ == "__main__":
    main()
