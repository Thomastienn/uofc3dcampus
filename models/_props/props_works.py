"""Construction site, small and stacked things: site_trailer, jersey_barrier, portable_toilet, lumber_stack, pipe_stack, dirt_mound,
frame_bay. The machines are in props_works_machines.py. Generic products, no names or marks on them.
Sizes: refpack/REFS.md, "Construction site". Frame as propkit (front -Y), length along X."""

import math

import propshapes as ps
from propparts import BLACK, BLACK_DK, CONCRETE, GALV, WHITE, back, front, smooth

WALL = ("white", (0.90, 0.90, 0.87))           # painted steel siding
WALL_DK = ("white", (0.80, 0.80, 0.77))
TRIM_GREY = ("white", (0.52, 0.54, 0.55))
SKIRT = ("white", (0.34, 0.34, 0.34))
WINDOW = ("white", (0.22, 0.28, 0.33))
TOILET = ("white", (0.13, 0.36, 0.66))
TOILET_DK = ("white", (0.09, 0.27, 0.52))
TOILET_ROOF = ("white", (0.88, 0.92, 0.94))    # translucent white cap
LUMBER = [("cream", (0.94, 0.82, 0.62)), ("cream", (0.87, 0.74, 0.53)), ("cream", (0.97, 0.88, 0.71)), ("cream", (0.83, 0.70, 0.51))]
BEARER = ("cream", (0.58, 0.48, 0.37))
PIPE = ("white", (0.62, 0.64, 0.66))
PIPE_DK = ("white", (0.53, 0.55, 0.57))
SOIL = "cream", (0.79, 0.73, 0.62)             # near #cbb994, darker; the matt swatch
SLAB_EDGE = ("concrete", (0.90, 0.90, 0.90))
COLUMN = ("concrete", (0.94, 0.94, 0.94))


def site_trailer(P):
    """Site office 12.2 m long and 3.3 m high; 2.4 m deep, the steps in front of the door bring it to 3.0 m. Ribbed pale walls,
    a door and two windows on the front, a cooling unit on the -X end, dark skirt under the floor."""
    x0, x1, y0, y1, z0, z1 = -5.83, 6.07, -0.87, 1.47, 0.5, 3.2
    ps.box(P.lo, x0, x1, y0, y1, z0, z1, WALL, bottom=True)
    ps.box(P.lo, x0 - 0.04, x1 + 0.03, y0 - 0.04, y1 + 0.03, 3.19, 3.3, TRIM_GREY, bottom=True)
    ps.box(P.lo, x0 + 0.15, x1 - 0.15, y0 + 0.15, y1 - 0.15, 0, 0.51, SKIRT)
    ps.box(P.lo, -6.1, x0 + 0.01, -0.15, 0.75, 1.3, 2.3, TRIM_GREY, bottom=True)                                    # cooling unit
    door, windows = (1.2, 2.15), ((-4.4, -2.8), (3.5, 5.1))
    for a, b in windows:
        ps.patch(P.lo_only, front(a, b, 1.5, 2.6, y0), 0, 1, 0, 1, WINDOW)
        ps.box(P.md, a, b, y0 - 0.05, y0 + 0.01, 1.5, 2.6, WHITE, bottom=True)
        ps.patch(P.md, front(a, b, 1.5, 2.6, y0 - 0.05), 0.05, 0.485, 0.07, 0.93, WINDOW)
        ps.patch(P.md, front(a, b, 1.5, 2.6, y0 - 0.05), 0.515, 0.95, 0.07, 0.93, WINDOW)
    ps.patch(P.lo_only, front(*door, 0.56, 2.62, y0), 0, 1, 0, 1, TRIM_GREY)
    ps.box(P.md, *door, y0 - 0.05, y0 + 0.01, 0.56, 2.62, WHITE, bottom=True)
    ps.patch(P.md, front(*door, 0.56, 2.62, y0 - 0.05), 0.07, 0.93, 0.02, 0.96, TRIM_GREY)
    ps.patch(P.hi, front(*door, 0.56, 2.62, y0 - 0.054), 0.25, 0.75, 0.55, 0.85, WINDOW)
    ps.box(P.hi, 2.0, 2.05, y0 - 0.11, y0 - 0.05, 1.5, 1.62, BLACK, bottom=True)
    ps.box(P.hi, 1.55, 1.8, y0 - 0.14, y0 + 0.01, 2.75, 2.87, BLACK, bottom=True)                                    # lamp over the door
    ps.box(P.lo_only, 1.1, 2.25, -1.5, y0 + 0.01, 0, 0.38, GALV)
    for ya, yb, z in ((-1.19, y0 + 0.01, 0.38), (-1.5, -1.19, 0.19)):
        ps.box(P.md, 1.1, 2.25, ya, yb, 0, z, GALV)
    for x in (1.08, 2.27):                                                                                           # handrails
        ps.tube(P.hi, [(-1.46, 0), (-1.46, 1.05), (-0.95, 1.30), (-0.95, 0.0)], 0.04, BLACK, x=x)
    ps.face(P.hi, [(-6.104, 0.65, 1.4), (-6.104, -0.05, 1.4), (-6.104, -0.05, 2.2), (-6.104, 0.65, 2.2)], BLACK, (-1, 0, 0))
    skip = [(a - 0.12, b + 0.12) for a, b in (door, *windows)]
    n = 30
    for k in range(n):                                                                                               # ribs of the siding
        x = x0 + (k + 0.5) * (x1 - x0) / n
        for tag, step in ((P.hi, 1), (P.md_only, 3)):
            if k % step:
                continue
            for y, s, holes in ((y0, -1, skip), (y1, 1, [])):
                if any(a < x < b for a, b in holes):
                    continue
                if tag is P.hi:
                    ring = lambda z: [(x - 0.10, y, z), (x - 0.06, y + s * 0.018, z), (x + 0.06, y + s * 0.018, z), (x + 0.10, y, z)]
                    ps.solid(tag, [ring(0.52), ring(3.18)], lambda _, i: None if i == 3 else WALL_DK if i != 1 else WALL, (False, False))
                else:
                    ps.patch(tag, (front if s < 0 else back)(x - 0.05, x + 0.05, 0.52, 3.18, y), 0, 1, 0, 1, WALL_DK)
    for k in range(6):
        y = y0 + (k + 0.5) * (y1 - y0) / 6
        ring = lambda z: [(x1, y - 0.10, z), (x1 + 0.018, y - 0.06, z), (x1 + 0.018, y + 0.06, z), (x1, y + 0.10, z)]
        ps.solid(P.hi, [ring(0.52), ring(3.18)], lambda _, i: None if i == 3 else WALL_DK if i != 1 else WALL, (False, False))


