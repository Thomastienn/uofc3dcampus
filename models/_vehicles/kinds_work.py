"""Pickups, vans and campus service vehicles, on the dimensions and lines of the class named with each spec (Alberta's
2020s fleet); no makes or badges. Campus liveries follow photos of the real fleet (SOURCES.md). Spec keys: carshape.py."""

import propshapes as ps
import carkit as ck
import carparts as cp
import cartrim as ct
from carkit import AMBER, PANE as G, HEAD, PAINT as P_, TAIL, TRIM
from kinds_cars import K, bulbs, fogs
from kinds_suvs import SUV_MID, suv_dress

GR, LENS, CLAD = ct.GRILLE, ct.LENS, ct.CLAD
SHIELD_RED, SHIELD_GOLD, INK = ("white", (0.80, 0.06, 0.13)), ("white", (1.0, 0.77, 0.10)), ("grey_dark", (0.4, 0.4, 0.4))
STRIPE_RED, STRIPE_GOLD = ("white", (0.85, 0.26, 0.12)), ("white", (0.98, 0.80, 0.16))      # Campus Security side stripe


def bed(C):
    """Open pickup box behind the cab, drawn instead of a deck: rails, inner walls, floor, tailgate; returns the cab back's base."""
    S = C.S
    y0, (x0, _, z0), floor = S["cols"][-1][0], C.edge(S["cols"][-1][0]), S["floor"]
    top = [C.edge(y0)] + [g[-1] for g in C.grid[C.first:] if y0 + 1e-4 < g[-1][1]]
    y1 = top[-1][1] - 0.06
    if not C.lod:                                                       # md: a plain box between straight walls
        (xa, _, za), (xb, _, zb) = top[0], max(top, key=lambda p: (p[1] < y1 - 0.02, p[1]))
        for q, n in (([(xa, y0, za), (xb, y1, zb), (xb, y1, floor), (xa, y0, floor)], (-1, 0, 0)), ([(0, y1, floor), (xb, y1, floor), (xb, y1, zb), (0, y1, zb)], (0, -1, 0)),
                     ([(0, y0, floor), (xa, y0, floor), (xb, y1, floor), (0, y1, floor)], (0, 0, 1))):
            C.quad(q, TRIM, n)
        C.quad([(0, y1, zb), (xb, y1, zb), (0.80 * S["W"], S["L"][1] - 0.04, zb), (0, S["L"][1] - 0.03, zb)], C.paint, (0, 0, 1))
        C.quad([(0, y0, floor), (x0, y0, floor), (x0, y0, z0), (0, y0, z0)], C.paint, (0, 1, 0))
        return [(f * x0, y0, z0) for f in (0.0, 0.5, 0.9, 1.0)]
    k = max(i for i, p in enumerate(top) if p[0] > 0.85 * S["W"])
    side = top[:k + 1]
    inner = [(p[0] - 0.09, min(p[1], y1), p[2]) for p in side]
    for a, b, c, d in zip(side, side[1:], inner, inner[1:]):            # rail caps, then the walls
        C.quad([a, b, d, c], CLAD, (0, 0, 1))
        C.quad([c, d, (d[0], d[1], floor), (c[0], c[1], floor)], C.paint, (-1, 0, 0))
    xi = inner[0][0]
    C.quad([(0, y0, floor), (xi, y0, floor), (inner[-1][0], y1, floor), (0, y1, floor)], TRIM, (0, 0, 1))
    C.quad([(0, y1, floor), (inner[-1][0], y1, floor), inner[-1], (0, y1, inner[-1][2])], TRIM, (0, -1, 0))
    rest = top[k:]                                                      # tailgate cap
    for a, b in zip(rest, rest[1:]):
        C.quad([a, b, (b[0] * 0.98, y1, b[2]), (min(a[0], inner[-1][0]), y1, a[2])], C.paint, (0, 0, 1))
    C.quad([(0, y0, floor), (x0 - 0.02, y0, floor), (x0 - 0.02, y0, z0), (0, y0, z0)], C.paint, (0, 1, 0))
    return [(f * (x0 - 0.02 * C.lod), y0, z0) for f in (0.0, 0.5, 0.9, 1.0)]


