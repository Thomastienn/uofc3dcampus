"""Passenger cars: sedan, hatchback, wagon, coupe, microcar, convertible. Dimensions are generic class
averages (length x width x height, wheelbase, tyre) for cars common in Alberta in the 2020s; no makes."""

import propshapes as ps
import carkit as ck
import carparts as cp

# Compact sedan (Civic / Corolla / Elantra class): 4.65 x 1.80 x 1.44 m, wheelbase 2.70 m, 205/55R16.
SEDAN = dict(
    W=0.90, r=0.32, tw=0.19, axles=(-1.38, 1.32), shoulder=0.78,
    body=[(-2.325, 0.30, 0.66, 0.84), (-2.15, 0.22, 0.80, 0.96), (-1.95, 0.18, 0.85, 1.0), (-0.95, 0.18, 0.97, 1.0),
          (1.15, 0.18, 1.00, 1.0), (1.95, 0.18, 1.04, 1.0), (2.20, 0.24, 1.01, 0.97), (2.325, 0.32, 0.90, 0.88)],
    cabin=[(0.95, -0.95, 1.70, 0.80), (1.39, -0.08, 0.90, 0.69), (1.44, 0.0, 0.80, 0.56)],
    nose=(0.45, 0.95), grille=(0.34, 0.50, 0.36), tail=(0.72, 0.84, 0.40, 0.72), plate=(0.36, 0.46, 0.55),
    pillars=((0.0, 0.07), (0.45, 0.50), (0.80, 1.0)))


def sedan(P):
    ck.car(P, SEDAN)


# Hatchback (Golf / Mazda3 / Civic hatch class): 4.30 x 1.79 x 1.45 m, wheelbase 2.64 m.
HATCH = dict(
    W=0.895, r=0.32, tw=0.19, axles=(-1.27, 1.37), shoulder=0.80,
    body=[(-2.15, 0.30, 0.66, 0.84), (-1.98, 0.22, 0.80, 0.96), (-1.80, 0.18, 0.86, 1.0), (-0.85, 0.18, 0.97, 1.0),
          (1.95, 0.18, 1.02, 1.0), (2.15, 0.28, 0.98, 0.92)],
    cabin=[(0.95, -0.85, 2.02, 0.80), (1.40, 0.0, 1.88, 0.70), (1.45, 0.08, 1.78, 0.58)],
    nose=(0.45, 0.95), grille=(0.34, 0.50, 0.40), tail=(0.80, 0.92, 0.50, 0.76), plate=(0.36, 0.46, 0.55),
    pillars=((0.0, 0.07), (0.42, 0.47), (0.76, 1.0)))


def hatchback(P):
    ck.car(P, HATCH)


# Station wagon (Outback / Golf wagon class): 4.80 x 1.84 x 1.55 m (with rails), wheelbase 2.75 m.
WAGON = dict(
    W=0.92, r=0.34, tw=0.20, axles=(-1.42, 1.33), shoulder=0.82,
    body=[(-2.40, 0.32, 0.68, 0.84), (-2.22, 0.24, 0.84, 0.96), (-2.0, 0.20, 0.90, 1.0), (-0.95, 0.20, 1.0, 1.0),
          (2.15, 0.20, 1.04, 1.0), (2.40, 0.30, 1.0, 0.92)],
    cabin=[(0.97, -0.95, 2.28, 0.82), (1.43, -0.08, 2.20, 0.71), (1.48, 0.0, 2.12, 0.60)],
    nose=(0.45, 0.95), grille=(0.34, 0.52, 0.40), tail=(0.82, 0.94, 0.48, 0.80), plate=(0.36, 0.46, 0.55),
    pillars=((0.0, 0.06), (0.36, 0.40), (0.68, 0.72), (0.92, 1.0)))


def wagon(P):
    ck.car(P, WAGON)
    cp.roof_rails(P.hi, WAGON)


# Two-door coupe (sport compact / pony-car class): 4.70 x 1.88 x 1.36 m, wheelbase 2.72 m, 245/45R18.
COUPE = dict(
    W=0.94, r=0.33, tw=0.22, axles=(-1.33, 1.39), shoulder=0.74,
    body=[(-2.35, 0.28, 0.62, 0.84), (-2.17, 0.20, 0.76, 0.96), (-1.95, 0.16, 0.80, 1.0), (-0.70, 0.16, 0.92, 1.0),
          (1.25, 0.16, 0.98, 1.0), (2.05, 0.16, 1.00, 1.0), (2.35, 0.30, 0.92, 0.90)],
    cabin=[(0.90, -0.70, 1.80, 0.80), (1.30, 0.15, 0.98, 0.66), (1.35, 0.25, 0.83, 0.55)],
    nose=(0.40, 0.95), grille=(0.30, 0.48, 0.45), tail=(0.78, 0.88, 0.45, 0.80), plate=(0.34, 0.44, 0.55),
    pillars=((0.0, 0.08), (0.72, 1.0)))