def jersey_barrier(P):
    """White road barrier 3.0 x 0.6 x 0.8 m: safety-shape section, lifting slots at the foot, joint loops at the ends."""
    prof = [(-0.30, 0), (0.30, 0), (0.30, 0.08), (0.14, 0.31), (0.09, 0.80), (-0.09, 0.80), (-0.14, 0.31), (-0.30, 0.08)]
    fine = prof[:4] + [(0.095, 0.77), (0.07, 0.80), (-0.07, 0.80), (-0.095, 0.77)] + prof[6:]
    side = lambda pr: (lambda k, i: None if i == 0 else WHITE)
    for B, pr, L in ((P.lo_only, prof, 1.5), (P.md_only, prof, 1.47), (P.hi, fine, 1.47)):
        ps.solid(B, [[(x, y, z) for y, z in pr] for x in (-L, L)], side(pr), (True, True))
    for x in (-0.8, 0.8):
        for q in (front(x - 0.2, x + 0.2, 0, 0.075, -0.30), back(x - 0.2, x + 0.2, 0, 0.075, 0.30)):
            ps.patch(P.md, q, 0, 1, 0, 1, BLACK_DK)
    for s in (-1, 1):
        ps.box(P.md, *sorted((s * 1.46, s * 1.5)), -0.045, 0.045, 0.16, 0.66, TRIM_GREY, bottom=True)                 # joint key
        ps.cyl(P.hi, s * 0.8, 0, [(0.035, 0.799), (0.035, 0.803)], BLACK_DK, 8)                                      # lifting sockets
        for z in (0.28, 0.54):
            ps.box(P.hi, *sorted((s * 1.462, s * 1.499)), -0.075, 0.075, z, z + 0.025, BLACK, bottom=True)


