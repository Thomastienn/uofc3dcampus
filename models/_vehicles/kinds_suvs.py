"""SUVs, crossovers and the minivan: generic class averages for Alberta's 2020s fleet; no makes."""

import propshapes as ps
import carkit as ck
import carparts as cp

# Subcompact crossover (HR-V / Kona / Crosstrek class): 4.35 x 1.80 x 1.60 m, wheelbase 2.61 m.
CROSS_SUB = dict(
    W=0.90, r=0.34, tw=0.20, axles=(-1.25, 1.36), shoulder=0.90, arch=0.42,
    body=[(-2.175, 0.34, 0.76, 0.86), (-2.0, 0.25, 0.93, 0.97), (-1.80, 0.21, 0.98, 1.0), (-0.80, 0.21, 1.06, 1.0),
          (1.92, 0.21, 1.08, 1.0), (2.175, 0.31, 1.03, 0.93)],
    cabin=[(1.02, -0.80, 2.06, 0.80), (1.53, 0.05, 1.92, 0.71), (1.59, 0.15, 1.82, 0.60)],
    nose=(0.40, 0.95), grille=(0.38, 0.62, 0.42), tail=(0.86, 0.98, 0.50, 0.80), plate=(0.40, 0.52, 0.55),
    pillars=((0.0, 0.06), (0.42, 0.47), (0.80, 1.0)))


def crossover_sub(P):
    ck.car(P, CROSS_SUB)
    cp.roof_rails(P.hi, CROSS_SUB)


# Compact SUV (RAV4 / CR-V / Rogue / Escape class): 4.60 x 1.86 x 1.70 m, wheelbase 2.69 m.
SUV_COMPACT = dict(
    W=0.93, r=0.36, tw=0.21, axles=(-1.30, 1.39), shoulder=0.95, arch=0.44,
    body=[(-2.30, 0.36, 0.80, 0.86), (-2.12, 0.26, 0.98, 0.97), (-1.90, 0.22, 1.03, 1.0), (-0.85, 0.22, 1.12, 1.0),
          (2.05, 0.22, 1.12, 1.0), (2.30, 0.32, 1.08, 0.93)],
    cabin=[(1.08, -0.85, 2.20, 0.82), (1.62, 0.0, 2.10, 0.73), (1.68, 0.10, 2.02, 0.62)],
    nose=(0.40, 0.95), grille=(0.40, 0.68, 0.45), tail=(0.90, 1.04, 0.50, 0.84), plate=(0.42, 0.54, 0.55),
    pillars=((0.0, 0.06), (0.40, 0.45), (0.78, 1.0)))


def suv_compact(P):
    ck.car(P, SUV_COMPACT)
    cp.roof_rails(P.hi, SUV_COMPACT)


# Mid-size three-row SUV (Highlander / Explorer / Pilot class): 5.00 x 1.98 x 1.78 m, wheelbase 2.87 m.
SUV_MID = dict(
    W=0.99, r=0.38, tw=0.22, axles=(-1.48, 1.39), shoulder=0.98, arch=0.46,
    body=[(-2.50, 0.38, 0.85, 0.86), (-2.30, 0.28, 1.03, 0.97), (-2.05, 0.23, 1.08, 1.0), (-0.95, 0.23, 1.16, 1.0),
          (2.25, 0.23, 1.16, 1.0), (2.50, 0.34, 1.12, 0.93)],
    cabin=[(1.12, -0.95, 2.42, 0.86), (1.70, -0.05, 2.32, 0.77), (1.77, 0.05, 2.25, 0.66)],
    nose=(0.40, 0.95), grille=(0.42, 0.72, 0.50), tail=(0.95, 1.08, 0.52, 0.90), plate=(0.44, 0.56, 0.58),
    pillars=((0.0, 0.05), (0.33, 0.37), (0.64, 0.68), (0.88, 1.0)))


def suv_mid(P):
    ck.car(P, SUV_MID)
    cp.roof_rails(P.hi, SUV_MID)


# Full-size SUV (Tahoe / Expedition / Yukon class): 5.35 x 2.06 x 1.93 m, wheelbase 3.07 m, boxy.
SUV_FULL = dict(
    W=1.03, r=0.41, tw=0.24, axles=(-1.62, 1.45), shoulder=1.05, arch=0.50,
    body=[(-2.675, 0.42, 1.08, 0.92), (-2.55, 0.32, 1.20, 0.98), (-2.35, 0.27, 1.24, 1.0), (-1.10, 0.27, 1.30, 1.0),
          (2.50, 0.27, 1.30, 1.0), (2.675, 0.38, 1.26, 0.95)],
    cabin=[(1.25, -1.10, 2.62, 0.90), (1.86, -0.30, 2.58, 0.83), (1.93, -0.22, 2.54, 0.72)],
    head=(0.84, 0.98, 0.56, 0.86), grille=(0.50, 0.98, 0.54), tail=(1.0, 1.20, 0.82, 0.92), plate=(0.48, 0.62, 0.65),
    pillars=((0.0, 0.05), (0.30, 0.34), (0.60, 0.64), (0.90, 1.0)))


