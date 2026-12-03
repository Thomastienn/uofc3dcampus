"""TRB (Trailer B - Math Sciences) mobile exterior on the shared trim sheet. Sources and what is
seen or inferred: refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/TRB/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of OSM way/119876217,
z = 0 = ground. Walls run 0.3 m below ground for the terrain.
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
SIDING = col(160, 144, 114)     # tan vertical-groove siding
GROOVE = col(146, 131, 104)
TRIMC = col(86, 68, 56)         # dark brown roof edge
FRAME = col(226, 226, 220)
DOOR = col(172, 164, 146)
WOOD = col(132, 118, 100)       # weathered deck timber
HOOD = col(150, 154, 156)

BASE = -0.3
TOP = 3.8                       # LiDAR surface minus ground: 3.8-3.9; flat
DECK = 0.8                      # deck and landing floor
X0, X1, Y0, Y1 = -7.4, 11.2, -7.3, 7.8   # OSM way without its three stair bumps
WALLS = [(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)]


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
    """Shallow box on a wall face (window, door, groove): front and four sides, no back."""
    o = base + depth
    W.quad(u0, u1, z0, z1, tile, off=o, tint=tint)
    p, d = W.p, W.d
    for u, s in ((u0, -1), (u1, 1)):
        pts = [p(u, base, z0), p(u, o, z0), p(u, o, z1), p(u, base, z1)]
        B.face(pts, B.uv_flat("white", pts), tint, facing=(d[0] * s, d[1] * s, 0))
    for z, s in ((z0, -1), (z1, 1)):
        pts = [p(u0, base, z), p(u0, o, z), p(u1, o, z), p(u1, base, z)]
        B.face(pts, B.uv_flat("white", pts), tint, facing=(0, 0, s))


def box(B, x0, x1, y0, y1, z0, z1, tint):
    """Closed axis-aligned box in one colour."""
    ring = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    mk.extrude(B, ring, [(z0, z1, "neutral", tint)], roof=None)
    B.poly(ring, z1, "neutral", tint=tint)
    B.poly(ring, z0, "neutral", up=False, tint=tint)


def beam(B, a, b, t, tint, tz=None):
    """Sloping rail or plank from a to b (same y at both ends: runs along x), half-width t, half-height tz."""
    tz = t if tz is None else tz
    (ax, y, az), (bx, _, bz) = a, b
    c = [[(x, y - t, z - tz), (x, y + t, z - tz), (x, y + t, z + tz), (x, y - t, z + tz)] for x, z in ((ax, az), (bx, bz))]
    mid = ((ax + bx) / 2, y, (az + bz) / 2)
    faces = [[c[0][i], c[0][(i + 1) % 4], c[1][(i + 1) % 4], c[1][i]] for i in range(4)] + [c[0], c[1]]
    for pts in faces:
        out = tuple(sum(p[k] for p in pts) / 4 - mid[k] for k in range(3))
        B.face(pts, B.uv_flat("white", pts), tint, facing=out)


def landing(B, x0, x1, y0, y1, rails):
    """Timber deck on four legs. rails: edges with a railing, of 'n', 's', 'e', 'w'."""
    box(B, x0, x1, y0, y1, DECK - 0.18, DECK, WOOD)
    # parts overlap by about 1 cm instead of sharing corners, so the merged mesh stays manifold
    for x in (x0 + 0.01, x1 - 0.13):
        for y in (y0 + 0.01, y1 - 0.13):
            box(B, x, x + 0.12, y, y + 0.12, BASE, DECK - 0.17, WOOD)
    edges = {"s": (x0, x1, y0 + 0.012, y0 + 0.092), "n": (x0, x1, y1 - 0.092, y1 - 0.012),
             "w": (x0 + 0.014, x0 + 0.094, y0, y1), "e": (x1 - 0.094, x1 - 0.014, y0, y1)}
    for k in rails:
        a, b, c, d = edges[k]
        along_x = k in "ns"
        if not along_x:                                      # run into the n/s rails at the corners
            c, d = c + 0.08 * ("s" in rails), d - 0.08 * ("n" in rails)
        lift = 0.0 if along_x else 0.007
        box(B, a, b, c, d, DECK + 0.92 - lift, DECK + 1.0 - lift, WOOD)
        L = (b - a) if along_x else (d - c)
        n = max(2, round(L / 0.45) + 1)
        for i in range(n):
            s = 0.02 + i / (n - 1) * (L - 0.1)
            if along_x:
                box(B, a + s, a + s + 0.06, c + 0.011, d - 0.011, DECK - 0.011, DECK + 0.93, WOOD)
            else:
                box(B, a + 0.011, b - 0.011, c + s, c + s + 0.06, DECK - 0.013, DECK + 0.918, WOOD)


def stairs(B, x_top, x_bot, y0, y1, n=4):
    """n timber steps along x from the deck edge down to the ground, with sloping handrails."""
    run = (x_bot - x_top) / n
    lap = 0.01 if run > 0 else -0.01
    for i in range(n):
        a, b = sorted((x_top + i * run - lap, x_top + (i + 1) * run))
        inset = 0.015 + 0.004 * i
        box(B, a, b, y0 + inset, y1 - inset, BASE + 0.004 * i, DECK - (i + 1) * DECK / (n + 1), WOOD)
    for y in (y0 + 0.07, y1 - 0.07):
        beam(B, (x_top, y, DECK + 0.95), (x_bot, y, 0.95), 0.045, WOOD)
        x = x_bot - 4 * lap
        box(B, x - 0.035, x + 0.035, y - 0.035, y + 0.035, 0.0, 0.96, WOOD)


def ramp(B, x_top, x_bot, y0, y1):
    """Plank ramp from the deck edge down to the ground, with a handrail and posts on both sides."""
    mid, half = (y0 + y1) / 2, (y1 - y0) / 2 - 0.02
    beam(B, (x_top - 0.01, mid, DECK - 0.09), (x_bot, mid, 0.0), half, WOOD, tz=0.05)
    for y in (y0 + 0.08, y1 - 0.08):
        beam(B, (x_top, y, DECK + 0.95), (x_bot, y, 0.95), 0.04, WOOD)
        for i in range(1, 6):
            s = i / 5
            x, z = x_top + (x_bot - x_top) * s, DECK * (1 - s)
            box(B, x - 0.031, x + 0.031, y - 0.031, y + 0.031, z - 0.11, z + 0.96, WOOD)


def window(B, W, u, w, z0=1.95, z1=2.9):
    slab(B, W, u - w / 2, u + w / 2, z0, z1, 0.05, FRAME)
    for a, b in ((u - w / 2 + 0.08, u - 0.04), (u + 0.04, u + w / 2 - 0.08)):
        slab(B, W, a, b, z0 + 0.09, z1 - 0.09, 0.02, (1, 1, 1), "glass_black", base=0.05)


def door(B, W, u, w=0.95):
    slab(B, W, u - w / 2 - 0.07, u + w / 2 + 0.07, DECK, 2.97, 0.04, FRAME)
    slab(B, W, u - w / 2, u + w / 2, DECK, 2.9, 0.02, DOOR, base=0.04)
    slab(B, W, u - 0.15, u + 0.15, 2.15, 2.65, 0.02, (1, 1, 1), "glass_black", base=0.06)


def build():
    B = builder()
    south, east, north, west = walls = mk.walls(B, WALLS)
    for W in walls:
        W.quad(0, None, BASE, TOP - 0.18, "neutral", tint=SIDING)
    # openings, as wall u (south from x = X0, east from y = Y0, north from x = X1)
    nu = lambda x: X1 - x  # noqa: E731
    eu = lambda y: y - Y0  # noqa: E731
    openings = {north: [nu(x) for x in (6.35, 2.95, 1.35, -2.0, -3.5, -5.65)],
                east: [eu(y) for y in (-6.0, -0.35, 1.15, 6.4)]}
    # siding grooves every sheet width, kept clear of the openings
    for W in walls:
        n = round(W.L / 1.22)
        for i in range(1, n):
            u = W.L * i / n
            if all(abs(u - c) > 0.75 for c in openings.get(W, [])):
                slab(B, W, u - 0.025, u + 0.025, 0.0, TOP - 0.18, 0.008, GROOVE)
    edge = mk.offset_ring(WALLS, 0.08)                       # dark brown roof edge
    mk.extrude(B, edge, [(TOP - 0.18, TOP, "neutral", TRIMC)], roof=None)
    B.poly(edge, TOP - 0.18, "neutral", up=False, tint=TRIMC)
    B.poly(edge, TOP, "roof_membrane")

    # north face: five white-framed windows and a door at the west end
    for x, w in ((6.35, 1.3), (2.95, 1.2), (1.35, 1.3), (-2.0, 1.3), (-3.5, 1.3)):
        window(B, north, nu(x), w)
    door(B, north, nu(-5.65))
    landing(B, -6.55, -4.6, Y1, 8.95, "nw")
    stairs(B, -4.6, -3.0, Y1, 8.95)

    # east face: two doors on a deck with stairs and a ramp to the east, two grey vent hoods
    for y in (-0.35, 1.15):
        door(B, east, eu(y), 1.0)
    landing(B, X1, 13.3, -1.3, 2.3, "sn")
    stairs(B, 13.3, 15.0, 0.1, 2.3)
    ramp(B, 13.3, 17.5, -1.3, 0.0)                           # length approximate: trees hide its foot
    slab(B, east, eu(5.95), eu(6.85), 2.75, 3.45, 0.4, HOOD)
    slab(B, east, eu(-6.4), eu(-5.6), 2.7, 3.15, 0.3, HOOD)

    # south-west landing (aerial and OSM); the wall above it is not visible, so no door is added
    landing(B, -6.55, -4.2, -8.35, Y0, "se")
    stairs(B, -6.55, -8.5, -8.35, Y0)

    # roof: black unit near the north-east corner, small vent in the south-west
    box(B, 9.1, 9.8, 5.1, 5.8, TOP, TOP + 0.9, col(40, 42, 44))
    mk.prism(B, mk.rect(-2.2, -4.8, 0.45, 0.45, 45), TOP, TOP + 0.35, "metal_panel_h")
    return mk.finish(B, CODE)


HEIGHT = TOP + 0.9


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
