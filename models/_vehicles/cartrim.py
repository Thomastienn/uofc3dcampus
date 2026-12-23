"""What build_vehicles.py bolts onto a carshape.Car: wheels, mirrors, handles, seams, lamps, plates, wipers, rails, stripes
and lettering. Everything lies a few millimetres proud of the drawn loft (Car.side_x, Car.end_y)."""

import math

import bmesh
import bpy

import carkit as ck
import propshapes as ps
from carkit import PANE as GLASS, TRIM, TYRE
from carshape import Car, at

RIM = ("metal_light", (0.86, 0.87, 0.88))
RIM_FAR = ("grey_mid", (0.82, 0.83, 0.85))          # md: spokes and the dark between them as one tone
RIM_DARK = ("grey_dark", (0.8, 0.8, 0.82))
DISC = ("grey_dark", (0.36, 0.36, 0.38))            # brake and shadow behind the spokes
SEAM = ("grey_dark", (0.55, 0.55, 0.58))
CLAD = ("grey_dark", (0.82, 0.82, 0.84))            # unpainted black plastic
GRILLE = ("grey_dark", (0.42, 0.42, 0.45))
CHROME = ("metal_light", ps.ONE)
PLATE, PLATE_RED = ("cream", (0.97, 1.0, 1.0)), ("white", (0.80, 0.10, 0.12))
LENS = ("metal_light", (0.80, 0.84, 0.90))         # clear lamp cover; the bulbs inside are HEAD


# -------------------------------------------------------------------- wheels ----
def wheels(B, S, lod=1, axles=None, w=None, rim=RIM, spokes=5):
    """Tyre, dished rim and spokes on both sides of every axle, a vertex on the ground."""
    r, tw, k = S["r"], S.get("tw", 0.22), S.get("rim", 0.70)
    n = (12 if S.get("lean") else 16) if lod else 8
    for yc in axles or S["axles"]:
        for s in (-1, 1):
            xo = (w or S["W"]) - 0.012 + S.get("out", 0.0)
            ring = lambda q, x, m=n: [(s * x, y, z) for _, y, z in ps.circle((0, yc, r), q, m, "x", -m / 4)]
            def band(a, b, look, face):
                for i in range(n):
                    j = (i + 1) % n
                    if face or min(a[i][2], a[j][2]) < (1.3 * r if lod else 0.55 * r) or w and lod:
                        q = [a[i], a[j], b[j], b[i]]
                        ps.face(B, q, look, (s * face, (a[i][1] + a[j][1]) / 2 - yc, (a[i][2] + a[j][2]) / 2 - r))
            band(ring(r, xo - tw), ring(r, xo - 0.02 * lod), TYRE, 0)
            if not lod:
                ps.face(B, ring(r, xo), TYRE, (s, 0, 0))
                ps.face(B, ring(r * k * 0.94, xo + 0.006, S.get("md_rim", 6)), RIM_FAR if rim is RIM else rim, (s, 0, 0))
                continue
            ps.face(B, [p for p in ring(r, xo - tw) if p[2] < 1.01 * r], TYRE, (-s, 0, 0))      # inner side, seen under the car
            lip, bowl = ring(r * k, xo), ring(r * (k - 0.05), xo - 0.035)
            band(ring(r, xo - 0.02), lip, TYRE, 4)
            band(lip, bowl, rim, 4)
            ps.face(B, bowl, DISC, (s, 0, 0))
            hub = 0.0 if S.get("lean") else 0.10 * r
            for m in range(spokes):
                a = 2 * math.pi * (m + 0.25) / spokes
                u, v = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))
                p = lambda d, e, x: (s * x, yc + u[0] * d + v[0] * e, r + u[1] * d + v[1] * e)
                tip, half = r * (k - 0.03), 0.30 * r / spokes
                ps.face(B, [p(hub, -half * 1.5, xo - 0.012), p(tip, -half * 0.8, xo - 0.006), p(tip, half * 0.8, xo - 0.006), p(hub, half * 1.5, xo - 0.012)], rim, (s, 0, 0))
            if hub:
                ps.face(B, [(s * (xo - 0.008), y, z) for _, y, z in ps.circle((0, yc, r), 0.16 * r, 6, "x")], rim, (s, 0, 0))


# ------------------------------------------------------------- side details ----
def seams(B, C, ys, z0=None, z1=None, look=SEAM, t=0.012):
    """Door gaps: thin dark strips up the side at each y of ys, following the loft."""
    S = C.S
    for y in ys:
        rows = [p[0] for p in at(S["side"], y)]
        a, b = rows[0] + 0.03 if z0 is None else z0, rows[-1] - 0.004 if z1 is None else z1
        zs = [a] + [z for z in rows if a + 0.03 < z < b - 0.03] + [b]
        for p, q in zip(zs, zs[1:]):
            C.B, keep = B, C.B
            C.quad([(C.side_x(yy, z) + 0.003, yy, z) for yy, z in ((y - t / 2, p), (y + t / 2, p), (y + t / 2, q), (y - t / 2, q))], look, (1, 0, 0))
            C.B = keep


