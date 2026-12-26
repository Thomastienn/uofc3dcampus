"""Construction site, the machines: boom_lift, excavator, tower_crane. Generic machines, no names or marks on them.
Sizes: refpack/REFS.md, "Construction site". Frame as propkit; length along X, the working end towards +X (boom_lift: basket at -X)."""

import math

import propshapes as ps
from propparts import BLACK, BLACK_DK, CONCRETE, YELLOW, _cross, _sub, _unit, ycyl

LIFT_RED = ("white", (0.80, 0.11, 0.08))
LIFT_RED_DK = ("white", (0.62, 0.08, 0.06))
LIFT_GREY = ("white", (0.66, 0.68, 0.69))
DIGGER = ("white", (0.96, 0.72, 0.13))
DIGGER_DK = ("white", (0.82, 0.60, 0.10))
TRACK = ("white", (0.20, 0.20, 0.20))
TRACK_FRAME = ("white", (0.31, 0.30, 0.28))
BUCKET = ("white", (0.36, 0.34, 0.32))
CAB_GLASS = ("white", (0.20, 0.27, 0.31))
ROD = ("metal_light", (0.86, 0.87, 0.89))
CRANE_DK = ("white", (0.82, 0.66, 0.13))
BALLAST = ("concrete", (0.86, 0.86, 0.86))


def _beam(B, a, b, t, look, n=4, caps=False):
    """Straight bar between two 3D points, n-sided; n = 4 is a square of side t."""
    d = _unit(_sub(b, a))
    u = _unit(_cross(d, (0, 1, 0) if abs(d[1]) < 0.9 else (1, 0, 0)))
    v = _cross(d, u)
    ring = lambda p: [tuple(pc + 0.707 * t * (math.cos(w) * uc + math.sin(w) * vc) for pc, uc, vc in zip(p, u, v))
                      for w in (2 * math.pi * (k + 0.5) / n for k in range(n))]
    ps.solid(B, [ring(a), ring(b)], look, (caps, caps))


def _strip(B, a, b, w, look, out, both=False):
    """Flat strap of width w from a to b facing `out`; both = a second one 4 mm behind it facing in (faces are culled from behind)."""
    s, o = _unit(_cross(_unit(_sub(b, a)), out)), _unit(out)
    for k in (1, -1) if both else (0,):
        ps.face(B, [tuple(pc + m * w / 2 * sc + 0.002 * k * oc for pc, sc, oc in zip(p, s, o)) for p, m in ((a, 1), (b, 1), (b, -1), (a, -1))],
                look, [(k or 1) * oc for oc in o])


def _plate(B, prof, y0, y1, look, cap=None):
    """A side view (x, z), counter-clockwise, may be concave, given thickness y0..y1. cap: another look for the two sides."""
    n = len(prof)
    for i in range(n):
        (ax, az), (bx, bz) = prof[i], prof[(i + 1) % n]
        ps.face(B, [(ax, y0, az), (bx, y0, bz), (bx, y1, bz), (ax, y1, az)], look, (bz - az, 0, ax - bx))
    for y, s in ((y0, -1), (y1, 1)):
        ps.face(B, [(x, y, z) for x, z in prof], cap or look, (0, s, 0))


def _boxed(path, w0, w1):
    """Side view of a box-section arm along a polyline of (x, z), w0 deep at the start and w1 at the end; counter-clockwise."""
    left, right, n = [], [], len(path)
    for i, (x, z) in enumerate(path):
        ds = [_unit((path[j + 1][0] - path[j][0], path[j + 1][1] - path[j][1])) for j in (i - 1, i) if 0 <= j < n - 1]
        nx, nz = _unit((-ds[0][1] - ds[-1][1], ds[0][0] + ds[-1][0]))
        h = (w0 + (w1 - w0) * i / (n - 1)) / 2 / (-nx * ds[0][1] + nz * ds[0][0])
        left.append((x + nx * h, z + nz * h))
        right.append((x - nx * h, z - nz * h))
    return right + left[::-1]