def portable_toilet(P):
    """Portable toilet 1.15 x 1.15 x 2.3 m: blue panels, corner posts, door with vents and latch, white cap, vent pipe at the back."""
    h = 0.53
    ps.box(P.lo, -0.575, 0.575, -0.575, 0.575, 0, 0.12, BLACK)
    ps.box(P.lo, -h, h, -h, h, 0.12, 2.02, TOILET)
    dome = lambda a, z: [(-a, -a, z), (a, -a, z), (a, a, z), (-a, a, z)]
    ps.solid(P.lo, [dome(0.575, 2.0), dome(0.575, 2.08), dome(0.36, 2.22)], TOILET_ROOF, (True, True))
    ps.cyl(P.md, 0.40, 0.40, [(0.05, 2.05), (0.05, 2.30)], TOILET_DK, 6)
    ps.cyl(P.lo_only, 0.40, 0.40, [(0.05, 2.05), (0.05, 2.30)], TOILET_DK, 3)
    ps.patch(P.lo_only, front(-0.36, 0.36, 0.2, 1.93, -h), 0, 1, 0, 1, TOILET_DK)
    ps.box(P.md, -0.40, 0.40, -h - 0.025, -h + 0.01, 0.16, 1.96, TOILET_DK, bottom=True)                             # frame, then the door leaf
    ps.box(P.md, -0.355, 0.355, -h - 0.04, -h, 0.20, 1.92, TOILET, bottom=True)
    q = front(-0.355, 0.355, 0.20, 1.92, -h - 0.04)
    for k in range(4):
        ps.patch(P.hi, q, 0.2, 0.8, 0.86 + 0.028 * k, 0.873 + 0.028 * k, BLACK_DK)
    for u in (0.12, 0.54):                                                                                           # sunk panels of the leaf
        for v in (0.06, 0.60):
            ps.patch(P.hi, q, u, u + 0.34, v, v + (0.40 if v < 0.5 else 0.22), TOILET_DK)
    ps.box(P.hi, 0.24, 0.32, -h - 0.075, -h - 0.04, 1.06, 1.22, BLACK, bottom=True)
    ps.patch(P.hi, front(0.24, 0.32, 1.06, 1.22, -h - 0.075), 0.2, 0.8, 0.6, 0.85, ("white", (0.25, 0.62, 0.30)))    # "free" indicator
    for z in (0.45, 1.05, 1.65):
        ps.box(P.hi, -0.406, -0.35, -h - 0.055, -h, z, z + 0.12, BLACK, bottom=True)                                  # hinges
    for sx in (-1, 1):
        for sy in (-1, 1):
            ps.box(P.md, *sorted((sx * 0.555, sx * 0.47)), *sorted((sy * 0.555, sy * 0.47)), 0.12, 2.005, TOILET_DK)
    for s in (-1, 1):                                                                                                # ribs of the other three sides
        for k in range(4):
            c = -0.33 + 0.22 * k
            ps.box(P.hi, *sorted((s * h, s * (h + 0.02))), c - 0.04, c + 0.04, 0.2, 1.7, TOILET_DK, bottom=True)
            ps.patch(P.hi, [(s * h, -s * (c - 0.05), 1.78), (s * h, -s * (c - 0.05) + s * 0.10, 1.78), (s * h, -s * (c - 0.05) + s * 0.10, 1.88), (s * h, -s * (c - 0.05), 1.88)],
                     0, 1, 0, 1, BLACK_DK)
    for k in range(4):
        c = -0.33 + 0.22 * k
        ps.box(P.hi, c - 0.04, c + 0.04, h, h + 0.02, 0.2, 1.85, TOILET_DK, bottom=True)


def lumber_stack(P):
    """Two strapped packs of sawn timber, 4.9 x 1.2 x 1.0 m, on bearers with spacers between them."""
    L, W = 2.45, 0.6
    packs = ((0.10, 0.50), (0.58, 0.98))
    for z in (0, 0.50):
        for x in (-1.8, 0, 1.8):
            ps.box(P.lo, x - 0.05, x + 0.05, -W + 0.005, W - 0.005, z, z + (0.10 if not z else 0.08), BEARER)
    for p, (z0, z1) in enumerate(packs):
        ps.box(P.lo_only, -L, L, -W, W, z0, z1, lambda k, i: LUMBER[(p + i) % 2], bottom=True)
        for B, rows, cols in ((P.md_only, 2, 4), (P.hi, 4, 8)):
            dz, w = (z1 - z0) / rows, 2 * W / cols
            for r in range(rows):
                za, zb = z0 + r * dz, z0 + (r + 1) * dz
                j = 0.012 * ((r * 7 + p * 3) % 4)                                                                    # courses not quite flush
                e = [L - j, L - 0.036 + j]
                g = 0.006 if B is P.hi else 0.01
                ps.box(B, -e[1], e[0], -W + g * (r % 2), W - g * (r % 2), za + (g if r else 0), zb, LUMBER[(r + p) % 3], bottom=not r)
                for s, x in ((-1, -e[1]), (1, e[0])):
                    q = [(x, -s * W, za), (x, s * W, za), (x, s * W, zb), (x, -s * W, zb)]
                    for c in range(cols):
                        ps.patch(B, q, (c + 0.05) / cols, (c + 0.95) / cols, 0.08, 0.95, LUMBER[(c * 5 + r * 3 + p) % 4], 0.005)
            if B is P.hi:
                for c in range(1, cols):                                                                             # board joints on top
                    ps.patch(B, [(-L + 0.05, -W, z1), (L - 0.05, -W, z1), (L - 0.05, W, z1), (-L + 0.05, W, z1)], 0, 1, c / cols - 0.004, c / cols + 0.004, BEARER)
        for x in (-1.25, 1.25):                                                                                      # steel straps
            t = 0.02 if p else 0.0
            ps.box(P.md, x - 0.025, x + 0.025, -W - 0.008, W + 0.008, z0 - 0.008, z1 + 0.012 + t * 0.4, BLACK, bottom=True)


