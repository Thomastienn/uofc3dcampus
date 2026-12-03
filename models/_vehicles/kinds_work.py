"""Pickups, vans and campus service vehicles: generic class averages for Alberta's 2020s fleet; no makes.
Campus liveries (facilities, security) are plain white with coloured trim and no lettering."""

import propshapes as ps
import carkit as ck
import carparts as cp

RED = ("white", (0.78, 0.06, 0.16))               # UCalgary-ish red accent
REFLECT = ("white", (1.0, 0.80, 0.12))            # amber reflective stripe

# Full-size crew-cab pickup, 5.5 ft box (F-150 / Silverado / Ram 1500 class): 5.90 x 2.03 x 1.95 m,
# wheelbase 3.68 m, 275/65R18 tyres.
PICKUP_FULL = dict(
    W=1.0, r=0.41, tw=0.24, axles=(-1.90, 1.78), shoulder=1.05, arch=0.50,
    body=[(-2.95, 0.42, 1.18, 0.94), (-2.80, 0.33, 1.27, 0.99), (-1.15, 0.30, 1.32, 1.0), (0.58, 0.30, 1.30, 1.0),
          (2.95, 0.36, 1.30, 1.0)],
    cabin=[(1.25, -1.15, 0.56, 0.90), (1.88, -0.45, 0.54, 0.84), (1.95, -0.38, 0.50, 0.75)],
    head=(0.98, 1.10, 0.62, 0.86), grille=(0.55, 1.10, 0.60), tail=(0.85, 1.20, 0.84, 0.92), plate=(0.38, 0.56, 0.98),
    pillars=((0.0, 0.05), (0.47, 0.53), (0.90, 1.0)))

# Mid-size crew-cab pickup, 5 ft box (Tacoma / Ranger / Colorado class): 5.39 x 1.90 x 1.84 m, wheelbase 3.27 m.
PICKUP_MID = dict(
    W=0.95, r=0.385, tw=0.22, axles=(-1.68, 1.59), shoulder=0.98, arch=0.47,
    body=[(-2.695, 0.40, 1.05, 0.92), (-2.55, 0.32, 1.15, 0.98), (-1.05, 0.29, 1.20, 1.0), (0.62, 0.29, 1.20, 1.0),
          (2.695, 0.34, 1.20, 1.0)],
    cabin=[(1.14, -1.05, 0.60, 0.86), (1.77, -0.38, 0.58, 0.80), (1.84, -0.30, 0.54, 0.70)],
    head=(0.88, 1.0, 0.56, 0.80), grille=(0.50, 1.0, 0.52), tail=(0.78, 1.10, 0.78, 0.88), plate=(0.36, 0.52, 0.92),
    pillars=((0.0, 0.05), (0.47, 0.53), (0.90, 1.0)))


def pickup(P, S):
    """A crew-cab pickup: a car whose flat body top behind the cab is an open bed."""
    ck.car(P, S)
    cp.bed(P, S, S["cabin"][0][2] + 0.08, S["body"][-1][0] - 0.07)


def pickup_full(P):
    pickup(P, PICKUP_FULL)


def pickup_mid(P):
    pickup(P, PICKUP_MID)


def service_pickup(P):
    """Campus facilities pickup: white, amber light bar, headache rack, cross-bed toolbox, reflective stripe."""
    S = PICKUP_FULL
    pickup(P, S)
    cp.light_bar(P, S, -0.20, (ck.AMBER, ck.AMBER, ck.AMBER))
    y = S["cabin"][0][2] + 0.10
    ps.box(P.md, -0.96, 0.96, y, y + 0.42, 1.29, 1.52, ck.CHROME)                          # toolbox
    ps.box(P.hi, -0.90, 0.90, y - 0.05, y - 0.01, 1.29, 1.85, ck.TRIM)                     # headache rack
    cp.side_stripe(P.hi, S, -1.15, 2.85, 0.93, 1.0, REFLECT)


