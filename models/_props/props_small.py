"""Small ground kinds: bollard, bollard_steel, plug_post, waste_basket, hydrant, drinking_water, bbq, firepit, bike_rack,
bike_repair.
Sizes and looks: refpack/REFS.md. Frame as propkit (front -Y)."""

import math

import propshapes as ps
from lettering import letters
from propparts import (ASH, BLACK, BLACK_DK, CHAR, CONCRETE, CREAM, GALV, STEEL, WHITE, YELLOW, both, disc, front, obox,
                       rtube, smooth, ycyl)

BIN, BIN_LT = ("white", (0.20, 0.21, 0.23)), ("white", (0.29, 0.30, 0.32))    # station body, the landfill bay
BIN_LID = ("white", (0.45, 0.47, 0.50))
LABEL_BLUE = ("white", (0.19, 0.34, 0.60))
LABEL_GREEN = ("white", (0.16, 0.52, 0.37))
HYDRANT = ("white", (0.80, 0.88, 0.16))      # lime yellow barrel
RACK = ("white", (0.40, 0.44, 0.47))         # grey-painted steel
REPAIR, REPAIR_DK = ("white", (0.80, 0.13, 0.12)), ("white", (0.45, 0.07, 0.07))   # repair station
BOWL = ("metal_light", (0.55, 0.56, 0.58))


def bollard(P):
    """Yellow concrete bollard 0.3 m across, 0.93 m, rounded top, two white reflective bands (OSM colour=yellow)."""
    ps.cyl(P.lo_only, 0, 0, [(0.15, 0), (0.15, 0.85), (0.1, 0.92)], YELLOW, n=6)
    with smooth(P.md):
        ps.cyl(P.md_only, 0, 0, [(0.15, 0), (0.15, 0.84), (0.11, 0.9), (0.04, 0.93)], YELLOW, n=10)
        ps.cyl(P.hi, 0, 0, [(0.15, 0), (0.15, 0.80), (0.143, 0.85), (0.12, 0.89), (0.085, 0.916), (0.04, 0.929), (0.012, 0.93)], YELLOW, n=24)
        for z in (0.62, 0.72):                                              # bands 4 mm proud, lipped onto the barrel
            ps.cyl(P.hi, 0, 0, [(0.15, z - 0.005), (0.154, z), (0.154, z + 0.05), (0.15, z + 0.055)], WHITE, n=24,
                   caps=(False, False))


def plug_post(P):
    """Block-heater plug-in post 1.07 m at the head of parking stalls: galvanized 0.1 m square post, cap plate, a yellow
    weatherproof outlet box near the top on the front and the back (one per facing stall row), dark hinged cover each."""
    ps.box(P.lo_only, -0.05, 0.05, -0.05, 0.05, 0, 1.05, GALV)
    ps.box(P.lo_only, -0.07, 0.07, -0.12, 0.12, 0.78, 0.96, YELLOW, bottom=True)
    ps.box(P.md, -0.05, 0.05, -0.05, 0.05, 0, 1.06, GALV)
    ps.box(P.md, -0.065, 0.065, -0.065, 0.065, 1.05, 1.07, GALV, bottom=True)            # cap plate
    for y0, y1 in ((-0.12, -0.045), (0.045, 0.12)):                                     # outlet boxes sunk 5 mm into the post
        ps.box(P.md, -0.07, 0.07, y0, y1, 0.78, 0.96, YELLOW, bottom=True)
    both(P.hi, -0.07, 0.07, 0.78, 0.96, -0.12, 0.12, [(0.12, 0.88, 0.2, 0.85, BLACK)])   # hinged covers
    ps.box(P.hi, -0.09, 0.09, -0.09, 0.09, 0, 0.012, GALV)                              # base plate


def bollard_steel(P):
    """Slim stainless bollard 0.11 m across, 1.0 m, domed top on a floor flange (EEEL north plaza, Street View 2022)."""
    ps.cyl(P.lo_only, 0, 0, [(0.055, 0), (0.055, 1.0)], STEEL, n=4)
    with smooth(P.md):
        ps.cyl(P.md_only, 0, 0, [(0.055, 0), (0.055, 0.97), (0.03, 1.0)], STEEL, n=8)
        ps.cyl(P.hi, 0, 0, [(0.055, 0), (0.055, 0.96), (0.048, 0.98), (0.03, 0.995), (0.01, 1.0)], STEEL, n=18)
        ps.cyl(P.hi, 0, 0, [(0.085, 0), (0.085, 0.01)], STEEL, n=18)


