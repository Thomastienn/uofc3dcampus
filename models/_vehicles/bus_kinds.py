"""The 12 m and articulated Calgary Transit buses for build_bus.py: Nova LFS (CNG and diesel), New Flyer Xcelsior XD40,
the old-livery New Flyer D40LF and the two sections of the XD60 artic. d = metres back from the front bumper; the
livery is read off the photos listed in SOURCES.md."""

import math

import carkit as ck
import propshapes as ps

import bus_body as bb
import bus_kit as bk
import bus_parts as bp
import bus_text as bt
from bus_ends import hull
from bus_kit import BLACK, FRAME, GLASS, KERB, RED, TAUPE, WHITE, Y

NAVY = ("white", (0.13, 0.19, 0.45))          # old three-stripe livery #1F2D6B
MAGENTA = ("white", (0.72, 0.13, 0.36))       # #C8205A in the shade of the photos
SKY = ("white", (0.47, 0.83, 0.97))           # #6EC3E6
MARK_A, MARK_R = bb.ORANGE, ck.TAIL
GREEN = [("white", (0.45, 0.72, 0.22)), ("white", (0.27, 0.55, 0.20)), ("white", (0.68, 0.84, 0.40))]
FACE = {1: (0, 1, 0), -1: (0, -1, 0)}         # reading direction of text on the +X and the kerb side


def on(S, s, d, z, out=0.012):
    return (s * (S["W"] + out), Y(S, d), z)


def sign_side(P, S, d, top):
    """Kerb route sign at the top of the first window behind the front door."""
    bk.sign(P.md, S, "side", (KERB * S["W"], d + 0.55, top - 0.15), (-1, 0), 0.86, 0.17)


def wave(P, S, d0, d1, lo, hi, doors=()):
    """The livery wave: taupe skirt up to lo(d), red from there to hi(d), cut at the doors."""
    for s in (-1, 1):
        holes = doors if s == KERB else ()
        for B, a, b in ((P.hi, lo, hi), (P.md_only, lo[::2] + lo[-1:], hi[::2] + hi[-1:])):
            bk.strip(B, S, s, d0, d1, 0.33, a, TAUPE, holes=holes)
            bk.strip(B, S, s, d0, d1, a, b, RED, holes=holes)


def lo12(P, S, zs, front, rear, roof=WHITE, top=WHITE, d0=None, d1=None):
    bk.lo(P, S, zs, [BLACK, TAUPE, RED, GLASS, WHITE, roof], front, rear, d0, d1, top=top)


# ---------------------------------------------------------------- Nova LFS ----
NOVA_L = 12.30
NOVA_LO = [(0.70, 0.92), (2.6, 0.92), (3.6, 0.86), (4.6, 0.74), (5.6, 0.68), (6.5, 0.70), (7.5, 0.80), (8.6, 0.92), (9.8, 0.98), (NOVA_L, 0.98)]
NOVA_HI = [(0.70, 1.28), (2.6, 1.26), (3.6, 1.16), (4.6, 1.00), (5.6, 0.90), (6.5, 0.94), (7.5, 1.09), (8.6, 1.25), (9.8, 1.34), (NOVA_L, 1.34)]


def leaves(P, S, s, x, spots):
    """Green leaves on the CNG tank pod's side: (d, z, size, turn in radians)."""
    for k, (d, z, r, t) in enumerate(spots):
        y, c, v = Y(S, d), math.cos(t), math.sin(t)
        q = [(a * c - b * v, a * v + b * c) for a, b in ((-r, 0), (0.1 * r, -0.45 * r), (r, 0), (0.1 * r, 0.45 * r))]
        ps.face(P.hi, [(s * x, y + a, z + b) for a, b in q], GREEN[k % 3], (s, 0, 0))


