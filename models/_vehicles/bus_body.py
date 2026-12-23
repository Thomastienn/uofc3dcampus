"""The faces of the big buses for build_bus.py: fronts and rears of the Nova LFS, the New Flyer Xcelsior (XD40, XD60) and the
old New Flyer D40LF, on the curved Ends of bus_ends.py. Read off the photos listed in SOURCES.md."""

import carkit as ck
import propshapes as ps

import bus_kit as bk
import bus_parts as bp
import bus_text as bt
from bus_ends import End
from bus_kit import BLACK, FRAME, GLASS, RED, TAUPE, WHITE, Y

FWD, AFT = (1, 0, 0), (-1, 0, 0)               # reading direction of text on the front (seen from ahead) and the rear
LAMP_R, LAMP_A, LAMP_W = ck.TAIL, ("white", (1.0, 0.50, 0.05)), bp.CLEAR
ORANGE = ("white", (1.0, 0.60, 0.10))


def bumper(P, E, z0, z1, depth, u1):
    """Black bumper wrapped round the corners to arc length u1, standing `depth` proud."""
    us = [u for u in E.u if u < u1] + [u1]
    us = [-u for u in us[:0:-1]] + us
    out = lambda u: depth if abs(u) < u1 - 1e-6 else 0.012
    for a, b in zip(us, us[1:]):
        q = lambda z, k=0.0: (E.at(a, z, out(a) - k), E.at(b, z, out(b) - k))
        n = E.normal((a + b) / 2)
        lo0, lo1 = q(z0)
        hi0, hi1 = q(z1)
        ps.face(P.md, [lo0, lo1, hi1, hi0], BLACK, n)
        ps.face(P.hi, [hi0, hi1, *q(z1 + 0.02, depth)[::-1]], BLACK, (0, 0, 1))
        ps.face(P.hi, [lo0, lo1, *q(z0, depth)[::-1]], BLACK, (0, 0, -1))


def roof_lamps(P, E, z, look, wide=1.02):
    """Clearance lamps over the face: three in the middle, one at each end."""
    for u in (-wide, -0.17, 0.0, 0.17, wide):
        E.band(P.hi, u - 0.05, u + 0.05, z - 0.02, z + 0.02, look, 0.015)


# ---------------------------------------------------------------- fronts ----
CURVE = [(0.72, 0.0), (1.00, 0.06), (1.17, 0.17), (1.27, 0.38)]
NOVA_SEC = [(0.33, bk.W), (2.76, bk.W), (2.88, 1.28), (2.99, 1.22), (3.06, 1.10), (3.08, 0.98)]


def nova_front(P, S, no, post, dome, rack):
    """One-piece windscreen wrapping the corners up to the sign band, round lamps in pale bezels, the red bib running
    down to a point over the taupe corners. post: the pillars' colour, dome: the roof front's."""
    E = End(S, True, CURVE + [(bk.W, 0.70)], [(0.33, 0.05), (0.62, 0.02), (1.10, 0.0), (2.38, 0.09), (2.76, 0.12), (2.88, 0.16),
                                              (2.99, 0.28), (3.06, 0.46), (3.08, 0.66)])
    c = E.u[4]                                                        # where the glass ends and the pillar starts
    E.shell(P, lambda i, k: (dome if k >= 4 else RED if k < 2 else post if i == 4 else GLASS), top=dome)
    bib = [(-1.36, 0.92), (-0.95, 0.78), (-0.45, 0.66), (0.0, 0.62), (0.45, 0.66), (0.95, 0.78), (1.36, 0.92)]
    E.band(P.md, -E.u[5], E.u[5], 0.34, [(-E.u[5], 0.92)] + bib + [(E.u[5], 0.92)], TAUPE)
    E.band(P.hi, -c, c, 2.355, 2.385, FRAME, 0.010)
    bk.sign(P.md, S, "front", (0.0, 0.112, 2.57), (0, -1), 1.62, 0.24)
    for s in (-1, 1):
        E.disc(P.md, s * 0.93, 0.86, 0.125, ("white", (0.85, 0.85, 0.83)), 10, 0.030)
        E.disc(P.hi, s * 0.93, 0.86, 0.100, BLACK, 12, 0.036)
        E.disc(P.hi, s * 0.93, 0.86, 0.060, bp.CLEAR, 8, 0.040)
        E.disc(P.hi, s * 1.02, 1.03, 0.045, ORANGE, 8, 0.030)
    bumper(P, E, 0.30, 0.60, 0.10, E.u[4] + 0.10)
    roof_lamps(P, E, 2.83, ORANGE)
    bp.wipers(P.hi, E, 1.12, (-0.50, 0.12), (0.55, 0.55), 0.16)
    bt.text(P.hi, no, E.at(0, 0.84, 0.012), 0.13, FWD, WHITE)
    bt.access(P.hi, E.at(-0.93, 2.50, 0.045), FWD)
    bp.mirror(P.hi, S, bk.KERB, (-0.06, 0.45, 2.52), (0.22, 0.02, 2.36))
    bp.mirror(P.hi, S, 1, (-0.02, 0.62, 1.62), (0.18, 0.42, 1.98))
    bp.rack(P.hi, S, rack, z0=0.66)
    return E


