"""Rare and easter-egg cars (weight <= 1): a late-60s muscle fastback, a vintage round beetle, a coupe in Dinos red and
gold and a stainless 80s gull-wing with its doors up. No badges. Spec keys: carshape.py."""

import math

import propshapes as ps
import carkit as ck
import carparts as cp
import cartrim as ct
from carkit import CHROME, GLASS as G, HEAD, PAINT as P_, TAIL, TRIM
from kinds_cars import COUPE, K, SEDAN, bulbs

STRIPE = ("grey_dark", ps.ONE)
DINO_RED = ("white", (0.80, 0.06, 0.12))
DINO_GOLD = ("white", (0.98, 0.76, 0.10))
GR = ct.GRILLE


def top_bands(B, C, bands, look, off=0.006):
    """Racing stripes over hood, roof and deck: laid on every upward face of the car near the centre line; bands [(x0, x1)]."""
    if not C.B.bm.faces:                                                # the scratch builder of another tier
        return
    bm, glass = C.B.bm, C.B.uv_flat("glass_black", [0])[0]
    faces = [f for f in bm.faces if f.normal.z > 0.55 and math.dist(f.loops[0][C.B.uv].uv, glass) > 0.01 and min(abs(v.co.x) for v in f.verts) < 0.45 and max(v.co.z for v in f.verts) > 0.6]
    out = []
    for f in faces:
        for x0, x1 in bands:
            pts = [tuple(v.co) for v in f.verts]
            for lim, sign in ((x0, 1), (x1, -1)):                       # clip to x0 <= x <= x1
                cut = []
                for p, q in zip(pts, pts[1:] + pts[:1]):
                    a, b = sign * (p[0] - lim), sign * (q[0] - lim)
                    if a >= 0:
                        cut.append(p)
                    if a * b < 0:
                        cut.append(tuple(u + (v - u) * a / (a - b) for u, v in zip(p, q)))
                pts = cut
            if len(pts) > 2:
                out.append(([(x, y, z + off) for x, y, z in pts], tuple(f.normal)))
    for pts, n in out:
        ps.face(B, pts, look, n)


# Late-60s muscle fastback (Mustang / Charger era): 4.72 x 1.88 x 1.31 m, wheelbase 2.75 m, chrome bumpers.
MUSCLE = dict(
    COUPE, md_rows=(0, 2, 3, 4), L=(-2.36, 2.36), W=0.93, r=0.34, R=0.39, tw=0.24, axles=(-1.36, 1.38), rim=0.62, rim_look=ct.RIM,
    nose=[(0, 0), (0.34, 0.0), (0.60, 0.01), (0.84, 0.04), (0.95, 0.10), (0.985, 0.24)],
    tail=[(0, 0), (0.34, 0.0), (0.60, 0.01), (0.86, 0.04), (0.95, 0.10), (0.985, 0.24)],
    front=[(0.26, 0.10), (0.42, 0.04), (0.48, 0.05), (0.72, 0.0), (0.80, 0.05)],
    back=[(0.30, 0.10), (0.44, 0.04), (0.56, 0.05), (0.78, 0.02), (0.89, 0.03)],
    side=[(-2.0, [(0.24, 0.05), (0.40, 0.03), (0.56, 0.01), (0.74, 0.0), (0.83, 0.06)]),
          (-0.60, [(0.20, 0.07), (0.34, 0.04), (0.56, 0.01), (0.78, 0.0), (0.88, 0.07)]),
          (1.0, [(0.20, 0.07), (0.34, 0.04), (0.56, 0.01), (0.82, 0.0), (0.93, 0.09)]),
          (2.05, [(0.28, 0.05), (0.42, 0.03), (0.58, 0.01), (0.80, 0.0), (0.92, 0.09)])],
    fcells=[(0, 4, 2, 3, GR), (0, 5, 0, 1, TRIM)], rcells=[(1, 4, 2, 3, TAIL), (0, 1, 2, 3, GR), (0, 5, 0, 1, TRIM)],
    doors=(-0.62, 0.52), cowl=0.12, crown=0.04, bulge=0.02, stern=0.06, puff=0.02,
    cols=[(-0.70, -0.22, P_), (-0.62, -0.15, G), (0.50, 0.42, P_), (0.56, 0.48, G), (0.92, 0.66, P_), (1.86, 0.84, P_)],
    roof=[(-0.24, 1.25), (0.05, 1.30), (0.45, 1.31), (0.84, 1.26)], wr=0.60, pulls=((0.36,), 0.74), pull_look=CHROME, plate=0.35, mirror_look=CHROME, mirror=(0.13, 0.08, 0.10))


