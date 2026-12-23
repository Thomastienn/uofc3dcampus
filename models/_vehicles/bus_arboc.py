"""ARBOC Freedom community shuttle for build_bus.py: a Chevrolet Express 4500 cutaway (sloping hood, black grille with a
chrome bar) under a white moulded cap with the route sign, and a low-floor box body with separate windows, the red wave
over taupe and a red roof edge. 7.8 m long, 2.5 m wide, 3.0 m tall; d = metres back from the bumper. Street side and
rear read off photos of 1369 (SOURCES.md); the kerb side mirrors it with the door behind the cab [inferred]."""

import carkit as ck
import propshapes as ps

import bus_body as bb
import bus_kit as bk
import bus_parts as bp
import bus_text as bt
from bus_ends import End, hull, width
from bus_kit import BLACK, FRAME, GLASS, KERB, RED, TAUPE, WHITE, Y
from bus_kinds import FACE, MARK_A, on, wave

L, O, BACK = 7.8, 3.9, 2.35                    # BACK: where the box starts
SV = bk.spec("bus_arboc", 0.0, BACK, [(0.40, 1.0), (1.16, 1.0), (1.32, 0.97), (2.30, 0.84)], o=O, W=1.0)
SV["yc"] += 10                                 # its flat faces all look forward
SC = bk.spec("bus_arboc", 1.30, BACK, [(2.22, 1.25), (2.80, 1.25), (2.90, 1.22), (2.97, 1.12), (3.00, 0.96)], o=O, W=1.25)
SB = bk.spec("bus_arboc", BACK, L, [(0.40, 1.25), (2.80, 1.25), (2.90, 1.22), (2.97, 1.12), (3.00, 0.96)], o=O, W=1.25)
LO = [(0.3, 0.74), (0.9, 0.82), (1.5, 0.80), (2.35, 0.68), (3.2, 0.54), (4.0, 0.50), (4.8, 0.58), (5.6, 0.74), (6.4, 0.86), (L, 0.90)]
HI = [(0.3, 1.00), (0.9, 1.12), (1.5, 1.10), (2.35, 0.98), (3.2, 0.82), (4.0, 0.78), (4.8, 0.88), (5.6, 1.06), (6.4, 1.20), (L, 1.26)]
WHEEL = dict(r=0.38, arch=0.47, zb=0.40)


def van(P):
    """Express nose, hood, windscreen and cab doors."""
    E = End(SV, True, [(0.72, 0.0), (0.93, 0.07), (1.0, 0.26), (1.0, BACK)],
            [(0.40, 0.02), (0.62, 0.0), (1.02, 0.02), (1.16, 0.12), (1.32, 1.00), (2.30, 1.75)])
    E.shell(P, lambda i, k: ck.GLASS if k == 4 and i < 2 else WHITE)
    E.band(P.md, -0.80, 0.80, 0.62, 1.03, FRAME, 0.006)
    E.band(P.md, -0.80, 0.80, 0.84, 0.90, ck.CHROME, 0.014)
    for z in (0.67, 0.72, 0.77, 0.94, 0.99):
        E.band(P.hi, -0.46, 0.46, z, z + 0.012, ("grey_mid", ps.ONE), 0.010)
    for s in (-1, 1):
        E.band(P.md, *sorted((s * 0.52, s * 0.88)), 0.90, 1.03, bp.CLEAR, 0.018)
        E.band(P.hi, *sorted((s * 0.60, s * 0.74)), 0.92, 1.01, FRAME, 0.022)
        E.band(P.md, *sorted((s * 0.52, s * 0.88)), 0.73, 0.82, bb.ORANGE, 0.018)
        q = lambda d, z: (s * (width(SV, z) + 0.008), Y(SV, d), z)
        ps.face(P.md, [q(1.38, 1.42), q(2.02, 1.42), q(2.02, 2.12), q(1.78, 2.12)], GLASS, (s, 0, 0))
        bk.strip(P.hi, SV, s, 1.92, 2.04, 1.16, 1.21, FRAME, 0.02)
        for d in (1.32, 2.12):
            bk.strip(P.hi, SV, s, d, d + 0.012, 0.52, 1.14, FRAME, 0.010)
        bp.mirror(P.hi, SV, s, (-0.12, 1.40, 1.46), (0.24, 1.18, 1.80), h=0.40, w=0.20)
    wave(P, SV, 0.27, 1.95, LO, HI)
    bb.bumper(P, E, 0.38, 0.60, 0.14, E.u[3])
    E.band(P.md, -0.90, 0.90, 0.42, 0.56, bp.STEEL, 0.150)
    bp.wipers(P.hi, E, 1.36, (-0.45, 0.10), (0.42, 0.42), 0.10)
    ps.box(P.hi, -0.62, 0.62, Y(SV, -0.46), Y(SV, -0.42), 0.60, 0.64, bp.STEEL, bottom=True)        # bike rack, folded low
    ps.box(P.hi, -0.62, 0.62, Y(SV, -0.24), Y(SV, -0.20), 0.60, 0.64, bp.STEEL, bottom=True)
    for x in (-0.6, -0.2, 0.2, 0.6):
        bk.rod(P.hi, (x, Y(SV, -0.46), 0.62), (x, Y(SV, -0.10), 0.62), 0.03, bp.STEEL)
    for x in (-0.60, 0.60):
        bk.rod(P.hi, (x, Y(SV, -0.44), 0.62), (x, Y(SV, -0.44), 1.35), 0.02, ("white", (1.0, 0.42, 0.10)))


