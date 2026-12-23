"""C-Train carbody as one surface with the livery cut into it, shared by every kind (build_ctrain.py). Running gear: gear.py.

Frame: +X along the car, +Y across, +Z up, metres, origin at the car centre on top of rail (z = 0). A quarter of the shell is
P(s, z): s = 0..m runs over the cab plan points from the front centre round the corner to the cab's rear edge, beyond m it is
metres back along the body side. The other quarters are mirrored. Overlays use side(x, z) and front(y, z), points on that surface.
"""

import math

import bpy

import propshapes as ps
from lettering import CAP

ONE = ps.ONE
GLASS = ("glass_black", ONE)
SEAM = ("grey_dark", (0.30, 0.30, 0.30))     # door gaps, rubber, underframe
OFF = 0.006          # overlay lift over the shell; stacked overlays use multiples
QUARTERS = [(sx, sy) for sx in (1, -1) for sy in (1, -1)]


def lerp(keys, x):
    """Piecewise linear through sorted (x, value) keys, flat outside; values may be tuples."""
    if x <= keys[0][0]:
        return keys[0][1]
    for (xa, a), (xb, b) in zip(keys, keys[1:]):
        if x <= xb:
            f = (x - xa) / (xb - xa)
            return tuple(p + f * (q - p) for p, q in zip(a, b)) if isinstance(a, tuple) else a + f * (b - a)
    return keys[-1][1]


def wave(keys):
    """Smooth curve through sorted (x, z) keys (cosine between them): a livery stripe's edge."""
    def f(x):
        x = min(max(x, keys[0][0]), keys[-1][0])
        for (xa, a), (xb, b) in zip(keys, keys[1:]):
            if x <= xb:
                return a + (b - a) * (1 - math.cos(math.pi * (x - xa) / (xb - xa))) / 2
    return f


class Shell:
    """section: (z, half width) of the body, bottom to roof edge. cab: (z, [(x, y), ...]) plan points from the front centre
    towards cab_x, whose own point is added; the same number of points in every row."""

    def __init__(self, cab_x, section, cab):
        self.cab_x, self.section, self.cab = cab_x, section, cab
        self.W = max(w for _, w in section)
        self.z0, self.top = section[0][0], section[-1][0]
        self.m = len(cab[0][1])
        self.kinks = sorted({round(z, 4) for z, _ in section} | {round(z, 4) for z, _ in cab})

    def far(self, points, rows):
        """A cheaper shell for the far tier: only these cab plan points and rows, the side one flat wall and a roof slope."""
        flat = [self.section[0], next((z, w) for z, w in self.section if z > 3.05), self.section[-1]]
        return Shell(self.cab_x, flat, [(z, [p[i] for i in points]) for z, p in self.cab if z in rows])

    def plan(self, z):
        """Cab outline at height z: [(x, y), ...] from the front centre to (cab_x, half width)."""
        rows = [[(r[0], p) for r in self.cab for p in (r[1][i],)] for i in range(self.m)]
        return [lerp(k, z) for k in rows] + [(self.cab_x, lerp(self.section, z))]

    def P(self, s, z):
        if s >= self.m:
            return self.cab_x - (s - self.m), lerp(self.section, z), z
        pl, i = self.plan(z), int(s)
        (xa, ya), (xb, yb) = pl[i], pl[i + 1]
        return xa + (s - i) * (xb - xa), ya + (s - i) * (yb - ya), z

    def x_of(self, s):
        """Plan x used to look a livery curve up."""
        return self.P(s, 1.3)[0]

    def side(self, x, z, sy=1, off=0.0):
        """Point on the car side at x (signed), lifted off along the side's slope."""
        def y(ax, z):
            pl = self.plan(z)[::-1]
            return lerp(self.section, z) if ax <= self.cab_x else lerp([(px, py) for px, py in pl], ax)
        ax = abs(x)
        dy = (y(ax, z + 0.01) - y(ax, z - 0.01)) / 0.02
        dx = (y(ax + 0.01, z) - y(ax, z)) / 0.01 if ax > self.cab_x else 0.0
        k = off / math.sqrt(1 + dy * dy + dx * dx)
        return x - math.copysign(1, x) * dx * k, sy * (y(ax, z) + k), z - dy * k

    def front(self, y, z, sx=1, off=0.0):
        """Point on the cab front at y (signed), lifted off along the front's rake."""
        def x(ay, z):
            return lerp([(py, px) for px, py in self.plan(z)], ay)
        ay = abs(y)
        dz, dy = (x(ay, z + 0.01) - x(ay, z - 0.01)) / 0.02, (x(ay + 0.01, z) - x(ay, z)) / 0.01
        k = off / math.sqrt(1 + dz * dz + dy * dy)
        return sx * (x(ay, z) + k), y - math.copysign(1, y) * dy * k, z - dz * k