XCEL_SEC = [(0.33, bk.W), (2.74, bk.W), (2.88, 1.285), (2.96, 1.24), (3.00, 1.14), (3.01, 1.02)]


def xcel_front(P, S, no):
    """Squarer face: windscreen with a red pillar outside it, black sign band under the red brow, swept headlamps in the
    lower corners, red bib over a taupe chin, black bumper."""
    E = End(S, True, [(0.80, 0.0), (1.05, 0.05), (1.20, 0.16), (1.28, 0.36), (bk.W, 0.66)],
            [(0.33, 0.04), (0.60, 0.02), (1.08, 0.0), (2.36, 0.07), (2.74, 0.09), (2.88, 0.12), (2.96, 0.24), (3.00, 0.42), (3.01, 0.62)])
    E.shell(P, lambda i, k: RED if k < 2 or k >= 4 or i >= 3 else GLASS, top=RED)
    e = E.u[5]
    E.band(P.md, -e, e, 0.34, [(-e, 0.95), (-1.0, 0.90), (-0.55, 0.72), (0.0, 0.66), (0.55, 0.72), (1.0, 0.90), (e, 0.95)], TAUPE)
    E.band(P.md, -1.16, 1.16, 2.37, 2.72, FRAME, 0.008)
    E.band(P.hi, -0.012, 0.012, 1.10, 2.36, FRAME, 0.010)
    bk.sign(P.md, S, "front", (0.0, 0.088, 2.56), (0, -1), 1.66, 0.25)
    for s in (-1, 1):
        lo, hi = ([(0.66, 0.79), (1.02, 0.74), (1.36, 0.82)], [(0.66, 0.81), (1.02, 0.95), (1.36, 1.02)])
        fl = lambda ks, o=0.0: sorted((s * u, z + o) for u, z in ks)
        E.band(P.md, *sorted((s * 0.66, s * 1.36)), fl(lo, -0.01), fl(hi, 0.01), BLACK, 0.010)
        E.band(P.hi, *sorted((s * 0.74, s * 1.33)), fl(lo, 0.02), fl(hi, -0.02), bp.CLEAR, 0.016)
        E.disc(P.hi, s * 0.92, 0.845, 0.055, BLACK, 8, 0.020)
        E.band(P.hi, *sorted((s * 1.02, s * 1.14)), 0.66, 0.70, ORANGE, 0.012)
    bumper(P, E, 0.30, 0.58, 0.10, E.u[4])
    roof_lamps(P, E, 2.81, ORANGE)
    bp.wipers(P.hi, E, 1.10, (-0.18, 0.18), (-0.35, 0.35), 0.62)
    bt.text(P.hi, no, E.at(0, 0.78, 0.012), 0.11, FWD, ("grey_mid", (0.8, 0.8, 0.8)))
    bt.access(P.hi, E.at(-0.95, 2.50, 0.045), FWD)
    bp.mirror(P.hi, S, bk.KERB, (-0.05, 0.40, 2.60), (0.24, -0.02, 2.44))
    bp.mirror(P.hi, S, 1, (0.0, 0.66, 1.50), (0.17, 0.46, 1.98))
    bp.rack(P.hi, S, z0=0.66)
    return E


D40_SEC = [(0.36, bk.W), (2.80, bk.W), (2.90, 1.275), (2.96, 1.20), (2.98, 1.08)]