# Full-size crew-cab pickup, 5.5 ft box (F-150 / Silverado / Ram 1500 class): 5.89 x 2.03 x 1.96 m, wheelbase 3.69 m,
# 275/65R18 tyres.
PICKUP_FULL = dict(
    md_rim=5, L=(-2.945, 2.945), W=1.0, r=0.41, R=0.475, tw=0.27, axles=(-1.99, 1.70), cw=0.03, flare=0.008, spokes=6, rim=0.66, out=0.01,
    nose=[(0, 0), (0.34, 0.01), (0.62, 0.035), (0.84, 0.09), (0.95, 0.18), (0.985, 0.34)],
    tail=[(0, 0), (0.34, 0.0), (0.62, 0.005), (0.87, 0.015), (0.96, 0.04), (0.985, 0.12)],
    front=[(0.40, 0.12), (0.58, 0.0), (0.80, 0.0), (1.13, 0.04), (1.24, 0.12)],
    back=[(0.46, 0.12), (0.62, 0.0), (0.80, 0.02), (1.24, 0.02), (1.36, 0.03)],
    side=[(-2.50, [(0.38, 0.03), (0.54, 0.0), (0.88, 0.0), (1.14, 0.01), (1.27, 0.09)]),
          (-1.12, [(0.36, 0.05), (0.50, 0.03), (0.90, 0.0), (1.18, 0.01), (1.32, 0.07)]),
          (1.05, [(0.36, 0.05), (0.50, 0.03), (0.92, 0.0), (1.20, 0.01), (1.33, 0.06)]),
          (2.60, [(0.44, 0.04), (0.58, 0.02), (0.92, 0.0), (1.22, 0.01), (1.36, 0.03)])],
    fcells=[(2, 5, 2, 3, LENS), (0, 2, 2, 3, GR), (0, 5, 0, 1, TRIM), (0, 2, 1, 2, CLAD)], rcells=[(3, 5, 2, 3, TAIL), (0, 5, 0, 2, CLAD)],
    doors=(-1.06, 0.16, 1.00), cowl=0.16, crown=0.05, bulge=0.03, deck=bed, floor=0.86,
    cols=[(-1.16, -0.46, P_), (-1.02, -0.36, G), (0.11, 0.13, K), (0.22, 0.24, G), (0.90, 0.88, P_), (1.06, 1.02, P_)], md_cols=(0, 1, 4, 5),
    roof=[(-0.48, 1.87), (-0.20, 1.92), (0.40, 1.945), (1.02, 1.92)], wr=0.74, drop=0.055, rbrow=0.0, rear=(0.14, 0.86), taper=(0.96, 0.98),
    pulls=((-0.02, 0.80), 1.09), plate=0.72, mirror=(0.26, 0.12, 0.22), mirror_look=TRIM)