def tank_pod(P, S):
    """CNG tank pod with its leaf livery, the red roof shoulders ahead of it and the red cooling housing behind."""
    W, top = 1.22, 3.42
    sec = lambda d, zt, w=W: [(-w, Y(S, d), 2.93), (w, Y(S, d), 2.93), (w, Y(S, d), zt - 0.06), (w - 0.10, Y(S, d), zt), (-w + 0.10, Y(S, d), zt), (-w, Y(S, d), zt - 0.06)]
    look = lambda lk: lambda k, i: None if i == 0 else lk
    ps.solid(P.md, [sec(3.55, 3.10), sec(4.1, top), sec(8.9, top), sec(9.0, top - 0.02)], look(WHITE), (True, False))
    ps.solid(P.md, [sec(1.15, 3.09, 1.23), sec(1.6, 3.17, 1.23), sec(3.9, 3.17, 1.23)], look(RED), (True, True))
    ps.solid(P.md, [sec(8.9, top + 0.004, 1.224), sec(9.5, 3.24, 1.224), sec(11.1, 3.20, 1.224)], look(RED), (False, True))
    ps.box(P.lo_only, -W, W, Y(S, 3.8), Y(S, 9.0), 3.0, 3.42, WHITE)
    ps.box(P.lo_only, -W, W, Y(S, 9.0), Y(S, 11.1), 3.0, 3.22, RED)
    for s in (-1, 1):
        x, f = W + 0.006, FACE[s]
        for d in (9.75, 10.05, 10.35):
            bk.sidepoly(P.hi, S, s * 1.224, [(d, 3.05), (d + 0.22, 3.05), (d + 0.18, 3.14), (d - 0.04, 3.14)], BLACK, 0.008)
        bt.text(P.hi, "calgarytransit.com", (s * 1.238, Y(S, 2.75), 3.00), 0.085, f, WHITE)
        # the leaves gather at the front end of the panel on both sides
        big = [(4.72 + 0.15 * math.sqrt(k) * math.cos(2.4 * k) * 1.1, 3.17 + 0.048 * math.sqrt(k) * math.sin(2.4 * k), 0.085, 1.7 * k) for k in range(19)]
        far = [(8.6 - 0.31 * k - 0.1 * (k % 2), 3.04 + 0.27 * (k * 0.618 % 1), 0.055, 1.9 * k) for k in range(5)]
        leaves(P, S, s, x, big + far)
        bt.text(P.hi, "NATURAL GAS", (s * x, Y(S, 6.02), 3.02), 0.11, f, bt.INK)