# stream: panel look, name lines, round hole
STREAMS = {"paper": (LABEL_BLUE, ("PAPER &", "CARDBOARD"), False), "organics": (LABEL_GREEN, ("ORGANICS",), False),
           "landfill": (BIN_LT, ("LANDFILL",), False), "beverage": (LABEL_BLUE, ("BEVERAGE", "CONTAINERS"), True)}
HOLE = ("white", (0.04, 0.04, 0.05))


def _icon(B, kind, x, z, y, look):
    """White pictogram on a stream's panel, 0.26 m across, as a few flat shapes."""
    r = lambda x0, x1, z0, z1, lk=WHITE, yy=y: ps.face(B, front(x + x0, x + x1, z + z0, z + z1, yy), lk, (0, -1, 0))
    poly = lambda pts, lk=WHITE, yy=y: ps.face(B, [(x + a, yy, z + b) for a, b in pts], lk, (0, -1, 0))
    if kind == "landfill":                                                                     # an X in a ring
        disc(B, (x, y, z), 0.125, 20, WHITE)
        disc(B, (x, y - 0.002, z), 0.107, 20, look)
        for s in (-1, 1):
            poly([(a, s * b) for a, b in ((-0.065, -0.043), (-0.043, -0.065), (0.065, 0.043), (0.043, 0.065))], yy=y - 0.004)
    elif kind == "beverage":                                                                   # can, bottle, carton
        poly([(-0.13, -0.09), (-0.07, -0.1), (-0.06, 0.02), (-0.12, 0.03)])
        r(-0.03, 0.03, -0.08, 0.05), poly([(-0.03, 0.05), (0.03, 0.05), (0.012, 0.09), (-0.012, 0.09)]), r(-0.012, 0.012, 0.09, 0.125)
        r(-0.03, 0.03, -0.03, 0.01, look, y - 0.002)
        r(0.06, 0.13, -0.11, 0.0), r(0.1, 0.107, 0.0, 0.05)
    elif kind == "organics":                                                                   # napkin, apple core, cup
        r(-0.13, -0.08, -0.09, -0.01), r(0.05, 0.13, -0.1, 0.0)
        poly([(-0.045, 0.02), (0.045, 0.02), (0.02, 0.06), (-0.02, 0.06)]), poly([(-0.02, 0.06), (0.02, 0.06), (0.045, 0.11), (-0.045, 0.11)])
    else:                                                                                      # a stack of card and paper
        for k, (w, t) in enumerate(((0.07, 0.01), (0.095, -0.012), (0.085, 0.012), (0.06, -0.008))):
            poly([(-w, -0.1 + 0.055 * k), (w, -0.1 + 0.055 * k + t), (w - 0.01, -0.06 + 0.055 * k + t), (-w + 0.01, -0.06 + 0.055 * k)])
        disc(B, (x, y - 0.002, z), 0.018, 6, look)


