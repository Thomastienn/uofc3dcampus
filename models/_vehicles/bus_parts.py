"""Fittings of the buses (build_bus.py): windows, doors, wheels with their arches, mirrors, bike rack, wipers, roof
units and lamp columns. d = metres back from the front bumper, z up (bus_kit)."""

import math

import carkit as ck
import propshapes as ps

import bus_kit as bk
from bus_ends import smooth
from bus_kit import BLACK, FRAME, GLASS, KERB, RED, WHITE, Y

YELLOW = ("white", (0.95, 0.78, 0.10))
RIM = ("white", (0.80, 0.80, 0.78))
STEEL = ("metal_light", (0.85, 0.85, 0.85))
CLEAR = ("metal_light", ps.ONE)


def pane(P, S, s, pts, look=GLASS, out=0.012, r=0.06):
    """Glass [(d, z)] on side s; hi cuts the corners round."""
    x = s * S["W"]
    bk.sidepoly(P.md_only, S, x, pts, look, out)
    cut = []
    for i, p in enumerate(pts):
        for q in (pts[i - 1], pts[(i + 1) % len(pts)]):
            k = r / math.hypot(q[0] - p[0], q[1] - p[1])
            cut.append((p[0] + k * (q[0] - p[0]), p[1] + k * (q[1] - p[1])))
    bk.sidepoly(P.hi, S, x, cut, look, out)


def windows(P, S, s, cuts, lo, hi, frame=0.045, band=True, transom=None):
    """Panes between consecutive cuts [d, ...] from lo(d) to hi over a black band (band) or each in its own black
    frame; transom: height of the bar under the opening vents (hi)."""
    if band:
        bk.strip(P.md, S, s, cuts[0], cuts[-1], lo, hi, FRAME, 0.007)
    for a, b in zip(cuts, cuts[1:]):
        if not band:
            pane(P, S, s, [(a + 0.03, bk.pl(lo, a)), (b - 0.03, bk.pl(lo, b)), (b - 0.03, hi), (a + 0.03, hi)], FRAME, 0.007, 0.10)
        e = frame + (0.03 if not band else 0)
        mid = [] if isinstance(lo, (int, float)) else [(d, z + 0.05) for d, z in lo if a + 2 * e < d < b - 2 * e]
        pane(P, S, s, [(a + e, bk.pl(lo, a) + 0.05), *mid, (b - e, bk.pl(lo, b) + 0.05), (b - e, hi - 0.05), (a + e, hi - 0.05)])
        if transom:
            bk.strip(P.hi, S, s, a + e, b - e, transom, transom + 0.025, FRAME, 0.014)


def door(P, S, d0, d1, z0, z1, frame=FRAME, foot=None, lower=0.46):
    """Two-leaf door: black frame, a tall and a low pane per leaf, yellow step edge and grab rails; foot: colour of the
    leaves below the tall panes."""
    bk.strip(P.md, S, KERB, d0, d1, z0, z1, frame, 0.009)
    if foot:
        bk.strip(P.md, S, KERB, d0 + 0.05, d1 - 0.05, z0 + 0.06, z0 + lower + 0.12, foot, 0.011)
    m = (d0 + d1) / 2
    for a, b, grab in ((d0 + 0.07, m - 0.045, 1), (m + 0.045, d1 - 0.07, -1)):
        pane(P, S, KERB, [(a, z0 + lower + 0.09), (b, z0 + lower + 0.09), (b, z1 - 0.08), (a, z1 - 0.08)], out=0.014, r=0.04)
        bk.strip(P.hi, S, KERB, a, b, z0 + 0.12, z0 + lower, GLASS, 0.014)
        za, zb = (1.22, 1.38)[::grab]
        bk.wall(P.hi, S, (-S["W"], a + 0.03), (-S["W"], b - 0.03), (za, zb), (za + 0.035, zb + 0.035), YELLOW, 0.017)
    bk.strip(P.hi, S, KERB, m - 0.012, m + 0.012, z0, z1, BLACK, 0.017)
    bk.strip(P.hi, S, KERB, d0 + 0.02, d1 - 0.02, z0 - 0.02, z0 + 0.04, YELLOW, 0.017)