def security_car(P):
    """Campus security patrol car: white compact sedan, red side stripe, red / amber light bar."""
    from kinds_cars import SEDAN
    ck.car(P, SEDAN)
    cp.light_bar(P, SEDAN, 0.15, (RED, ck.AMBER, RED))
    cp.side_stripe(P.hi, SEDAN, -1.95, 1.95, 0.705, 0.775, RED)


# Full-size cargo van, mid roof (Transit / ProMaster / Sprinter class): 5.98 x 2.06 x 2.50 m, wheelbase 3.75 m.
CARGO_VAN = dict(
    W=1.03, r=0.37, tw=0.22, axles=(-1.85, 1.90), shoulder=1.15, arch=0.45,
    body=[(-2.99, 0.38, 0.86, 0.86), (-2.86, 0.28, 1.06, 0.96), (-2.40, 0.25, 1.18, 1.0), (-1.45, 0.25, 2.48, 0.97),
          (2.99, 0.28, 2.48, 0.97)],
    nose=(0.30, 0.95), grille=(0.44, 0.72, 0.55), tail=(0.60, 1.20, 0.88, 0.96), plate=(0.30, 0.50, 0.96),
    mirror=(-2.10, 1.45, 0.98), lo_ys=(-2.99, -2.40, -1.45, 2.99), lo_glass=(1,))


def van(P, S, windows, rear_glass=True):
    """Tall one-box van: the third body segment is the windscreen; windows [(u0, u1)] are glass bands on the
    upper body sides of the long fourth segment (u 0 = its front, 1 = its back)."""
    ck.lo_block(P.lo_only, S)
    rings = ck.body(P.md, S, lambda k, i: ck.TRIM if i == 0 else ck.GLASS if k == 2 and i in (2, 3, 4)
                    else S.get("paint", ck.PAINT))
    a, b = rings[3], rings[4]
    for u0, u1 in windows:
        ps.patch(P.md, [a[2], b[2], b[3], a[3]], u0, u1, 0.08, 0.80, ck.GLASS)
        ps.patch(P.md, [b[5], a[5], a[4], b[4]], 1 - u1, 1 - u0, 0.08, 0.80, ck.GLASS)
    ck.wheels(P.md_only, S, 8, 3, hub=False)
    ck.wheels(P.hi, S, 12, 5)
    ck.lamps(P.hi, S, rings)
    ck.mirrors(P.hi, S, ck.TRIM)
    ck.rockers(P.hi, S)
    y, zs = S["body"][-1][0] + 0.004, S["shoulder"]
    if rear_glass:                                                      # rear door windows
        for x0, x1 in ((-0.80, -0.06), (0.06, 0.80)):
            ps.face(P.hi, [(x0, y, zs + 0.20), (x1, y, zs + 0.20), (x1, y, zs + 0.75), (x0, y, zs + 0.75)], ck.GLASS,
                    (0, 1, 0))
    return rings


def cargo_van(P):
    van(P, CARGO_VAN, [(0.0, 0.14)])


# Camper van with a hard-shell roof tent and a rolled awning (VW-Westfalia spirit on a modern low-roof van):
# 5.30 x 1.99 x 2.05 m (2.35 m with the tent), wheelbase 3.20 m.
CAMPER = dict(
    W=0.995, r=0.36, tw=0.21, axles=(-1.70, 1.50), shoulder=1.10, arch=0.44,
    body=[(-2.65, 0.36, 0.86, 0.86), (-2.52, 0.27, 1.04, 0.96), (-2.10, 0.24, 1.14, 1.0), (-1.20, 0.24, 2.0, 0.97),
          (2.65, 0.27, 2.0, 0.97)],
    nose=(0.30, 0.95), grille=(0.44, 0.70, 0.52), tail=(0.60, 1.15, 0.86, 0.94), plate=(0.30, 0.48, 0.94),
    mirror=(-1.75, 1.40, 0.95), lo_ys=(-2.65, -2.10, -1.20, 2.65), lo_glass=(1,))


def camper_van(P):
    S = CAMPER
    van(P, S, [(0.0, 0.15), (0.24, 0.48), (0.55, 0.80)])
    cp.roof_box(P.md, S, ("grey_mid", ps.ONE), -0.70, 1.75, 0.68, 0.26, z=2.0)              # roof tent shell
    ps.box(P.hi, 0.72, 0.80, -0.70, 1.80, 1.99, 2.10, ck.TRIM)                            # awning roll