def strip(B, C, y0, y1, z0, z1, look, off=0.004, sides=(-1, 1)):
    """Band along the side from y0 to y1; z0 and z1 numbers, or functions of y."""
    f0, f1 = [(z if callable(z) else lambda y, z=z: z) for z in (z0, z1)]
    ys = sorted({y0, y1} | {row[1][1] for row, p in zip(C.grid, C.plan) if p[2] == "S" and y0 + 0.02 < row[1][1] < y1 - 0.02})
    k = 0
    while k + 2 < len(ys):                                          # skip columns the band passes within 2 mm of
        a, y, b = ys[k:k + 3]
        t = (y - a) / (b - a)
        near = all(abs(C.side_x(y, f(y)) - C.side_x(a, f(a)) * (1 - t) - C.side_x(b, f(b)) * t) < 0.002
                   and abs(f(y) - f(a) * (1 - t) - f(b) * t) < 0.002 for f in (f0, f1))
        if near:
            del ys[k + 1]
        else:
            k += 1
    for a, b in zip(ys, ys[1:]):
        pts = [(C.side_x(y, z) + off, y, z) for y, z in ((a, f0(a)), (b, f0(b)), (b, f1(b)), (a, f1(a)))]
        for s in sides:
            ps.face(B, [(s * x, y, z) for x, y, z in pts], look, (s, 0, 0))


def handles(B, C, ys, z, look=None, w=0.19):
    """Door pulls: small bars standing off the doors."""
    for y in ys:
        x = C.side_x(y, z)
        for s in (-1, 1):
            ps.box(B, *sorted((s * (x - 0.02), s * (x + 0.028))), y - w / 2, y + w / 2, z - 0.014, z + 0.016, look or C.paint, bottom=True)


def mirrors(B, C, y=None, z=None, look=None, size=(0.20, 0.10, 0.14)):
    """Door mirrors: a rounded housing on a short arm at the foot of the windscreen pillar."""
    S = C.S
    y = S["cols"][0][0] + 0.24 if y is None else y
    x, _, zb = C.edge(y)
    z = zb + 0.05 if z is None else z
    lx, ly, lz = size
    look = look or C.paint
    def ring(px, k):
        return [(px, y - ly * k, z + lz * 0.18), (px, y - ly * 0.5 * k, z + lz * (0.5 + 0.5 * k)), (px, y + ly * 0.3, z + lz * (0.5 + 0.5 * k)),
                (px, y + ly * 0.3, z + lz * (0.5 - 0.5 * k)), (px, y - ly * 0.4 * k, z + lz * (0.5 - 0.5 * k))]
    for s in (-1, 1):
        x0 = x + 0.03
        ps.solid(B, [[(s * a, b, c) for a, b, c in ring(px, k)] for px, k in ((x0, 0.9), (x0 + lx * 0.75, 1.0), (x0 + lx, 0.55))], look, caps=(True, True))
        ps.face(B, [(s * a, y + ly * 0.3 + 0.004, c) for a, c in ((x0 + 0.02, z + 0.02), (x0 + lx * 0.8, z + 0.02), (x0 + lx * 0.8, z + lz - 0.02), (x0 + 0.02, z + lz - 0.02))], GLASS, (0, 1, 0))
        ps.box(B, *sorted((s * (x - 0.07), s * (x0 + 0.03))), y - 0.05, y + 0.01, z - 0.01, z + 0.05, TRIM, bottom=True)


# -------------------------------------------------------------- end details ----
def panel(B, C, x0, x1, z0, z1, look, front=True, off=0.006, both=False):
    """Patch on the front or rear face from x0 to x1, bent with it; z0 and z1 a number or a pair (at x0, at x1)."""
    s = -1 if front else 1
    z0, z1 = [(z, z) if isinstance(z, (int, float)) else z for z in (z0, z1)]
    ts = [0.0] + [t for t in ((abs(f) * C.S["W"] - x0) / (x1 - x0) for f, _ in C.S["nose" if front else "tail"]) if 0.04 < t < 0.96] + [1.0]
    for m in ((1, -1) if both else (1,)):
        for a, b in zip(ts, ts[1:]):
            q = []
            for t, zz in ((a, z0), (b, z0), (b, z1), (a, z1)):
                x, z = x0 + (x1 - x0) * t, zz[0] + (zz[1] - zz[0]) * t
                q.append((m * x, C.end_y(x, z, front) + s * off, z))
            ps.face(B, q, look, (0, s, 0))


