"""Small ground kinds: bollard, bollard_steel, plug_post, waste_basket, hydrant, drinking_water, bbq, firepit, bike_rack,
bike_repair.
Sizes and looks: refpack/REFS.md. Frame as propkit (front -Y)."""

import math

import propshapes as ps
from propparts import (ASH, BLACK, BLACK_DK, CHAR, CONCRETE, CREAM, GALV, STEEL, WHITE, YELLOW, both, front, obox, rtube,
                       ycyl)

LABEL_GREY = ("white", (0.78, 0.79, 0.80))
LABEL_BLUE = ("white", (0.15, 0.40, 0.75))
LABEL_GREEN = ("white", (0.25, 0.60, 0.30))
BOWL = ("metal_light", (0.55, 0.56, 0.58))


def bollard(P):
    """Yellow concrete bollard 0.3 m across, 0.93 m, rounded top, two white reflective bands (OSM colour=yellow)."""
    ps.cyl(P.lo_only, 0, 0, [(0.15, 0), (0.15, 0.85), (0.1, 0.92)], YELLOW, n=6)
    ps.cyl(P.md_only, 0, 0, [(0.15, 0), (0.15, 0.84), (0.11, 0.9), (0.04, 0.93)], YELLOW, n=10)
    ps.cyl(P.hi, 0, 0, [(0.15, 0), (0.15, 0.83), (0.14, 0.87), (0.11, 0.905), (0.06, 0.925), (0.02, 0.93)], YELLOW, n=16)
    for z in (0.62, 0.72):                                                  # bands 4 mm proud, lipped onto the barrel
        ps.cyl(P.hi, 0, 0, [(0.15, z - 0.005), (0.154, z), (0.154, z + 0.05), (0.15, z + 0.055)], WHITE, n=16,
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
    """Slim stainless bollard 0.11 m across, 1.0 m, domed top (EEEL north plaza, Street View 2022)."""
    ps.cyl(P.lo_only, 0, 0, [(0.055, 0), (0.055, 1.0)], STEEL, n=4)
    ps.cyl(P.md_only, 0, 0, [(0.055, 0), (0.055, 0.97), (0.03, 1.0)], STEEL, n=8)
    ps.cyl(P.hi, 0, 0, [(0.055, 0), (0.055, 0.96), (0.048, 0.98), (0.03, 0.995), (0.01, 1.0)], STEEL, n=12)


def waste_basket(P):
    """Black four-stream waste and recycling cabinet 2.0 x 0.6 x 1.18 m (EEEL, Taylor Institute): lid with a lip over
    four bays split by dark gaps, a dark throw slot under the lid and a coloured label panel per bay (grey, blue,
    blue, green). No lettering."""
    ps.box(P.lo, -1.0, 1.0, -0.3, 0.3, 0, 1.12, BLACK)
    ps.box(P.md, -1.03, 1.03, -0.33, 0.33, 1.12, 1.18, BLACK, bottom=True)                   # lid lip
    q = front(-1.0, 1.0, 0, 1.12, -0.3)
    for k, look in enumerate((LABEL_GREY, LABEL_BLUE, LABEL_BLUE, LABEL_GREEN)):
        u = k / 4
        ps.patch(P.md, q, u + 0.03, u + 0.22, 0.6, 0.78, look)                                # label panel
        ps.patch(P.hi, q, u + 0.04, u + 0.21, 0.85, 0.94, BLACK_DK)                           # throw slot
        if k:
            ps.patch(P.hi, q, u - 0.004, u + 0.004, 0.02, 1.0, BLACK_DK)                     # gap between bays


def hydrant(P):
    """Yellow pillar hydrant 0.8 m (OSM fire_hydrant:type=pillar, colour=yellow): flanged barrel, bonnet, operating nut,
    two side hose nozzles and the pumper nozzle to the front, all capped."""
    ps.cyl(P.lo_only, 0, 0, [(0.15, 0), (0.12, 0.6), (0.04, 0.8)], YELLOW, n=6)
    ps.box(P.lo_only, -0.24, 0.24, -0.05, 0.05, 0.4, 0.5, YELLOW, bottom=True)
    ps.box(P.lo_only, -0.07, 0.07, -0.22, 0.0, 0.36, 0.48, YELLOW, bottom=True)
    ps.cyl(P.md_only, 0, 0, [(0.16, 0), (0.12, 0.1), (0.12, 0.55), (0.15, 0.57), (0.13, 0.62), (0.06, 0.74), (0.03, 0.8)],
           YELLOW, n=8)
    ps.cyl(P.hi, 0, 0, [(0.17, 0), (0.17, 0.05), (0.13, 0.08), (0.12, 0.1), (0.12, 0.55), (0.15, 0.56), (0.15, 0.6),
                        (0.13, 0.61), (0.11, 0.68), (0.06, 0.74)], YELLOW, n=12)
    ps.cyl(P.hi, 0, 0, [(0.035, 0.73), (0.035, 0.8)], YELLOW, n=5)                     # operating nut
    for B, n in ((P.md_only, 6), (P.hi, 8)):
        for s in (-1, 1):
            ps.xcyl(B, 0, 0.45, 0.045, *sorted((s * 0.1, s * 0.2)), YELLOW, n, caps=(False, False))
            ps.xcyl(B, 0, 0.45, 0.055, *sorted((s * 0.19, s * 0.24)), YELLOW, n, caps=(True, True))
        ycyl(B, 0, 0.42, 0.065, -0.09, -0.18, YELLOW, n, caps=(False, False))           # pumper nozzle and cap
        ycyl(B, 0, 0.42, 0.075, -0.17, -0.22, YELLOW, n, caps=(True, True))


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
    """Row of five galvanized inverted-U stands 0.85 m tall, 0.76 m deep, 0.8 m apart on two ground rails
    (OSM bicycle_parking=stands)."""
    rails = [(-0.38, 0.0), (0.38, 0.0)]
    for y, _ in rails:
        ps.face(P.lo_only, [(-1.85, y - 0.03, 0.01), (1.85, y - 0.03, 0.01), (1.85, y + 0.03, 0.01), (-1.85, y + 0.03, 0.01)],
                GALV, (0, 0, 1))
        ps.box(P.md, -1.85, 1.85, y - 0.035, y + 0.035, 0, 0.02, GALV)
    a = lambda deg: ((0.2 if deg < 90 else -0.2) + 0.18 * math.cos(math.radians(deg)), 0.67 + 0.18 * math.sin(math.radians(deg)))
    hi_path = [(-0.38, 0.0), (-0.38, 0.67), a(135), (-0.2, 0.85), (0.2, 0.85), a(45), (0.38, 0.67), (0.38, 0.0)]
    md_path = [(-0.38, 0.0), (-0.38, 0.75), (-0.28, 0.85), (0.28, 0.85), (0.38, 0.75), (0.38, 0.0)]
    for k in range(5):
        x = (k - 2) * 0.8
        ps.tube(P.lo_only, [(-0.38, 0), (-0.38, 0.85), (0.38, 0.85), (0.38, 0)], 0.05,
                lambda s, i: GALV if (s != 1 and i in (1, 3)) or (s == 1 and i == 2) else None, x=x)
        ps.tube(P.md_only, md_path, 0.05, GALV, x=x)
        rtube(P.hi, [(x, y, z) for y, z in hi_path], 0.025, 6, GALV)


def bike_repair(P):
    """Bike repair stand (Dero Fixit type) on a concrete pad: 1.55 m square post, top arm with a hanger cradle (rubber
    hooks), tool holders, and an air pump with gauge and hose beside it."""
    ps.box(P.lo, -0.25, 0.35, 0.06, 0.3, 0, 0.04, CONCRETE, bottom=False)
    ps.box(P.lo_only, -0.17, -0.07, 0.13, 0.23, 0.03, 1.55, BLACK)
    ps.tube(P.lo_only, [(0.18, 1.48), (-0.2, 1.55)], 0.05, BLACK, x=-0.12, caps=(False, True))
    ps.box(P.lo_only, -0.27, 0.03, -0.26, -0.18, 1.5, 1.57, BLACK, bottom=True)
    ps.cyl(P.lo_only, 0.22, 0.18, [(0.06, 0.03), (0.06, 0.95)], GALV, n=4)
    ps.box(P.md, -0.17, -0.07, 0.13, 0.23, 0.03, 1.55, BLACK)
    ps.tube(P.md, [(0.18, 1.45), (-0.05, 1.55), (-0.2, 1.55)], 0.05, BLACK, x=-0.12, caps=(False, True))
    ps.box(P.md, -0.27, 0.03, -0.25, -0.18, 1.5, 1.56, BLACK, bottom=True)                      # cradle
    ps.cyl(P.md_only, 0.22, 0.18, [(0.06, 0.03), (0.05, 0.85), (0.07, 0.86), (0.07, 0.95)], GALV, n=6)
    ps.cyl(P.hi, 0.22, 0.18, [(0.06, 0.03), (0.05, 0.85)], GALV, n=10, caps=(False, False))
    ps.cyl(P.hi, 0.22, 0.18, [(0.075, 0.85), (0.075, 0.95), (0.05, 0.97)], GALV, n=10, caps=(True, True))
    ycyl(P.hi, 0.22, 0.9, 0.04, 0.11, 0.095, CREAM, n=8)                                       # gauge
    rtube(P.hi, [(0.29, 0.18, 0.92), (0.33, 0.18, 0.86), (0.34, 0.18, 0.5), (0.3, 0.18, 0.44)], 0.012, 4, BLACK_DK,
          side=(0, 1, 0))                                                                       # hose
    for x in (-0.24, 0.0):
        ps.box(P.hi, x - 0.02, x + 0.02, -0.25, -0.19, 1.56, 1.63, BLACK_DK)                   # rubber hooks
    for z in (0.95, 1.1, 1.25):
        ps.box(P.hi, -0.15, -0.09, 0.115, 0.135, z, z + 0.1, STEEL, bottom=True)              # tool holders