def recycling(P, w, streams, lids=1):
    """Campus waste station w metres wide, 0.6 deep, 1.18 tall (Street View Jun 2026, Look Around 2025): dark cabinet, a bay per stream
    whose whole front is the stream's colour with a throw hole (round for bottles), a white pictogram and its name; grey
    lid arching down to the front."""
    n, h, yf = len(streams), 1.04, -0.29
    for B, z0 in ((P.lo_only, 0), (P.md_only, 0), (P.hi, 0.03)):
        ps.box(B, -w / 2, w / 2, yf, 0.29, z0, h, BIN)
    ps.box(P.hi, -w / 2 + 0.03, w / 2 - 0.03, yf + 0.03, 0.26, 0, 0.032, BLACK_DK)                   # recessed plinth
    lw = w / lids
    for k in range(lids):
        x0, x1 = -w / 2 + k * lw - (0.02 if k == 0 else -0.006), -w / 2 + (k + 1) * lw + (0.02 if k == lids - 1 else -0.006)
        sec = lambda prof: [[(x, y, z) for y, z in prof] for x in (x0, x1)]
        crude = [(-0.32, 1.03), (0.31, 1.03), (0.31, 1.18), (-0.2, 1.15)]
        ps.solid(P.lo_only, sec(crude), BIN_LID, (True, True))
        ps.solid(P.md_only, sec(crude), BIN_LID, (True, True))
        with smooth(P.hi, angle=35):
            ps.solid(P.hi, sec([(-0.325, 1.03), (0.31, 1.03), (0.31, 1.14), (0.29, 1.165), (0.2, 1.18), (0.05, 1.18), (-0.1, 1.165), (-0.22, 1.13),
                                (-0.3, 1.075)]), BIN_LID, (True, True))
    q = front(-w / 2, w / 2, 0, 1, yf)
    bay = w / n
    for k, kind in enumerate(streams):
        look, lines, round_hole = STREAMS[kind]
        x = -w / 2 + bay * (k + 0.5)
        u = lambda xx: (xx + w / 2) / w
        d = bay / 2 - 0.018
        ps.patch(P.md, q, u(x - d), u(x + d), 0.06, 1.01, look)                                      # the whole door
        ps.patch(P.md_only, q, u(x - 0.15), u(x + 0.15), 0.8, 0.93, HOLE, off=0.008)
        if round_hole:
            disc(P.hi, (x, yf - 0.008, 0.87), 0.075, 16, HOLE)
        else:
            ps.patch(P.hi, q, u(x - 0.16), u(x + 0.16), 0.8, 0.94, HOLE, off=0.008)
        _icon(P.hi, kind, x, 0.58, yf - 0.008, look)
        for j, text in enumerate(lines):
            letters(P.hi, text, (x, yf - 0.008, 0.36 - 0.065 * j), 0.046, max_w=2 * d - 0.08, weight=0.01)
        ps.patch(P.hi, q, u(x - 0.1), u(x + 0.1), 0.17, 0.182, WHITE, off=0.008)                     # small print under the name


def waste_basket(P):
    """Campus four-stream waste and recycling station 2.0 x 0.6 x 1.18 m."""
    recycling(P, 2.0, ("paper", "organics", "landfill", "beverage"))


def hydrant(P):
    """Lime-yellow pillar hydrant 0.8 m with black bonnet, caps and nut (Look Around 2025, Social Sciences): bolted foot flange,
    barrel, bonnet flange, two side hose caps and the pumper cap to the front, each with its pentagon nut, and a chain."""
    ps.cyl(P.lo_only, 0, 0, [(0.15, 0), (0.12, 0.6), (0.04, 0.8)], lambda k, i: HYDRANT if k == 0 else BLACK, n=6)
    ps.box(P.lo_only, -0.24, 0.24, -0.05, 0.05, 0.4, 0.5, BLACK, bottom=True)
    ps.box(P.lo_only, -0.07, 0.07, -0.22, 0.0, 0.36, 0.48, BLACK, bottom=True)
    with smooth(P.md):
        ps.cyl(P.md_only, 0, 0, [(0.16, 0), (0.12, 0.1), (0.12, 0.55), (0.15, 0.57)], HYDRANT, n=8)
        ps.cyl(P.md_only, 0, 0, [(0.14, 0.57), (0.13, 0.62), (0.06, 0.74), (0.03, 0.8)], BLACK, n=8)
        ps.cyl(P.hi, 0, 0, [(0.115, 0), (0.115, 0.1), (0.165, 0.1), (0.165, 0.13), (0.125, 0.135), (0.112, 0.17), (0.112, 0.34), (0.128, 0.37),
                            (0.128, 0.53), (0.115, 0.55), (0.155, 0.555), (0.155, 0.58)], HYDRANT, n=16)
        ps.cyl(P.hi, 0, 0, [(0.155, 0.582), (0.155, 0.605), (0.125, 0.61), (0.122, 0.65), (0.105, 0.69), (0.07, 0.725), (0.04, 0.74),
                            (0.04, 0.755)], BLACK, n=16)
        for B, n in ((P.md_only, 6), (P.hi, 12)):
            for s in (-1, 1):
                ps.xcyl(B, 0, 0.45, 0.045, *sorted((s * 0.1, s * 0.2)), HYDRANT, n, caps=(False, False))
                ps.xcyl(B, 0, 0.45, 0.06, *sorted((s * 0.18, s * 0.225)), BLACK, n, caps=(True, True))
            ycyl(B, 0, 0.44, 0.065, -0.09, -0.18, HYDRANT, n, caps=(False, False))           # pumper nozzle and cap
            ycyl(B, 0, 0.44, 0.082, -0.165, -0.215, BLACK, n, caps=(True, True))
    ps.cyl(P.hi, 0, 0, [(0.026, 0.75), (0.022, 0.8)], BLACK, n=5)                              # operating nut and the caps' nuts
    ycyl(P.hi, 0, 0.44, 0.024, -0.21, -0.245, BLACK, 5, caps=(True, True))
    for s in (-1, 1):
        ps.xcyl(P.hi, 0, 0.45, 0.02, *sorted((s * 0.22, s * 0.25)), BLACK, 5, caps=(True, True))
        rtube(P.hi, [(s * 0.2, -0.055, 0.42), (s * 0.17, -0.1, 0.33), (s * 0.1, -0.12, 0.31), (s * 0.05, -0.12, 0.36)], 0.005, 3, GALV,
              side=(0, 0, 1))                                                                    # cap chains
    for k in range(8):                                                                        # flange bolts
        a = math.pi * (k + 0.5) / 4
        for r, z in ((0.145, 0.13), (0.138, 0.605)):
            ps.cyl(P.hi, r * math.cos(a), r * math.sin(a), [(0.011, z), (0.011, z + 0.012)], GALV, n=4)


