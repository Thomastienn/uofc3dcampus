"""ARBOC Freedom community shuttle for build_bus.py: a Chevrolet Express 4500 cutaway (white van nose and cab, black
grille) carrying a low-floor box body with a red cap over the cab holding the route sign. Single front wheels, dual
rear wheels. 7.8 m long, 2.5 m wide, 3.0 m tall (local/refs/calgary_buses.md); d = metres back from the bumper."""

import carkit as ck
import propshapes as ps

import bus_body as bb
import bus_kit as bk
from bus_kit import BAND, BLACK, KERB, RED, TAUPE, WHITE

L, O = 7.8, 3.9
WHEEL = dict(r=0.37, tw=0.22, arch=0.44)
SV = bk.spec("bus_arboc", [(0.0, 0.42, 0.95, 0.92), (0.14, 0.38, 1.08, 0.98), (0.40, 0.36, 1.18, 1.0),
                           (2.35, 0.36, 1.24, 1.0)], (0.95,), o=O, W=1.0, shoulder=1.12, **WHEEL)
SB = bk.spec("bus_arboc", [(2.35, 0.42, 3.0, 1.0), (7.62, 0.42, 3.0, 1.0), (L, 0.46, 2.95, 0.96)], (5.45,), o=O,
             W=1.25, shoulder=2.90, **WHEEL)
SF = dict(SV, yc=SV["yc"] + 10)               # SV with everything on its end faces facing forward (the cap's face)
WB = [(2.35, 0.85), (4.2, 0.85), (6.2, 1.12), (7.62, 1.16)]   # waist band bottom, rising towards the back
WT = [(d, z + 0.31) for d, z in WB]
Y = lambda d: d - O


def van(P):
    """Express nose and cab: hood sloping up to the windscreen, white cab sides with a window, red waist band and a
    taupe door bottom, black grille, lamps, bumper, mirrors on arms."""
    last = len(SV["st"]) - 1
    ck.body(P.md, SV, lambda k, i: None if k == last else ck.TRIM if i == 0 else WHITE)
    cab = [ck.rect(1.20, Y(1.20), Y(2.35), 0.95), ck.rect(2.22, Y(1.85), Y(2.35), 0.95)]
    ps.solid(P.md, cab, lambda k, i: BAND if i == 0 else None if i == 2 else WHITE)
    for s in (-1, 1):
        bk.sidepoly(P.md, SV, s * 0.95, [(1.45, 1.50), (2.28, 1.50), (2.28, 2.10), (1.80, 2.10)], BAND)
        bk.strip(P.md, SV, s, 0.40, 2.35, 0.85, 1.10, RED)
        bk.strip(P.md, SV, s, 1.40, 2.35, 0.50, 0.85, TAUPE)
    bk.end(P.md, SV, 0, -0.45, 0.45, 0.62, 0.88, BLACK)
    for s in (-1, 1):
        bk.end(P.md, SV, 0, *sorted((s * 0.52, s * 0.84)), 0.70, 0.88, ck.HEAD, 0.006)
    ps.box(P.md, -0.95, 0.95, Y(-0.08), Y(0.05), 0.40, 0.56, ck.TRIM, bottom=True)
    ps.box(P.hi, -0.40, 0.40, Y(-0.095), Y(-0.07), 0.44, 0.52, ck.CHROME, bottom=True)
    bk.mirrors(P.hi, SV, d=1.25, z=1.95, reach=0.42, ahead=0.05, h=0.30)


def cap(P):
    """Red cap over the cab: the front route sign and amber clearance lamps on its face."""
    prof = [(1.65, 2.26), (2.36, 2.26), (2.36, 2.99), (1.80, 2.99), (1.65, 2.88)]
    ps.solid(P.md, [[(x, Y(d), z) for d, z in prof] for x in (-1.22, 1.22)], lambda k, i: None if i == 1 else RED,
             (True, True))
    bk.sign(P.md, SV, "front", (0.0, 1.65, 2.55), (0, -1), 1.70, 0.24)
    for s in (-1, 1):
        bk.end(P.md, SF, 1.65, *sorted((s * 1.0, s * 1.14)), 2.76, 2.84, ck.AMBER, 0.006)


def box(P):
    bb.shell(P, SB, front=WHITE)
    bb.sides(P, SB, dict(bands=[(2.35, 7.62, 0.45, WB, TAUPE), (2.35, 7.62, WB, WT, RED), (4.1, 7.62, 2.62, 2.88, RED)],
                         win={KERB: [(3.45, 7.35)], 1: [(2.45, 7.35)]}, wlo=1.55, whi=2.50,
                         doors=[(2.45, 3.35)], door_z=(0.45, 2.50)))
    bk.sign(P.md, SB, "side", (KERB * SB["W"], 3.96, 2.39), (-1, 0), 0.90, 0.18)
    bk.end(P.md, SB, L, -0.92, 0.92, 1.62, 2.62, BAND)
    bk.sign(P.md, SB, "rear", (0.0, L, 2.48), (0, 1), 0.40, 0.20)
    bk.wrap(P.md, SB, False, 0.47, 0.70, BLACK)
    bk.wrap(P.md, SB, False, 0.70, 1.16, TAUPE)
    bk.wrap(P.md, SB, False, 1.16, 1.47, RED)
    bb.tail_stack(P, SB, 0.78, 1.28, x0=0.96, x1=1.12)
    bb.bumper(P, SB, False, 0.46, 0.68)


def arboc(P):
    van(P)
    cap(P)
    box(P)
    bk.wheels(P, SV)
    bk.wheels(P, SB)
    ck.wheels(P.hi, SB, 12, 5, hub=False, w=SB["W"] - 0.27, arch=False, full=True)     # inner rear duals
    ps.box(P.lo_only, -1.0, 1.0, Y(0), Y(2.35), 0, 1.16, WHITE)
    bk.lo(P, SB, [0, 0.45, 0.85, 1.16, 1.55, 2.50, 3.0], [BLACK, TAUPE, RED, WHITE, BAND, RED],
          [None, None, None, WHITE, BAND, RED], [BLACK, TAUPE, TAUPE, RED, BAND, WHITE])
