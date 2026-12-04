"""The 12 m and articulated Calgary Transit buses for build_bus.py: Nova LFS (CNG and diesel), New Flyer Xcelsior XD40,
the old-livery New Flyer D40LF and the two sections of the XD60 artic. Dimensions: local/refs/calgary_buses.md
(section 4), d = metres back from the front bumper."""

import propshapes as ps

import bus_body as bb
import bus_kit as bk
from bus_kit import BAND, BLACK, KERB, RED, TAUPE, WHITE, Y

NAVY = ("white", (0.13, 0.19, 0.45))          # old three-stripe livery #1F2D6B
MAGENTA = ("white", (0.85, 0.14, 0.38))       # #C8205A
SKY = ("white", (0.47, 0.83, 0.97))           # #6EC3E6


def sign_side(P, S, d, top):
    """Kerb route sign at the top of the first window behind the front door."""
    bk.sign(P.md, S, "side", (KERB * S["W"], d + 0.51, top - 0.11), (-1, 0), 0.90, 0.18)


def lo12(P, S, zs, front, rear, d0=None, d1=None):
    bk.lo(P, S, zs, [BLACK, TAUPE, RED, BAND, WHITE, RED], front, rear, d0, d1)


# ---------------------------------------------------------------- Nova LFS ----
NOVA_L = 12.30
NOVA_ST = [(0.0, 0.36, 2.80, 0.90), (0.18, 0.34, 2.95, 0.975), (0.50, 0.32, 3.02, 1.0), (NOVA_L - 0.40, 0.32, 3.02, 1.0),
           (NOVA_L - 0.12, 0.38, 3.00, 0.975), (NOVA_L, 0.42, 2.96, 0.93)]
NOVA_WB = [(0.5, 0.95), (7.95, 0.95), (8.55, 1.25), (NOVA_L, 1.25)]         # waist band bottom: steps up behind the rear door
NOVA_WT = [(d, z + 0.25) for d, z in NOVA_WB]


def nova(P, kind, cng):
    """Nova LFS: wrap-round windscreen, red roof band broken by a white wave behind the front door (CNG; diesel:
    continuous), waist band stepping up behind the rear door, a CNG tank pod (CNG) or an A/C pod at the back (diesel)."""
    S = bk.spec(kind, NOVA_ST, (2.4, 8.6))
    e = NOVA_L - 0.40
    roof = [(0.5, 3.4, 2.60, 2.92, RED), (3.4, 3.9, [(3.4, 2.60), (3.9, 2.88)], 2.92, RED),
            (8.5, 9.1, [(8.5, 2.88), (9.1, 2.60)], 2.92, RED), (9.1, e, 2.60, 2.92, RED)] if cng \
        else [(0.5, e, 2.60, 2.92, RED)]
    bb.shell(P, S, roof=RED)
    bb.sides(P, S, dict(
        bands=[(0.5, e, 0.33, NOVA_WB, TAUPE), (0.5, e, NOVA_WB, NOVA_WT, RED), (0.5, 0.72, NOVA_WT, 2.60, RED, KERB)]
        + roof,
        win={KERB: [(1.98, 6.62), (7.95, 10.8)], 1: [(0.55, 10.8)]},
        wlo=[(d, z + 0.04) for d, z in NOVA_WT], whi=2.45, doors=[(0.72, 1.88), (6.70, 7.85)], door_z=(0.34, 2.50)))
    sign_side(P, S, 1.98, 2.45)
    bb.nova_front(P, S)
    bb.nova_rear(P, S, 3.32 if cng else 3.15, 8.6 if cng else NOVA_L - 1.3)
    if cng:
        bk.pod(P.md, S, 3.9, 8.5, 3.40, 1.22)
        ps.box(P.lo_only, -1.22, 1.22, Y(S, 3.9), Y(S, 8.5), 3.0, 3.40, WHITE)
    else:
        bk.pod(P.md, S, 8.0, 10.6, 3.15, 0.95)
        ps.box(P.lo_only, -0.95, 0.95, Y(S, 8.0), Y(S, 10.6), 3.0, 3.15, WHITE)
    bk.wheels(P, S)
    lo12(P, S, [0, 0.45, 0.95, 1.20, 2.45, 2.60, 3.02], [BLACK, RED, RED, BAND, BAND, RED],
         [BLACK, TAUPE, RED, WHITE, WHITE, RED])