def _wheel(B, S, s, d, n, x, r, dish, hi):
    """Tyre with its outer face at x; hi: shoulder, pale rim with hand holes, hub (front) or deep dish (dual rears)."""
    y = Y(S, d)
    ring = lambda xx, rr: ps.circle((xx, y, r), rr, n, "x", -n / 4)
    xo = s * x
    low = lambda i: min(ring(xo, r)[i][2], ring(xo, r)[(i + 1) % n][2]) < 0.8 * r        # the tread above is in the body
    skip = lambda k, i: ck.TYRE if i < 0 or low(i) else None
    if not hi:
        ps.xcyl(B, y, r, r, *sorted((xo, xo - s * 0.28)), skip, n, (s < 0, s > 0), -n / 4)
        ps.face(B, ps.circle((xo + s * 0.006, y, r), 0.56 * r, 8, "x"), RIM, (s, 0, 0))
        return
    rings = [(xo - s * 0.16, r), (xo, 0.98 * r), (xo + s * 0.006, 0.60 * r)]
    rings += [(xo - s * 0.001, 0.50 * r)] if dish else [(xo + s * 0.020, 0.32 * r)]
    for k, (a, b) in enumerate(zip(rings, rings[1:])):
        A, C = ring(*a), ring(*b)
        lk = ck.TYRE if k < 2 else RIM
        for i in range(n):
            j = (i + 1) % n
            if k == 0 and not low(i):
                continue
            mid = [(A[i][t] + A[j][t]) / 2 for t in range(3)]
            face = (0, mid[1] - y, mid[2] - r) if k == 0 else (s, 0, 0)
            smooth(ps.face(B, [A[i], A[j], C[j], C[i]], lk, face))
    ps.face(B, ring(*rings[-1]), ("grey_mid", (0.9, 0.9, 0.88)) if dish else RIM, (s, 0, 0))
    if dish:
        ps.face(B, ps.circle((xo + s * 0.004, y, r), 0.17 * r, 8, "x"), ck.TRIM, (s, 0, 0))
        return
    for i in range(8):                                       # hand holes and the hub cap
        a = 2 * math.pi * i / 8
        ps.face(B, ps.circle((xo + s * 0.022, y + 0.42 * r * math.cos(a), r + 0.42 * r * math.sin(a)), 0.06 * r, 3, "x"), ck.WELL, (s, 0, 0))
    ps.face(B, ps.circle((xo + s * 0.026, y, r), 0.17 * r, 8, "x"), ck.TRIM, (s, 0, 0))


def wheels(P, S, axles, r=0.49, arch=0.60, lip=BLACK, W=None, zb=0.33, duals=None):
    """Wheels on the d axles; the first is a front wheel with a hub, the rest are deep-dished duals (duals overrides).
    The arch is a dark opening with a rubber lip standing out over the tyre."""
    W = W or S["W"]
    for k, d in enumerate(axles):
        dish = k > 0 if duals is None else duals[k]
        a0 = math.asin((zb - r) / arch)
        for s in (-1, 1):
            for B, n, m, hi in ((P.md_only, 8, 5, False), (P.hi, 16, 9, True)):
                _wheel(B, S, s, d, n, W + 0.022, r, dish, hi)
                ang = [a0 + (math.pi - 2 * a0) * i / m for i in range(m + 1)]
                arc = lambda R, x: [(s * x, Y(S, d) + R * math.cos(t), r + R * math.sin(t)) for t in ang]
                ps.face(B, arc(arch, W + 0.015), ck.WELL, (s, 0, 0))
                if hi:
                    inn, out, back = arc(arch - 0.015, W + 0.045), arc(arch + 0.045, W + 0.04), arc(arch + 0.06, W)
                    for i in range(m):
                        ps.face(B, [inn[i], inn[i + 1], out[i + 1], out[i]], lip, (s, 0, 0))
                        c = [b - a for a, b in zip((0, Y(S, d), r), out[i])]
                        ps.face(B, [out[i], out[i + 1], back[i + 1], back[i]], lip, (s, c[1], c[2]))