def chrome_bumpers(P, S, z0, z1, w, rear=True, d=0.09):
    """Chrome bumper bars across the ends."""
    for y, s in ((S["L"][0], -1), (S["L"][1], 1))[: 2 if rear else 1]:
        path = [(-w, y - s * 0.16), (-w * 0.92, y + s * 0.02), (w * 0.92, y + s * 0.02), (w, y - s * 0.16)]
        ps.solid(P.hi, [[(x, yy, z0), (x, yy + s * d * 0.6, (z0 * 2 + z1) / 3), (x, yy + s * d * 0.6, (z0 + 2 * z1) / 3), (x, yy, z1)] for x, yy in path], CHROME, caps=(True, True))


def round_lamps(P, y, z, xs, r, look=HEAD, s=-1, n=12):
    """Round lamps with a chrome ring on the end plane y."""
    for x in xs:
        for sx in (-1, 1):
            for k, (q, lk) in enumerate(((r, CHROME), (r * 0.82, look))):
                ps.face(P.hi, [(a, y + s * 0.004 * (k + 1), b) for a, _, b in cp.yring(sx * x, 0, z, q, n)], lk, (0, s, 0))


def muscle_car(P):
    C = ct.car(P, MUSCLE)
    top_bands(P.hi, C, ((-0.24, -0.06), (0.06, 0.24)), STRIPE)
    chrome_bumpers(P, MUSCLE, 0.40, 0.50, 0.90)
    round_lamps(P, C.end_y(0.68, 0.60) - 0.012, 0.60, (0.66,), 0.095)
    ps.box(P.hi, -0.17, 0.17, -1.72, -1.20, 0.82, 0.935, lambda k, i: TRIM if i == 0 else P_)            # hood scoop


def dinos_car(P):
    """UCalgary Dinos colours on a coupe: red body, twin gold stripes over it, gold wheels, DINOS along the sills."""
    S = dict(COUPE, paint=DINO_RED, rim_look=DINO_GOLD, md_rows=(0, 3, 4))
    C = ct.car(P, S)
    bulbs(P, C, 0.71, x=0.64)
    top_bands(P.hi, C, ((-0.27, -0.09), (0.09, 0.27)), DINO_GOLD)
    for s in (-1, 1):
        ct.write(P.hi, C, "DINOS", -0.10, 0.40, 0.17, ("white", ps.ONE), s, bold=0.24)
        ct.strip(P.hi, C, -0.94, 0.86, 0.33, 0.36, DINO_GOLD, off=0.006, sides=(s,))
    top_bands(P.md_only, C.far, ((-0.27, 0.27),), DINO_GOLD)