def nova_cng(P):
    nova(P, "bus_nova_cng", True)


def nova_diesel(P):
    nova(P, "bus_nova", False)


# ---------------------------------------------------------------- Xcelsior ----
XD_FRONT = [(0.0, 0.36, 2.76, 0.95), (0.12, 0.34, 2.86, 0.995), (0.45, 0.32, 3.02, 1.0)]
XD_REAR = lambda L: [(L - 0.30, 0.32, 3.02, 1.0), (L - 0.10, 0.38, 3.0, 0.985), (L, 0.42, 2.97, 0.955)]
XD_ZS = [0, 0.45, 0.98, 1.22, 2.42, 2.60, 3.02]


def xcel_sides(P, S, d0, d1, win, doors, front=True):
    bands = [(d0, d1, 0.33, 0.98, TAUPE), (d0, d1, 0.98, 1.22, RED), (d0, d1, 2.60, 2.92, RED)]
    bb.sides(P, S, dict(bands=bands + ([(0.45, 0.72, 1.22, 2.60, RED, KERB)] if front else []), win=win, wlo=1.25,
                        whi=2.42, doors=doors, door_z=(0.34, 2.50)))


def ac(P, S, d0, d1, zt=3.20, w=1.0, lo=True):
    """Roof A/C pod with a red strip along its foot (hi)."""
    bk.pod(P.md, S, d0, d1, zt, w)
    for s in (-1, 1):
        bk.wall(P.hi, S, (s * w, d0 + 0.3), (s * w, d1 - 0.3), 3.02, 3.08, RED)
    if lo:
        ps.box(P.lo_only, -w, w, Y(S, d0), Y(S, d1), 3.0, zt, WHITE)


def xd40(P):
    """New Flyer Xcelsior XD40: squarer face under a red brow, continuous roof band, straight waist band."""
    L = 12.5
    S = bk.spec("bus_xd40", XD_FRONT + XD_REAR(L), (2.4, 9.61))
    bb.shell(P, S, roof=RED)
    xcel_sides(P, S, 0.45, L - 0.30, {KERB: [(1.98, 7.35), (8.65, 11.3)], 1: [(0.45, 11.3)]},
               [(0.72, 1.88), (7.45, 8.55)])
    sign_side(P, S, 1.98, 2.42)
    bb.xcel_front(P, S)
    bb.xcel_rear(P, S, 3.18, 0.98, 1.22)
    ac(P, S, 7.0, 9.6)
    bk.wheels(P, S)
    lo12(P, S, XD_ZS, [BLACK, RED, RED, BAND, BAND, RED], [BLACK, TAUPE, RED, WHITE, WHITE, RED])


# XD60 artic (18.54 m): front axle, middle axle, joint, rear axle, length. The front section pivots on the middle axle,
# the rear section on the joint; each carries half a bellows plus a narrower collar reaching into the other's half, so
# the accordion stays closed when the bus bends.
ART = dict(F=2.4, M=8.2, J=9.3, R=15.6, L=18.54)


def xd60_front(P):
    S = bk.spec("bus_xd60_front", XD_FRONT + [(8.8, 0.32, 3.02, 1.0)], (ART["F"], ART["M"]), o=ART["M"])
    bb.shell(P, S, roof=RED)
    xcel_sides(P, S, 0.45, 8.8, {KERB: [(1.98, 6.35), (7.65, 8.72)], 1: [(0.45, 8.72)]},
               [(0.72, 1.88), (6.45, 7.55)])
    sign_side(P, S, 1.98, 2.42)
    bb.xcel_front(P, S)
    ac(P, S, 5.0, 7.9, lo=False)
    bk.bellows(P, S, 8.8, ART["J"], 1.24, 2.95)
    bk.bellows(P, S, ART["J"], ART["J"] + 0.25, 1.20, 2.90, folds=3)
    bk.wheels(P, S)
    lo12(P, S, XD_ZS, [BLACK, RED, RED, BAND, BAND, RED], [None] * 6)