def coupe(P):
    ck.car(P, COUPE)
    for s in (-1, 1):                                                   # twin exhausts
        cp.ycyl(P.hi, s * 0.5, 0.30, 0.04, 2.30, 2.37, ("metal_light", ps.ONE), 6)


# City microcar (two-seat Smart-like class): 2.70 x 1.66 x 1.55 m, wheelbase 1.87 m.
MICRO = dict(
    W=0.83, r=0.30, tw=0.18, axles=(-0.93, 0.94), shoulder=0.82,
    body=[(-1.35, 0.28, 0.72, 0.86), (-1.24, 0.20, 0.86, 0.97), (-0.95, 0.18, 0.93, 1.0), (-0.75, 0.18, 0.96, 1.0),
          (1.20, 0.18, 1.00, 1.0), (1.35, 0.28, 0.96, 0.92)],
    cabin=[(0.93, -0.75, 1.30, 0.78), (1.48, -0.12, 1.22, 0.70), (1.53, -0.02, 1.14, 0.60)],
    nose=(0.4, 0.95), grille=(0.32, 0.46, 0.30), tail=(0.62, 0.90, 0.56, 0.74), plate=(0.36, 0.46, 0.45),
    pillars=((0.0, 0.08), (0.90, 1.0)))


def microcar(P):
    rings, cab = ck.car(P, MICRO)
    a, b = cab[0], cab[1]                                               # dark safety-cell hoop on the glass
    for q in ((a[1], a[2], b[2], b[1]), (a[3], a[0], b[0], b[3])):
        ps.patch(P.hi, q, 0.56, 0.66, 0.0, 1.0, ck.TRIM, off=0.006)


# Two-seat roadster, top down (Miata class): 3.95 x 1.73 x 1.23 m, wheelbase 2.31 m.
ROADSTER = dict(
    W=0.865, r=0.31, tw=0.19, axles=(-1.14, 1.17), shoulder=0.70,
    body=[(-1.975, 0.28, 0.60, 0.84), (-1.82, 0.20, 0.72, 0.96), (-1.55, 0.15, 0.78, 1.0), (-0.45, 0.15, 0.84, 1.0),
          (1.40, 0.15, 0.86, 1.0), (1.80, 0.15, 0.86, 1.0), (1.975, 0.28, 0.80, 0.92)],
    cabin=[(0.80, -0.45, 1.20, 0.76), (0.94, -0.40, 1.15, 0.74)],      # lo only: a low tub with a dark top
    nose=(0.40, 0.95), grille=(0.28, 0.44, 0.40), tail=(0.66, 0.76, 0.40, 0.72), plate=(0.33, 0.43, 0.50),
    mirror=(-0.30, 0.82, 0.78))


def convertible(P):
    S = dict(ROADSTER)
    ck.lo_block(P.lo_only, S, cab=[ck.rect(0.80, -0.42, 1.05, 0.70), ck.rect(0.89, -0.40, 1.03, 0.68)])
    del S["cabin"]
    rings = ck.body(P.md, S)
    ck.wheels(P.md_only, S, 8, 3, hub=False)
    ck.wheels(P.hi, S, 12, 5)
    ck.lamps(P.hi, S, rings)
    ck.mirrors(P.hi, S)
    ck.rockers(P.hi, S)
    ps.patch(P.md, [rings[3][4], rings[3][3], rings[4][3], rings[4][4]], 0.12, 0.88, 0.03, 0.62, ck.TRIM)  # cockpit
    cp.windscreen(P.md, 0.72, -0.47, 0.82, -0.12, 1.14)
    for s in (-1, 1):                                                   # seats and roll hoops
        x0, x1 = sorted((s * 0.08, s * 0.58))
        ps.box(P.hi, x0 + 0.02, x1 - 0.02, 0.15, 0.62, 0.80, 0.98, ck.TRIM)
        ps.box(P.hi, x0, x1, 0.60, 0.72, 0.80, 1.22, ck.TRIM)
        ps.box(P.hi, x0 + 0.08, x1 - 0.08, 0.76, 0.82, 0.84, 1.10, ck.CHROME)
    ps.box(P.md, -0.62, 0.62, 0.86, 1.18, 0.83, 0.96, ck.TRIM)          # folded soft top