# Stainless 80s gull-wing sports car (rear-engined wedge, louvred back glass), doors up: 4.27 x 1.99 x 1.14 m
# (1.9 m with the doors open), wheelbase 2.41 m. Unpainted brushed steel: fixed livery.
STEEL = ("metal_light", (0.92, 0.92, 0.93))
GULL = dict(
    COUPE, md_rows=(0, 2, 3, 4), md_nose=(0, 4), L=(-2.135, 2.135), W=0.985, r=0.32, R=0.37, tw=0.24, axles=(-1.23, 1.18), paint=STEEL, rim=0.68, rim_look=ct.RIM, spokes=6,
    nose=[(0, 0), (0.34, 0.01), (0.60, 0.03), (0.84, 0.08), (0.95, 0.16), (0.985, 0.30)],
    tail=[(0, 0), (0.34, 0.0), (0.60, 0.01), (0.86, 0.03), (0.95, 0.08), (0.985, 0.20)],
    front=[(0.18, 0.10), (0.34, 0.0), (0.46, 0.01), (0.58, 0.03), (0.64, 0.12)],
    back=[(0.26, 0.10), (0.44, 0.0), (0.60, 0.02), (0.80, 0.03), (0.90, 0.06)],
    side=[(-1.75, [(0.18, 0.03), (0.32, 0.0), (0.46, 0.0), (0.60, 0.02), (0.70, 0.12)]),
          (-0.70, [(0.17, 0.04), (0.28, 0.0), (0.54, 0.0), (0.74, 0.03), (0.84, 0.11)]),
          (1.0, [(0.17, 0.04), (0.28, 0.0), (0.56, 0.0), (0.78, 0.03), (0.90, 0.12)]),
          (1.8, [(0.22, 0.03), (0.36, 0.0), (0.58, 0.0), (0.80, 0.03), (0.92, 0.12)])],
    fcells=[(0, 4, 2, 3, GR), (0, 5, 0, 1, TRIM), (0, 5, 1, 2, ("grey_mid", ps.ONE))], rcells=[(1, 4, 2, 3, TAIL), (0, 1, 2, 3, GR), (0, 5, 0, 2, ("grey_mid", ps.ONE))],
    doors=(-0.66, 0.62), cowl=0.16, crown=0.03, bulge=0.0, stern=0.0,
    cols=[(-0.76, 0.06, P_), (-0.60, 0.16, TRIM), (0.60, 0.62, P_), (0.72, 0.66, P_), (1.40, 0.82, P_)], md_cols=(0, 1, 2, 4),
    roof=[(0.04, 1.10), (0.30, 1.14), (0.60, 1.14), (0.82, 1.12)], drop=0.03, wr=0.58, puff=0.01, pulls=None, plate=0.52, mirror_look=TRIM)


def gullwing(P):
    S = {k: v for k, v in GULL.items() if k != "pulls"}
    C = ct.car(P, S)
    lo, hi = C.glass[0], C.glass[-1]
    for j in range(6):                                                  # louvres over the back glass
        a, b = [[(1 - t) * u + t * v for u, v in zip(lo[1], hi[1])] for t in (0.10 + j * 0.14, 0.19 + j * 0.14)]
        ps.face(P.hi, [(-0.52, a[1] + 0.03, a[2] + 0.03), (0.52, a[1] + 0.03, a[2] + 0.03), (0.52, b[1] + 0.05, b[2] + 0.05), (-0.52, b[1] + 0.05, b[2] + 0.05)], ("grey_mid", ps.ONE), (0, 0.6, 1))
    round_lamps(P, C.end_y(0.60, 0.52) - 0.010, 0.52, (0.50, 0.66), 0.052, n=4)
    for s in (-1, 1):                                                   # doors hinged at the roof spine, up
        sec = lambda y, k: [(s * 0.30, y, 1.13), (s * 0.62, y, 1.13 + 0.42 * k), (s * 0.90, y, 1.13 + 0.74 * k), (s * 0.86, y, 1.17 + 0.77 * k), (s * 0.58, y, 1.18 + 0.44 * k), (s * 0.27, y, 1.17)]
        rings = [sec(-0.62, 0.94), sec(0.66, 1.0)]
        ps.solid(P.hi, rings, lambda k, i: G if i == 3 else TRIM if i in (0, 1) else STEEL, caps=(True, True))
        ps.solid(P.md_only, [[r[0], r[2], r[3], r[5]] for r in rings], lambda k, i: TRIM if i == 0 else STEEL, caps=(False, False))