# Mid-size crew-cab pickup, 5 ft box (Tacoma / Ranger / Colorado class): 5.39 x 1.90 x 1.80 m, wheelbase 3.27 m.
PICKUP_MID = dict(
    PICKUP_FULL, L=(-2.695, 2.695), W=0.94, r=0.385, R=0.45, tw=0.25, axles=(-1.80, 1.47), cw=0.055, flare=0.022, clad=CLAD,
    nose=[(0, 0), (0.34, 0.015), (0.60, 0.06), (0.82, 0.15), (0.94, 0.27), (0.985, 0.42)],
    front=[(0.38, 0.12), (0.56, 0.0), (0.72, 0.0), (0.98, 0.04), (1.10, 0.13)],
    back=[(0.44, 0.12), (0.58, 0.0), (0.74, 0.02), (1.12, 0.02), (1.24, 0.03)],
    side=[(-2.25, [(0.36, 0.03), (0.50, 0.0), (0.80, 0.0), (1.03, 0.01), (1.14, 0.09)]),
          (-1.00, [(0.34, 0.05), (0.46, 0.02), (0.82, 0.0), (1.07, 0.01), (1.20, 0.07)]),
          (0.90, [(0.34, 0.05), (0.46, 0.02), (0.84, 0.0), (1.09, 0.01), (1.21, 0.06)]),
          (2.40, [(0.42, 0.04), (0.56, 0.02), (0.84, 0.0), (1.12, 0.01), (1.24, 0.03)])],
    fcells=[(2, 5, 3, 4, LENS), (0, 2, 2, 3, GR), (0, 5, 0, 1, TRIM)], rcells=[(3, 5, 2, 3, TAIL), (0, 5, 0, 2, CLAD)],
    doors=(-0.94, 0.18, 0.86), floor=0.78,
    cols=[(-1.04, -0.34, P_), (-0.90, -0.25, G), (0.13, 0.16, K), (0.23, 0.26, G), (0.78, 0.77, P_), (0.92, 0.88, P_)],
    roof=[(-0.36, 1.71), (-0.10, 1.76), (0.30, 1.785), (0.88, 1.76)], wr=0.68, pulls=((0.0, 0.68), 0.98), plate=0.67, mirror=(0.22, 0.11, 0.18))


def pickup(P, S):
    """Crew-cab pickup with an open box, tailgate seam and pull, bumper step."""
    C = ct.car(P, S)
    b = S["back"]
    ct.panel(P.hi, C, 0.0, 0.10, b[3][0] - 0.06, b[3][0] - 0.01, TRIM, front=False, both=True)  # tailgate pull
    ct.panel(P.hi, C, 0.0, 0.80, b[2][0] - 0.012, b[2][0] + 0.012, ct.SEAM, front=False, both=True)
    ct.panel(P.hi, C, 0.822, 0.834, b[2][0], b[4][0] - 0.02, ct.SEAM, front=False, both=True)
    f = S["front"]
    ct.bars(P.hi, C, 0.60 * S["W"], [f[2][0] + (f[3][0] - f[2][0]) * t for t in (0.24, 0.5, 0.76)], ("grey_mid", (0.9, 0.9, 0.9)), h=0.03)
    ct.strip(P.hi, C, S["doors"][0] - 0.02, S["doors"][2], S["side"][1][1][0][0] - 0.02, S["side"][1][1][0][0] + 0.05, TRIM, off=0.05)  # step bar
    return C


def pickup_full(P):
    C = pickup(P, PICKUP_FULL)
    ct.panel(P.hi, C, 0.67, 0.86, 1.00, 1.06, HEAD, both=True, off=0.010)
    fogs(P, C, 0.68, 0.86, 0.64, 0.72, LENS)


def pickup_mid(P):
    C = pickup(P, PICKUP_MID)
    bulbs(P, C, 1.045, x=0.64)
    fogs(P, C, 0.64, 0.80, 0.60, 0.69)


def crest(B, C, y, z, h, s):
    """The University of Calgary shield on side s: red chief with a gold book, gold field with the black bull head."""
    w = 0.80 * h
    at = lambda u, v, d: (s * (C.side_x(y, z + v * h) + d), y + s * u * w, z + v * h)
    def poly(pts, look, d):
        ps.face(B, [at(u, v, d) for u, v in pts], look, (s, 0, 0))
    poly([(-0.5, 1.0), (-0.5, 0.42), (-0.32, 0.16), (0, 0), (0.32, 0.16), (0.5, 0.42), (0.5, 1.0)], SHIELD_GOLD, 0.007)
    poly([(-0.5, 1.0), (-0.5, 0.66), (0.5, 0.66), (0.5, 1.0)], SHIELD_RED, 0.010)
    poly([(-0.20, 0.90), (-0.20, 0.75), (0.20, 0.75), (0.20, 0.90)], SHIELD_GOLD, 0.012)
    poly([(-0.36, 0.58), (-0.20, 0.42), (-0.10, 0.10), (0.10, 0.10), (0.20, 0.42), (0.36, 0.58)], INK, 0.010)