def d40_front(P, S, no, stripes):
    """Boxy white face with small rounded corners: two flat windscreens, an oval black sign window, square lamps, the
    stripes across it."""
    E = End(S, True, [(1.02, 0.0), (1.20, 0.05), (1.28, 0.14), (bk.W, 0.30)],
            [(0.36, 0.0), (2.36, 0.0), (2.80, 0.03), (2.90, 0.07), (2.96, 0.16), (2.98, 0.28)])
    E.shell(P, lambda *_: WHITE, top=WHITE)
    for a, b, look in stripes:
        E.band(P.md, -E.u[4], E.u[4], a, b, look)
    for s in (-1, 1):
        q = [(0.03, 1.38), (0.12, 1.30), (0.95, 1.30), (1.12, 1.42), (1.14, 2.20), (1.06, 2.34), (0.12, 2.34), (0.03, 2.26)]
        E.poly(P.md, [(s * min(u, 1.02), z) for u, z in q], FRAME, 0.010)
        E.poly(P.md, [(s * min(max(u, 0.07), 0.985), min(max(z, 1.345), 2.295)) for u, z in q], GLASS, 0.014)
        E.band(P.md, *sorted((s * 1.02, s * 1.14)), 1.38, 2.26, GLASS, 0.012)
        x = sorted((s * 0.62, s * 1.00))
        E.band(P.md, *x, 0.60, 0.77, ("metal_light", ps.ONE), 0.012)
        for a in (0.72, 0.90):
            E.band(P.hi, *sorted((s * (a - 0.07), s * (a + 0.07))), 0.625, 0.745, FRAME, 0.016)
            E.disc(P.hi, s * a, 0.685, 0.048, bp.CLEAR, 8, 0.020)
        E.band(P.hi, *sorted((s * 0.80, s * 1.00)), 0.80, 0.86, ORANGE, 0.014)
    oval = [(-0.98, 2.42), (0.98, 2.42), (1.04, 2.48), (1.04, 2.70), (0.98, 2.76), (-0.98, 2.76), (-1.04, 2.70), (-1.04, 2.48)]
    E.poly(P.md, [(max(-1.01, min(1.01, u)), z) for u, z in oval], FRAME, 0.022)
    bk.sign(P.md, S, "front", (0.0, -0.005, 2.59), (0, -1), 1.70, 0.24)
    bumper(P, E, 0.30, 0.54, 0.11, E.u[4])
    roof_lamps(P, E, 2.85, ORANGE)
    bp.wipers(P.hi, E, 1.32, (-0.40, 0.40), (0.30, -0.30), 0.70)
    bt.text(P.hi, no, E.at(-0.66, 1.17, 0.012), 0.10, FWD, WHITE)
    bt.access(P.hi, E.at(-1.06, 2.52, 0.016), FWD, 0.13)
    bp.mirror(P.hi, S, bk.KERB, (-0.04, 0.16, 2.42), (0.18, -0.14, 2.30))
    bp.mirror(P.hi, S, 1, (-0.02, 0.25, 1.75), (0.17, 0.05, 2.02))
    bp.rack(P.hi, S, z0=0.64)
    return E


# ---------------------------------------------------------------- rears ----
def wave_rear(P, E, edge, dip, h):
    """Red band across the rear dipping to a shallow V in the middle over taupe, as high at the corners as on the sides."""
    e = E.u[-1]
    v = lambda o, k: [(-e, edge + o), (-1.05, edge + o), (-0.6, edge + o - 0.55 * dip * k), (0, edge + o - dip * k), (0.6, edge + o - 0.55 * dip * k), (1.05, edge + o), (e, edge + o)]
    E.band(P.md, -e, e, v(0, 1), v(h, 1), RED)
    E.band(P.md, -e, e, 0.60, v(0, 1), TAUPE)


def grille(P, E, u0, u1, z0, z1, n):
    p = (z1 - z0) / n
    for j in range(n):
        E.band(P.hi, u0, u1, z0 + j * p, z0 + (j + 0.55) * p, FRAME, 0.010)
    E.band(P.md_only, u0, u1, z0, z1, ("grey_mid", ps.ONE), 0.010)


def panel_lines(P, E, us, z0, z1):
    """Shut lines of the engine door."""
    g = ("grey_mid", (0.8, 0.8, 0.8))
    for u in us:
        E.band(P.hi, u - 0.008, u + 0.008, z0, z1, g, 0.008)
    E.band(P.hi, us[0], us[-1], z1 - 0.008, z1 + 0.008, g, 0.009)


REAR = [(1.10, 0.0), (1.24, 0.04), (bk.W, 0.16)]


def rear_end(S, sec):
    zs = [z for z, _ in sec]
    lean = [0.0, 0.02, 0.05, 0.10, 0.14, 0.16]
    return End(S, False, REAR, [(0.42, 0.05), (0.60, 0.0)] + list(zip(zs[1:], [0.03 + a for a in lean])))


