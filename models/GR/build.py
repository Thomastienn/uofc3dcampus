"""GR (Grounds Building) mobile exterior on the shared trim sheet. Sources and what is seen or
inferred: refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/GR/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of OSM way/271935828,
z = 0 = ground. Walls follow the floor-plan outline; the flat roof slab follows the OSM roof
outline, so it overhangs them. Walls run 0.3 m below ground for the terrain.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable photos in refs/ (all view-only)
CAMERAS = {}                    # no committable photo; view-only checks use refpack/REFS.md panoramas


def col(r, g, b):
    """sRGB colour as a vertex tint on the near-white `neutral` tile (236)."""
    return (r / 236, g / 236, b / 236)


# -------------------------------------------------------------------- BUILD ----
BLOCK = col(212, 205, 188)      # cream concrete block
BLOCK_E = col(226, 223, 212)    # the east end reads whiter
PIER = col(196, 190, 174)
BROWN = col(90, 71, 63)        # fascia, roof-beam ends, frames
WHITE = col(232, 233, 232)      # overhead doors, wall air conditioners
ROOF_MAIN = (0.72, 0.73, 0.74)
ROOF_NE = (0.52, 0.53, 0.55)

BASE = -0.3
SOFFIT, TOP = 3.25, 3.85        # LiDAR surface minus terrain: 3.8-3.9 across the main roof
NE_SOFFIT, NE_TOP = 2.7, 3.2    # LiDAR: 3.15-3.2 on the north-east block
CLERE = (2.6, 3.2)

# walls (floor-plan outline, squared), counter-clockwise from the south-west corner
WALLS = [(-29.5, -9.5), (-14.8, -9.5), (-14.8, -13.1), (18.4, -13.1), (18.4, 1.9),
         (-14.5, 1.9), (-14.5, 37.9), (-29.5, 37.9)]
# OSM roof outline without the vestibule bump and the lower north-east block
ROOF = [(-30.2, -10.6), (-15.4, -10.6), (-15.4, -13.9), (19.2, -13.9), (19.2, 2.5),
        (-13.75, 2.5), (-13.7, 38.6), (-30.2, 38.6)]
NE_WALLS = [(6.4, 1.9), (18.4, 1.9), (18.4, 10.35), (6.4, 10.35)]
NE_ROOF = [(6.3, 2.5), (18.5, 2.5), (18.5, 10.45), (6.3, 10.45)]


def builder():
    """mk.Builder whose swatch faces get a small UV patch inside the swatch, not one point (QA: UV area)."""
    B = mk.Builder()
    flat = B.uv_flat

    def patch(tile, pts):
        uv = flat(tile, pts)
        if uv is None:
            return None
        u, v = uv[0]
        n = len(uv)
        return [(u + 0.02 * math.cos(6.2832 * i / n), v + 0.008 * math.sin(6.2832 * i / n)) for i in range(n)]

    B.uv_flat = patch
    return B


def slab(B, W, u0, u1, z0, z1, depth, tint, tile="neutral", base=0.0):
    """Shallow box on a wall face (window, door, pier): front and four sides, no back."""
    o = base + depth
    W.quad(u0, u1, z0, z1, tile, off=o, tint=tint)
    p, d = W.p, W.d
    for u, s in ((u0, -1), (u1, 1)):
        pts = [p(u, base, z0), p(u, o, z0), p(u, o, z1), p(u, base, z1)]
        B.face(pts, B.uv_flat("white", pts), tint, facing=(d[0] * s, d[1] * s, 0))
    for z, s in ((z0, -1), (z1, 1)):
        pts = [p(u0, base, z), p(u0, o, z), p(u1, o, z), p(u1, base, z)]
        B.face(pts, B.uv_flat("white", pts), tint, facing=(0, 0, s))


def glass(B, W, u0, u1, z0, z1, depth=0.03, base=0.0):
    slab(B, W, u0, u1, z0, z1, depth, (1, 1, 1), "glass_black", base)


def roof_slab(B, ring, z0, z1, top_tint):
    mk.extrude(B, ring, [(z0, z1, "neutral", BROWN)], roof=None)
    B.poly(ring, z0, "neutral", up=False, tint=BROWN)
    B.poly(ring, z1, "roof_membrane", tint=top_tint)


def door(B, W, u0, u1, h):
    """White sectional overhead door with its row of four small lights."""
    slab(B, W, u0, u1, 0.0, h, 0.05, WHITE)
    step = (u1 - u0) / 4
    for i in range(4):
        glass(B, W, u0 + i * step + 0.2, u0 + (i + 1) * step - 0.2, 1.75, 2.0, depth=0.02, base=0.05)


def clerestory(B, W, u0, u1, posts):
    """Dark glazing under the fascia, cut by the brown roof-beam ends."""
    a = u0
    for p in [*sorted(posts), None]:
        b = u1 if p is None else p - 0.17
        if b - a > 0.1:
            glass(B, W, a, b, *CLERE)
        if p is not None:
            slab(B, W, p - 0.17, p + 0.17, 2.5, SOFFIT, 0.35, BROWN)
            a = p + 0.17


def build():
    B = builder()
    walls = mk.walls(B, WALLS)
    for i, W in enumerate(walls):
        W.quad(0, None, BASE, SOFFIT, "neutral", tint=BLOCK_E if i == 3 else BLOCK)
    south_w, _, south, east, _, _, _, west = walls
    roof_slab(B, ROOF, SOFFIT, TOP, ROOF_MAIN)

    # lower north-east block: not visible from any panorama, so plain walls and its roof edge only
    for W in mk.walls(B, NE_WALLS)[1:]:
        W.quad(0, None, BASE, NE_SOFFIT, "neutral", tint=BLOCK)
    roof_slab(B, NE_ROOF, NE_SOFFIT, NE_TOP, ROOF_NE)

    # west face (u runs north to south): block piers every ~5 m, clerestory, two north overhead doors
    u = lambda y: 37.9 - y  # noqa: E731
    posts = [-8.3, -3.2, 1.9, 7.0, 12.1, 17.2]
    for y in posts + [23.1, 28.2, 33.1]:
        slab(B, west, u(y) - 0.09, u(y) + 0.09, 0.0, 2.5 if y in posts else SOFFIT, 0.1, PIER)
    clerestory(B, west, u(23.0), u(-9.5) - 0.02, [u(y) for y in posts])
    door(B, west, u(32.4), u(29.2), 3.0)
    door(B, west, u(27.5), u(23.7), 3.0)

    # pierced-block screen wall closing the notch south of the west wing
    scr = mk.Wall(B, (-29.55, -9.5), (-29.55, -13.1))
    scr.box(0.0, 3.6, BASE, 2.55, -0.18, 0.0, "white")
    for i in range(8):
        for j in range(5):
            glass(B, scr, 0.14 + i * 0.43, 0.38 + i * 0.43, 0.22 + j * 0.46, 0.48 + j * 0.46, depth=0.01)

    # south face of the west wing (u from x = -29.5): one overhead door, clerestory west of it
    clerestory(B, south_w, 0.1, 3.5, [1.8])
    door(B, south_w, 3.7, 7.1, 2.8)

    # south face of the front wing (u from x = -14.8)
    u = lambda x: x + 14.8  # noqa: E731
    clerestory(B, south, 0.2, u(9.4), [u(x) for x in (-10.0, -5.0, 0.0, 5.0)])
    clerestory(B, south, u(14.4), u(18.2), [])
    for x, w in ((-0.8, 0.8), (3.2, 0.45), (4.15, 0.45), (5.1, 0.45), (8.1, 0.45), (8.95, 0.45), (16.0, 0.45)):
        slab(B, south, u(x - w / 2 - 0.07), u(x + w / 2 + 0.07), 0.93, 2.47, 0.04, BROWN)
        glass(B, south, u(x - w / 2), u(x + w / 2), 1.0, 2.4, depth=0.02, base=0.04)
    for x in (1.6, 7.3, 14.9):
        slab(B, south, u(x - 0.3), u(x + 0.3), 2.0, 2.42, 0.3, WHITE)

    # east end (u from y = -13.1): tall windows; north of y = -4 trees hide the wall
    u = lambda y: y + 13.1  # noqa: E731
    for y, w in ((-11.55, 1.0), (-7.4, 0.9), (-5.25, 0.8)):
        slab(B, east, u(y - w / 2 - 0.07), u(y + w / 2 + 0.07), 0.83, 2.57, 0.04, BROWN)
        glass(B, east, u(y - w / 2), u(y + w / 2), 0.9, 2.5, depth=0.02, base=0.04)

    # entrance vestibule: glazed box with brown frames and a double door under its own flat roof
    vest = [(10.2, -15.7), (13.3, -15.7), (13.3, -13.1), (10.2, -13.1)]
    sides = mk.walls(B, vest)[:3]
    for i, W in enumerate(sides):
        W.quad(0, None, BASE, 2.75, "glass_black")
        n = 3 if i == 1 else 0                       # front wall is walls()[0]
        for k in range(1, n):
            slab(B, W, W.L * k / n - 0.05, W.L * k / n + 0.05, 0.0, 2.75, 0.05, BROWN)
    front = sides[0]
    for x in (10.27, 11.15, 12.15, 13.23):
        slab(B, front, x - 10.2 - 0.06, x - 10.2 + 0.06, 0.0, 2.75, 0.06, BROWN)
    slab(B, front, 1.015, 1.885, 2.15, 2.25, 0.06, BROWN)
    roof_slab(B, [(9.5, -16.1), (14.3, -16.1), (14.3, -13.1), (9.5, -13.1)], 2.75, 3.2, ROOF_MAIN)

    # roof units (aerial positions, LiDAR heights 0.45-0.7 m)
    for x, y, w, d, h in ((-16.5, -2.2, 0.9, 0.9, 0.7), (-10.0, -2.8, 0.7, 0.7, 0.45), (0.6, -3.0, 1.0, 0.8, 0.55),
                          (9.0, -2.6, 1.1, 0.9, 0.6), (9.8, -8.9, 1.4, 0.9, 0.6), (-27.0, 7.4, 0.9, 0.9, 0.6),
                          (-27.6, 21.0, 0.7, 0.7, 0.4), (-22.7, 26.0, 0.5, 0.5, 0.4)):
        mk.prism(B, mk.rect(x, y, w, d, 0), TOP, TOP + h, "metal_panel_h", tint=(0.8, 0.8, 0.8))
    return mk.finish(B, CODE)


HEIGHT = TOP + 0.7


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