# Cube (box) van on a cutaway cab (rental / delivery class): 6.80 x 2.30 x 3.20 m, wheelbase 3.90 m,
# box overhanging the cab roof, dual rear wheels under the box.
CUBE = dict(
    W=1.0, r=0.40, tw=0.24, axles=(-2.30, 1.60), shoulder=1.15, arch=0.48,
    body=[(-3.40, 0.40, 0.90, 0.86), (-3.26, 0.30, 1.08, 0.96), (-2.85, 0.28, 1.20, 1.0), (-1.90, 0.28, 2.40, 0.97),
          (-0.98, 0.28, 2.40, 0.97)],
    nose=(0.30, 0.95), grille=(0.46, 0.76, 0.55), mirror=(-2.45, 1.45, 0.95),
    lo_ys=(-3.40, -2.85, -0.95), lo_glass=(1,))


def cube_van(P):
    S, box = CUBE, ("white", (0.97, 0.97, 0.95))
    ck.lo_block(P.lo_only, S)
    ps.box(P.lo_only, -1.15, 1.15, -1.0, 3.4, 0.80, 3.2, box)
    rings = ck.body(P.md, S, lambda k, i: ck.TRIM if i == 0 else ck.GLASS if k == 2 and i in (2, 3, 4) else ck.PAINT)
    ps.box(P.md, -1.15, 1.15, -1.0, 3.4, 0.80, 3.2, box, bottom=True)                      # cargo box
    ps.box(P.md, -1.12, 1.12, -1.52, -0.98, 2.42, 3.14, box, bottom=True)                  # over-cab attic
    ps.box(P.md, -0.50, 0.50, -1.0, 3.3, 0.55, 0.82, lambda k, i: None if i < 0 and k > 0 else ck.TRIM, bottom=True)
    front = [S["axles"][0]]
    ck.wheels(P.md_only, S, 8, 3, hub=False, axles=front)
    ck.wheels(P.hi, S, 12, 5, axles=front)
    duals = dict(S, tw=0.40, out=0.06)                                  # rear duals as one wide tyre
    ck.wheels(P.md_only, duals, 8, 3, hub=False, axles=[1.60], w=1.04, arch=False)
    ck.wheels(P.hi, duals, 12, 5, axles=[1.60], w=1.04, arch=False)
    ck.lamps(P.hi, S, rings)
    ck.mirrors(P.hi, S, ck.TRIM)
    y = 3.404
    ps.face(P.hi, [(-1.0, y, 0.95), (1.0, y, 0.95), (1.0, y, 3.0), (-1.0, y, 3.0)], ("grey_mid", ps.ONE), (0, 1, 0))
    for s in (-1, 1):                                                   # roll-up door, tail lamps
        ps.face(P.hi, [(s * 1.04, y, 0.95), (s * 1.12, y, 0.95), (s * 1.12, y, 1.25), (s * 1.04, y, 1.25)], ck.TAIL,
                (0, 1, 0))


# Facilities utility cart (electric campus work cart): 3.0 x 1.30 x 1.95 m, roof canopy on posts, open
# cargo bed, amber beacon.
CART = dict(
    W=0.65, r=0.23, tw=0.17, axles=(-1.0, 0.95), shoulder=0.60, arch=0.28,
    body=[(-1.50, 0.25, 0.60, 0.88), (-1.36, 0.18, 0.80, 0.96), (-0.75, 0.18, 0.86, 1.0)],
    head=(0.42, 0.50, 0.30, 0.48), grille=(0.28, 0.36, 0.30))


def utility_cart(P):
    S = CART
    lo = dict(S, body=[(-1.5, 0.0, 0.6, 0.88), (-0.85, 0.0, 1.88, 1.0), (0.55, 0.0, 1.88, 1.0), (1.5, 0.0, 0.95, 1.0)],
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
    ck.wheels(P.md_only, S, 8, 3, hub=False)
    ck.wheels(P.hi, S, 12, 5)
    ck.lamps(P.hi, S)