def _ram(P, a, b, y, r=0.06):
    """Hydraulic cylinder in the plane y from a to b ((x, z)): barrel to 60 %, then the bright rod."""
    m = [p + 0.6 * (q - p) for p, q in zip(a, b)]
    _beam(P.md, (a[0], y, a[1]), (m[0], y, m[1]), 2 * r, BLACK, 4, True)
    _beam(P.md, (m[0], y, m[1]), (b[0], y, b[1]), 1.1 * r, ROD, 4, True)


def boom_lift(P):
    """Articulated boom lift, stowed: 7.0 x 2.3 x 2.5 m. Four wheels, chassis, turntable with covers, two riser arms folded on it,
    main boom over them, short jib down to the basket at -X."""
    for x in (-0.55, 1.75):
        for s in (-1, 1):
            y0, y1 = s * 0.80, s * 1.15
            for B, n in ((P.md_only, 8), (P.hi, 16)):
                ycyl(B, x, 0.45, 0.45 / math.cos(math.pi / n), y0, y1, BLACK_DK, n, (True, True))
            ycyl(P.md, x, 0.45, 0.25, s * 1.10, s * 1.154, LIFT_GREY, 8)
            ycyl(P.hi, x, 0.45, 0.10, s * 1.12, s * 1.165, BLACK, 6)
        ps.box(P.md, x - 0.1, x + 0.1, -0.85, 0.85, 0.35, 0.55, BLACK, bottom=True)
        ycyl(P.lo_only, x, 0.45, 0.45 / math.cos(math.pi / 8), -1.15, 1.15, BLACK_DK, 8, (True, True))               # a pair as one roller, its middle in the shade
    _plate(P.md, [(-1.0, 0.62), (-0.85, 0.40), (2.05, 0.40), (2.2, 0.62), (2.2, 0.82), (-1.0, 0.82)], -0.72, 0.72, LIFT_GREY)
    ps.box(P.lo_only, -0.97, 2.17, -0.72, 0.72, 0.45, 0.82, LIFT_GREY)
    _plate(P.lo_only, [(-0.45, 0.8), (3.5, 0.95), (3.4, 1.7), (-0.2, 1.62)], -1.08, 1.08, LIFT_RED)
    ps.cyl(P.md, 0.9, 0, [(0.5, 0.81), (0.5, 0.96)], BLACK, 10, (False, False))
    tail = [(-0.45, 0.95), (3.1, 0.95), (3.4, 1.15), (3.5, 1.65), (3.0, 1.75), (-0.2, 1.62)]
    for s in (-1, 1):                                                                                                # covers each side of the arms
        _plate(P.md, tail, *sorted((s * 0.36, s * 1.08)), LIFT_RED)
        q = [(0.1, -1.08, 1.05), (2.7, -1.08, 1.05), (2.7, -1.08, 1.6), (0.1, -1.08, 1.6)]
        q = q if s < 0 else [(x, 1.08, z) for x, _, z in (q[1], q[0], q[3], q[2])]
        ps.patch(P.md, q, 0.06, 0.40, 0.1, 0.9, BLACK_DK)
        ps.patch(P.md, q, 0.50, 0.92, 0.1, 0.9, LIFT_RED_DK)
        for k in range(5):
            ps.patch(P.hi, q, 0.08, 0.38, 0.17 + 0.14 * k, 0.24 + 0.14 * k, LIFT_GREY, 0.008)
        ps.patch(P.hi, q, 0.69, 0.73, 0.42, 0.58, BLACK, 0.008)
    ps.box(P.md, 2.75, 3.38, -0.36, 0.36, 0.98, 1.60, BLACK, bottom=True)                                            # counterweight between them
    ps.box(P.md, -0.3, 2.76, -0.36, 0.36, 0.95, 1.12, BLACK, bottom=True)
    _plate(P.md, _boxed([(-0.25, 1.38), (2.75, 1.52)], 0.26, 0.26), -0.15, 0.15, LIFT_RED_DK)                        # risers, one over the other
    _plate(P.md, _boxed([(-0.35, 1.72), (2.75, 1.90)], 0.24, 0.24), -0.13, 0.13, LIFT_RED)
    for x, z0, z1 in ((-0.28, 1.25, 1.84), (2.72, 1.42, 2.42)):                                                      # knuckles
        _plate(P.md, [(x - 0.16, z0), (x + 0.16, z0), (x + 0.16, z1), (x - 0.16, z1)], -0.19, 0.19, LIFT_GREY)
    boom = [(2.95, 2.33), (-1.75, 2.17)]
    _plate(P.md, _boxed(boom, 0.30, 0.30), -0.14, 0.14, LIFT_RED)
    _plate(P.lo_only, _boxed([boom[0], (-2.1, 2.16)], 0.30, 0.30), -0.14, 0.14, LIFT_RED)
    ps.box(P.lo_only, -0.4, 2.85, -0.13, 0.13, 1.6, 2.2, LIFT_RED_DK)
    _plate(P.md, _boxed([(-1.72, 2.17), (-2.0, 2.16)], 0.20, 0.20), -0.08, 0.08, LIFT_GREY)                          # telescoping section
    _plate(P.lo_only, _boxed([(-2.05, 2.30), (-2.56, 0.36)], 0.22, 0.22), -0.1, 0.1, LIFT_RED)
    _plate(P.md, _boxed([(-2.05, 2.30), (-2.42, 0.62)], 0.20, 0.17), -0.09, 0.09, LIFT_RED)                          # jib
    _ram(P, (0.2, 1.93), (-1.3, 2.05), 0.20, 0.05)
    _beam(P.hi, (-0.2, -0.17, 2.36), (2.6, -0.17, 2.45), 0.05, BLACK)                                                # hose along the boom
    x0, x1, y = -3.46, -2.62, 0.92                                                                                   # basket
    ps.box(P.lo, x0, x1, -y, y, 0.34, 0.42, LIFT_GREY, bottom=False)
    ps.face(P.md, [(x0, -y, 0.34), (x1, -y, 0.34), (x1, y, 0.34), (x0, y, 0.34)], LIFT_GREY, (0, 0, -1))
    ps.box(P.md, x1 - 0.028, x1 + 0.12, -0.2, 0.2, 0.36, 0.95, BLACK, bottom=True)
    corners = [(x0, -y), (x1, -y), (x1, y), (x0, y)]
    for k, (a, b) in enumerate(zip(corners, corners[1:] + corners[:1])):
        _beam(P.md, (*a, 0.42), (*a, 1.46), 0.055, LIFT_GREY)
        out = (b[1] - a[1], a[0] - b[0], 0)
        for z, B, t in ((1.46, P.md, 0.06), (0.95, P.md, 0.045), (0.68, P.hi, 0.04)):
            _beam(B, (*a, z), (*b, z), t, LIFT_GREY, caps=z > 1)
        _strip(P.lo_only, (*a, 1.42), (*b, 1.42), 0.12, LIFT_GREY, out, True)
        _strip(P.lo_only, (*a, 0.4), (*a, 1.4), 0.12, LIFT_GREY, out)
    for s in (-1, 1):
        _beam(P.hi, (x0, s * 0.3, 0.42), (x0, s * 0.3, 1.46), 0.045, LIFT_GREY)
    ps.box(P.md, x1 - 0.22, x1 - 0.02, -0.32, 0.32, 1.20, 1.438, BLACK, bottom=True)                                  # control box