def drinking_water(P):
    """Outdoor pedestal drinking fountain 0.95 m: stainless column 0.3 m square, flared basin, bubbler, push button."""
    ps.box(P.lo_only, -0.15, 0.15, -0.15, 0.15, 0, 0.81, STEEL)
    ps.box(P.lo_only, -0.22, 0.22, -0.25, 0.2, 0.8, 0.92, STEEL, bottom=True)
    ps.box(P.md, -0.15, 0.15, -0.15, 0.15, 0, 0.8, STEEL)
    rect = lambda w, y0, y1, z: [(-w, y0, z), (w, y0, z), (w, y1, z), (-w, y1, z)]
    ps.solid(P.md, [rect(0.17, -0.18, 0.14, 0.76), rect(0.22, -0.25, 0.2, 0.86), rect(0.22, -0.25, 0.2, 0.92)], STEEL,
             caps=(True, True))
    ps.patch(P.md, rect(0.22, -0.25, 0.2, 0.92), 0.12, 0.88, 0.12, 0.88, BOWL)                  # basin
    ps.box(P.hi, -0.18, 0.18, -0.18, 0.18, 0, 0.02, STEEL)                                      # base plate
    ps.cyl(P.hi, 0, 0.03, [(0.018, 0.92), (0.015, 0.97), (0.006, 0.98)], STEEL, n=6)            # bubbler
    ycyl(P.hi, 0, 0.62, 0.035, -0.145, -0.165, BLACK, n=8)                                      # push button


def bbq(P):
    """Pedestal charcoal grill: steel post on a base plate, 0.6 x 0.4 m firebox at 0.9 m with a grate, wind guards on
    the back and sides, front handle."""
    ps.box(P.lo_only, -0.05, 0.05, -0.05, 0.05, 0, 0.62, BLACK)
    rect = lambda w, d, z: [(-w, -d, z), (w, -d, z), (w, d, z), (-w, d, z)]
    top = lambda k, i: BLACK_DK if i == -1 and k > 0 else BLACK
    ps.solid(P.lo_only, [rect(0.2, 0.14, 0.62), rect(0.3, 0.2, 0.9)], top)
    ps.box(P.md, -0.05, 0.05, -0.05, 0.05, 0, 0.64, BLACK)
    ps.solid(P.md, [rect(0.2, 0.14, 0.62), rect(0.3, 0.2, 0.86), rect(0.3, 0.2, 0.9)], top, caps=(True, True))
    ps.box(P.md, -0.295, 0.295, 0.195, 0.215, 0.88, 1.05, BLACK)                                # back guard
    ps.box(P.hi, -0.15, 0.15, -0.15, 0.15, 0, 0.02, BLACK)                                      # base plate
    for s in (-1, 1):
        ps.box(P.hi, *sorted((s * 0.285, s * 0.305)), -0.05, 0.205, 0.88, 1.0, BLACK)          # side guards
    for k in range(6):
        x = -0.25 + 0.1 * k
        ps.box(P.hi, x - 0.008, x + 0.008, -0.18, 0.18, 0.895, 0.91, GALV)                    # grate bars
    rtube(P.hi, [(-0.12, -0.17, 0.8), (-0.12, -0.27, 0.8), (0.12, -0.27, 0.8), (0.12, -0.17, 0.8)], 0.012, 4, GALV,
          side=(0, 0, 1))                                                                       # handle