def nova_rear(P, S, no):
    """No rear window: slatted engine intake at the top, fleet number, route box just left of centre, three round lamps
    a side, the red wave over taupe, black bumper."""
    E = rear_end(S, NOVA_SEC)
    E.shell(P, lambda *_: WHITE, top=WHITE)
    wave_rear(P, E, 0.98, 0.18, 0.36)
    grille(P, E, -0.72, 0.72, 2.36, 2.72, 6)
    bk.sign(P.md, S, "rear", (0.18, S["d1"] - 0.0, 1.80), (0, 1), 0.40, 0.20)
    E.band(P.md, -0.05, 0.41, 1.67, 1.93, FRAME, 0.012)
    bt.text(P.hi, no, E.at(0.18, 2.06, 0.012), 0.12, AFT, bt.INK)
    bp.lamp_column(P, E, 1.02, [(1.42, LAMP_R), (1.63, LAMP_A), (1.84, LAMP_R), (1.08, LAMP_W)], 0.085)
    panel_lines(P, E, (-0.86, 0.86), 0.66, 1.55)
    bt.plate(P.hi, E.at(0.0, 0.84, 0.012), AFT)
    bt.yield_sign(P.hi, E.at(0.80, 1.80, 0.012), AFT)
    roof_lamps(P, E, 2.82, LAMP_R)
    bumper(P, E, 0.36, 0.62, 0.12, E.u[3])


def xcel_rear(P, S, no):
    """Intake slats top left, route box top right, number, four round lamps a side, the engine door, the
    red wave dipping to the plate, deep black bumper."""
    E = rear_end(S, XCEL_SEC)
    E.shell(P, lambda *_: WHITE, top=WHITE)
    wave_rear(P, E, 0.92, 0.22, 0.30)
    for a, b in ((-0.18, 0.28), (0.33, 0.86)):
        grille(P, E, a, b, 2.42, 2.70, 4)
    E.band(P.md, -0.92, -0.38, 2.38, 2.72, FRAME, 0.014)
    bk.sign(P.md, S, "rear", (-0.65, S["d1"] - 0.028, 2.55), (0, 1), 0.42, 0.21)
    bt.text(P.hi, no, E.at(0.0, 2.20, 0.012), 0.12, AFT, bt.INK)
    bp.lamp_column(P, E, 1.03, [(0.80, LAMP_W), (1.04, LAMP_R), (1.27, LAMP_A), (1.50, LAMP_R)], 0.09)
    panel_lines(P, E, (-0.88, 0.88), 0.66, 1.58)
    for s in (-1, 1):
        E.band(P.hi, *sorted((s * 0.22, s * 0.58)), 1.535, 1.56, LAMP_R, 0.012)
        E.band(P.hi, *sorted((s * 0.30, s * 0.34)), 1.12, 1.26, BLACK, 0.012)
    bt.plate(P.hi, E.at(0.0, 0.92, 0.014), AFT)
    bt.yield_sign(P.hi, E.at(0.99, 1.82, 0.012), AFT)
    roof_lamps(P, E, 2.80, LAMP_R)
    bumper(P, E, 0.34, 0.62, 0.13, E.u[3])


def d40_rear(P, S, no):
    """Flat white rear: route box in the middle between two round lamps, lamp columns, tall black bumper."""
    E = rear_end(S, D40_SEC)
    E.shell(P, lambda *_: WHITE, top=WHITE)
    E.band(P.md, -0.30, 0.30, 1.86, 2.16, FRAME, 0.012)
    bk.sign(P.md, S, "rear", (0.0, S["d1"] - 0.0, 2.01), (0, 1), 0.42, 0.21)
    for s in (-1, 1):
        E.disc(P.hi, s * 0.50, 1.98, 0.065, LAMP_R, 10)
    bp.lamp_column(P, E, 1.03, [(0.82, LAMP_W), (1.06, LAMP_R), (1.29, LAMP_A), (1.52, LAMP_R)], 0.09)
    panel_lines(P, E, (-0.88, 0.88), 0.62, 1.72)
    bt.text(P.hi, no, E.at(0.86, 2.50, 0.012), 0.12, AFT, bt.INK)
    bt.plate(P.hi, E.at(0.0, 0.84, 0.012), AFT)
    bt.yield_sign(P.hi, E.at(0.99, 1.86, 0.012), AFT)
    roof_lamps(P, E, 2.84, LAMP_R)
    bumper(P, E, 0.30, 0.58, 0.13, E.u[3])