def excavator(P):
    """Tracked excavator at rest, 9.5 x 3.0 x 3.2 m: arm folded low in front (+X), bucket on the ground, cab on its left (+Y)."""
    cx, half, h = -2.35, 1.95, 0.92
    def belt(n, tooth):                                                                                              # tread outline, n steps per end arc
        r, pts = h / 2, []
        for s, a0 in ((1, -90), (-1, 90)):
            pts += [(cx + s * (half - r) + r * math.cos(math.radians(a0 + 180 * k / n)), r + r * math.sin(math.radians(a0 + 180 * k / n))) for k in range(n + 1)]
        if not tooth:
            return pts
        out, m = [], 13                                                                                              # shoes along the straight runs
        for i, (a, b) in enumerate(zip(pts, pts[1:] + pts[:1])):
            out.append(a)
            if abs(a[1] - b[1]) < 1e-6 and abs(a[0] - b[0]) > 1:
                up = -1 if a[1] > r else 1
                for k in range(1, m):
                    out.append((a[0] + (b[0] - a[0]) * k / m, a[1] + (0.035 * up if k % 2 else 0)))
        return out
    for s in (-1, 1):
        ys = sorted((s * 0.90, s * 1.48))
        _plate(P.lo_only, belt(2, False), *ys, TRACK)
        _plate(P.md_only, belt(4, False), *ys, TRACK)
        _plate(P.hi, belt(8, True), *ys, TRACK)
        fr = [(cx - 1.45, 0.24), (cx + 1.45, 0.24), (cx + 1.6, 0.46), (cx + 1.45, 0.68), (cx - 1.45, 0.68), (cx - 1.6, 0.46)]
        _plate(P.md, fr, *sorted((s * 1.4, s * 1.488)), TRACK_FRAME)
        for x in (cx - 1.48, cx + 1.48):
            ycyl(P.hi, x, 0.46, 0.27, s * 1.40, s * 1.494, DIGGER_DK, 10)
        for k in range(5):
            ycyl(P.hi, cx - 1.0 + 0.5 * k, 0.27, 0.10, s * 1.40, s * 1.5, BLACK, 6)
    for B, zt in ((P.lo_only, 1.05), (P.md, 0.86)):
        ps.box(B, cx - 0.9, cx + 0.9, -0.92, 0.92, 0.42, zt, TRACK_FRAME)
    ps.cyl(P.md, cx, 0, [(0.62, 0.85), (0.62, 1.05)], BLACK, 10, (False, False))
    z = 1.04
    _plate(P.lo_only, [(-4.6, z), (-1.6, z), (-1.75, 1.95), (-4.75, 2.03)], -1.45, 1.45, DIGGER)
    ps.box(P.lo_only, -1.70, -0.85, -1.44, 0.45, z + 0.01, 1.4, DIGGER, bottom=True)
    _plate(P.md, [(-4.45, z), (-0.85, z), (-0.85, 1.35), (-1.5, 1.45), (-1.75, 1.95), (-4.55, 2.05), (-4.75, 1.85), (-4.75, 1.3)], -1.45, 0.40, DIGGER)
    _plate(P.md, [(-4.45, z), (-2.75, z), (-2.75, 1.98), (-4.55, 2.05), (-4.75, 1.85), (-4.75, 1.3)], 0.40, 1.45, DIGGER)
    ps.box(P.md, -2.76, -0.80, 0.41, 1.445, z + 0.01, 1.22, BLACK, bottom=True)                                              # floor under the cab
    cab = [(-2.70, 1.2), (-0.85, 1.2), (-0.80, 1.9), (-1.15, 3.12), (-2.55, 3.12), (-2.70, 2.9)]
    _plate(P.lo, cab, 0.45, 1.43, DIGGER, DIGGER)
    ps.box(P.md, -2.6, -1.1, 0.42, 1.46, 3.11, 3.2, DIGGER_DK, bottom=True)
    for y, s in ((0.45, -1), (1.43, 1)):
        o = y + s * 0.004
        ps.face(P.lo, [(-1.80, o, 1.95), (-0.90, o, 1.95), (-1.22, o, 3.02), (-1.80, o, 3.02)], CAB_GLASS, (0, s, 0))
        ps.face(P.md, [(-2.60, o, 1.95), (-1.88, o, 1.95), (-1.88, o, 3.02), (-2.50, o, 3.02)], CAB_GLASS, (0, s, 0))
        ps.face(P.hi, [(-1.80, o, 1.30), (-0.95, o, 1.30), (-0.90, o, 1.87), (-1.80, o, 1.87)], CAB_GLASS, (0, s, 0))
    ps.patch(P.lo, [(-0.80, 0.45, 1.9), (-0.80, 1.43, 1.9), (-1.15, 1.43, 3.12), (-1.15, 0.45, 3.12)], 0.08, 0.92, 0.04, 0.93, CAB_GLASS)
    ps.patch(P.md, [(-0.85, 0.45, 1.2), (-0.85, 1.43, 1.2), (-0.80, 1.43, 1.9), (-0.80, 0.45, 1.9)], 0.08, 0.92, 0.15, 0.92, CAB_GLASS)
    for y, s in ((-1.45, -1), (1.45, 1)):                                                                            # engine side grilles
        q = [(-4.45, y, 1.25), (-3.0, y, 1.25), (-3.0, y, 1.8), (-4.45, y, 1.8)]
        q = q if s < 0 else [q[1], q[0], q[3], q[2]]
        ps.patch(P.md, q, 0.05, 0.95, 0.05, 0.95, DIGGER_DK)
        for k in range(6):
            ps.patch(P.hi, q, 0.1, 0.9, 0.12 + 0.13 * k, 0.19 + 0.13 * k, BLACK_DK, 0.008)
    ps.box(P.hi, -4.755, -4.70, -0.9, 0.9, 1.4, 1.75, DIGGER_DK, bottom=True)
    ps.cyl(P.md, -3.7, -0.7, [(0.06, 1.98), (0.06, 2.45)], BLACK, 6)                                                 # exhaust
    for a, b in (((-4.4, -1.38, 2.0), (-4.4, -1.38, 2.35)), ((-4.4, -1.38, 2.35), (-2.0, -1.38, 2.3)), ((-2.0, -1.38, 2.3), (-2.0, -1.38, 1.95))):
        _beam(P.hi, a, b, 0.04, BLACK)
    knee, tip, wrist = (1.35, 2.72), (3.95, 2.25), (3.0, 0.80)
    arm = _boxed([(-1.35, 1.55), (0.2, 2.45), knee, (2.4, 2.68), tip], 0.42, 0.30)
    _plate(P.md, arm, -0.42, 0.02, DIGGER)
    _plate(P.lo_only, _boxed([(-1.35, 1.55), knee, tip], 0.5, 0.34), -0.42, 0.02, DIGGER)
    _plate(P.lo_only, _boxed([(4.52, 2.82), (3.0, 0.78)], 0.36, 0.3), -0.36, -0.04, DIGGER)
    _plate(P.md, [(4.62, 2.72), (4.42, 2.92), (3.75, 2.42), (2.86, 0.86), (3.12, 0.70), (4.12, 2.0)], -0.36, -0.04, DIGGER)
    for s in (-0.46, 0.06):
        _ram(P, (-0.9, 1.30), (0.75, 2.45), s, 0.07)
    _ram(P, (1.45, 3.02), (4.45, 2.80), -0.2, 0.07)
    _ram(P, (4.25, 2.35), (3.52, 0.90), -0.2, 0.055)
    scoop = [(2.35, 0.05), (2.75, 0.0), (3.25, 0.06), (3.62, 0.38), (3.58, 0.80), (3.2, 0.98), (2.78, 0.88)]
    _plate(P.md, scoop, -0.80, 0.40, BUCKET)
    _plate(P.lo_only, [scoop[k] for k in (0, 2, 4, 5, 6)], -0.80, 0.40, BUCKET)
    ps.patch(P.md, [(2.35, 0.40, 0.05), (2.35, -0.80, 0.05), (2.78, -0.80, 0.88), (2.78, 0.40, 0.88)], 0.05, 0.95, 0.08, 0.94, BLACK_DK)
    for k in range(5):                                                                                               # teeth
        y = -0.72 + 0.23 * k
        _plate(P.hi, [(2.14, 0.01), (2.42, 0.02), (2.42, 0.11)], y, y + 0.10, TRACK_FRAME)