def firepit(P):
    """Round concrete fire pit 1.4 m across, 0.4 m tall, chamfered rim, burnt bowl with ash and three charred logs."""
    ps.cyl(P.lo_only, 0, 0, [(0.7, 0), (0.7, 0.4)], lambda k, i: ASH if i == -1 else CONCRETE, n=6)
    for B, n, logs in ((P.md_only, 10, False), (P.hi, 16, True)):
        out = [(0.7, 0), (0.7, 0.37), (0.68, 0.4)] if logs else [(0.7, 0), (0.7, 0.4)]
        ps.cyl(B, 0, 0, out, CONCRETE, n=n, caps=(False, False))
        ring = lambda r, z: ps.circle((0, 0, z), r, n)
        # rim top (faces up), then the inner wall down to the bowl floor (faces the axis): ps.solid would face them out
        rings = [ring(out[-1][0], 0.4)] + ([ring(0.55, 0.4), ring(0.52, 0.37)] if logs else [ring(0.52, 0.4)]) + [ring(0.52, 0.15)]
        for j, (a, b) in enumerate(zip(rings, rings[1:])):
            for i in range(n):
                q = [a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]]
                mid = [sum(c) / 4 for c in zip(*q)]
                look = CONCRETE if j < len(rings) - 2 else ("concrete", (0.55, 0.52, 0.5))
                ps.face(B, q, look, (0, 0, 1) if j == 0 else (-mid[0], -mid[1], 0.2))
        ps.face(B, rings[-1], ASH, (0, 0, 1))
        if logs:
            for k, z in enumerate((0.15, 0.19, 0.23)):
                obox(B, 0, 0, z, z + 0.08, 0.72, 0.09, math.pi * k / 3 + 0.3, CHAR)


def bike_rack(P):
    """Row of five grey inverted-U stands with rounded shoulders, 0.85 m tall, 0.76 m deep, 0.8 m apart, bolted through foot
    plates to a pale concrete strip (OSM bicycle_parking=stands; look as at the Kinesiology entrance)."""
    ps.face(P.lo_only, [(-1.85, -0.45, 0.02), (1.85, -0.45, 0.02), (1.85, 0.45, 0.02), (-1.85, 0.45, 0.02)], CONCRETE, (0, 0, 1))
    ps.box(P.md, -1.85, 1.85, -0.45, 0.45, 0, 0.025, CONCRETE)
    arc = lambda s, a0, a1, n: [(s * 0.2 + 0.18 * math.cos(math.radians(a0 + (a1 - a0) * k / n)), 0.67 + 0.18 * math.sin(math.radians(a0 + (a1 - a0) * k / n)))
                                for k in range(n + 1)]
    path = lambda n: [(-0.38, 0.02), *arc(-1, 180, 90, n), *arc(1, 90, 0, n), (0.38, 0.02)]
    for k in range(5):
        x = (k - 2) * 0.8
        ps.tube(P.lo_only, [(-0.38, 0), (-0.38, 0.85), (0.38, 0.85), (0.38, 0)], 0.05,
                lambda s, i: RACK if (s != 1 and i in (1, 3)) or (s == 1 and i == 2) else None, x=x)
        ps.tube(P.md_only, path(1), 0.05, RACK, x=x)
        with smooth(P.hi, angle=40):
            ps.tube(P.hi, path(5), 0.05, RACK, x=x)                                            # square tube, bent shoulders
        for y in (-0.38, 0.38):
            ps.box(P.hi, x - 0.05, x + 0.05, y - 0.06, y + 0.06, 0.025, 0.035, RACK)            # foot plates
            for dy in (-0.045, 0.045):
                disc(P.hi, (x, y + dy, 0.038), 0.009, 5, GALV, v=(0, 1, 0))