def flap(P, S, d, r=0.49):
    """Mud flaps behind the wheels at d."""
    for s in (-1, 1):
        x = sorted((s * (S["W"] - 0.30), s * (S["W"] - 0.01)))
        y = Y(S, d + r + 0.10)
        ps.face(P.hi, [(x[0], y, 0.12), (x[1], y, 0.12), (x[1], y, 0.34), (x[0], y, 0.34)], BLACK, (0, 1, 0))


def mirror(B, S, s, foot, tip, h=0.36, w=0.17, look=BLACK):
    """Mirror hanging from `tip` on an arm from `foot` ((x out from the side, d, z) each)."""
    q = lambda p: (s * (S["W"] + p[0]), Y(S, p[1]), p[2])
    a, b = q(foot), q(tip)
    bk.rod(B, a, b, 0.035, look)
    prof = [(-0.05, 0.0), (0.03, 0.02), (0.06, -0.03), (0.06, 0.03 - h), (0.02, -h), (-0.05, 0.02 - h)]
    ps.solid(B, [[(b[0] + x, b[1] + y, b[2] + z) for y, z in prof] for x in (-w / 2, w / 2)], look, (True, True))
    ps.face(B, [(b[0] + x, b[1] + 0.064, b[2] + z) for x, z in ((-0.4 * w, -0.05), (0.4 * w, -0.05), (0.4 * w, 0.05 - h), (-0.4 * w, 0.05 - h))],
            CLEAR, (0, 1, 0))


def rack(B, S, look=STEEL, z0=0.62, x=0.62, d=-0.14):
    """Two-bike rack folded up against the front: two trays with wheel hoops and the uprights between them."""
    q = lambda u, dd, z: (u, Y(S, d + dd), z)
    t = 0.028
    for z in (z0, z0 + 0.09, z0 + 0.40, z0 + 0.49):
        bk.rod(B, q(-x, 0, z), q(x, 0, z), t, look)
    for s in (-1, 1):
        for z in (z0, z0 + 0.40):
            bk.rod(B, q(s * x, 0, z), q(s * (x + 0.05), -0.05, z + 0.045), t, look)
            bk.rod(B, q(s * (x + 0.05), -0.05, z + 0.045), q(s * x, 0, z + 0.09), t, look)
        bk.rod(B, q(s * 0.24, 0.01, z0 - 0.10), q(s * 0.24, 0.01, z0 + 0.52), t, look)
        bk.rod(B, q(s * 0.24, 0.02, z0 - 0.08), q(s * 0.24, 0.14, z0 - 0.14), 0.04, BLACK)
    ps.box(B, -0.10, 0.10, Y(S, d - 0.015), Y(S, d + 0.02), z0 - 0.12, z0 - 0.05, YELLOW, bottom=True)


def wipers(B, E, z, feet, dx, dz):
    """Wiper arms resting on the windscreen from their feet (u), each leaning dx along and dz up."""
    for u, k in zip(feet, dx):
        E.poly(B, [(u - 0.018, z), (u + 0.018, z), (u + k + 0.018, z + dz), (u + k - 0.018, z + dz)], BLACK, 0.02)