def tri_face(B, pts, look, flip=False, smooth=False):
    """Face from points wound counter-clockwise seen from outside; repeated points are dropped, a sliver is skipped."""
    out = []
    for p in pts:
        if not any(math.dist(p, q) < 0.0015 for q in out):
            out.append(p)
    if len(out) < 3:
        return
    sw, tint = look
    B.face(out[::-1] if flip else out, B.uv_flat(sw, out), tint).smooth = smooth


def skin(B, sh, cols, bands, roof, smooth=lambda s, z: False):
    """The whole shell. cols: s breaks, front to articulation; bands(s_mid) -> [(top(x), look), ...] bottom to top; the
    first top is the foot (its look is unused)."""
    for sa, sb in zip(cols, cols[1:]):
        xa, xb = sh.x_of(sa), sh.x_of(sb)
        st, kinks = bands((sa + sb) / 2), sh.kinks if sa < sh.m else [round(z, 4) for z, _ in sh.section]
        for (f, _), (g, look) in zip(st, st[1:]):
            for k0, k1 in zip(kinks, kinks[1:]):
                q = _clip([(p[1], p[0]) for p in ((0, f(xa)), (1, f(xb)), (1, max(f(xb), g(xb))), (0, max(f(xa), g(xa))))], k0, k1)
                pts = [sh.P(sa + t * (sb - sa), z) for z, t in q]
                for sx, sy in QUARTERS:
                    tri_face(B, [(sx * x, sy * y, z) for x, y, z in pts], look, sx * sy < 0,
                             smooth((sa + sb) / 2, (k0 + k1) / 2))
        a, b = sh.P(sa, sh.top), sh.P(sb, sh.top)
        for sx in (1, -1):                                                              # flat roof
            tri_face(B, [(sx * a[0], -a[1], a[2]), (sx * a[0], a[1], a[2]), (sx * b[0], b[1], b[2]), (sx * b[0], -b[1], b[2])],
                     roof(sa), sx < 0, smooth((sa + sb) / 2, sh.top + 0.01))


def rrect(x0, x1, z0, z1, r, n=3):
    """Rounded rectangle, counter-clockwise from the lower left."""
    if not r:
        return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
    out = []
    for cx, cz, a0 in ((x0 + r, z0 + r, 180), (x1 - r, z0 + r, 270), (x1 - r, z1 - r, 0), (x0 + r, z1 - r, 90)):
        out += [(cx + r * math.cos(math.radians(a0 + 90 * k / n)), cz + r * math.sin(math.radians(a0 + 90 * k / n))) for k in range(n + 1)]
    return out


def on_side(B, sh, poly, look, lift=1, quarters=QUARTERS):
    """A polygon (x, z), counter-clockwise, on the car side in each quarter; x is measured from the car centre."""
    for sx, sy in quarters:
        tri_face(B, [sh.side(sx * x, z, sy, lift * OFF) for x, z in poly], look, sx * sy > 0)


def on_front(B, sh, poly, look, lift=1, both=True, ends=(1, -1)):
    """A polygon (y, z), counter-clockwise with y to the right as seen from ahead, on the cab front; both: also mirrored."""
    for sx in ends:
        for sy in (1, -1) if both else (1,):
            tri_face(B, [sh.front(sx * sy * y, z, sx, lift * OFF) for y, z in poly], look, sy < 0)