def service_pickup(P):
    """Facilities pickup in the plain white fleet livery: shield and university name on the front doors, fleet number on
    the fenders, amber light bar, headache rack and cross-bed toolbox."""
    S = dict(PICKUP_FULL, rim_look=("grey_mid", ps.ONE), lean=True, md_nose=(0, 2, 5))
    C = pickup(P, S)
    cp.box_bar(P, 1.92, -0.05, (AMBER, AMBER), 0.50)
    y = S["cols"][-1][0]
    ps.box(P.hi, -0.88, 0.88, y + 0.10, y + 0.52, 1.20, 1.46, lambda k, i: None if i in (1, 3) else ct.CHROME)   # toolbox, wall to wall
    cp.top(P.md_only, -0.88, 0.88, y + 0.10, y + 0.52, 1.40, ct.CHROME)
    for x in (-0.80, 0.80):                                                             # headache rack
        ps.box(P.hi, x - 0.025, x + 0.025, y + 0.04, y + 0.08, 1.33, 1.88, TRIM)
    ps.box(P.hi, -0.82, 0.82, y + 0.035, y + 0.085, 1.84, 1.90, TRIM, bottom=True)
    for s in (-1, 1):
        crest(P.hi, C, -0.45 - s * 0.32, 0.79, 0.22, s)
        ct.write(P.hi, C, "UNIVERSITY OF", -0.45 + s * 0.13, 0.94, 0.045, INK, s, bold=0.15)
        ct.write(P.hi, C, "CALGARY", -0.45 + s * 0.13, 0.82, 0.085, INK, s, bold=0.15)
        ct.write(P.hi, C, "502", -1.30, 1.19, 0.055, INK, s, bold=0.16)


def security_car(P):
    """Campus Security patrol SUV: white three-row SUV, yellow over orange-red stripe, CAMPUS SECURITY on the doors, shield,
    fleet number, clear roof light bar."""
    C = suv_dress(P, dict(SUV_MID, lean=True, pulls=((0.04, 0.96), 1.0)), x=0.66)
    cp.box_bar(P, 1.72, 0.05, (LENS, AMBER, LENS), 0.56)
    red, gold = (0.780, 0.832), (0.832, 0.860)
    for s in (-1, 1):
        for y0, y1 in ((-2.12, -2.02), (-0.62, 0.90), (1.93, 2.12)):                         # broken by the arches and the shield
            ct.strip(P.hi, C, y0, y1, *red, STRIPE_RED, off=0.006, sides=(s,))
            ct.strip(P.hi, C, y0, y1, *gold, STRIPE_GOLD, off=0.006, sides=(s,))
        ct.write(P.hi, C, "CAMPUS SECURITY", 0.18, 0.885, 0.078, STRIPE_RED, s)
        crest(P.hi, C, -0.76, 0.80, 0.16, s)
        ct.write(P.hi, C, "141", -1.12, 1.045, 0.05, INK, s, bold=0.16)
    ct.strip(P.md_only, C.far, -0.98, 0.90, 0.780, 0.860, STRIPE_RED, off=0.006)
    for z, look in ((red, STRIPE_RED), (gold, STRIPE_GOLD)):                                 # round the nose and the tail
        ct.panel(P.hi, C, 0.575, 0.968, z[0] - 0.06, z[1] - 0.06, look, both=True, off=0.008)
        ct.panel(P.hi, C, 0.0, 0.968, *z, look, front=False, both=True, off=0.008)