def nova(P, kind, cng):
    """Nova LFS. CNG: red dome and roof shoulders, the leaf tank pod, white above the windows. Diesel: a red band above
    the windows, white pillars and roof, a white A/C and radiator housing."""
    S = bk.spec(kind, 0.0, NOVA_L, bb.NOVA_SEC)
    no = "8523" if cng else "8191"
    e = NOVA_L - 0.16
    hull(P, S, 0.70, e, WHITE, [WHITE] * 2 if cng else [RED, WHITE], WHITE)
    doors = [(0.74, 1.90), (6.62, 7.80)]
    wave(P, S, 0.70, e, NOVA_LO, NOVA_HI, doors)
    if not cng:
        for s in (-1, 1):
            bk.strip(P.md, S, s, 0.70, e, 2.50, 2.76, RED)
    lo = [(0.7, 1.30), (7.8, 1.30), (9.6, 1.42), (10.9, 1.60)]
    bp.windows(P, S, KERB, [1.95, 3.15, 4.35, 5.5, 6.60], lo, 2.44, transom=None if cng else 2.12)
    bp.windows(P, S, KERB, [7.82, 9.35, 10.9], lo, 2.44, transom=None if cng else 2.12)
    bp.windows(P, S, 1, [1.95, 3.2, 4.45, 5.7, 6.95, 8.2, 9.55, 10.9], lo, 2.44, transom=None if cng else 2.12)
    bp.pane(P, S, 1, [(0.74, 1.36), (1.72, 1.36), (1.72, 2.40), (0.80, 2.40)], FRAME, 0.007, 0.12)                    # driver's window
    bp.pane(P, S, 1, [(0.80, 1.42), (1.66, 1.42), (1.66, 2.34), (0.86, 2.34)], r=0.10)
    for d0, d1 in doors:
        bp.door(P, S, d0, d1, 0.36, 2.48, foot=None if cng else TAUPE)
    sign_side(P, S, 1.97, 2.44)
    bb.nova_front(P, S, no, RED if cng else WHITE, RED if cng else WHITE, ("grey_dark", (0.6, 0.6, 0.6)) if cng else bp.STEEL)
    bb.nova_rear(P, S, no)
    if cng:
        tank_pod(P, S)
    else:
        bk.pod(P.md, S, 3.9, 8.6, 3.30, 1.05, ramp=0.55, zb=3.04)
        bk.pod(P.md, S, 9.4, 12.0, 3.26, 1.10, ramp=0.08, zb=3.04)
        ps.box(P.lo_only, -1.05, 1.05, Y(S, 4.2), Y(S, 8.4), 3.0, 3.28, WHITE)
        for s in (-1, 1):
            bk.wall(P.hi, S, (s * 1.10, 9.6), (s * 1.10, 11.8), 3.08, 3.17, ("grey_mid", ps.ONE), 0.010)
    for s in (-1, 1):
        f = FACE[s]
        if cng:
            bt.text(P.hi, no, on(S, s, 1.05, 2.56), 0.13, f, bt.INK)
            bt.city_tag(P.hi, on(S, s, 1.62, 2.61), f, 0.22)
        else:
            bt.text(P.hi, "Calgary Transit", on(S, s, 3.35, 2.56), 0.17, f, WHITE)
            bt.text(P.hi, no, on(S, s, 2.15, 2.56), 0.16, f, WHITE)
            bt.text(P.hi, "www.calgarytransit.com", on(S, s, 10.6, 2.58), 0.085, f, WHITE)
        bp.markers(P.hi, S, s, [(0.80, 2.70, MARK_A), (3.1, 1.12, MARK_A), (6.0, 2.68, MARK_A), (9.45, 1.18, MARK_A), (12.0, 2.68, MARK_R)])
    bt.access(P.hi, on(S, KERB, 1.93, 1.50, 0.018), FACE[KERB], 0.13)
    bp.slats(P.hi, S, KERB, 10.45, 11.0, 0.72, 1.22, 6)
    bp.slats(P.hi, S, 1, 11.62, 12.0, 1.42, 2.44, 9, ("grey_mid", ps.ONE))
    bp.slats(P.hi, S, KERB, 11.75, 12.0, 2.0, 2.36, 4)
    bp.wheels(P, S, (2.55, 8.75), lip=("grey_dark", (0.75, 0.72, 0.70)))
    bp.flap(P, S, 2.55)
    bp.flap(P, S, 8.75)
    lo12(P, S, [0, 0.45, 0.88, 1.22, 2.44, 2.76, 3.06], [BLACK, TAUPE, RED, GLASS, GLASS, RED if cng else WHITE],
         [BLACK, TAUPE, RED, WHITE, WHITE, WHITE], roof=WHITE if cng else RED)


def nova_cng(P):
    nova(P, "bus_nova_cng", True)


def nova_diesel(P):
    nova(P, "bus_nova", False)


# ---------------------------------------------------------------- Xcelsior ----
SWOOP = [(0.66, 2.40), (0.80, 2.55), (1.00, 2.65), (1.35, 2.74)]      # lower edge of the red coming down off the dome
XD40_LO = [(0.66, 0.95), (2.4, 0.94), (3.4, 0.87), (4.6, 0.74), (5.8, 0.65), (7.0, 0.64), (8.1, 0.73), (9.2, 0.87), (10.4, 0.92), (12.5, 0.92)]
XD40_HI = [(0.66, 1.27), (2.4, 1.27), (3.4, 1.19), (4.6, 1.05), (5.8, 0.93), (7.0, 0.90), (8.1, 0.99), (9.2, 1.14), (10.4, 1.22), (12.5, 1.22)]
FAIR = 3.27                                                              # top of the roof-edge fairings
XD_ZS = [0, 0.45, 0.88, 1.20, 2.44, 2.88, 3.24]


def xcel_front_part(P, S, no, doors):
    """What both Xcelsiors share ahead of the first window: face, red swoop, front door, driver's window, number."""
    bb.xcel_front(P, S, no)
    for s in (-1, 1):
        bk.strip(P.md, S, s, 0.66, 1.35, SWOOP, 2.74, RED)
        bk.strip(P.md, S, s, 0.66, 0.74, 1.27, 2.45, RED)
        q = lambda d, z: (s * (bk.pl([(b, a) for b, a in S["sec"]], z) + 0.005), Y(S, d), z + 0.003)
        ps.face(P.md, [q(0.66, 2.74), q(1.35, 2.74), q(2.3, 2.88), q(0.66, 2.88)], RED, (s, 0, 0.2))
        bt.text(P.hi, no, on(S, s, 2.05, 2.55), 0.13, FACE[s], ("grey_mid", ps.ONE))
    bp.door(P, S, *doors, 0.36, 2.48, foot=TAUPE)
    sign_side(P, S, 1.97, 2.44)
    bt.access(P.hi, on(S, KERB, 2.12, 1.42, 0.018), FACE[KERB], 0.13)