def bars(B, C, w, zs, look, h=0.016, off=0.012):
    """Grille slats across the front face, half width w."""
    for z in zs:
        panel(B, C, 0.0, w, z - h / 2, z + h / 2, look, off=off, both=True)


def plate(B, C, z, x=0.0, y=None):
    """Alberta rear plate (none is issued for the front): white, red province line and number blocks. z its centre."""
    y = max(C.end_y(0.15, z + d, False) for d in (-0.07, 0.07)) + 0.012 if y is None else y
    rect = lambda x0, x1, z0, z1, look, d: ps.face(B, [(x + x0, y + d, z + z0), (x + x1, y + d, z + z0), (x + x1, y + d, z + z1), (x + x0, y + d, z + z1)], look, (0, 1, 0))
    rect(-0.165, 0.165, -0.085, 0.085, TRIM, -0.004)
    rect(-0.153, 0.153, -0.076, 0.076, PLATE, 0.0)
    rect(-0.055, 0.055, 0.040, 0.060, PLATE_RED, 0.003)
    for k in range(7):
        if k != 3:
            rect(-0.128 + k * 0.0375, -0.100 + k * 0.0375, -0.045, 0.024, PLATE_RED, 0.003)


def wiper(B, C, front=True):
    """Wiper blades on the windscreen, or one on the rear glass."""
    rows = C.glass if not front else None
    if front:
        c = C.S["cols"]
        base = C.edge(c[0][0], 0.02)
        bow = C.S.get("cowl", 0.14)
        for x0, x1 in ((-0.62, 0.02), (0.06, 0.66)):
            p = [(x * base[0], c[0][0] - bow * (1 - x * x) - 0.018, base[2] + C.S.get("crown", 0.05) * 0.8 * (1 - x * x) + 0.012) for x in (x0, x1)]
            up = 0.035
            ps.face(B, [p[0], p[1], (p[1][0], p[1][1] + up, p[1][2] + up * 0.9), (p[0][0], p[0][1] + up * 0.4, p[0][2] + up * 0.4)], TRIM, (0, -1, 1))
    elif rows:
        a, b = rows[1][0], rows[1][1]
        ps.face(B, [(-0.02, a[1] + 0.012, a[2] + 0.02), (b[0] * 0.62, a[1] + 0.012, a[2] + 0.05), (b[0] * 0.62, a[1] + 0.012, a[2] + 0.07), (-0.02, a[1] + 0.012, a[2] + 0.05)], TRIM, (0, 1, 0.3))


# -------------------------------------------------------------------- roof ----
def rails(B, C, look=TRIM, y0=None, y1=None, inset=0.03, h=0.055, t=0.03):
    """Roof rails: two bars following the roof edge on short feet."""
    S = C.S
    y0, y1 = S["cols"][0][1] + 0.25 if y0 is None else y0, S["cols"][-1][1] - 0.12 if y1 is None else y1
    z = lambda y: at(S["roof"], y) - S.get("drop", 0.05) * 0.8
    ys = [y0 + (y1 - y0) * k / 3 for k in range(4)]
    for s in (-1, 1):
        x = s * (S["wr"] * 0.97 - inset)
        ps.tube(B, [(y0 - 0.06, z(y0))] + [(y, z(y) + h) for y in ys] + [(y1 + 0.06, z(y1))], t, look, x=x)


def spoiler(B, C, length=0.12, look=None, lift=0.0):
    """Roof spoiler: the roof carried on over the rear glass."""
    e = C.over[-1]
    top = [(x * 0.98, y - 0.01, z + 0.006 + lift) for x, y, z in e]
    tip = [(x * 0.95, y + length, z - 0.02 + lift) for x, y, z in e]
    low = [(x, y - 0.02, z - 0.035) for x, y, z in tip]
    keep, C.B = C.B, B
    C.sheet([top, tip], look or C.paint, (0, 0, 1))
    C.sheet([tip, low], look or C.paint, (0, 1, 0))
    C.sheet([low, [(x, y - 0.02, z - 0.05) for x, y, z in e]], TRIM, (0, 0, -1))
    C.quad([top[-1], tip[-1], low[-1]], look or C.paint, (1, 0, 0))
    C.B = keep


