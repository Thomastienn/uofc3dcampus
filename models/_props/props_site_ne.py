"""Site objects of the north-east campus (Street View and the City's Sep 2026 aerial): dumpster, rolloff, util_cabinet, sign_accessible,
sign_crosswalk, manhole, catch_basin, bench_slab, bench_platform, picnic_grey, rock_upright.
Sizes and looks: refpack/REFS.md, "Site objects, north-east". Frame as propkit (front -Y)."""

import math

import propshapes as ps
from propparts import BLACK, BLACK_DK, CONCRETE, GALV, WHITE, YELLOW, both, front, slats

IRON = ("grey_dark", (0.80, 0.76, 0.72))       # cast iron lids
IRON_DK = ("grey_dark", (0.45, 0.43, 0.42))
BIN_YELLOW = ("white", (0.90, 0.74, 0.16))
BOX_GREY = ("white", (0.74, 0.76, 0.75))
BOX_DK = ("white", (0.50, 0.53, 0.52))
PRECAST = ("white", (0.86, 0.86, 0.84))
OLD_WOOD = ("white", (0.62, 0.59, 0.53))       # weathered boards
OLD_WOOD_DK = ("white", (0.55, 0.52, 0.47))
SLATE = ("white", (0.36, 0.36, 0.36))
SLATE_LT = ("white", (0.46, 0.45, 0.43))
SIGN_BLUE = ("white", (0.06, 0.28, 0.62))
SIGN_BACK = ("metal_light", (0.80, 0.81, 0.82))


def _disc(B, cx, cz, r0, r1, y, look, n=16, a0=0.0, a1=360.0):
    """Flat ring sector in the plane y facing -Y; r0 = 0 gives a full disc."""
    if not r0:
        ps.face(B, [(cx + r1 * math.cos(2 * math.pi * k / n), y, cz + r1 * math.sin(2 * math.pi * k / n)) for k in range(n)], look, (0, -1, 0))
        return
    for k in range(n):
        s, t = (math.radians(a0 + (a1 - a0) * j / n) for j in (k, k + 1))
        ps.face(B, [(cx + r * math.cos(a), y, cz + r * math.sin(a)) for r, a in ((r0, s), (r1, s), (r1, t), (r0, t))], look, (0, -1, 0))


def _bar(B, a, b, w, y, look):
    """Flat stroke of width w from a to b ((x, z) points) in the plane y facing -Y."""
    dx, dz = b[0] - a[0], b[1] - a[1]
    k = w / 2 / math.hypot(dx, dz)
    ps.face(B, [(a[0] - dz * k, y, a[1] + dx * k), (b[0] - dz * k, y, b[1] + dx * k), (b[0] + dz * k, y, b[1] - dx * k), (a[0] + dz * k, y, a[1] - dx * k)],
            look, (0, -1, 0))


def _plate(P, w, z0, z1, look, top):
    """Sign plate w wide from z0 to z1 on a square galvanized post `top` tall, aluminium back; returns the y of its face art."""
    ps.box(P.lo_only, -0.03, 0.03, -0.03, 0.03, 0, top, GALV)
    ps.box(P.md, -0.025, 0.025, -0.025, 0.025, 0, top, GALV)
    q = lambda y: [(-w / 2, y, z0), (w / 2, y, z0), (w / 2, y, z1), (-w / 2, y, z1)]
    ps.solid(P.lo, [q(-0.032), q(-0.044)], lambda k, i: SIGN_BACK if k == -1 else look, caps=(True, True))
    return -0.048