def pipe_stack(P):
    """Eighteen steel tubes 6.0 m long, 0.22 m across, in four rows on two timbers with stakes; 1.5 x 0.9 m."""
    r, L, z0 = 0.11, 3.0, 0.10
    at = [((c - (5 - row) / 2) * 2 * r, z0 - 0.004 + r + row * r * math.sqrt(3), row, c) for row in range(4) for c in range(6 - row)]
    for x in (-1.9, 1.9):
        ps.box(P.lo, x - 0.06, x + 0.06, -0.75, 0.75, 0, z0, BEARER, bottom=False)
        for s in (-1, 1):
            ps.box(P.md, x - 0.05, x + 0.05, *sorted((s * 0.665, s * 0.735)), z0 - 0.01, 0.46, BEARER)
    ring = lambda x, y, z, n, rr=r: ps.circle((x, y, z), rr * (1.08 if n == 8 else 1.12), n, "x", 0.5)              # flats touch the next tube
    for y, z, row, c in at:
        outer = row in (0, 3) or c in (0, 5 - row)
        for B, n in ((P.hi, 8), (P.md_only, 6)):
            j = 0.02 * ((row * 3 + c * 5) % 3) if B is P.hi else 0
            if outer:
                ps.solid(B, [ring(-L + j, y, z, n), ring(L - j, y, z, n)], PIPE if (row + c) % 2 else PIPE_DK, (False, False))
            for s in (-1, 1):
                x = s * (L - j)
                if B is P.hi:
                    ps.face(B, ring(x, y, z, n), PIPE, (s, 0, 0))
                ps.face(B, ring(x + (s * 0.003 if B is P.hi else 0), y, z, n, r * (0.86 if B is P.hi else 0.98)), BLACK_DK, (s, 0, 0))
    for row in range(4):                                                                                             # lo: a ridged slab per row
        ys = [p[0] for p in at if p[2] == row]
        z = z0 + r + row * r * math.sqrt(3)
        ps.solid(P.lo_only, [[(x, ys[0] - r, z), (x, ys[0] - r * 0.4, z - r), (x, ys[-1] + r * 0.4, z - r), (x, ys[-1] + r, z), (x, ys[-1] + r * 0.4, z + r), (x, ys[0] - r * 0.4, z + r)]
                             for x in (-L, L)], lambda k, i: BLACK_DK if i < 0 else PIPE if (i + row) % 2 else PIPE_DK, (True, True))


DIRT_SKIRT = 0.15     # the foot goes this far under z = 0, so that uneven ground shows no gap


def _heap(x, y, t):
    """Height of the soil heap at (x, y), t = 0 (middle) .. 1 (foot): two tipped cones run together, gullies down the sides."""
    cone = lambda cx, cy, h: max(0.0, h * (1 - math.hypot((x - cx) / 3.6, (y - cy) / 2.9)))
    h = (cone(-0.9, 0.15, 2.45) ** 5 + cone(1.5, -0.35, 1.95) ** 5) ** 0.2
    a = math.atan2(y, x)
    return h * min(1.0, 2.6 * (1 - t)) + 0.10 * t * (1 - t) * 4 * (math.sin(5 * a + 1) + 0.7 * math.sin(9 * a + 4 * t))