# ------------------------------------------------------------------ writing ----
# Stroke letters, polylines of (x 0-2, y 0-4) points: two triangles a stroke, a quarter of what font glyphs cost.
GLYPHS = {
    "A": ("001420", "0121"), "C": ("24040020", ), "D": ("00041423211000", ), "E": ("24040020", "0212"), "F": ("0004", "0424", "0212"),
    "G": ("2404002022", "2212"), "I": ("1014", ), "L": ("040020", ), "M": ("0004122420", ), "N": ("00042024", ), "O": ("0004242000", ),
    "P": ("0004242202", ), "R": ("0004242202", "0220"), "S": ("240402222000", ), "T": ("0424", "1410"), "U": ("04002024", ), "V": ("041024", ),
    "Y": ("0412", "2412", "1210"), "0": ("0004242000", ), "1": ("1014", ), "2": ("042422020020", ), "4": ("040222", "2420"), "5": ("240402222000", )}


def write(B, C, text, y, z, h, look, s=1, bold=0.20, off=0.008, gap=0.26, wide=0.62):
    """Lettering on the side s, centred at y with its baseline at z, readable from outside; returns its width."""
    w, t = h * wide, h * bold
    adv = [w * 0.45 if c in "I1" else w * 0.5 if c == " " else w for c in text]
    total = sum(adv) + h * gap * (len(text) - 1)
    u = -total / 2
    for c, a in zip(text, adv):
        for line in GLYPHS.get(c, ()):
            pts = [(int(line[k]) / 2 * w - (w * 0.275 if c in "I1" else 0), int(line[k + 1]) / 4 * h) for k in range(0, len(line), 2)]
            for p, q in zip(pts, pts[1:]):
                d = math.dist(p, q)
                e = ((q[0] - p[0]) / d * t / 2, (q[1] - p[1]) / d * t / 2)
                box = [(p[0] - e[0] - e[1], p[1] - e[1] + e[0]), (q[0] + e[0] - e[1], q[1] + e[1] + e[0]), (q[0] + e[0] + e[1], q[1] + e[1] - e[0]), (p[0] - e[0] + e[1], p[1] - e[1] - e[0])]
                at_ = [(y + s * (u + a_), z + b_) for a_, b_ in box]
                ps.face(B, [(s * (C.side_x(yy, zz) + off), yy, zz) for yy, zz in at_], look, (s, 0, 0))
        u += a + h * gap
    return total


# --------------------------------------------------------------- whole car ----
def far(B, S, top=True):
    """lo stand-in: a tapered hull with a dark wheel band and a glass cab under a painted roof."""
    c, (y0, y1) = S["cols"], S["L"]
    rows = lambda y: at(S["side"], y)[-1]
    body = [(y0 + S["nose"][2][1], 0, S["front"][-1][0], S["nose"][3][0]), (c[0][0], 0, rows(c[0][0])[0], 1.0),
            (y1 - S["tail"][2][1], 0, S["back"][-1][0], S["tail"][3][0])]
    e = lambda k: at(S["roof"], c[k][1]) - 0.02
    cab = [ck.rect(rows(c[0][0])[0] - 0.05, c[0][0], c[-1][0], S["W"] - rows(0)[1] - 0.02), ck.rect(max(e(0), e(-1)), c[0][1], c[-1][1], S["wr"])]
    ck.lo_block(B, dict(S, pane=GLASS, body=body, shoulder=rows(0)[0] - 0.06, cabin=[(0, c[0][0]), (0, 0)]), cab=cab)


def car(P, S, open_top=None):
    """The standard car in its tiers; returns the hi Car so the kind can bolt on its own parts. open_top(B, C) draws
    everything above the belt instead of the closed cabin."""
    far(P.lo_only, S)
    M = Car(P.md_only, S, 0)
    M.body()
    open_top(P.md_only, M) if open_top else M.cabin()
    wheels(P.md_only, S, 0)
    C = Car(P.hi, S, 1)
    C.far = M
    C.body()
    open_top(P.hi, C) if open_top else C.cabin()
    wheels(P.hi, S, 1, rim=S.get("rim_look", RIM), spokes=S.get("spokes", 5))
    seams(P.hi, C, S["doors"])
    if "pulls" in S:
        handles(P.hi, C, *S["pulls"], look=S.get("pull_look"))
    mirrors(P.hi, C, look=S.get("mirror_look"), size=S.get("mirror", (0.20, 0.10, 0.14)))
    if not open_top:
        wiper(P.hi, C)
    if "plate" in S:
        plate(P.hi, C, S["plate"])
    return C


def smooth(draw, angle=38.0):
    """The kind with soft shading: faces share corners, edges sharper than `angle` stay crisp."""
    def out(P):
        for o in bpy.data.objects:                                  # models built before stand on the same spot: keep them out of the AO bake
            o.hide_render = True
        draw(P)
        bm = P.B.bm
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.001)
        for f in bm.faces:
            f.smooth = True
        for e in bm.edges:
            e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(4.0) < math.radians(angle)
    return out