def cap(P):
    """White moulded cap over the cab: sign window, round amber lamps on pods, the red swoosh with the number."""
    E = End(SC, True, [(0.70, 0.0), (0.98, 0.09), (1.16, 0.30), (1.25, 0.70), (1.25, BACK - 1.30)],
            [(2.22, 0.30), (2.34, 0.06), (2.48, 0.0), (2.80, 0.0), (2.90, 0.08), (2.97, 0.28), (3.00, 0.55)])
    E.shell(P, lambda i, k: WHITE, top=WHITE)
    ps.face(P.md, [E.at(u, 2.22) for u in E.u[1:]] + [E.at(-u, 2.22) for u in E.u[:0:-1]], WHITE, (0, 0, -1))
    e = E.u[-1]
    for s in (-1, 1):
        lo, hi = [(0.98, 2.36), (1.25, 2.50), (1.7, 2.62), (e, 2.62)], [(0.98, 2.40), (1.25, 2.74), (1.7, 2.80), (e, 2.80)]
        fl = lambda ks: sorted((s * u, z) for u, z in ks)
        E.band(P.md, *sorted((s * 0.98, s * e)), fl(lo), fl(hi), RED)
        E.disc(P.md, s * 1.02, 2.62, 0.13, WHITE, 10, 0.05)
        E.disc(P.hi, s * 1.02, 2.62, 0.095, FRAME, 10, 0.055)
        E.disc(P.hi, s * 1.02, 2.62, 0.070, bb.ORANGE, 10, 0.060)
        bt.text(P.hi, "1369", (s * 1.264, Y(SC, 2.12), 2.65), 0.12, FACE[s], WHITE)
    E.band(P.md, -0.80, 0.80, 2.42, 2.74, FRAME, 0.008)
    bk.sign(P.md, SC, "front", (0.0, 1.30, 2.58), (0, -1), 1.40, 0.23)
    bt.text(P.hi, "1369", E.at(0.62, 2.80, 0.012), 0.07, bb.FWD, RED)
    bt.access(P.hi, E.at(-0.68, 2.80, 0.020), bb.FWD, 0.10)