def tower_crane(P):
    """Hammerhead tower crane, origin at the mast: lattice mast 2 x 2 m on a concrete base, jib 34 m up reaching 38 m to +X, counter-jib
    12 m to -X with ballast, tie bars over an apex, trolley, cable and hook. lo: diagonals are flat straps wide enough to be seen from 500 m."""
    J, Z = 38.0, 34.0
    ps.box(P.lo, -2.5, 2.5, -2.5, 2.5, 0, 1.0, CONCRETE)
    ps.box(P.md, -1.4, 1.4, -1.4, 1.4, 1.0, 1.25, BALLAST)
    top = 32.2
    for B, n, leg in ((P.lo_only, 6, 0.34), (P.md_only, 9, 0.20), (P.hi, 13, 0.18)):                                 # mast
        e, dz = 1 - leg / 2, (top - 1) / n
        cs = [(-e, -e), (e, -e), (e, e), (-e, e)]
        for k, a in enumerate(cs):
            b = cs[(k + 1) % 4]
            _beam(B, (*a, 1.0), (*a, top), leg, YELLOW)
            out = (b[1] - a[1], a[0] - b[0], 0)
            for i in range(n):
                z0, z1 = 1 + i * dz, 1 + (i + 1) * dz
                p, q = (a, b) if (i + k) % 2 else (b, a)
                if B is P.hi:
                    _beam(B, (*p, z0), (*q, z1), 0.08, YELLOW)
                    _beam(B, (*a, z1), (*b, z1), 0.10, YELLOW)
                else:
                    _strip(B, (*p, z0), (*q, z1), 0.30 if B is P.lo_only else 0.10, YELLOW, out, B is P.md_only)
                    if B is P.md_only:
                        _strip(B, (*a, z1), (*b, z1), 0.10, YELLOW, out, True)
    ps.cyl(P.md, 0, 0, [(1.15, top), (1.15, 32.7)], BLACK, 12, (True, True))                                         # slewing ring
    ps.box(P.lo, -0.93, 0.93, -0.93, 0.93, 32.1, Z + 0.1, CRANE_DK, bottom=True)
    cab = [(1.1, 31.9), (2.5, 31.9), (2.8, 32.5), (2.6, 33.7), (1.1, 33.7)]
    _plate(P.md, cab, -1.6, -0.3, ("white", (0.90, 0.90, 0.88)))                                                     # operator's cab
    ps.box(P.lo_only, 1.0, 2.7, -1.6, -0.3, 31.9, 33.7, ("white", (0.90, 0.90, 0.88)), bottom=True)
    ps.patch(P.md, [(2.8, -1.6, 32.5), (2.8, -0.3, 32.5), (2.6, -0.3, 33.7), (2.6, -1.6, 33.7)], 0.06, 0.94, 0.04, 0.92, CAB_GLASS)
    ps.patch(P.md, [(2.5, -1.6, 31.9), (2.5, -0.3, 31.9), (2.8, -0.3, 32.5), (2.8, -1.6, 32.5)], 0.06, 0.94, 0.1, 0.96, CAB_GLASS)
    ps.patch(P.md, [(1.1, -1.6, 32.5), (2.6, -1.6, 32.5), (2.6, -1.6, 33.6), (1.1, -1.6, 33.6)], 0.3, 0.97, 0, 1, CAB_GLASS)
    x0, w, hj = 0.8, 0.7, 1.45
    for B, n, t, d in ((P.lo_only, 7, 0.26, 0.26), (P.md_only, 12, 0.15, 0.09), (P.hi, 18, 0.14, 0.07)):             # jib, three chords
        dx = (J - x0) / n
        for y in (-w, w):
            _beam(B, (x0, y, Z), (J, y, Z), t, YELLOW, caps=B is P.hi)
            out = (0, math.copysign(hj, y), w)
            for i in range(n):
                a, m, b = (x0 + i * dx, y, Z), (x0 + (i + 0.5) * dx, 0, Z + hj), (x0 + (i + 1) * dx, y, Z)
                for p, q in ((a, m), (m, b)):
                    if B is P.hi:
                        _beam(B, p, q, d, YELLOW)
                    else:
                        _strip(B, p, q, d, YELLOW, out, B is P.md_only)
        _beam(B, (x0 + dx * 0.5, 0, Z + hj), (J - dx * 0.5, 0, Z + hj), t, YELLOW, caps=B is P.hi)
        for i in range(n + 1):
            x = x0 + i * dx if i < n else J - 0.06
            if B is P.hi:
                _beam(B, (x, -w, Z), (x, w, Z), 0.09, YELLOW)
            elif B is P.md_only:
                _strip(B, (x, -w, Z), (x, w, Z), 0.10, YELLOW, (0, 0, 1), True)
    for y in (-0.75, 0.75):                                                                                          # counter-jib
        _beam(P.md, (-0.8, y, Z), (-12.0, y, Z), 0.22, YELLOW, caps=True)
        _beam(P.hi, (-1.0, y, Z + 1.1), (-9.6, y, Z + 1.1), 0.05, YELLOW)
        for k in range(6):
            _beam(P.hi, (-1.0 - 1.72 * k, y, Z), (-1.0 - 1.72 * k, y, Z + 1.1), 0.05, YELLOW)
    ps.box(P.md, -11.9, -0.9, -0.66, 0.66, Z - 0.03, Z + 0.03, CRANE_DK, bottom=True)
    ps.box(P.lo_only, -12.0, -0.9, -0.85, 0.85, Z - 0.12, Z + 0.12, YELLOW, bottom=True)
    ps.box(P.md, -8.8, -7.0, -0.55, 0.55, Z + 0.02, Z + 1.0, BLACK)                                                  # hoist winch
    ps.box(P.lo_only, -11.8, -9.9, -0.6, 0.6, Z - 2.2, Z + 0.5, BALLAST, bottom=True)
    for k in range(4):                                                                                               # ballast blocks in a row
        x = -11.8 + 0.49 * k
        ps.box(P.md, x, x + 0.44, -0.6, 0.6, Z - 2.2, Z + 0.5, BALLAST, bottom=True)
    apex = (0, 0, 40.4)
    for sx in (-1, 1):
        for sy in (-1, 1):
            _beam(P.md, (sx * 0.85, sy * 0.85, Z), (sx * 0.1, sy * 0.1, apex[2]), 0.16, YELLOW)
    ps.box(P.md, -0.22, 0.22, -0.22, 0.22, 40.2, 40.5, CRANE_DK, bottom=True)
    for z in (36.0, 38.0):
        e = 0.85 - 0.75 * (z - Z) / 6.4
        for a, b in (((-e, -e), (e, -e)), ((e, -e), (e, e)), ((e, e), (-e, e)), ((-e, e), (-e, -e))):
            _beam(P.hi, (*a, z), (*b, z), 0.09, YELLOW)
    ps.solid(P.lo_only, [ps.circle((0, 0, Z), 1.1, 4), ps.circle((0, 0, 40.5), 0.2, 4)], YELLOW, (False, False))
    for x, z in ((13.0, Z + hj), (27.0, Z + hj)):                                                                    # tie bars
        _beam(P.md, apex, (x, 0, z), 0.09, BLACK, 3)
    for y in (-0.7, 0.7):
        _beam(P.md, (0, y / 7, apex[2]), (-10.4, y, Z + 0.1), 0.09, BLACK, 3)
    _beam(P.lo_only, apex, (27.0, 0, Z + hj), 0.16, BLACK, 3)
    _beam(P.lo_only, apex, (-10.4, 0, Z), 0.16, BLACK, 3)
    tx, hook = 24.0, 13.0                                                                                            # trolley and hook
    ps.box(P.md, tx - 0.8, tx + 0.8, -0.85, 0.85, Z - 0.40, Z - 0.05, BLACK, bottom=True)
    for s in (-1, 1):
        _beam(P.md, (tx + s * 0.25, 0, Z - 0.3), (tx + s * 0.12, 0, hook + 0.6), 0.05, BLACK, 3)
    ps.face(P.lo_only, [(tx - 0.9, -0.85, Z - 0.14), (tx + 0.9, -0.85, Z - 0.14), (tx + 0.9, 0.85, Z - 0.14), (tx - 0.9, 0.85, Z - 0.14)], BLACK, (0, 0, -1))
    _beam(P.lo_only, (tx, 0, Z - 0.13), (tx, 0, hook), 0.14, BLACK, 3)
    ps.box(P.md, tx - 0.3, tx + 0.3, -0.18, 0.18, hook, hook + 0.8, CRANE_DK, bottom=True)
    ps.tube(P.hi, [(0, hook + 0.05), (0, hook - 0.25), (0.16, hook - 0.42), (0.30, hook - 0.28)], 0.08, BLACK, x=tx, caps=(False, True))