def bike_repair(P):
    """Bicycle repair station (Street View Jun 2026, east of the Admin / Professional Faculties loop): red sheet-steel column 0.36 x 0.2 m,
    1.5 m tall on a base plate, its front open with the tools hanging on cables, three instruction plates on the header, two
    rubber-sleeved hanger arms on top reaching forward; a red pump box 0.8 m tall at its right with a T handle and gauge."""
    red, dk = REPAIR, REPAIR_DK
    ps.box(P.lo, -0.3, 0.32, -0.2, 0.2, 0, 0.02, red)                                          # base plate
    for B in (P.lo_only, P.md_only):
        ps.box(B, -0.26, 0.08, -0.1, 0.1, 0.02, 1.5, red)
        ps.patch(B, front(-0.26, 0.08, 0, 1.5, -0.1), 0.16, 0.84, 0.08, 0.78, BLACK_DK)
    for x0, x1 in ((-0.26, -0.215), (0.035, 0.08)):                                             # channel sides, back, header
        ps.box(P.hi, x0, x1, -0.1, 0.1, 0.02, 1.5, red)
    ps.box(P.hi, -0.216, 0.036, 0.075, 0.1, 0.02, 1.5, dk)
    ps.box(P.hi, -0.216, 0.036, -0.1, 0.076, 1.17, 1.5, red, bottom=True)
    head = front(-0.26, 0.08, 1.17, 1.5, -0.1)
    ps.patch(P.hi, head, 0.1, 0.9, 0.8, 0.86, WHITE)
    for k, look in enumerate((WHITE, BLACK_DK, WHITE)):                                          # instruction plates
        ps.patch(P.md, head, 0.07 + 0.3 * k, 0.33 + 0.3 * k, 0.3, 0.62, look)
        ps.patch(P.hi, head, 0.13 + 0.3 * k, 0.27 + 0.3 * k, 0.38, 0.54, BLACK if look is WHITE else CREAM, off=0.008)
    for k in range(6):                                                                        # tools and their steel cables
        x = -0.19 + 0.04 * k
        z = 0.5 + 0.1 * (k * 2 % 3)
        ps.box(P.hi, x - 0.009, x + 0.009, -0.02, 0.0, z, z + 0.2, (STEEL, BLACK, red)[k % 3], bottom=True)
        rtube(P.hi, [(x, -0.01, z + 0.2), (x, -0.01, 1.18)], 0.003, 3, GALV)
    with smooth(P.hi):
        for k in range(5):                                                                    # slack cable coiled at the foot
            rtube(P.hi, [(-0.19, -0.03, 0.08 + 0.05 * k), (-0.09, -0.07, 0.04 + 0.05 * k), (0.01, -0.03, 0.09 + 0.05 * k)], 0.012, 4, BLACK_DK,
                  side=(0, 0, 1))
        for x in (-0.17, -0.01):                                                              # hanger arms
            rtube(P.hi, [(x, 0.06, 1.5), (x, 0.03, 1.55), (x, -0.24, 1.58), (x, -0.28, 1.62)], 0.015, 6, red, caps=(False, True))
            rtube(P.hi, [(x, -0.1, 1.562), (x, -0.23, 1.575)], 0.023, 8, BLACK_DK, caps=(True, True))
    for x in (-0.17, -0.01):
        ps.box(P.md_only, x - 0.02, x + 0.02, -0.27, 0.05, 1.495, 1.57, red, bottom=True)
    ps.box(P.lo_only, -0.19, 0.01, -0.27, 0.05, 1.49, 1.57, red, bottom=True)
    ps.box(P.lo, 0.085, 0.27, -0.09, 0.09, 0.02, 0.78, red)                                       # pump box
    q = front(0.085, 0.27, 0.02, 0.78, -0.09)
    ps.patch(P.md, q, 0.25, 0.75, 0.4, 0.78, BLACK_DK)
    disc(P.hi, (0.178, -0.098, 0.54), 0.03, 10, CREAM)
    ps.patch(P.hi, q, 0.35, 0.65, 0.45, 0.58, CREAM, off=0.008)
    ps.cyl(P.md, 0.178, 0, [(0.012, 0.77), (0.012, 0.87)], GALV, n=5)
    with smooth(P.hi):
        ps.xcyl(P.hi, 0, 0.88, 0.016, 0.08, 0.276, BLACK_DK, 8, caps=(True, True))                 # T handle
        rtube(P.hi, [(0.27, -0.03, 0.6), (0.3, -0.03, 0.56), (0.31, -0.03, 0.2), (0.295, -0.03, 0.1), (0.27, -0.03, 0.12)], 0.009, 5, BLACK_DK,
              side=(0, 1, 0))                                                                 # hose
    for x in (-0.28, 0.3):
        for y in (-0.17, 0.17):
            disc(P.hi, (x, y, 0.023), 0.01, 6, GALV, v=(0, 1, 0))