# Full-size cargo van, mid roof (Transit / ProMaster / Sprinter class): 5.98 x 2.06 x 2.52 m, wheelbase 3.75 m.
CARGO_VAN = dict(
    L=(-2.99, 2.99), W=1.03, r=0.36, R=0.42, tw=0.23, axles=(-1.98, 1.77), cw=0.02, spokes=8, rim=0.60, rim_look=("grey_mid", ps.ONE),
    nose=[(0, 0), (0.34, 0.03), (0.60, 0.10), (0.82, 0.22), (0.94, 0.36), (0.985, 0.50)],
    tail=[(0, 0), (0.34, 0.0), (0.62, 0.0), (0.88, 0.01), (0.97, 0.05), (0.985, 0.14)],
    front=[(0.26, 0.08), (0.52, 0.0), (0.74, 0.01), (0.98, 0.10), (1.12, 0.26)],
    back=[(0.34, 0.06), (0.52, 0.0), (0.80, 0.01), (1.10, 0.01), (1.22, 0.02)],
    side=[(-2.44, [(0.26, 0.02), (0.50, 0.0), (0.78, 0.0), (1.04, 0.02), (1.20, 0.08)]),
          (-1.40, [(0.26, 0.03), (0.44, 0.01), (0.82, 0.0), (1.08, 0.01), (1.22, 0.03)]),
          (2.70, [(0.32, 0.03), (0.48, 0.01), (0.84, 0.0), (1.10, 0.01), (1.22, 0.02)])],
    fcells=[(2, 5, 3, 4, LENS), (0, 2, 2, 4, GR), (0, 5, 0, 2, CLAD)], rcells=[(3, 5, 2, 4, TAIL), (0, 5, 0, 1, CLAD)],
    doors=(-1.36, -0.40, 0.85), cowl=0.26, crown=0.05, stern=0.0, rcrown=0.0, vs=(0.0, 0.30, 0.58, 1.0), md_vs=(0.0, 0.58, 1.0), screen=(0.0, 0.66),
    cols=[(-2.18, -1.42, P_), (-1.62, -1.24, G), (-0.46, -0.44, P_), (-0.36, -0.34, P_), (0.85, 0.85, P_), (2.96, 2.93, P_)], md_cols=(0, 1, 2, 5),
    roof=[(-1.46, 2.36), (-1.10, 2.47), (-0.40, 2.52), (2.93, 2.50)], drop=0.07, wr=0.90, barrel=0.07, puff=0.05, brow=0.12, rbrow=0.0, taper=(0.93, 0.99),
    rear=(0.12, 0.62), md_rows=(0, 2, 4), pulls=((-0.60, 0.72), 1.02), pull_look=TRIM, plate=0.70, mirror=(0.24, 0.12, 0.34), mirror_look=TRIM)


def van(P, S):
    """One-box van: rub strip, sliding-door track, rear door split and hinges."""
    C = ct.car(P, S)
    r, y0, y1 = S["side"][1][1], S["doors"][0], S["L"][1]
    ct.strip(P.hi, C, y0, S["axles"][1] - S["R"] - 0.05, r[1][0] + 0.10, r[1][0] + 0.20, CLAD, off=0.012)
    ct.strip(P.hi, C, S["doors"][2], y1 - 0.25, r[3][0], r[3][0] + 0.025, ct.SEAM)
    z = S["back"]
    ct.panel(P.hi, C, 0.0, 0.008, z[1][0], z[4][0], ct.SEAM, front=False, both=True)
    lo, hi = C.glass[0][0], C.glass[-1][0]
    ps.face(P.hi, [(x, y + 0.012, z_) for x, y, z_ in ((-0.03, *lo[1:]), (0.03, *lo[1:]), (0.03, *hi[1:]), (-0.03, *hi[1:]))], C.paint, (0, 1, 0))
    bulbs(P, C, (S["front"][3][0] + S["front"][4][0]) / 2 - 0.01, x=0.76)
    return C


def cargo_van(P):
    van(P, CARGO_VAN)