def dumpster(P):
    """Front-load waste bin 1.9 x 1.3 m, 1.35 m high at the back and 1.1 m at the front: yellow steel, two black lids sloping to the
    front, fork pockets on the sides, ribs, two runners."""
    side = lambda x: [(x, -0.65, 0.12), (x, 0.65, 0.12), (x, 0.65, 1.32), (x, -0.65, 1.07)]
    ps.solid(P.lo, [side(-0.95), side(0.95)], lambda k, i: None if i == 2 else BIN_YELLOW, caps=(True, True))
    lid = lambda x0, x1, B: ps.solid(B, [[(x, -0.71, 1.06), (x, 0.66, 1.32), (x, 0.66, 1.37), (x, -0.71, 1.11)] for x in (x0, x1)], BLACK, caps=(True, True))
    lid(-0.97, 0.97, P.lo_only)
    lid(-0.97, -0.01, P.md)
    lid(0.01, 0.97, P.md)
    for s in (-1, 1):
        ps.box(P.md, *sorted((s * 0.945, s * 1.05)), -0.45, 0.45, 0.62, 0.80, BIN_YELLOW, bottom=True)              # fork pocket
        ps.patch(P.hi, front(*sorted((s * 0.945, s * 1.05)), 0.62, 0.80, -0.45), 0.2, 0.8, 0.15, 0.85, BLACK_DK)     # its open mouth
        ps.box(P.lo, s * 0.78 - 0.05, s * 0.78 + 0.05, -0.6, 0.6, 0, 0.125, BLACK_DK)                               # runner
        ps.box(P.hi, s * 0.5 - 0.03, s * 0.5 + 0.03, -0.69, -0.64, 0.12, 1.04, BIN_YELLOW, bottom=True)              # front rib
    ps.box(P.md, -0.95, 0.95, -0.68, -0.64, 0.12, 0.22, BIN_YELLOW, bottom=True)                                    # sill
    ps.patch(P.hi, front(-0.95, 0.95, 0.12, 1.07, -0.65), 0.38, 0.62, 0.52, 0.76, WHITE)                            # blank label
    ps.xcyl(P.hi, 0.68, 1.33, 0.02, -0.95, 0.95, BLACK_DK, n=6, caps=(True, True))                                 # hinge rod


def bench_slab(P):
    """Backless bench 2.1 x 0.5 m, 0.46 m high: five weathered grey boards with a dark gap on two white precast end blocks."""
    for s in (-1, 1):
        ps.box(P.lo, *sorted((s * 0.98, s * 0.86)), -0.22, 0.22, 0, 0.40, PRECAST)
    ps.box(P.lo_only, -1.05, 1.05, -0.25, 0.25, 0.40, 0.46, OLD_WOOD, bottom=True)
    slats(P.md_only, -1.05, 1.05, -0.25, 0.25, 0.40, 0.46, 3, 0.02, (OLD_WOOD, OLD_WOOD_DK, OLD_WOOD))
    slats(P.hi, -1.05, 1.05, -0.25, 0.25, 0.40, 0.46, 5, 0.012, (OLD_WOOD, OLD_WOOD_DK))
    ps.box(P.hi, -0.86, 0.86, -0.04, 0.04, 0.34, 0.399, BLACK, bottom=True)                                         # steel bearer


def rock_upright(P):
    """Upright dark stone slab 0.75 m wide, 0.3 m thick, 1.25 m tall, set on edge in a planting bed: split faces, broken top."""
    ring = lambda k, z, lean: [(x * k + lean, y * k, z + dz * (z > 1)) for x, y, dz in
                               ((-0.37, -0.10, -0.12), (-0.12, -0.16, 0.02), (0.22, -0.14, 0.08), (0.38, -0.03, -0.05), (0.30, 0.13, -0.02), (-0.05, 0.15, 0.10), (-0.33, 0.09, -0.06))]
    look = lambda k, i: SLATE if k == 9 or (i + k) % 3 else SLATE_LT
    ps.solid(P.lo_only, [ring(1.0, 0, 0), ring(0.8, 1.15, 0.03)], look)
    ps.solid(P.md, [ring(1.0, 0, 0), ring(1.04, 0.35, 0.015), ring(0.93, 0.8, -0.01), ring(0.78, 1.15, 0.03)], look)