def ac_unit(P, S, d0, d1, zt, w=0.78, zb=3.0, front=RED, fans=4):
    """Roof air conditioner: white box, coloured front, a row of fans between condenser grilles on top (hi)."""
    bk.pod(P.md, S, d0, d1, zt, w, ramp=0.06, zb=zb)
    bk.wall(P.hi, S, (-w + 0.06, d0 - 0.001), (w - 0.06, d0 - 0.001), zb + 0.05, zt - 0.05, front, 0.02)
    top = lambda x0, x1, a, b, look, k: ps.face(P.hi, [(x0, Y(S, a), zt + k), (x1, Y(S, a), zt + k), (x1, Y(S, b), zt + k), (x0, Y(S, b), zt + k)], look, (0, 0, 1))
    m = (d0 + d1) / 2
    for j in range(5):
        for s in (-1, 1):
            a = m - 0.62 + 0.28 * j
            top(*sorted((s * 0.26, s * (w - 0.14))), a, a + 0.12, ck.TRIM, 0.004)
    for j in range(fans):
        ps.face(P.hi, ps.circle((0, Y(S, m - 0.48 + 0.96 * j / max(1, fans - 1)), zt + 0.006), 0.15, 6), BLACK, (0, 0, 1))


def fairing(P, S, d0, d1, zt, ramp=1.6, look=RED, back=True):
    """Xcelsior roof-edge fairings: a red skirt on both sides, rising out of the front dome over `ramp` metres."""
    for s in (-1, 1):
        def ring(d, f):
            z = 2.90 + (zt - 2.90) * f
            return [(s * x, Y(S, d), zz) for x, zz in ((1.272, 2.89), (1.272 - 0.10 * f, 2.90 + 0.72 * (z - 2.90)), (1.272 - 0.16 * f, z - 0.02 * f),
                                                       (1.272 - 0.22 * f, z), (1.02, 2.98))]
        st = ([(d0, 0.12), (d0 + 0.35 * ramp, 0.42), (d0 + 0.7 * ramp, 0.86), (d0 + ramp, 1.0)] if ramp else [(d0, 1.0)]) + [(d1, 1.0)]
        for B, stations in ((P.hi, st), (P.md_only, st[:1] + st[-2:] if ramp else st)):
            n0 = len(B.bm.faces)
            ps.solid(B, [ring(*t) for t in stations], lambda k, i: None if i == 4 else look, (True, back))
            B.bm.faces.ensure_lookup_table()
            smooth(*[f for f in B.bm.faces[n0:] if len(f.verts) == 4])


def fairing_text(B, S, s, d, look, txt, h, zt, weight=0.02):
    """Text on the leaning outer face of a fairing."""
    import bus_text as bt
    z0, k = 2.90 + 0.18 * (zt - 2.90), 0.10 / (0.72 * (zt - 2.90))      # the face leans in k per metre up
    ln = math.hypot(1, k)
    at = (s * (1.272 - k * (z0 - 2.90) + 0.006), Y(S, d), z0)
    bt.text(B, txt, at, h, (0, s, 0), look, up=(-s * k / ln, 0, 1 / ln), weight=weight)


def slats(B, S, s, d0, d1, z0, z1, n, look=BLACK, out=0.012, gap=0.5):
    """Louvres on side s: n dark slots."""
    p = (z1 - z0) / n
    for j in range(n):
        bk.strip(B, S, s, d0, d1, z0 + j * p, z0 + (j + gap) * p, look, out)


def markers(B, S, s, spots):
    """Small amber or red marker lamps [(d, z, look)] on side s."""
    for d, z, look in spots:
        bk.strip(B, S, s, d - 0.05, d + 0.05, z - 0.022, z + 0.022, look, 0.016)


def lamp_column(P, E, u, lamps, r=0.10):
    """Round rear lamps [(z, look)] on both corners of End E, each in a dark bezel (hi)."""
    for s in (-1, 1):
        for z, look in lamps:
            E.disc(P.md_only, s * u, z, r, look, 4)
            E.disc(P.hi, s * u, z, r + 0.02, BLACK, 8, 0.008)
            E.disc(P.hi, s * u, z, r, look, 8, 0.013)