# Camper van with a hard-shell roof tent and a rolled awning (low-roof Metris / Transporter class): 5.30 x 1.97 x 2.0 m
# (2.28 m with the tent), wheelbase 3.20 m.
CAMPER = dict(
    CARGO_VAN, L=(-2.65, 2.65), W=0.985, axles=(-1.75, 1.45), rim=0.68, spokes=5, rim_look=ct.RIM,
    side=[(-2.14, [(0.24, 0.02), (0.48, 0.0), (0.74, 0.0), (0.98, 0.02), (1.12, 0.09)]),
          (-1.20, [(0.24, 0.03), (0.42, 0.01), (0.78, 0.0), (1.02, 0.01), (1.16, 0.05)]),
          (2.40, [(0.30, 0.03), (0.46, 0.01), (0.80, 0.0), (1.04, 0.01), (1.16, 0.04)])],
    front=[(0.24, 0.08), (0.48, 0.0), (0.68, 0.01), (0.90, 0.09), (1.04, 0.24)],
    back=[(0.32, 0.06), (0.50, 0.0), (0.76, 0.01), (1.04, 0.01), (1.16, 0.03)],
    doors=(-1.18, -0.24, 0.90), vs=(0.0, 0.5, 0.84, 1.0), md_vs=(0.0, 1.0), screen=(0.0, 1.0),
    cols=[(-1.88, -0.98, P_), (-1.40, -0.76, G), (-0.30, -0.26, K), (-0.18, -0.16, G), (0.84, 0.84, K), (0.96, 0.96, G), (2.10, 2.06, P_), (2.58, 2.44, P_)],
    md_cols=(0, 1, 6, 7), roof=[(-1.0, 1.88), (-0.60, 1.96), (0.20, 1.99), (2.44, 1.96)], wr=0.80, rear=(0.10, 0.88), barrel=0.05,
    pulls=((-0.44, 0.76), 0.96), pull_look=None, plate=0.68, mirror=(0.22, 0.11, 0.20))


def camper_van(P):
    van(P, CAMPER)
    tent, z = ("grey_mid", ps.ONE), 2.02
    for B, ks in ((P.hi, ((z, 1.0), (z + 0.17, 1.0), (z + 0.25, 0.90))), (P.md_only, ((z, 1.0), (z + 0.25, 0.94)))):
        ps.solid(B, [[(-0.62 * k, 0.6 - 1.15 * k, h), (0.62 * k, 0.6 - 1.15 * k, h), (0.62 * k, 0.6 + 1.15 * k, h), (-0.62 * k, 0.6 + 1.15 * k, h)] for h, k in ks],
                 tent, caps=(B is P.hi, True))
    for y in (-0.30, 0.6, 1.5):                                                              # roof bars
        ps.box(P.hi, -0.76, 0.76, y - 0.025, y + 0.025, 1.955, 2.025, TRIM)
    ps.solid(P.hi, [[(0.80 + 0.055 * a, y, 1.98 + 0.055 * b) for a, b in ((-1, 0), (-0.5, -0.9), (0.5, -0.9), (1, 0), (0.5, 0.9), (-0.5, 0.9))] for y in (-0.8, 1.9)],
                TRIM, caps=(True, True))                                                     # awning roll