def xd40(P):
    """New Flyer Xcelsior XD40: white sides under tall red roof fairings, the red and taupe wave, a raked last window."""
    L = 12.5
    S = bk.spec("bus_xd40", 0.0, L, bb.XCEL_SEC)
    doors = [(0.76, 1.90), (7.42, 8.58)]
    hull(P, S, 0.66, L - 0.16, WHITE, [WHITE, RED], WHITE)
    wave(P, S, 0.66, L - 0.16, XD40_LO, XD40_HI, doors)
    rake = [(0.7, 1.30), (10.7, 1.30), (11.3, 1.85)]
    bp.windows(P, S, KERB, [1.95, 3.3, 4.65, 6.0, 7.40], rake, 2.44)
    bp.windows(P, S, KERB, [8.60, 9.9, 11.3], rake, 2.44)
    bp.windows(P, S, 1, [0.74, 1.7, 2.95, 4.25, 5.65, 7.05, 8.4, 9.9, 11.3], rake, 2.44)
    xcel_front_part(P, S, "8226", doors[0])
    bp.door(P, S, *doors[1], 0.36, 2.48, foot=TAUPE)
    bb.xcel_rear(P, S, "8226")
    bp.fairing(P, S, 0.95, L - 0.75, FAIR)
    bp.ac_unit(P, S, 2.9, 5.3, 3.30)
    bk.pod(P.md, S, L - 1.5, L - 0.35, 3.22, 0.80, ramp=0.05, zb=2.98)
    ps.cyl(P.hi, 1.05, Y(S, L - 0.62), [(0.06, 2.95), (0.06, 3.22), (0.05, 3.28)], BLACK, 8)               # exhaust
    for s in (-1, 1):
        bp.fairing_text(P.hi, S, s, 4.6, WHITE, "Calgary Transit", 0.17, FAIR)
        bp.fairing_text(P.hi, S, s, 10.2, WHITE, "www.calgarytransit.com", 0.13, FAIR)
        bp.markers(P.hi, S, s, [(0.92, 2.66, MARK_A), (3.2, 1.12, MARK_A), (6.3, 2.66, MARK_A), (8.95, 1.02, MARK_A), (12.2, 2.62, MARK_R)])
    bp.slats(P.hi, S, 1, 11.35, 12.1, 0.52, 1.18, 6, ("grey_dark", ps.ONE))
    bp.wheels(P, S, (2.55, 9.76))
    bp.flap(P, S, 2.55)
    bp.flap(P, S, 9.76)
    lo12(P, S, XD_ZS, [BLACK, TAUPE, RED, GLASS, GLASS, RED], [BLACK, TAUPE, RED, WHITE, WHITE, WHITE], roof=RED)


# XD60 artic (18.54 m): front axle, middle axle, joint, rear axle, length. The front section pivots on the middle axle,
# the rear section on the joint; each carries half a bellows plus a narrower collar reaching into the other's half, so
# the accordion stays closed when the bus bends.
ART = dict(F=2.4, M=8.2, J=9.3, R=15.6, L=18.54)
XD60_LO = [(0.66, 0.95), (3.0, 0.93), (4.8, 0.82), (6.6, 0.70), (8.4, 0.63), (10.4, 0.62), (12.2, 0.70), (13.8, 0.82), (15.4, 0.91), (18.54, 0.92)]
XD60_HI = [(d, z + 0.31 - 0.04 * (5 < d < 13)) for d, z in XD60_LO]


