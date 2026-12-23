"""ART_CATHEDRAL_EVENING: "Cathedral Evening" (Douglas Bentham, 1981-87), lacquered welded steel,
85 x 172 x 114 in (2.16 m high, 4.37 m wide, 2.90 m deep), on the lawn at the edge of the trees
south of the walkway to University CTrain station (OSM node/2762720961). References in
refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_CATHEDRAL_EVENING/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = the OSM node, z = 0 = lawn. Bent and
flat plates in rust, violet and blue-black lacquer: a tall back wall falling to the right, a row of
upright plates in front, as in the view-only Calgary Public Art Guide photo. The long side faces south-west to the
open lawn (the trees are north and east of it in the aerial) [inferred].
"""

import math
import os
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
TILE = "grey_mid"       # dull metal; tinted per plate
# lacquered steel: rust, violet-brown, blue-black and ochre patches [seen, art guide photo]
RUST, VIOLET, BLUE, OCHRE, DARK = (1.0, 0.76, 0.65), (0.86, 0.71, 0.71), (0.60, 0.64, 0.68), (0.92, 0.77, 0.61), (0.52, 0.43, 0.42)


def uv(B):
    u, v = mk.TRIM["swatches"][TILE]["uv"]
    return (u, 1 - v)


def P(x, y, z):
    """(x along the sculpture, y towards the back, z) -> model xyz."""
    r = math.radians(ROT)
    return (x * math.cos(r) - y * math.sin(r), x * math.sin(r) + y * math.cos(r), z)


def sheet(B, a, b, z0, za, zb, tint, bow=0.0, foot=None, zm=None, t=0.022, n=4, edge=None):
    """Upright bent plate from plan point a to b (x, y): foot height z0, top za at a and zb at b (zm: top in the middle,
    a curved edge), bowed forward by `bow`; foot = (a, b) puts the lower edge elsewhere, so the plate leans or twists."""
    a, b = np.array(a, float), np.array(b, float)
    fa, fb = (np.array(q, float) for q in foot) if foot else (a, b)
    n = n if bow or zm is not None else 1
    d = (b - a) / np.linalg.norm(b - a)
    out = np.array([d[1], -d[0]])                        # the front: towards -y for a plate running +x
    ts = np.linspace(0, 1, n + 1)
    row = lambda p, q, k: [p + (q - p) * u + out * (bow * 4 * u * (1 - u) + k) for u in ts]
    top = [za + (zb - za) * u + (0 if zm is None else (zm - (za + zb) / 2) * 4 * u * (1 - u)) for u in ts]
    V = {k: ([P(*q, z0) for q in row(fa, fb, k)], [P(*q, z) for q, z in zip(row(a, b, k), top)]) for k in (0.0, -t)}
    f, k = V[0.0], V[-t]
    o3 = np.subtract(P(*out, 0), P(0, 0, 0))
    d3 = np.subtract(P(*d, 0), P(0, 0, 0))
    rim = edge or tuple(0.8 * q for q in tint)
    quad = lambda q, tn, nn, sm=False: setattr(B.face(q, [uv(B)] * 4, tn, tuple(nn)), "smooth", sm)
    with mt.tier(B, "md"):
        for i in range(n):
            quad([f[1][i], f[1][i + 1], k[1][i + 1], k[1][i]], rim, (0, 0, 1))
    for i in range(n):
        quad([f[0][i], f[0][i + 1], f[1][i + 1], f[1][i]], tint, o3, n > 1)
        quad([k[0][i], k[0][i + 1], k[1][i + 1], k[1][i]], tint, -o3, n > 1)
    quad([f[0][0], f[1][0], k[1][0], k[0][0]], rim, -d3)
    quad([f[0][-1], f[1][-1], k[1][-1], k[0][-1]], rim, d3)