# Vintage round beetle: 4.07 x 1.54 x 1.50 m, wheelbase 2.40 m; a domed pod between four separate mudguards.
BEETLE = dict(
    SEDAN, lean=True, md_rows=(0, 2, 4), L=(-1.98, 1.98), W=0.60, r=0.32, R=0.37, tw=0.16, out=0.16, axles=(-1.20, 1.20), rim=0.62, rim_look=CHROME, cw=0.02,
    nose=[(0, 0), (0.30, 0.03), (0.55, 0.10), (0.78, 0.22), (0.92, 0.34), (0.985, 0.50)],
    tail=[(0, 0), (0.30, 0.03), (0.55, 0.10), (0.78, 0.22), (0.92, 0.34), (0.985, 0.50)],
    front=[(0.28, 0.04), (0.40, 0.0), (0.50, 0.02), (0.60, 0.07), (0.70, 0.18)],
    back=[(0.28, 0.06), (0.40, 0.0), (0.50, 0.02), (0.62, 0.08), (0.72, 0.17)],
    side=[(-1.60, [(0.28, 0.02), (0.42, 0.0), (0.56, 0.0), (0.68, 0.03), (0.78, 0.12)]),
          (-0.62, [(0.26, 0.0), (0.40, -0.03), (0.62, -0.05), (0.82, -0.03), (0.93, 0.02)]),
          (0.60, [(0.26, 0.0), (0.40, -0.03), (0.62, -0.05), (0.84, -0.03), (0.95, 0.02)]),
          (1.60, [(0.28, 0.02), (0.42, 0.0), (0.56, 0.0), (0.68, 0.03), (0.80, 0.12)])],
    fcells=[(0, 5, 0, 1, TRIM)], rcells=[(0, 5, 0, 1, TRIM)], doors=(-0.60, 0.42), cowl=0.10, crown=0.12, stern=0.10, rcrown=0.12,
    cols=[(-0.66, -0.38, P_), (-0.56, -0.30, G), (0.38, 0.34, P_), (0.48, 0.44, G), (0.95, 0.76, P_), (1.36, 0.98, P_)], md_cols=(0, 1, 4, 5),
    roof=[(-0.40, 1.39), (-0.10, 1.48), (0.25, 1.50), (0.65, 1.46), (0.98, 1.35)], drop=0.09, wr=0.46, barrel=0.12, puff=0.05, rear=(0.35, 0.88), taper=(0.92, 0.88),
    pulls=((0.28,), 0.80), pull_look=CHROME, mirror=(0.11, 0.07, 0.10), mirror_look=CHROME)


def beetle(P):
    S = {k: v for k, v in BEETLE.items() if k != "plate"}
    C = ct.car(P, S)
    for B, n in ((P.hi, 9), (P.md_only, 4)):
        for yc in S["axles"]:                                           # mudguards: round arches from the pod out over the tyre
            for s in (-1, 1):
                rows = []
                for k in range(n):
                    a = math.radians(-8 + 196 * k / (n - 1))
                    c, d = math.cos(a), math.sin(a)
                    stretch = 1.12 if (c > 0) == (yc > 0) else 1.0      # longer towards the bumper
                    p = lambda x, q: (s * x, yc + q * c * stretch, S["r"] + q * d)
                    rows.append([p(0.50, 0.53), p(0.66, 0.50), p(0.76, 0.42), p(0.765, 0.36)] if n > 4 else [p(0.50, 0.52), p(0.76, 0.44)])
                for a, b in zip(rows, rows[1:]):
                    for i in range(len(a) - 1):
                        m = [sum(v) / 4 for v in zip(a[i], a[i + 1], b[i], b[i + 1])]
                        ps.face(B, [a[i], a[i + 1], b[i + 1], b[i]], C.paint, (m[0] * 0.8, m[1] - yc, m[2] - S["r"]))
    for s in (-1, 1):                                                   # running boards, lamps standing on the guards
        ps.box(P.hi, *sorted((s * 0.56, s * 0.74)), -0.72, 0.72, 0.28, 0.33, TRIM, bottom=True)
        for y, d, r, look, z in ((-1.70, -1, 0.10, HEAD, 0.66), (1.72, 1, 0.065, TAIL, 0.62)):
            ring = lambda q, yy: cp.yring(s * 0.63, yy, z, q, 10)
            ps.solid(P.hi, [ring(r * 0.7, y - d * 0.16), ring(r, y)], C.paint, caps=(False, False))
            ps.face(P.hi, ring(r, y), CHROME, (0, d, 0))
            ps.face(P.hi, ring(r * 0.84, y + d * 0.006), look, (0, d, 0))
    chrome_bumpers(P, S, 0.36, 0.44, 0.70)
    ct.plate(P.hi, C, 0.56, y=2.0)
