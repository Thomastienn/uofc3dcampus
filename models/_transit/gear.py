"""C-Train running gear and roof gear shared by every kind: trucks, underframe, couplers, roof boxes, raised pantograph."""

import math

import propshapes as ps

ONE = ps.ONE
SEAM = ("grey_dark", (0.30, 0.30, 0.30))
TRUCK = ("grey_dark", (0.75, 0.73, 0.70))
WHEEL = ("grey_mid", (0.62, 0.58, 0.54))
STEEL = ("metal_light", (0.8, 0.8, 0.8))
RUBBER = ("grey_dark", (0.45, 0.45, 0.45))
YELLOW = ("white", (0.95, 0.72, 0.10))
INSUL = ("cream", (0.70, 0.45, 0.36))

WIRE = 5.0           # contact wire above top of rail: the pantograph head's top
GAUGE = 1.435
WHEELBASE = 1.8      # power and centre trucks, Siemens datasheets
R_WHEEL = 0.36       # 720 mm new wheel


def ycyl(B, xc, zc, r, y0, y1, look, n=10, caps=(True, True), smooth=False):
    """Cylinder along Y, a vertex at the bottom (touches z = zc - r)."""
    circ = lambda y: [(xc + r * math.sin(2 * math.pi * k / n), y, zc - r * math.cos(2 * math.pi * k / n)) for k in range(n)]
    a, b = circ(y0), circ(y1)
    ps.solid(B, [a, b], look, caps)
    if smooth:
        B.bm.faces.ensure_lookup_table()
        for f in B.bm.faces[-(n + sum(caps)):]:
            f.smooth = abs(f.normal.y) < 0.5


def bar(B, a, b, r, look, n=4):
    """Round-ish rod from a to b, radius r, n sides."""
    d = [q - p for p, q in zip(a, b)]
    l = math.sqrt(sum(c * c for c in d))
    d = [c / l for c in d]
    u = (0.0, 1.0, 0.0) if abs(d[1]) < 0.9 else (1.0, 0.0, 0.0)
    v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]
    k = math.sqrt(sum(c * c for c in v))
    v = [c / k for c in v]
    w = [v[1] * d[2] - v[2] * d[1], v[2] * d[0] - v[0] * d[2], v[0] * d[1] - v[1] * d[0]]
    at = lambda p: [tuple(pc + r * (math.cos(t) * vc + math.sin(t) * wc) for pc, vc, wc in zip(p, v, w))
                    for t in (2 * math.pi * (i + 0.5) / n for i in range(n))]
    ps.solid(B, [at(a), at(b)], look, caps=(True, True))


def pair(sy, a, b):
    return sorted((sy * a, sy * b))


def trucks_box(B, xs):
    """md/lo stand-in: a dark block per truck from the rail up into the body."""
    for xc in xs:
        ps.box(B, xc - 1.28, xc + 1.28, -1.0, 1.0, 0.0, 0.62, lambda k, i: SEAM if i >= 0 else None)


def trucks(B, xs):
    """Per truck: four wheels on the rails with hubs, axles, side frames dropped between the axles, chevron springs, track brakes."""
    yw = GAUGE / 2 + 0.035                                       # wheel tread centre over the rail head
    for xc in xs:
        for ax in (-WHEELBASE / 2, WHEELBASE / 2):
            x = xc + ax
            for sy in (-1, 1):
                ycyl(B, x, R_WHEEL, R_WHEEL, *pair(sy, yw - 0.07, yw + 0.06), WHEEL, 18, (sy < 0, sy > 0), smooth=True)
                ycyl(B, x, R_WHEEL, 0.27, *pair(sy, yw + 0.055, yw + 0.075), TRUCK, 12, (sy < 0, sy > 0))
                ycyl(B, x, R_WHEEL, 0.12, *pair(sy, yw + 0.07, 1.10), STEEL, 8, (sy < 0, sy > 0))                 # axle box cover
                for dx in (-0.19, 0.19):                                                                          # chevron springs
                    ps.box(B, x + dx - 0.05, x + dx + 0.05, *pair(sy, 0.86, 1.06), 0.26, 0.56, RUBBER, bottom=True)
            ps.box(B, x - 0.07, x + 0.07, -0.70, 0.70, R_WHEEL - 0.07, R_WHEEL + 0.07, SEAM, bottom=True)
        for sy in (-1, 1):
            y0, y1 = pair(sy, 0.88, 1.02)
            top = [(-1.24, 0.60), (-0.62, 0.60), (-0.42, 0.50), (0.42, 0.50), (0.62, 0.60), (1.24, 0.60)]         # side frame
            low = [(-1.24, 0.48), (-0.68, 0.46), (-0.48, 0.28), (0.48, 0.28), (0.68, 0.46), (1.24, 0.48)]
            ps.solid(B, [[(xc + u, y0, zb), (xc + u, y1, zb), (xc + u, y1, zt), (xc + u, y0, zt)] for (u, zt), (_, zb) in zip(top, low)],
                     TRUCK, (True, True))
            ycyl(B, xc, 0.56, 0.17, *pair(sy, 0.80, 1.05), RUBBER, 8, (sy < 0, sy > 0))                           # secondary spring
            ps.box(B, xc - 0.52, xc + 0.52, *pair(sy, 0.70, 0.82), 0.09, 0.20, TRUCK, bottom=True)                # track brake
        ps.box(B, xc - 0.42, xc + 0.42, -0.86, 0.86, 0.30, 0.62, SEAM, bottom=True)                              # bolster, motors