def xd60_front(P):
    S = bk.spec("bus_xd60_front", 0.0, 8.8, bb.XCEL_SEC, o=ART["M"])
    doors = [(0.76, 1.90), (6.36, 7.52)]
    hull(P, S, 0.66, 8.8, WHITE, [WHITE, RED], WHITE, (None, FRAME))
    wave(P, S, 0.66, 8.8, XD60_LO, XD60_HI, doors)
    bp.windows(P, S, KERB, [1.95, 3.4, 4.85, 6.34], 1.30, 2.44)
    bp.windows(P, S, KERB, [7.54, 8.68], 1.30, 2.44)
    bp.windows(P, S, 1, [0.74, 1.7, 3.1, 4.5, 5.9, 7.3, 8.68], 1.30, 2.44)
    xcel_front_part(P, S, "6087", doors[0])
    bp.door(P, S, *doors[1], 0.36, 2.48, foot=TAUPE)
    bp.fairing(P, S, 0.95, 8.75, FAIR)
    bp.ac_unit(P, S, 2.7, 5.1, 3.30)
    for s in (-1, 1):
        bp.fairing_text(P.hi, S, s, 4.6, WHITE, "Calgary Transit", 0.17, FAIR)
        bp.markers(P.hi, S, s, [(0.92, 2.66, MARK_A), (3.1, 1.10, MARK_A), (6.0, 2.66, MARK_A), (7.5 if s > 0 else 8.6, 0.80, MARK_A)])
    bk.bellows(P, S, 8.8, ART["J"], 1.27, 3.12)
    bk.bellows(P, S, ART["J"], ART["J"] + 0.25, 1.22, 3.06, folds=3)
    bp.wheels(P, S, (ART["F"], ART["M"]))
    bp.flap(P, S, ART["F"])
    lo12(P, S, XD_ZS, [BLACK, TAUPE, RED, GLASS, GLASS, RED], [None] * 6, roof=RED)


def xd60_rear(P):
    L = ART["L"]
    S = bk.spec("bus_xd60_rear", 9.8, L, bb.XCEL_SEC, o=ART["J"])
    door = (13.22, 14.38)
    hull(P, S, 9.8, L - 0.16, WHITE, [WHITE, RED], WHITE, (FRAME, None))
    wave(P, S, 9.8, L - 0.16, XD60_LO, XD60_HI, [door])
    rake = [(9.8, 1.30), (16.7, 1.30), (17.3, 1.85)]
    bp.windows(P, S, KERB, [9.92, 11.55, 13.20], rake, 2.44)
    bp.windows(P, S, KERB, [14.40, 15.85, 17.3], rake, 2.44)
    bp.windows(P, S, 1, [9.92, 11.4, 12.9, 14.4, 15.85, 17.3], rake, 2.44)
    bp.door(P, S, *door, 0.36, 2.48, foot=TAUPE)
    bb.xcel_rear(P, S, "6087")
    bp.fairing(P, S, 9.85, L - 0.75, FAIR, ramp=0)
    bp.ac_unit(P, S, 10.5, 12.5, 3.26, front=WHITE, fans=0)
    bk.pod(P.md, S, L - 1.5, L - 0.35, 3.22, 0.80, ramp=0.05, zb=2.98)
    ps.cyl(P.hi, 1.05, Y(S, L - 0.62), [(0.06, 2.95), (0.06, 3.22), (0.05, 3.28)], BLACK, 8)
    for s in (-1, 1):
        bp.fairing_text(P.hi, S, s, 16.0, WHITE, "www.calgarytransit.com", 0.13, FAIR)
        bp.markers(P.hi, S, s, [(10.6, 2.66, MARK_A), (14.85, 1.0, MARK_A), (18.2, 2.62, MARK_R)])
    bp.slats(P.hi, S, 1, 17.4, 18.15, 0.52, 1.18, 6, ("grey_dark", ps.ONE))
    bk.bellows(P, S, ART["J"], 9.8, 1.27, 3.12)
    bk.bellows(P, S, ART["J"] - 0.25, ART["J"], 1.22, 3.06, folds=3)
    bp.wheels(P, S, (ART["R"],), duals=(True,))
    bp.flap(P, S, ART["R"])
    lo12(P, S, XD_ZS, [None] * 6, [BLACK, TAUPE, RED, WHITE, WHITE, WHITE], roof=RED)


# ---------------------------------------------------------------- D40LF ----
D40_L = 12.5
STRIPES = ((0.84, 0.97, SKY), (0.99, 1.12, MAGENTA), (1.14, 1.25, NAVY))
KICK = ((SKY, 9.00, 0.84), (MAGENTA, 9.42, 0.92), (NAVY, 9.84, 1.14))      # look, d at the stripe foot, foot height