def rolloff(P):
    """Open roll-off container 5.6 x 2.3 x 1.4 m, yellow steel: side ribs, top rail, dark inside, tail door, four rollers. Long side along X."""
    L, W, H, z0 = 2.8, 1.15, 1.4, 0.16
    ps.box(P.lo_only, -L, L, -W, W, 0, H, BIN_YELLOW)
    ps.patch(P.lo_only, [(-L, -W, H), (L, -W, H), (L, W, H), (-L, W, H)], 0.03, 0.97, 0.06, 0.94, BLACK_DK)
    for y0, y1 in ((-W, -W + 0.06), (W - 0.06, W)):
        ps.box(P.md, -L, L, y0, y1, z0, H, BIN_YELLOW, bottom=True)
    for x0, x1 in ((-L, -L + 0.06), (L - 0.06, L)):
        ps.box(P.md, x0, x1, -W + 0.06, W - 0.06, z0, H - 0.003, BIN_YELLOW, bottom=True)
    ps.box(P.md, -L + 0.06, L - 0.06, -W + 0.06, W - 0.06, z0 + 0.01, z0 + 0.06, BLACK_DK)                           # floor
    for s in (-1, 1):
        ps.box(P.md, -L - 0.02, L + 0.02, *sorted((s * (W - 0.01), s * (W + 0.07))), H - 0.1, H + 0.01, BIN_YELLOW, bottom=True)     # top rail
        for k in range(9):
            x = -L + 0.35 + k * (2 * L - 0.7) / 8
            ps.box(P.hi, x - 0.04, x + 0.04, *sorted((s * (W - 0.01), s * (W + 0.055))), z0, H - 0.1, BIN_YELLOW)           # rib
        ps.box(P.md, -L + 0.2, L - 0.1, s * 0.5 - 0.07, s * 0.5 + 0.07, 0.05, z0 + 0.005, BLACK, bottom=True)              # skid
        for x in (-L + 0.4, L - 0.4):
            ps.xcyl(P.hi, s * 0.85, 0.1, 0.1, x - 0.1, x + 0.1, BLACK_DK, n=8, caps=(True, True))
    ps.box(P.lo, -0.2, 0.2, -0.45, 0.45, 0, 0.05, BLACK_DK)                                                         # ground contact
    for z in (0.45, 0.8, 1.1):
        ps.box(P.hi, L - 0.01, L + 0.05, -W + 0.1, W - 0.1, z - 0.04, z + 0.04, BIN_YELLOW, bottom=True)                    # door ribs


def util_cabinet(P):
    """Pad-mounted electrical cabinet 1.4 x 1.1 x 1.3 m on a concrete pad: light grey steel, overhanging lid, two doors with a dark seam,
    handle, a yellow warning label and louvres on the sides."""
    ps.box(P.lo, -0.85, 0.85, -0.7, 0.7, 0, 0.12, CONCRETE)
    ps.box(P.lo, -0.7, 0.7, -0.55, 0.55, 0.12, 1.36, BOX_GREY)
    ps.box(P.md, -0.74, 0.74, -0.59, 0.59, 1.35, 1.42, BOX_GREY, bottom=True)
    q = front(-0.7, 0.7, 0.12, 1.36, -0.55)
    ps.patch(P.md, q, 0.495, 0.505, 0.03, 0.97, BOX_DK)
    ps.patch(P.md, q, 0.15, 0.3, 0.62, 0.78, YELLOW)
    ps.box(P.hi, 0.03, 0.07, -0.6, -0.545, 0.68, 0.86, BLACK, bottom=True)
    ps.patch(P.hi, front(-0.49, -0.28, 0.889, 1.087, -0.555), 0.15, 0.85, 0.15, 0.55, BLACK_DK)
    for v in (0.12, 0.17, 0.22, 0.27):
        ps.patch(P.hi, q, 0.1, 0.42, v, v + 0.018, BOX_DK)
        ps.patch(P.hi, q, 0.58, 0.9, v, v + 0.018, BOX_DK)