def across(y1, z0, z1, r, n=3):
    """A rounded panel centred on the car as its right-hand half (y, z), so it can fold at the front's middle crease."""
    return [(0.0, z0)] + [p for p in rrect(-y1, y1, z0, z1, r, n) if p[0] > 1e-6] + [(0.0, z1)]


def panel(B, sh, y1, z0, z1, r, look, lift=1, n=3):
    """A rounded panel over the front, split at y = 0 and at every cab plan point it crosses."""
    half = across(y1, z0, z1, r, n)
    cuts = [0.0] + [y for _, y in sh.plan((z0 + z1) / 2)[1:-1] if y < y1 - r] + [y1]
    for a, b in zip(cuts, cuts[1:]):
        on_front(B, sh, _clip(half, a, b), look, lift)


def _clip(poly, a, b):
    """Convex polygon between a and b along its first coordinate."""
    for lim, sg in ((a, 1), (b, -1)):
        out = []
        for p, q in zip(poly, poly[1:] + poly[:1]):
            dp, dq = sg * (p[0] - lim), sg * (q[0] - lim)
            if dp >= 0:
                out.append(p)
            if dp * dq < 0:
                f = dp / (dp - dq)
                out.append((p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])))
        poly = out
    return poly


def _glyphs(text, h, res):
    """Flat faces [(u, v), ...] of a line of text centred on u = 0, baseline v = 0, cap height h. res: segments per curve;
    lettering.letters() always takes 3, which costs a car's small roof lettering a third of its file size."""
    cu = bpy.data.curves.new("txt", "FONT")
    cu.body, cu.size, cu.align_x, cu.resolution_u = text, h / CAP, "CENTER", res
    ob = bpy.data.objects.new("txt", cu)
    bpy.context.scene.collection.objects.link(ob)
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = ev.to_mesh()
    out = [[(me.vertices[i].co.x, me.vertices[i].co.y) for i in p.vertices] for p in me.polygons]
    ev.to_mesh_clear()
    bpy.data.objects.remove(ob)
    bpy.data.curves.remove(cu)
    return out


def text_side(B, sh, text, x, z, h, look, quarters=QUARTERS, lift=2, res=1):
    """Text on the car side, centred at |x|, baseline z, cap height h, reading left to right from outside."""
    for q in _glyphs(text, h, res):
        for sx, sy in quarters:
            pts = [sh.side(sx * x - sy * u, z + v, sy, lift * OFF) for u, v in q]
            B.face(pts, B.uv_flat(look[0], pts), look[1], facing=(0, sy, 0.2))


def text_front(B, sh, text, y, z, h, look, lift=2, res=2):
    """Text on both cab fronts, centred at y to the right of the middle as seen from ahead."""
    for q in _glyphs(text, h, res):
        for sx in (1, -1):
            pts = [sh.front(sx * (y + u), z + v, sx, lift * OFF) for u, v in q]
            B.face(pts, B.uv_flat(look[0], pts), look[1], facing=(sx, 0, 0))


# maple leaf on a window: right half (x, z) in units of its height, foot at the origin
_LEAF = ((0.02, 0.0), (0.02, 0.22), (0.27, 0.18), (0.23, 0.27), (0.46, 0.46), (0.40, 0.50), (0.44, 0.66), (0.31, 0.63), (0.28, 0.70),
         (0.15, 0.56), (0.20, 0.86), (0.11, 0.81), (0.0, 1.0))


def leaf(B, sh, x, z, h, look, quarters, lift=3):
    for sx, sy in quarters:
        for k in (1, -1):                                       # a fan from inside each half: the outline is star-shaped about it
            pts = [(k * u * h, z + v * h) for u, v in _LEAF]
            c = (0.0, z + 0.45 * h)
            for p, q in zip(pts, pts[1:]):
                ps.face(B, [sh.side(sx * x + u, w, sy, lift * OFF) for u, w in (c, p, q)], look, (0, sy, 0))