def underframe(B, W, spans, boxes):
    """Dark underside: spans (x0, x1) at the floor over the trucks, boxes (x0, x1, z0) of equipment between them, on both halves."""
    for sx in (1, -1):
        for x0, x1 in spans:
            a, b = sorted((sx * x0, sx * x1))
            ps.box(B, a, b, -(W - 0.06), W - 0.06, 0.70, 0.90, SEAM, bottom=True)
        for x0, x1, z0 in boxes:
            a, b = sorted((sx * x0, sx * x1))
            ps.box(B, a, b, -(W - 0.10), W - 0.10, z0, 0.72, SEAM, bottom=True)


def couplers(B, half, x_in, full):
    """Automatic coupler out to the coupling face at +-half (sets the car's length): shank, head; full adds the electric head
    with its yellow label, centring cone, uncoupling lever and hoses."""
    for sx in (1, -1):
        X = lambda a, b: sorted((sx * a, sx * b))
        ps.box(B, *X(x_in, half - 0.40), -0.09, 0.09, 0.50, 0.66, TRUCK, bottom=True)
        ps.box(B, *X(half - 0.42, half), -0.21, 0.21, 0.42, 0.72, TRUCK, bottom=True)
        if full:
            ps.box(B, *X(half - 0.45, half - 0.04), -0.26, 0.26, 0.73, 0.86, STEEL, bottom=True)
            ps.box(B, *X(half - 0.30, half - 0.14), -0.12, 0.12, 0.855, 0.872, YELLOW)
            ps.box(B, *X(half - 0.05, half - 0.001), -0.15, -0.03, 0.50, 0.64, SEAM, bottom=True)
            ps.solid(B, [[(sx * (half - d), 0.09 + r * math.cos(t), 0.57 + r * math.sin(t)) for t in (math.pi * k / 4 for k in range(8))]
                         for d, r in ((0.05, 0.075), (0.002, 0.05))], STEEL, (False, True))
            bar(B, (sx * (half - 0.25), 0.20, 0.45), (sx * (half - 0.12), 0.34, 0.24), 0.016, STEEL)
            for y in (-0.33, 0.33):                                                                               # hoses
                bar(B, (sx * (x_in - 0.02), y, 0.62), (sx * (x_in + 0.24), y * 0.95, 0.40), 0.022, SEAM)
                bar(B, (sx * (x_in + 0.24), y * 0.95, 0.40), (sx * (half - 0.38), y * 0.6, 0.48), 0.022, SEAM)