def build():
    """Plates read off the art guide photo, left to right: 1 px = 4.75 mm across (4.37 m) and 4.36 mm up (2.16 m); how far
    back each stands is judged from its foot in the grass and what it covers [seen; depths inferred]."""
    B = mk.Builder()
    G = -0.05
    # back wall: tall, falling to the right in one curve, with its left end returned forwards
    sheet(B, (-2.16, 0.95), (-2.18, -0.35), G, 2.16, 2.12, DARK)
    sheet(B, (-2.15, 0.62), (-1.46, 0.95), G, 2.16, 2.08, VIOLET, -0.05)
    sheet(B, (-1.45, 0.90), (-0.64, 1.10), G, 2.08, 1.78, BLUE, -0.05, zm=1.86)
    sheet(B, (-1.42, 0.86), (-0.62, 1.05), G, 1.74, 1.74, OCHRE, -0.05)
    sheet(B, (-0.64, 1.10), (0.30, 1.35), G, 1.78, 1.56, OCHRE, 0.0, zm=1.60)
    # big leaning plate in the middle of the wall, catching the light
    sheet(B, (-0.62, 0.98), (0.27, 1.22), 0.92, 1.77, 1.55, VIOLET, 0.03, foot=((-0.92, 0.50), (-0.05, 0.72)), zm=1.62)
    sheet(B, (-2.06, 0.05), (-1.16, 0.30), 0.90, 1.51, 1.47, RUST, 0.0)                 # level plate behind the front post
    # low plates behind the middle, right
    sheet(B, (0.30, 0.95), (0.86, 0.90), G, 1.12, 1.07, RUST, 0.08, zm=1.05)
    sheet(B, (0.05, 0.85), (0.33, 0.62), G, 1.12, 1.10, OCHRE)
    sheet(B, (0.85, 0.80), (1.35, 0.70), G, 0.90, 0.88, VIOLET)
    # front row, left to right
    sheet(B, (-2.09, -0.62), (-1.53, -0.56), G, 1.40, 1.41, RUST, 0.012)
    sheet(B, (-2.09, -0.62), (-2.04, -0.05), G, 1.40, 1.38, DARK)
    sheet(B, (-1.52, -0.20), (-1.40, -0.10), G, 0.84, 0.84, VIOLET)
    sheet(B, (-1.40, -0.62), (-1.36, -0.05), G, 0.93, 0.93, VIOLET)
    sheet(B, (-1.38, -0.60), (-0.88, -0.42), G, 0.93, 0.93, BLUE, -0.07)
    sheet(B, (-0.89, -0.48), (-0.63, -0.40), G, 0.95, 0.95, OCHRE)
    sheet(B, (-0.65, -0.62), (-0.57, -0.10), G, 1.15, 1.13, OCHRE)
    sheet(B, (-0.57, -0.50), (-0.24, -0.32), G, 1.09, 1.09, BLUE, -0.05)
    sheet(B, (-0.25, -0.70), (0.12, -0.62), G, 1.16, 1.10, RUST, 0.03)
    sheet(B, (0.11, -0.45), (0.29, -0.40), G, 1.09, 1.09, BLUE)
    sheet(B, (0.29, -0.75), (0.36, -0.15), G, 1.10, 1.08, OCHRE, 0.05)
    sheet(B, (0.36, -0.72), (0.62, -0.70), G, 0.95, 0.96, RUST, 0.05, foot=((-0.01, -0.92), (0.52, -0.78)))   # twisted
    sheet(B, (0.62, -0.60), (0.64, 0.10), G, 0.93, 0.90, DARK)
    sheet(B, (0.66, -0.52), (0.97, -0.42), G, 0.90, 0.93, BLUE, -0.05)
    sheet(B, (0.97, -0.85), (1.34, -0.80), G, 0.97, 0.96, RUST, 0.09)
    sheet(B, (0.97, -0.85), (0.93, -0.25), G, 0.97, 0.99, VIOLET, 0.04)
    # right-hand wall with its sloping top, returned at the near edge, and the strut leaning on its end
    sheet(B, (1.35, -0.62), (1.44, -0.55), G, 0.98, 0.97, RUST)
    sheet(B, (1.44, -0.56), (2.14, -0.30), G, 0.97, 0.72, BLUE, -0.03)
    sheet(B, (2.15, -0.22), (2.19, -0.20), G, 0.70, 0.70, RUST, foot=((2.36, -0.42), (2.40, -0.40)))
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