def sign_accessible(P):
    """Accessible parking sign (RB-71A look): 0.3 x 0.45 m white plate, top 2.1 m, green ring P over a blue square with the white wheelchair figure."""
    y = _plate(P, 0.3, 1.65, 2.1, WHITE, 2.12)
    ps.face(P.md, front(-0.11, 0.11, 1.68, 1.90, y), SIGN_BLUE, (0, -1, 0))
    yy = y - 0.004
    _disc(P.hi, 0.005, 1.765, 0.042, 0.058, yy, WHITE, 12, 150, 400)                                                   # wheel
    _disc(P.hi, -0.012, 1.873, 0, 0.014, yy, WHITE, 8)                                                                # head
    for a, b in (((-0.010, 1.853), (-0.002, 1.79)), ((-0.006, 1.80), (0.045, 1.80)), ((0.045, 1.804), (0.068, 1.735)), ((-0.007, 1.828), (0.036, 1.828))):
        _bar(P.hi, a, b, 0.014, yy, WHITE)
    _disc(P.hi, 0, 2.0, 0.058, 0.072, y, ("white", (0.10, 0.50, 0.25)), 16)
    ps.face(P.md_only, front(-0.05, 0.05, 1.94, 2.06, y), ("white", (0.10, 0.50, 0.25)), (0, -1, 0))
    _bar(P.hi, (-0.02, 1.96), (-0.02, 2.04), 0.015, y, BLACK)                                                          # P: stem and bowl
    _disc(P.hi, -0.008, 2.018, 0.012, 0.024, y, BLACK, 6, -90, 90)


def bench_platform(P):
    """Lawn seat 3.3 x 1.5 m, 0.45 m high: weathered boards running the short way over a precast base set back all round."""
    ps.box(P.lo, -1.5, 1.5, -0.62, 0.62, 0, 0.33, PRECAST)
    ps.box(P.lo_only, -1.65, 1.65, -0.75, 0.75, 0.33, 0.45, OLD_WOOD, bottom=True)
    ps.box(P.md, -1.62, 1.62, -0.72, 0.72, 0.33, 0.40, OLD_WOOD_DK, bottom=True)
    for B, n in ((P.md_only, 8), (P.hi, 26)):
        w = 3.3 / n
        for k in range(n):
            ps.box(B, -1.65 + k * w, -1.65 + (k + 1) * w - 0.018, -0.75, 0.75, 0.395, 0.45, OLD_WOOD if k % 2 else OLD_WOOD_DK, bottom=True)


def picnic_grey(P):
    """Grey picnic table: 1.9 x 0.8 m board top at 0.75 m, a separate backless bench each side, slab legs."""
    ps.box(P.lo_only, -0.95, 0.95, -0.4, 0.4, 0.69, 0.75, OLD_WOOD, bottom=True)
    slats(P.md, -0.95, 0.95, -0.4, 0.4, 0.69, 0.75, 4, 0.015, (OLD_WOOD, OLD_WOOD_DK))
    for s in (-1, 1):
        ps.box(P.lo, *sorted((s * 0.72, s * 0.64)), -0.3, 0.3, 0, 0.688, BOX_DK)
        ps.box(P.lo, -0.95, 0.95, *sorted((s * 0.62, s * 0.92)), 0.39, 0.45, OLD_WOOD, bottom=True)
        for x in (-0.68, 0.68):
            ps.box(P.md, x - 0.04, x + 0.04, *sorted((s * 0.66, s * 0.88)), 0, 0.389, BOX_DK)