# Cube (box) van on a cutaway cab (rental and delivery class): 6.80 x 2.30 x 3.20 m, wheelbase 3.95 m, dual rear wheels.
CUBE = dict(
    CARGO_VAN, L=(-3.40, -0.94), W=1.0, r=0.39, R=0.45, axles=(-2.42,), rim=0.56, tail=[(0, 0), (0.34, 0.0), (0.62, 0.0), (0.90, 0.0), (0.97, 0.01), (0.985, 0.04)],
    front=[(0.32, 0.08), (0.56, 0.0), (0.78, 0.01), (1.02, 0.06), (1.16, 0.18)],
    back=[(0.36, 0.0), (0.54, 0.0), (0.84, 0.0), (1.10, 0.0), (1.26, 0.0)],
    side=[(-2.88, [(0.32, 0.02), (0.52, 0.0), (0.84, 0.0), (1.08, 0.02), (1.22, 0.08)]),
          (-1.80, [(0.32, 0.03), (0.50, 0.01), (0.86, 0.0), (1.12, 0.01), (1.26, 0.04)]),
          (-1.0, [(0.32, 0.03), (0.50, 0.01), (0.86, 0.0), (1.12, 0.01), (1.26, 0.04)])],
    lo_ys=(-3.34, -0.94), rcells=[], doors=(-1.78, -1.04), cowl=0.18, vs=(0.0, 0.5, 0.80, 1.0), md_vs=(0.0, 1.0), screen=(0.0, 0.95),
    cols=[(-2.28, -1.72, P_), (-2.02, -1.60, G), (-1.14, -1.14, P_), (-0.98, -0.98, P_)], md_cols=(0, 1, 2, 3),
    roof=[(-1.74, 2.10), (-1.50, 2.18), (-0.98, 2.20)], drop=0.06, wr=0.84, rear=None, pulls=((-1.18,), 1.06), plate=None)


def cube_van(P):
    S, box, edge = CUBE, ("white", (0.97, 0.97, 0.95)), ("metal_light", (0.8, 0.8, 0.82))
    C = ct.car(P, {k: v for k, v in S.items() if k != "plate"})
    ps.box(P.lo_only, -1.15, 1.15, -0.96, 3.4, 0.80, 3.2, box)
    x, y0, y1, z0, z1 = 1.15, -0.92, 3.40, 0.82, 3.20
    for B in (P.hi, P.md_only):
        ps.box(B, -x, x, y0, y1, z0, z1, box, bottom=B is P.hi)
        ps.solid(B, [[(-1.10, y0, 2.30), (1.10, y0, 2.30), (1.10, y0, 3.12), (-1.10, y0, 3.12)], [(-0.98, y0 - 0.55, 2.62), (0.98, y0 - 0.55, 2.62), (0.98, y0 - 0.55, 2.98), (-0.98, y0 - 0.55, 2.98)]],
                 box, caps=(False, True))                                                    # attic over the cab
        ps.box(B, -0.50, 0.50, y0, 3.30, 0.52, z0, lambda k, i: None if i < 0 else TRIM)
    duals = dict(S, tw=0.46, axles=(1.55,))
    ct.wheels(P.hi, duals, 1, w=1.10, rim=("grey_mid", ps.ONE), spokes=8)
    ct.wheels(P.md_only, duals, 0, w=1.10, rim=("grey_mid", ps.ONE))
    for s in (-1, 1):
        for y, z, w, h in ((y0 + 0.02, z0, 0.05, z1 - z0), (y1 - 0.07, z0, 0.05, z1 - z0)):  # corner posts
            ps.face(P.hi, [(s * (x + 0.006), y, z), (s * (x + 0.006), y + w, z), (s * (x + 0.006), y + w, z + h), (s * (x + 0.006), y, z + h)], edge, (s, 0, 0))
        for z in (z0 + 0.03, z1 - 0.03):                                                     # top and bottom rails
            ps.face(P.hi, [(s * (x + 0.009), y0, z - 0.03), (s * (x + 0.009), y1, z - 0.03), (s * (x + 0.009), y1, z + 0.03), (s * (x + 0.009), y0, z + 0.03)], edge, (s, 0, 0))
        ps.face(P.hi, [(s * u, y1 + 0.006, z) for u, z in ((1.04, 0.95), (1.12, 0.95), (1.12, 1.25), (1.04, 1.25))], TAIL, (0, 1, 0))
        for y in (y0 + 0.10, y1 - 0.18):                                                     # side markers
            ps.face(P.hi, [(s * (x + 0.012), y + a, z) for a, z in ((0, 3.08), (0.08, 3.08), (0.08, 3.12), (0, 3.12))], AMBER, (s, 0, 0))
    ps.face(P.hi, [(u, y1 + 0.005, z) for u, z in ((-1.0, 0.92), (1.0, 0.92), (1.0, 3.02), (-1.0, 3.02))], ("grey_mid", (0.95, 0.95, 0.97)), (0, 1, 0))
    for k in range(1, 7):                                                                    # roll-up door slats
        z = 0.92 + 0.3 * k
        ps.face(P.hi, [(u, y1 + 0.009, v) for u, v in ((-1.0, z - 0.01), (1.0, z - 0.01), (1.0, z + 0.01), (-1.0, z + 0.01))], ct.SEAM, (0, 1, 0))
    ps.box(P.hi, -1.05, 1.05, y1 - 0.02, y1 + 0.16, 0.50, 0.60, TRIM, bottom=True)            # rear step
    ct.plate(P.hi, C, 0.72, x=-0.70, y=y1 + 0.02)
    bulbs(P, C, 1.08, x=0.74)