def stripes(P, S, d0, doors):
    """Three stripes along both sides that turn up behind the rear door and run to the roof as wide slanted bars."""
    lean = 0.20
    for s in (-1, 1):
        for (a, b, look), (_, d, _) in zip(STRIPES, KICK):
            end = KICK[0][1] + lean * (a - 0.84) + 0.02
            bk.strip(P.md, S, s, d0, end, a, b, look, holes=doors if s == KERB else ())
        for look, d, z in KICK:
            f = lambda zz: d + lean * (zz - 0.84)
            bk.sidepoly(P.md, S, s * S["W"], [(f(z), z), (f(z) + 0.42, z), (f(2.80) + 0.42, 2.80), (f(2.80), 2.80)], look)
        bk.strip(P.md, S, s, KICK[2][1] + 0.48, 10.95, 1.14, 1.25, NAVY)


def d40lf(P):
    """New Flyer D40LF in the old three-stripe livery: flat face with two windscreens, white all over, separate windows."""
    L = D40_L
    S = bk.spec("bus_d40lf", 0.0, L, bb.D40_SEC)
    doors = [(0.66, 1.82), (7.72, 8.86)]
    hull(P, S, 0.30, L - 0.16, WHITE, [WHITE] * 2, WHITE)
    stripes(P, S, 0.30, doors)
    bb.d40_front(P, S, "7995", STRIPES)
    bb.d40_rear(P, S, "7995")
    for d0, d1 in doors:
        bp.door(P, S, d0, d1, 0.38, 2.46, foot=WHITE)
    kw = dict(band=False, transom=2.08)
    bp.windows(P, S, KERB, [1.92, 3.30, 4.70, 6.10, 7.50], 1.32, 2.40, **kw)
    bp.windows(P, S, KERB, [9.0, 10.15, 11.3], 1.32, 2.40, **kw)
    bp.windows(P, S, 1, [0.42, 1.5, 2.85, 4.2, 5.55, 6.9, 8.25, 9.75, 11.2], 1.32, 2.40, **kw)
    sign_side(P, S, 2.02, 2.38)
    bk.pod(P.md, S, 5.6, 8.2, 3.07, 0.95, zb=2.95)
    ps.cyl(P.hi, 0.95, Y(S, L - 0.35), [(0.08, 2.9), (0.08, 3.12)], bp.STEEL, 8)
    for s in (-1, 1):
        f = FACE[s]
        bt.text(P.hi, "Calgary Transit", on(S, s, 2.75, 2.55), 0.14, f, bt.INK, weight=0.0)
        bt.text(P.hi, "7995", on(S, s, 1.55, 2.55), 0.13, f, bt.INK, weight=0.0)
        bt.text(P.hi, "www.calgarytransit.com", on(S, s, 8.0, 2.56), 0.085, f, bt.INK, weight=0.0)
        bp.markers(P.hi, S, s, [(0.45, 2.68, MARK_A), (3.35, 1.06, MARK_A), (6.3, 2.68, MARK_A), (11.0, 1.02, MARK_A), (12.2, 2.68, MARK_R)])
    bt.access(P.hi, on(S, KERB, 1.88, 1.42, 0.018), FACE[KERB], 0.12)
    bp.slats(P.hi, S, 1, 11.2, 12.1, 0.50, 1.10, 7, ("grey_mid", ps.ONE))
    bp.wheels(P, S, (2.52, 9.96), zb=0.36)
    bp.flap(P, S, 2.52)
    bp.flap(P, S, 9.96)
    bk.lo(P, S, [0, 0.45, 0.84, 1.25, 1.32, 2.40, 2.98], [BLACK, WHITE, MAGENTA, WHITE, GLASS, WHITE],
          [BLACK, WHITE, MAGENTA, WHITE, GLASS, FRAME], [BLACK, WHITE, WHITE, WHITE, WHITE, WHITE])


KINDS = {"bus_nova_cng": nova_cng, "bus_nova": nova_diesel, "bus_xd40": xd40, "bus_d40lf": d40lf,
         "bus_xd60_front": xd60_front, "bus_xd60_rear": xd60_rear}