def roof_boxes(B, roof, boxes, grilles=None):
    """Roof units (x0, x1, half width, height, look) at signed x, tapered a little; grilles: builder for dark louvres on the sides."""
    for x0, x1, hw, h, look in boxes:
        sq = lambda z, t: [(x0 + t, -hw + t, z), (x1 - t, -hw + t, z), (x1 - t, hw - t, z), (x0 + t, hw - t, z)]
        ps.solid(B, [sq(roof - 0.02, 0), sq(roof + h * 0.75, 0.01), sq(roof + h, 0.07)], look)
        if grilles and h > 0.2:
            n = max(2, round((x1 - x0) / 0.45))
            for k in range(n):
                a, b = x0 + (x1 - x0) * (k + 0.12) / n, x0 + (x1 - x0) * (k + 0.88) / n
                for sy in (1, -1):
                    ps.face(grilles, [(x, sy * (hw + 0.003), roof + h * v) for x, v in ((a, 0.22), (b, 0.22), (b, 0.65), (a, 0.65))],
                            SEAM, (0, sy, 0))


def pantograph(B, roof, x0, full):
    """Single-arm pantograph raised to the wire: base on insulators at x0 .. x0 + 1.9, knee towards +X, head over x0 + 0.6.
    Arm lengths as in the Siemens elevations (lower 1.45 m, upper 2.26 m)."""
    k, zb = ("grey_dark", (0.75, 0.75, 0.78)), roof + 0.24
    foot, head = (x0 + 1.15, zb + 0.06), (x0 + 0.60, WIRE - 0.10)
    d = math.hypot(head[0] - foot[0], head[1] - foot[1])          # knee: where the two arm lengths meet, on the +X side
    a = (1.45 ** 2 - 2.26 ** 2 + d * d) / (2 * d)
    h = math.sqrt(1.45 ** 2 - a * a)
    ux, uz = (head[0] - foot[0]) / d, (head[1] - foot[1]) / d
    knee = (foot[0] + a * ux + h * uz, foot[1] + a * uz - h * ux)
    if knee[1] < zb + 0.05:
        raise ValueError(f"pantograph knee {knee} is in the roof")
    for y in (-0.45, 0.45):
        ps.box(B, x0, x0 + 1.9, y - 0.04, y + 0.04, zb - 0.06, zb, k, bottom=True)
        if full:
            for x in (x0 + 0.1, x0 + 1.8):
                ps.cyl(B, x, y, [(0.05, roof - 0.02), (0.085, roof + 0.05), (0.05, roof + 0.09), (0.085, roof + 0.13), (0.05, zb - 0.05)], INSUL, 8)
    for x in (x0 + 0.05, foot[0], x0 + 1.85) if full else (foot[0],):
        ps.box(B, x - 0.04, x + 0.04, -0.42, 0.42, zb - 0.055, zb + 0.02, k, bottom=True)
    bar(B, (foot[0], 0, foot[1]), (knee[0], 0, knee[1]), 0.045, k, 6 if full else 4)
    for y in (-1, 1) if full else (0,):                           # upper arm: a narrow V, wide at the head
        bar(B, (knee[0], y * 0.06, knee[1]), (head[0], y * 0.30, head[1]), 0.022 if full else 0.04, k)
    if full:
        bar(B, (foot[0] - 0.30, 0, foot[1]), (knee[0] + 0.10, 0, knee[1] - 0.10), 0.014, STEEL)                   # control rod
        bar(B, (knee[0], -0.10, knee[1]), (knee[0], 0.10, knee[1]), 0.06, k, 8)
        bar(B, (head[0], -0.34, head[1]), (head[0], 0.34, head[1]), 0.022, k)
        for y in (-0.45, 0.0, 0.45):                                                                              # raising springs, cable
            bar(B, (x0 + 0.15, y * 0.4, zb + 0.05), (foot[0] - 0.05, y * 0.4, zb + 0.09), 0.03, STEEL)
    for dx in (-0.15, 0.15):                                      # contact strips, their top at the wire; horns bent down
        ps.box(B, head[0] + dx - 0.03, head[0] + dx + 0.03, -0.55, 0.55, WIRE - 0.045, WIRE, SEAM, bottom=True)
        if full:
            for sy in (1, -1):
                pts = [(0.54, -0.022), (0.72, -0.045), (0.86, -0.13), (0.94, -0.26)]
                for (ya, za), (yb, zb2) in zip(pts, pts[1:]):
                    bar(B, (head[0] + dx, sy * ya, WIRE + za), (head[0] + dx, sy * yb, WIRE + zb2), 0.018, k)
    if full:
        for y in (-0.32, 0.32):
            bar(B, (head[0] - 0.15, y, WIRE - 0.07), (head[0] + 0.15, y, WIRE - 0.07), 0.018, k)