def box(P):
    e = L - 0.16
    hull(P, SB, BACK, e, WHITE, [WHITE] * 2, WHITE, (WHITE, None))
    door = (2.50, 3.45)
    wave(P, SB, BACK, e, LO, HI, [door])
    for s in (-1, 1):
        # the moulding that widens the cab to the box
        for z0, z1, look in ((0.42, 0.68, TAUPE), (0.68, 0.98, RED), (0.98, 2.24, WHITE)):
            bk.wall(P.md, SB, (s * 1.0, 1.95), (s * 1.25, BACK), z0, z1, look, 0.001)
        bk.wall(P.hi, SB, (s * 1.05, 2.05), (s * 1.18, 2.23), 1.45, 2.10, GLASS, 0.008)
        bk.strip(P.md, SB, s, 3.75, e, [(3.75, 2.79), (4.15, 2.58), (L, 2.58)], 2.80, RED)
        q = lambda d, z: (s * (width(SB, z) + 0.005), Y(SB, d), z + 0.003)
        ps.face(P.md, [q(3.75, 2.80), q(e, 2.80), q(e, 2.90), q(3.95, 2.90)], RED, (s, 0, 0.2))
        bt.text(P.hi, "calgarytransit.com", on(SB, s, 6.6, 2.62), 0.11, FACE[s], WHITE)
        bt.city_tag(P.hi, on(SB, s, 2.60, 2.66), FACE[s], 0.20)
        for d0 in (3.55, 3.95, 4.35, 4.75, 6.25, 6.65, 7.05) + ((2.45, 2.80, 3.15) if s > 0 else ()):
            bk.strip(P.hi, SB, s, d0, d0 + 0.20, 0.42, 0.47, ck.TAIL, 0.009)
        bk.strip(P.hi, SB, s, 6.35, 7.35, 0.50, 0.74, FRAME, 0.010)
        bp.markers(P.hi, SB, s, [(4.9, 1.22, MARK_A), (7.5, 1.32, ck.TAIL)])
    bp.windows(P, SB, 1, [2.42, 2.95, 4.00, 5.05, 6.10, 7.25], 1.42, 2.44, band=False, transom=2.18)
    bp.windows(P, SB, KERB, [3.50, 4.45, 5.40, 6.35, 7.30], 1.42, 2.44, band=False, transom=2.18)
    bp.door(P, SB, *door, 0.44, 2.44, foot=WHITE)
    bk.sign(P.md, SB, "side", (KERB * 1.25, 3.98, 2.29), (-1, 0), 0.80, 0.16)
    rear(P)


def rear(P):
    E = End(SB, False, [(1.05, 0.0), (1.20, 0.05), (1.25, 0.16)],
            [(0.40, 0.0), (0.62, 0.0), (2.80, 0.04), (2.90, 0.08), (2.97, 0.14), (3.00, 0.15)])
    E.shell(P, lambda i, k: WHITE, top=WHITE)
    bb.wave_rear(P, E, 0.90, 0.20, 0.36)
    E.band(P.md, -0.68, 0.68, 1.62, 2.34, FRAME, 0.008)
    E.band(P.md, -0.62, 0.62, 1.68, 2.28, GLASS, 0.012)
    bk.sign(P.md, SB, "rear", (-0.36, L - 0.03, 2.16), (0, 1), 0.40, 0.20)
    bt.text(P.hi, "1369", E.at(0.12, 2.44, 0.012), 0.12, bb.AFT, RED)
    bt.city_tag(P.hi, E.at(0.04, 1.42, 0.012), bb.AFT, 0.20)
    bp.lamp_column(P, E, 0.98, [(1.02, ck.TAIL), (1.24, bb.LAMP_A), (1.46, ck.TAIL)], 0.075)
    bb.roof_lamps(P, E, 2.74, ck.TAIL, 0.95)
    bt.plate(P.hi, E.at(0.78, 0.80, 0.012), bb.AFT)
    bb.bumper(P, E, 0.38, 0.58, 0.10, E.u[3])
    for u in (-0.85, -0.45, -0.05, 0.35, 0.75):
        E.band(P.hi, u, u + 0.2, 0.46, 0.51, ck.TAIL, 0.108)


def arboc(P):
    van(P)
    cap(P)
    box(P)
    bp.wheels(P, SV, (0.95,), W=1.0, duals=(False,), lip=TAUPE, **WHEEL)
    bp.wheels(P, SB, (5.55,), W=1.25, duals=(True,), lip=WHITE, **WHEEL)
    bp.flap(P, SV, 0.95, 0.38)
    bp.flap(P, SB, 5.55, 0.38)
    ps.box(P.lo_only, -1.0, 1.0, Y(SV, 0), Y(SV, BACK), 0, 1.16, WHITE)
    bk.lo(P, SB, [0, 0.42, 0.72, 1.02, 1.42, 2.44, 3.0], [BLACK, TAUPE, RED, WHITE, GLASS, WHITE],
          [None, None, None, WHITE, GLASS, WHITE], [BLACK, TAUPE, RED, WHITE, GLASS, WHITE], d0=1.5)