def xd60_rear(P):
    L = ART["L"]
    S = bk.spec("bus_xd60_rear", [(9.8, 0.32, 3.02, 1.0)] + XD_REAR(L), (ART["R"],), o=ART["J"])
    bb.shell(P, S, front=WHITE, roof=RED)
    xcel_sides(P, S, 9.8, L - 0.30, {KERB: [(9.9, 13.15), (14.45, 17.6)], 1: [(9.9, 17.6)]}, [(13.25, 14.35)],
               front=False)
    bb.xcel_rear(P, S, 3.18, 0.98, 1.22)
    bk.bellows(P, S, ART["J"], 9.8, 1.24, 2.95)
    bk.bellows(P, S, ART["J"] - 0.25, ART["J"], 1.20, 2.90, folds=3)
    bk.wheels(P, S)
    lo12(P, S, XD_ZS, [None] * 6, [BLACK, TAUPE, RED, WHITE, WHITE, RED])


# ---------------------------------------------------------------- D40LF ----
D40_L = 12.5
STRIPES = ((0.84, 0.98, SKY), (1.01, 1.14, MAGENTA), (1.17, 1.27, NAVY))


def stripe(P, S, z0, z1, look, top=2.86, lean=0.15):
    """One stripe along each side, turning up near the back to the roof, leaning back `lean` per metre. Higher
    stripes turn earlier, so they sit in front of the lower ones going up and never cross."""
    a, t = 12.0 - (z1 - 0.84), z1 - z0
    f = lambda z: a + lean * (z - z1)
    for s in (-1, 1):
        bk.strip(P.md, S, s, 0.10, a, z0, z1, look, holes=((0.72, 1.88), (7.85, 8.95)) if s == KERB else ())
        bk.sidepoly(P.md, S, s * S["W"], [(a, z0), (a + t - lean * t, z0), (f(top) + t, top), (f(top), top), (a, z1)],
                    look)


def d40lf(P):
    """New Flyer D40LF in the old three-stripe livery: flat face with two windscreens, white all over, three thin
    stripes along the sides and across the front, sweeping up at the back."""
    L = D40_L
    S = bk.spec("bus_d40lf", [(0.0, 0.36, 2.90, 0.97), (0.10, 0.34, 2.97, 1.0), (L - 0.10, 0.34, 2.97, 1.0),
                              (L, 0.40, 2.92, 0.97)], (2.4, 9.84), shoulder=2.88)
    bb.shell(P, S, front=WHITE)
    bb.sides(P, S, dict(bands=[], win={KERB: [(1.98, 7.75), (9.05, 10.4)], 1: [(0.15, 10.4)]}, wlo=1.32, whi=2.38,
                        doors=[(0.72, 1.88), (7.85, 8.95)], door_z=(0.34, 2.45)))
    for a, b, look in STRIPES:
        stripe(P, S, a, b, look)
        bk.wrap(P.md, S, True, a, b, look)
    sign_side(P, S, 1.98, 2.38)
    bb.d40_front(P, S)
    bb.d40_rear(P, S)
    bk.pod(P.md, S, 7.6, 10.2, 3.07, 0.95, zb=2.95)
    bk.wheels(P, S)
    bk.lo(P, S, [0, 0.45, 0.84, 1.27, 1.32, 2.38, 2.97], [BLACK, WHITE, MAGENTA, WHITE, BAND, WHITE],
          [BLACK, WHITE, MAGENTA, WHITE, BAND, BAND], [BLACK, WHITE, WHITE, WHITE, WHITE, WHITE])


KINDS = {"bus_nova_cng": nova_cng, "bus_nova": nova_diesel, "bus_xd40": xd40, "bus_d40lf": d40lf,
         "bus_xd60_front": xd60_front, "bus_xd60_rear": xd60_rear}