# Facilities utility cart (electric campus work cart): 3.0 x 1.30 x 1.95 m, roof canopy on posts, open
# cargo bed, amber beacon.
CART = dict(
    W=0.65, r=0.23, tw=0.17, axles=(-1.0, 0.95), shoulder=0.60, arch=0.28,
    body=[(-1.50, 0.25, 0.60, 0.88), (-1.36, 0.18, 0.80, 0.96), (-0.75, 0.18, 0.86, 1.0)],
    head=(0.42, 0.50, 0.30, 0.48), grille=(0.28, 0.36, 0.30))


def utility_cart(P):
    S = CART
    lo = dict(S, pane=G, body=[(-1.5, 0.0, 0.6, 0.88), (-0.85, 0.0, 1.88, 1.0), (0.55, 0.0, 1.88, 1.0), (1.5, 0.0, 0.95, 1.0)],
              lo_ys=(-1.5, -0.85, 0.55, 1.5), lo_glass=(0,), band=0.2)
    ck.lo_block(P.lo_only, lo)
    ck.body(P.md, S)
    ps.box(P.md, -0.63, 0.63, -0.77, 0.56, 0.18, 0.38, ck.TRIM)                           # floor deck
    ps.box(P.hi, -0.55, 0.55, -0.15, 0.45, 0.37, 0.62, ck.TRIM)                             # seat
    ps.box(P.hi, -0.55, 0.55, 0.40, 0.50, 0.60, 1.05, ck.TRIM)                              # backrest
    ps.box(P.md, -0.65, 0.65, 0.55, 1.50, 0.18, 0.95, ck.PAINT, bottom=True)                # cargo bed
    cp.top(P.md, -0.58, 0.58, 0.62, 1.44, 0.954, ck.TRIM)
    ps.box(P.md, -0.68, 0.68, -0.88, 0.60, 1.80, 1.88, ck.PAINT, bottom=True)               # roof canopy
    for x in (-0.60, 0.56):                                             # posts
        for y in (-0.80, 0.56):
            ps.box(P.md, x, x + 0.04, y, y + 0.04, 0.70 if y < 0 else 0.90, 1.81,
                   lambda k, i: None if k > 0 and i < 0 else ck.TRIM)
    cp.windscreen(P.hi, 0.58, -0.835, 0.84, -0.875, 1.79, frame=ck.TRIM)
    cp.beacon(P.hi, 0.0, 0.0, 1.88)
    ps.box(P.md_only, -0.09, 0.09, -0.09, 0.09, 1.87, 2.02, ck.AMBER)
    R = dict(S, rim=0.60)
    ct.wheels(P.md_only, R, 0, w=0.655)
    ct.wheels(P.hi, R, 1, w=0.655, rim=("metal_light", ps.ONE), spokes=4)
    ck.lamps(P.hi, S)