def suv_full(P):
    ck.car(P, SUV_FULL)
    cp.roof_rails(P.hi, SUV_FULL)


# EV crossover with a smooth, grille-less nose and a glass roof (Model Y / Ioniq 5 / Mach-E class):
# 4.75 x 1.92 x 1.62 m, wheelbase 2.89 m.
EV = dict(
    W=0.96, r=0.37, tw=0.22, axles=(-1.45, 1.44), shoulder=0.92, arch=0.44,
    body=[(-2.375, 0.34, 0.72, 0.84), (-2.20, 0.25, 0.88, 0.96), (-1.95, 0.21, 0.95, 1.0), (-0.95, 0.21, 1.06, 1.0),
          (1.95, 0.21, 1.10, 1.0), (2.20, 0.24, 1.08, 0.96), (2.375, 0.34, 1.0, 0.88)],
    cabin=[(1.0, -0.95, 2.15, 0.82), (1.55, 0.0, 1.85, 0.72), (1.62, 0.12, 1.72, 0.60)],
    grille=(0.38, 0.46, 0.40), tail=(0.90, 0.98, 0.0, 0.82), plate=(0.42, 0.54, 0.55),
    pillars=((0.0, 0.06), (0.45, 0.50), (0.84, 1.0)),
    cabin_look=lambda k, i: ck.PAINT if k > 0 and i in (1, 3) else ck.GLASS)               # glass roof


def ev_crossover(P):
    ck.car(P, EV)
    z, y0, y1, w = EV["cabin"][-1]
    cp.top(P.hi, -w * 0.9, w * 0.9, y0 + 0.40, y0 + 0.46, z + 0.004, ck.PAINT)                 # roof cross bar
    y, x = EV["body"][0][0] - 0.004, EV["body"][0][3] * EV["W"] * 0.94                       # full-width light bar
    ps.face(P.hi, [(-x, y, 0.61), (x, y, 0.61), (x, y, 0.64), (-x, y, 0.64)], ck.HEAD, (0, -1, 0))


# Minivan (Grand Caravan / Sienna / Odyssey / Pacifica class): 5.15 x 2.00 x 1.78 m, wheelbase 3.03 m.
MINIVAN = dict(
    W=1.0, r=0.35, tw=0.21, axles=(-1.55, 1.48), shoulder=0.92, arch=0.43,
    body=[(-2.575, 0.34, 0.78, 0.86), (-2.40, 0.24, 0.95, 0.97), (-2.15, 0.19, 1.0, 1.0), (-1.30, 0.19, 1.08, 1.0),
          (2.40, 0.19, 1.08, 1.0), (2.575, 0.30, 1.04, 0.94)],
    cabin=[(1.02, -1.30, 2.50, 0.86), (1.70, -0.45, 2.42, 0.78), (1.77, -0.35, 2.36, 0.68)],
    nose=(0.40, 0.95), grille=(0.36, 0.62, 0.50), tail=(0.92, 1.04, 0.56, 0.88), plate=(0.40, 0.52, 0.58),
    pillars=((0.0, 0.07), (0.30, 0.34), (0.62, 0.66), (0.90, 1.0)))


def minivan(P):
    ck.car(P, MINIVAN)
    cp.roof_rails(P.hi, MINIVAN)
    cp.side_stripe(P.hi, MINIVAN, 0.2, 1.9, 0.86, 0.89, ck.TRIM)        # sliding-door rail


# Lifted 4x4 (Wrangler / Bronco 4-door class on 35-inch tyres): 4.85 x 1.95 (over flares) x 2.0 m,
# wheelbase 3.0 m, tyres standing 10 cm proud of the body under black flares, spare on the tailgate.
LIFTED = dict(
    W=0.88, r=0.445, tw=0.30, out=0.10, axles=(-1.50, 1.50), shoulder=1.10, arch=0.50,
    body=[(-2.30, 0.52, 1.08, 0.94), (-2.18, 0.44, 1.24, 0.99), (-1.15, 0.44, 1.30, 1.0), (2.15, 0.44, 1.30, 1.0),
          (2.30, 0.52, 1.24, 0.96)],
    cabin=[(1.26, -1.15, 2.22, 0.80), (1.98, -0.98, 2.22, 0.80)],
    head=(0.98, 1.12, 0.48, 0.70), grille=(0.62, 1.14, 0.42), tail=(0.86, 1.10, 0.74, 0.82), plate=(0.56, 0.66, 0.84),
    pillars=((0.0, 0.05), (0.35, 0.39), (0.70, 1.0)), band=0.6, md_full=False)


def lifted_4x4(P):
    ck.car(P, LIFTED)
    for yc in LIFTED["axles"]:                                          # black flares over the tyres
        for s in (-1, 1):
            inner = 3 if s > 0 else 1
            ps.box(P.md, *sorted((s * 0.86, s * 1.0)), yc - 0.58, yc + 0.58, 0.98, 1.06,
                   lambda k, i: None if i == inner else ck.TRIM, bottom=True)
    cp.spare(P.hi, LIFTED, 0.92, r=0.40, look=ck.TRIM)
    ps.box(P.hi, -0.58, 0.58, -0.9, 2.0, 1.97, 2.0, ck.TRIM)            # roof rack