def dirt_mound(P):
    """Irregular heap of soil 8.0 x 6.0 x 2.2 m, two crests, a skirt under the ground, clods on the lower slope."""
    foot = lambda a: 1 + 0.05 * math.sin(2 * a + 0.6) + 0.04 * math.sin(5 * a + 2) + 0.025 * math.sin(9 * a)
    for B, n, ts in ((P.lo_only, 12, (0.3, 0.65, 1)), (P.md_only, 16, (0.2, 0.42, 0.65, 0.85, 1)), (P.hi, 28, (0.12, 0.25, 0.38, 0.51, 0.64, 0.77, 0.89, 1))):
        rings = [[(3.9 * t * foot(a) * math.cos(a), 2.9 * t * foot(a) * math.sin(a), t) for a in (2 * math.pi * (i + 0.5 * (k % 2)) / n for i in range(n))]
                 for k, t in enumerate(ts)]
        ext = [(min(p[k] for p in rings[-1]), max(p[k] for p in rings[-1])) for k in (0, 1)]
        flat = lambda p: [(c - sum(e) / 2) * full / (e[1] - e[0]) for c, e, full in zip(p, ext, (7.92, 5.94))]
        rings = [[(*flat(p), p[2]) for p in ring] for ring in rings]
        loops = [[(x, y, max(0.02, _heap(x, y, t))) for x, y, t in ring] for ring in rings]
        mid = (0, 0, _heap(0, 0, 0))
        k = 2.2 / max(p[2] for ring in loops + [[mid]] for p in ring)
        loops, mid = [[(x, y, z * k if z > 0.02 else z) for x, y, z in ring] for ring in loops], (0, 0, mid[2] * k)
        with smooth(B, angle=75):
            faces = []
            for i in range(n):
                j = (i + 1) % n
                faces.append(ps.face(B, [mid, loops[0][i], loops[0][j]], SOIL, (0, 0, 1)))
                for m, (u, v) in enumerate(zip(loops, loops[1:])):                                                   # rings are staggered by half a step
                    tris = ((u[i], v[i], v[j]), (u[i], v[j], u[j])) if m % 2 else ((u[i], v[i], u[j]), (u[j], v[i], v[j]))
                    faces += [ps.face(B, q, SOIL, (0, 0, 1)) for q in tris]
                (ax, ay, _), (bx, by, _) = loops[-1][i], loops[-1][j]
                faces.append(ps.face(B, [loops[-1][i], (ax * 1.01, ay * 1.01, -DIRT_SKIRT), (bx * 1.01, by * 1.01, -DIRT_SKIRT), loops[-1][j]], SOIL, (ax, ay, 0.5)))
            for f in faces:                                                                                          # damp and dry patches, blended from corner to corner
                for lp in f.loops:
                    x, y, z = lp.vert.co
                    g = 0.88 + 0.12 * math.sin(2.1 * x + 1.3 * math.sin(1.7 * y)) * math.sin(1.9 * y + 0.8 * x + z)
                    lp[B.col] = [c * g for c in lp[B.col][:3]] + [1.0]
    for k in range(12):
        a, s = 2.4 * k, 0.10 + 0.05 * (k * 7 % 4) / 3
        t = 0.78 + 0.04 * (k % 4)
        x, y = 3.9 * t * math.cos(a), 2.9 * t * math.sin(a)
        z = max(0.02, _heap(x, y, t) * 0.95)
        ps.solid(P.hi, [ps.circle((x, y, max(0, z - 0.15)), s * 1.3, 5, phase=k * 0.3), ps.circle((x + 0.02, y, z + 0.45 * s), s * 1.1, 5, phase=k * 0.3 + 0.2),
                        ps.circle((x, y + 0.02, z + 0.9 * s), s * 0.5, 5, phase=k * 0.3)], (SOIL[0], (0.74, 0.68, 0.57)))


def frame_bay(P):
    """One bay of a concrete frame, 7.5 x 7.5 x 4.0 m, made to be tiled and stacked: a 0.3 m slab with its top at z = 4.0 and a QUARTER
    of the 0.5 m column at each corner, so four bays meeting there complete one column and no face is drawn twice. Every face on the
    planes x, y = +-3.75 meets its neighbour's back to back (culled, inside the concrete); columns have no top or bottom face."""
    a, c, zs = 3.75, 0.25, 3.7
    ps.box(P.lo, -a, a, -a, a, zs, 4.0, lambda k, i: CONCRETE if k == 1 or k == -1 else SLAB_EDGE, bottom=True)
    for sx in (-1, 1):
        for sy in (-1, 1):
            xs, ys = sorted((sx * a, sx * (a - c))), sorted((sy * a, sy * (a - c)))
            sq = lambda z: [(xs[0], ys[0], z), (xs[1], ys[0], z), (xs[1], ys[1], z), (xs[0], ys[1], z)]
            ps.solid(P.lo, [sq(0), sq(zs)], COLUMN, (False, False))
