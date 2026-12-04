"""Bus body faces for build_bus.py: the lofted shell, side livery (bands, window band, doors) and the three front and
rear styles: Nova LFS, New Flyer Xcelsior (XD40 / XD60) and the old New Flyer D40LF. Numbers are d metres back from
the front bumper and z metres up (bus_kit)."""

import carkit as ck
import propshapes as ps

import bus_kit as bk
from bus_kit import BAND, BLACK, KERB, PILLAR, RED, TAUPE, WHITE, Y


def shell(P, S, front=RED, rear=WHITE, roof=WHITE):
    """Lofted body: front cap and tapered front corners (dome, A-pillars, fascia) in `front`, the rear cap in `rear`,
    the roof edges (tumblehome) in `roof`, the rest white, a dark underside."""
    nf, last = len(bk.corners(S, True)) - 1, len(S["st"]) - 1
    ck.body(P.md, S, lambda k, i: ck.TRIM if i == 0 else front if k < nf else rear if k == last else
            roof if i in (2, 4) else WHITE)


def door(P, S, d0, d1, z0, z1):
    """Kerb door glazed nearly full height (md); sill and the two-leaf split (hi)."""
    bk.strip(P.md, S, KERB, d0, d1, z0, z1, BAND)
    bk.strip(P.hi, S, KERB, d0, d1, z0, z0 + 0.08, BLACK, 0.006)
    m = (d0 + d1) / 2
    bk.strip(P.hi, S, KERB, m - 0.03, m + 0.03, z0 + 0.08, z1, BLACK, 0.006)


def pillars(B, S, s, d0, d1, lo, hi, pane=1.25):
    n = max(1, round((d1 - d0) / pane))
    for j in range(1, n):
        d = d0 + j * (d1 - d0) / n
        bk.strip(B, S, s, d - 0.035, d + 0.035, lo, hi, PILLAR, 0.006)


def sides(P, S, L):
    """Side livery L: bands [(d0, d1, z_lo, z_hi, look[, side only])] (z numbers or knots), black window band over the
    spans win {side: [(d0, d1)]} from wlo to whi with pillars (hi), and the kerb doors [(d0, d1)] at door_z, cut
    through every band that starts below the door top."""
    low = lambda k: k if isinstance(k, (int, float)) else min(z for _, z in k)
    for s in (-1, 1):
        holes = L["doors"] if s == KERB else ()
        for d0, d1, lo, hi, look, *only in L["bands"]:
            if not only or only[0] == s:
                bk.strip(P.md, S, s, d0, d1, lo, hi, look, holes=holes if low(lo) < L["door_z"][1] else ())
        for d0, d1 in L["win"][s]:
            bk.strip(P.md, S, s, d0, d1, L["wlo"], L["whi"], BAND, holes=holes)
            pillars(P.hi, S, s, d0, d1, L["wlo"], L["whi"])
    for d0, d1 in L["doors"]:
        door(P, S, d0, d1, *L["door_z"])


def bumper(P, S, front, z0, z1, depth=0.10):
    """Black bumper standing `depth` proud of the end face (hi; md has a band on the face)."""
    st = bk.corners(S, front)[0]
    w, d = S["W"] * st[3] - 0.02, st[0]
    a, b = (d - depth, d + 0.06) if front else (d - 0.06, d + depth)
    ps.box(P.hi, -w, w, Y(S, a), Y(S, b), z0, z1, BLACK, bottom=True)


def tail_stack(P, S, z0, z1, x0=0.98, x1=1.13, round_lamps=True):
    """Vertical lamp stack at each rear corner: a black pod (md), red lamps and an amber one on top (hi)."""
    L = S["d1"]
    for s in (-1, 1):
        xs = sorted((s * x0, s * x1))
        bk.end(P.md, S, L, *xs, z0, z1, BLACK, 0.006)
        for j in range(4):
            z, look = z0 + (j + 0.5) * (z1 - z0) / 4, ck.AMBER if j == 3 else ck.TAIL
            if round_lamps:
                bk.disc(P.hi, S, L, s * (x0 + x1) / 2, z, 0.055, look)
            else:
                h = 0.4 * (z1 - z0) / 4
                bk.end(P.hi, S, L, xs[0] + 0.02, xs[1] - 0.02, z - h, z + h, look, 0.008)


def slots(B, S, d, z0, z1, w=0.9):
    """Slotted cooling grille on the spoiler's back face at d."""
    for j in range(3):
        z = z0 + (j + 0.5) * (z1 - z0) / 3
        bk.end(B, S, d, -w, w, z - 0.015, z + 0.015, BLACK)


# ---------------------------------------------------------------- fronts ----
def nova_front(P, S):
    """One-piece windscreen wrapping the corners, sign band at the top of the glass under the red dome, twin round
    lamps in black pods on the red fascia, black bumper."""
    st = S["st"]
    w0, w1 = S["W"] * st[0][3], S["W"] * st[1][3]
    bk.wrap(P.md, S, True, 0.37, 0.62, BLACK)
    bk.endpoly(P.md, S, 0, [(-1.10, 1.12), (-1.02, 1.05), (1.02, 1.05), (1.10, 1.12), (1.10, 2.74), (-1.10, 2.74)], BAND)
    for s in (-1, 1):
        bk.wall(P.md, S, (s * w0, 0.0), (s * w1, st[1][0]), 1.12, 2.68, BAND)
        bk.disc(P.md, S, 0, s * 0.80, 0.82, 0.27, BLACK, off=0.006, rz=0.12)
        for x in (0.67, 0.93):
            bk.disc(P.hi, S, 0, s * x, 0.82, 0.075, ck.HEAD)
    bk.sign(P.md, S, "front", (0.0, 0.0, 2.595), (0, -1), 1.80, 0.24)
    bumper(P, S, True, 0.36, 0.60)
    bk.mirrors(P.hi, S)