def sign_crosswalk(P):
    """Pedestrian crosswalk sign (RA-4 look): 0.6 x 0.75 m white plate, bottom 1.9 m, walking figure over crossing lines, both faces."""
    top, y = 2.68, -0.036
    ps.box(P.lo_only, -0.03, 0.03, -0.03, 0.03, 0, top, GALV)
    ps.box(P.md, -0.025, 0.025, -0.025, 0.025, 0, top, GALV)
    ps.box(P.lo, -0.3, 0.3, y, -y, 1.9, 2.65, WHITE, bottom=True)
    both(P.md, -0.3, 0.3, 1.9, 2.65, y, -y, [(0.06, 0.94, 0.04, 0.96, BLACK)])
    both(P.md, -0.27, 0.27, 1.93, 2.62, y - 0.004, -y + 0.004, [(0.03, 0.97, 0.025, 0.975, WHITE)])
    f = y - 0.012                                                                                                    # figure, clear of the plates
    for mirror in (1, -1):
        side = lambda pts: [(p[0] * mirror, p[1] * mirror, p[2]) for p in pts]
        strokes = (((0.0, 2.43), (-0.01, 2.25), 0.075), ((-0.01, 2.27), (-0.09, 2.07), 0.045), ((0.0, 2.27), (0.08, 2.17), 0.045), ((0.08, 2.18), (0.09, 2.07), 0.04),
                   ((0.02, 2.41), (0.1, 2.31), 0.03), ((-0.02, 2.41), (-0.1, 2.3), 0.03))
        for a, b, w in strokes:
            dx, dz = b[0] - a[0], b[1] - a[1]
            k = w / 2 / math.hypot(dx, dz)
            ps.face(P.hi, side([(a[0] - dz * k, f, a[1] + dx * k), (b[0] - dz * k, f, b[1] + dx * k), (b[0] + dz * k, f, b[1] - dx * k), (a[0] + dz * k, f, a[1] - dx * k)]),
                    BLACK, (0, -mirror, 0))
        ps.face(P.hi, side([(0.01 + 0.042 * math.cos(math.pi * k / 5), f, 2.49 + 0.042 * math.sin(math.pi * k / 5)) for k in range(10)]), BLACK, (0, -mirror, 0))
        ps.face(P.md_only, side(front(-0.05, 0.05, 2.07, 2.52, f)), BLACK, (0, -mirror, 0))
        for x in (-0.2, -0.08, 0.04, 0.16):
            ps.face(P.hi, side(front(x, x + 0.06, 1.97, 2.03, f)), BLACK, (0, -mirror, 0))


def manhole(P):
    """Cast-iron manhole cover 0.7 m across in a 0.85 m ring, 12 mm proud: raised square studs, a pick hole."""
    ps.cyl(P.lo_only, 0, 0, [(0.42, 0), (0.42, 0.01)], IRON, n=8)
    for B, n in ((P.md_only, 12), (P.hi, 24)):
        ps.cyl(B, 0, 0, [(0.425, 0), (0.42, 0.01)], IRON_DK, n=n)
        ps.face(B, ps.circle((0, 0, 0.014), 0.35, n), IRON, (0, 0, 1))
    for i in range(-3, 4):
        for j in range(-3, 4):
            if 0 < i * i + j * j < 11:
                x, y = i * 0.085, j * 0.085
                ps.face(P.hi, [(x - 0.022, y - 0.022, 0.018), (x + 0.022, y - 0.022, 0.018), (x + 0.022, y + 0.022, 0.018), (x - 0.022, y + 0.022, 0.018)], IRON_DK, (0, 0, 1))
    ps.face(P.hi, ps.circle((0, 0, 0.018), 0.025, 6), BLACK_DK, (0, 0, 1))


def catch_basin(P):
    """Storm drain grate 0.65 x 0.65 m, 12 mm proud: iron frame, eight dark slots."""
    ps.box(P.lo, -0.33, 0.33, -0.33, 0.33, 0, 0.01, IRON)
    for k in range(8):
        x = -0.24 + k * 0.068
        ps.face(P.hi, [(x - 0.018, -0.27, 0.014), (x + 0.018, -0.27, 0.014), (x + 0.018, 0.27, 0.014), (x - 0.018, 0.27, 0.014)], BLACK_DK, (0, 0, 1))
    ps.face(P.md_only, [(-0.27, -0.27, 0.014), (0.27, -0.27, 0.014), (0.27, 0.27, 0.014), (-0.27, 0.27, 0.014)], IRON_DK, (0, 0, 1))