def xcel_front(P, S):
    """Squarer face: windscreen with radiused top corners, black sign band under a red brow sloping forward, swept
    lamp clusters at the lower corners, black bumper."""
    st = S["st"]
    w0, w1 = S["W"] * st[0][3], S["W"] * st[1][3]
    bk.wrap(P.md, S, True, 0.37, 0.60, BLACK)
    bk.endpoly(P.md, S, 0, [(-1.12, 1.02), (1.12, 1.02), (1.12, 2.26), (1.02, 2.38), (-1.02, 2.38), (-1.12, 2.26)], BAND)
    bk.end(P.md, S, 0, -1.10, 1.10, 2.42, 2.72, BAND)
    bk.sign(P.md, S, "front", (0.0, 0.0, 2.57), (0, -1), 1.80, 0.24)
    brow = [(-0.08, 2.73), (0.14, 2.90), (0.14, 2.73)]
    ps.solid(P.md, [[(x, Y(S, d), z) for d, z in brow] for x in (-1.18, 1.18)], RED, (True, True))
    for s in (-1, 1):
        bk.endpoly(P.md, S, 0, [(s * 0.52, 0.64), (s * 1.15, 0.66), (s * 1.15, 0.88), (s * 0.58, 0.76)], BLACK, 0.006)
        bk.endpoly(P.hi, S, 0, [(s * 0.64, 0.69), (s * 1.10, 0.71), (s * 1.10, 0.83), (s * 0.68, 0.75)], ck.HEAD, 0.008)
        bk.wall(P.hi, S, (s * w0, 0.0), (s * w1, st[1][0]), 0.68, 0.84, ck.HEAD, 0.006)
    bumper(P, S, True, 0.36, 0.58)
    bk.mirrors(P.hi, S, z=2.55)


def d40_front(P, S):
    """Flat boxy face: two flat windscreens with a centre post, a sign box above, rectangular lamps, black bumper
    (the stripes are the kind's)."""
    bk.wrap(P.md, S, True, 0.37, 0.52, BLACK)
    for x0, x1 in ((-1.12, -0.035), (0.035, 1.12)):
        bk.end(P.md, S, 0, x0, x1, 1.32, 2.38, BAND)
    ps.box(P.md, -1.0, 1.0, Y(S, -0.07), Y(S, 0.03), 2.44, 2.80, BAND, bottom=True)
    bk.sign(P.md, S, "front", (0.0, -0.07, 2.62), (0, -1), 1.80, 0.24)
    for s in (-1, 1):
        bk.end(P.md, S, 0, *sorted((s * 0.62, s * 1.02)), 0.58, 0.74, ck.HEAD, 0.006)
    bumper(P, S, True, 0.36, 0.50)
    bk.mirrors(P.hi, S, d=0.05, z=2.50)


# ---------------------------------------------------------------- rears ----
def nova_rear(P, S, zt, d0):
    """No rear window: white upper rear with a small route box left of centre, red spoiler with a slotted grille,
    red waist band and taupe wrapping round, round lamp stacks, black bumper."""
    L = S["d1"]
    bk.wrap(P.md, S, False, 0.45, 0.70, BLACK)
    bk.wrap(P.md, S, False, 0.70, 1.25, TAUPE)
    bk.wrap(P.md, S, False, 1.25, 1.50, RED)
    bk.wrap(P.md, S, False, 2.60, 2.84, RED, face=False)
    bk.sign(P.md, S, "rear", (0.35, L, 2.52), (0, 1), 0.40, 0.20)
    tail_stack(P, S, 0.80, 1.60)
    d = bk.spoiler(P.md, S, d0, zt, 1.20)
    slots(P.hi, S, d, S["st"][-1][2], zt)
    bk.end(P.hi, S, L, -0.55, 0.55, 1.80, 2.20, BLACK, 0.006)
    bumper(P, S, False, 0.44, 0.68)


def xcel_rear(P, S, zt, wlo, whi):
    """Route box top right (seen from behind), full-height lamp stacks, red spoiler in the roof line, flat engine door."""
    L = S["d1"]
    bk.wrap(P.md, S, False, 0.45, 0.70, BLACK)
    bk.wrap(P.md, S, False, 0.70, wlo, TAUPE)
    bk.wrap(P.md, S, False, wlo, whi, RED)
    bk.wrap(P.md, S, False, 2.60, 2.84, RED, face=False)
    bk.sign(P.md, S, "rear", (-0.65, L, 2.55), (0, 1), 0.40, 0.20)
    tail_stack(P, S, 0.78, 2.30, round_lamps=False)
    d = bk.spoiler(P.md, S, L - 1.0, zt, 1.20)
    slots(P.hi, S, d, S["st"][-1][2], zt)
    bk.end(P.hi, S, L, -0.70, 0.70, 1.85, 2.20, BLACK, 0.006)
    bumper(P, S, False, 0.44, 0.66)


def d40_rear(P, S):
    L = S["d1"]
    bk.wrap(P.md, S, False, 0.42, 0.60, BLACK)
    bk.sign(P.md, S, "rear", (0.0, L, 2.50), (0, 1), 0.40, 0.20)
    tail_stack(P, S, 0.85, 1.65, x0=0.92, x1=1.10)
    bk.end(P.hi, S, L, -0.60, 0.60, 1.40, 1.90, BLACK, 0.006)
    bumper(P, S, False, 0.41, 0.58)
