"""Architectural geometry with real depth, pure python (no bpy). archkit.py turns a Kit into
Blender objects; import everything through archkit (`import archkit as ak`).

Frame: metres, +X east, +Y north, +Z up (models/_tools/TEMPLATE.md "Frames"). Rings are CCW
lists of (x, y) (mk.ring() makes them CCW); a Wall runs a -> b and faces outward on its right.
Wall coordinates: u = metres along the wall from a, o = metres out of the wall plane (negative
= into the building), z = height.

LOD tags (one per face; a tier draws the tags listed in archkit.TIERS):
    lo       massing, roofs, flat facades: drawn in lo, md and hi
    md       facade relief (holed walls, reveals, mullions, piers, bands): md and hi
    hi       small detail (sills, canopies, fins, rooftop units, railings, stairs): hi only
    lo_only  flat stand-ins that md/hi relief replaces (never stacked under it): lo only

    python3 models/_tools/archgeo.py      # self-check
"""

import math
from collections import defaultdict
from contextlib import contextmanager

TAGS = ("lo", "md", "hi", "lo_only")
SPANDREL = "cf_glass_spandrel"


def newell(pts):
    """Unnormalised polygon normal (any winding, planar or nearly)."""
    n = [0.0, 0.0, 0.0]
    for (x0, y0, z0), (x1, y1, z1) in zip(pts, pts[1:] + pts[:1]):
        n[0] += (y0 - y1) * (z0 + z1)
        n[1] += (z0 - z1) * (x0 + x1)
        n[2] += (x0 - x1) * (y0 + y1)
    return n


class Kit:
    """Faces grouped by (tag, material). `tint[material] = (r, g, b)` darkens that material on this
    building only; `with K.tinted((r, g, b)):` darkens just the faces added inside it, on top
    (sRGB multipliers <= 1, stored in vertex colour COLOR_0; the baked AO multiplies on top)."""

    def __init__(self):
        self.parts = defaultdict(list)
        self.cols = defaultdict(list)                  # per-face sRGB multiplier, parallel to parts
        self.tint = {}
        self.shade = (1.0, 1.0, 1.0)

    @contextmanager
    def tinted(self, rgb):
        """Faces added inside get this multiplier (nested blocks multiply): two shades of one material."""
        old, self.shade = self.shade, tuple(a * b for a, b in zip(self.shade, rgb))
        try:
            yield
        finally:
            self.shade = old

    def face(self, tag, mat, pts, facing=None):
        assert tag in TAGS, tag
        pts = [tuple(float(c) for c in p) for p in pts]
        n = newell(pts)
        if math.hypot(*n) < 1e-6:                     # degenerate (zero width): skip
            return
        if facing is not None and sum(a * b for a, b in zip(n, facing)) < 0:
            pts = pts[::-1]
        self.parts[(tag, mat)].append(pts)
        self.cols[(tag, mat)].append(self.shade)

    def poly(self, tag, mat, ring2d, z, up=True):
        self.face(tag, mat, [(x, y, z) for x, y in ring2d], (0, 0, 1 if up else -1))

    def top(self, tags):
        """Highest z over the faces with these tags."""
        return max(p[2] for (t, _), fs in self.parts.items() if t in tags for f in fs for p in f)


class Wall:
    """Wall frame a -> b; outward normal on the right (CCW ring)."""

    def __init__(self, a, b):
        dx, dy = b[0] - a[0], b[1] - a[1]
        self.L = math.hypot(dx, dy)
        self.a, self.t = (a[0], a[1]), (dx / self.L, dy / self.L)
        self.n = (self.t[1], -self.t[0])

    def p(self, u, o, z):
        return (self.a[0] + self.t[0] * u + self.n[0] * o, self.a[1] + self.t[1] * u + self.n[1] * o, z)

    def quad(self, K, tag, mat, u0, u1, z0, z1, o=0.0, facing=1):
        """Facade patch in the plane o, facing out (facing=1) or in (-1)."""
        f = (self.n[0] * facing, self.n[1] * facing, 0)
        K.face(tag, mat, [self.p(u0, o, z0), self.p(u1, o, z0), self.p(u1, o, z1), self.p(u0, o, z1)], f)

    def box(self, K, tag, mat, u0, u1, z0, z1, o0, o1, back=False, bottom=None):
        """Box standing out of the wall (o0 < o1). No back face unless back=True (free-standing).
        bottom: material of the underside (soffit), default mat."""
        P = self.p
        t, n = (*self.t, 0), (*self.n, 0)
        K.face(tag, mat, [P(u0, o1, z0), P(u1, o1, z0), P(u1, o1, z1), P(u0, o1, z1)], n)
        K.face(tag, mat, [P(u0, o0, z0), P(u0, o1, z0), P(u0, o1, z1), P(u0, o0, z1)], tuple(-c for c in t))
        K.face(tag, mat, [P(u1, o0, z0), P(u1, o1, z0), P(u1, o1, z1), P(u1, o0, z1)], t)
        K.face(tag, mat, [P(u0, o0, z1), P(u1, o0, z1), P(u1, o1, z1), P(u0, o1, z1)], (0, 0, 1))
        K.face(tag, bottom or mat, [P(u0, o0, z0), P(u1, o0, z0), P(u1, o1, z0), P(u0, o1, z0)], (0, 0, -1))
        if back:
            K.face(tag, mat, [P(u0, o0, z0), P(u1, o0, z0), P(u1, o0, z1), P(u0, o0, z1)], tuple(-c for c in n))


def walls(ring):
    return [Wall(ring[i], ring[(i + 1) % len(ring)]) for i in range(len(ring))]


# ------------------------------------------------------------- openings ----
def spaced(L, width, pitch, margin=0.5):
    """Openings `width` wide every `pitch` m, centred on a wall of length L, >= margin from its ends -> [(u0, u1)]."""
    if L - 2 * margin < width:
        return []
    n = int((L - 2 * margin - width) // pitch) + 1
    s = (L - (n - 1) * pitch - width) / 2
    return [(s + i * pitch, s + i * pitch + width) for i in range(n)]


def rows(z0, n, storey, sill=0.9, head=2.4):
    """Window rows of n storeys from z0 -> [(z_sill, z_head)]."""
    return [(z0 + i * storey + sill, z0 + i * storey + head) for i in range(n)]


def grid(cols, rws, mat=None):
    """Every column x row -> openings (u0, u1, z0, z1[, material])."""
    return [(u0, u1, a, b, *([mat] if mat else [])) for a, b in rws for u0, u1 in cols]


def punched(K, w, z0, z1, mat, openings, glass, depth=0.15, mullion=0.0, frame="cf_mullion_black",
            sill=None, u0=0.0, u1=None, mtag="md"):
    """Wall u0..u1, z0..z1 with rectangular openings (u0, u1, z0, z1[, material]) recessed by `depth`.
    lo_only: flat bands (glass across each window row). md: holed wall, jambs/head/sill reveals,
    glass (or the opening's material, e.g. a door) at -depth, vertical mullions every `mullion` m
    (tag mtag: "hi" when md is over budget).
    hi: projecting sills in `sill` material. Doors: an opening from z0 with its own material."""
    u1 = w.L if u1 is None else u1
    ops = sorted((o[0], o[1], o[2], o[3], o[4] if len(o) > 4 else glass) for o in openings)
    zs = sorted({z0, z1, *(z for o in ops for z in o[2:4] if z0 < z < z1)})
    for za, zb in zip(zs, zs[1:]):
        inside = [o for o in ops if o[2] <= za and o[3] >= zb]
        u = u0
        for o in inside:
            w.quad(K, "md", mat, u, o[0], za, zb)
            u = o[1]
        w.quad(K, "md", mat, u, u1, za, zb)
        if inside:
            lo, hi_ = min(o[0] for o in inside), max(o[1] for o in inside)
            w.quad(K, "lo_only", mat, u0, lo, za, zb)
            w.quad(K, "lo_only", inside[0][4], lo, hi_, za, zb)
            w.quad(K, "lo_only", mat, hi_, u1, za, zb)
        else:
            w.quad(K, "lo_only", mat, u0, u1, za, zb)
    t, n, P = (*w.t, 0), (*w.n, 0), w.p
    for a, b, za, zb, gm in ops:
        d = -depth
        K.face("md", mat, [P(a, 0, za), P(a, d, za), P(a, d, zb), P(a, 0, zb)], t)
        K.face("md", mat, [P(b, 0, za), P(b, d, za), P(b, d, zb), P(b, 0, zb)], tuple(-c for c in t))
        K.face("md", mat, [P(a, 0, zb), P(b, 0, zb), P(b, d, zb), P(a, d, zb)], (0, 0, -1))
        K.face("md", mat, [P(a, 0, za), P(b, 0, za), P(b, d, za), P(a, d, za)], (0, 0, 1))
        w.quad(K, "md", gm, a, b, za, zb, o=d)
        k = round((b - a) / mullion) if mullion else 0
        for i in range(1, k):
            uc = a + i * (b - a) / k
            w.box(K, mtag, frame, uc - 0.03, uc + 0.03, za, zb, d, d + 0.06)
        if sill and za > z0 + 0.05:
            w.box(K, "hi", sill, a - 0.05, b + 0.05, za - 0.06, za, 0, 0.06)


def ribbon(K, w, z0, z1, mat, bands, glass, margin=0.6, mullion=1.5, **kw):
    """Strip windows: one opening per (z_sill, z_head) band, margin m from both wall ends."""
    punched(K, w, z0, z1, mat, [(margin, w.L - margin, a, b) for a, b in bands], glass, mullion=mullion, **kw)


def curtain(K, w, z0, z1, glass, frame, u0=0.0, u1=None, mullion=1.5, transoms=(), spandrels=(), bar=(0.06, 0.12)):
    """Curtain wall in the wall plane: glass (lo; `spandrels` (z0, z1) bands in spandrel glass) and
    mullion/transom bars `bar` = (width, depth) standing out of it (md). Transoms are 20 % shallower
    than mullions so their front faces never coincide."""
    u1 = w.L if u1 is None else u1
    zs = sorted({z0, z1, *(z for s in spandrels for z in s if z0 < z < z1)})
    for za, zb in zip(zs, zs[1:]):
        spd = any(a <= za and b >= zb for a, b in spandrels)
        w.quad(K, "lo", SPANDREL if spd else glass, u0, u1, za, zb)
    k = max(1, round((u1 - u0) / mullion))
    for i in range(k + 1):
        uc = min(max(u0 + i * (u1 - u0) / k, u0 + bar[0] / 2), u1 - bar[0] / 2)
        w.box(K, "md", frame, uc - bar[0] / 2, uc + bar[0] / 2, z0, z1, 0, bar[1])
    for z in sorted({z0 + bar[0] / 2, z1 - bar[0] / 2, *transoms, *(z for s in spandrels for z in s if z0 < z < z1)}):
        w.box(K, "md", frame, u0, u1, z - bar[0] / 2, z + bar[0] / 2, 0, bar[1] * 0.8)


# ---------------------------------------------------------- wall relief ----
def piers(K, w, us, width, z0, z1, depth, mat, tag="md"):
    """Piers/pilasters centred at each u. Thin and deep with tag='hi' = vertical fins."""
    for u in us:
        w.box(K, tag, mat, u - width / 2, u + width / 2, z0, z1, 0, depth)


def band(K, w, z0, z1, depth, mat, u0=0.0, u1=None, tag="md"):
    """Horizontal band (spandrel, string course, cornice) standing out of the wall. Repeat thin ones for louvres."""
    w.box(K, tag, mat, u0, w.L if u1 is None else u1, z0, z1, 0, depth)


def canopy(K, w, u0, u1, z, out, mat, thick=0.3, soffit=None, tag="hi"):
    """Flat canopy/overhang out of the wall, top at z, underside in `soffit` material."""
    w.box(K, tag, mat, u0, u1, z - thick, z, 0, out, bottom=soffit)


# --------------------------------------------------------------- masses ----
def offset_ring(pts, d):
    """CCW ring offset by d metres (d < 0 = inward), mitred corners (same as modelkit.offset_ring)."""
    out = []
    m = len(pts)
    for i in range(m):
        p0, p1, p2 = pts[i - 1], pts[i], pts[(i + 1) % m]
        n0, n1 = Wall(p0, p1).n, Wall(p1, p2).n
        bx, by = n0[0] + n1[0], n0[1] + n1[1]
        k = d / max(1 + n0[0] * n1[0] + n0[1] * n1[1], 1e-6)
        out.append((p1[0] + bx * k, p1[1] + by * k))
    return out


def prism(K, ring, z0, z1, side, top=None, tag="lo"):
    """Vertical walls on every edge plus an optional flat top: massing, penthouses, rooftop units."""
    for w in walls(ring):
        w.quad(K, tag, side, 0, w.L, z0, z1)
    if top:
        K.poly(tag, top, ring, z1)


def slab(K, ring, z0, z1, mat, soffit=None, tag="lo"):
    """Closed horizontal slab (overhanging roof, floor plate): edges, top, underside (soffit)."""
    prism(K, ring, z0, z1, mat, mat, tag)
    K.poly(tag, soffit or mat, ring, z0, up=False)


def parapet(K, ring, z_roof, h, mat, coping, roof, t=0.3, lip=0.04, tag="lo"):
    """Parapet inner face, coping (top + 0.1 m outer lip) and the roof inside it. The facade walls
    on `ring` must run up to z_roof + h themselves."""
    zt = z_roof + h
    inner, outer = offset_ring(ring, -t), offset_ring(ring, lip)
    for w in walls(inner):
        w.quad(K, tag, mat, 0, w.L, z_roof, zt, facing=-1)
    for w in walls(outer):
        w.quad(K, tag, coping, 0, w.L, zt - 0.1, zt)
    m = len(ring)
    for i in range(m):
        j = (i + 1) % m
        K.face(tag, coping, [(*outer[i], zt), (*outer[j], zt), (*inner[j], zt), (*inner[i], zt)], (0, 0, 1))
        K.face(tag, coping, [(*outer[i], zt - 0.1), (*outer[j], zt - 0.1), (*ring[j], zt - 0.1), (*ring[i], zt - 0.1)], (0, 0, -1))
    K.poly(tag, roof, inner, z_roof)


def pitched(K, ring4, z, rise, mat, end=None, hip=False, tag="lo"):
    """Gable (or hip) roof on a 4-corner CCW ring a, b, c, d; ridge parallel to a -> b at z + rise.
    Gable ends are walls in `end` material."""
    a, b, c, d = ring4
    mid = lambda p, q: ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
    r1, r2 = mid(a, d), mid(b, c)
    if hip:
        L, half = math.dist(r1, r2), math.dist(a, d) / 2
        k = min(half / L, 0.49) if L else 0
        r1, r2 = ((r1[0] + (r2[0] - r1[0]) * k, r1[1] + (r2[1] - r1[1]) * k),
                  (r2[0] + (r1[0] - r2[0]) * k, r2[1] + (r1[1] - r2[1]) * k))
    R1, R2 = (*r1, z + rise), (*r2, z + rise)
    A, B, C, D = ((*p, z) for p in ring4)
    K.face(tag, mat, [A, B, R2, R1], (0, 0, 1))
    K.face(tag, mat, [C, D, R1, R2], (0, 0, 1))
    cx, cy = sum(p[0] for p in ring4) / 4, sum(p[1] for p in ring4) / 4
    for tri in ([D, A, R1], [B, C, R2]):
        out = (tri[0][0] + tri[1][0] - 2 * cx, tri[0][1] + tri[1][1] - 2 * cy, 0.5 if hip else 0)
        K.face(tag, mat if hip else (end or mat), tri, out)


def skylight(K, ring, z, curb, glass, curb_mat, rise=0.0, tag="hi"):
    """Curb plus a flat (rise=0) or pyramid glass top."""
    prism(K, ring, z, z + curb, curb_mat, None if rise else glass, tag)
    if rise:
        cx, cy = sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring)
        for i in range(len(ring)):
            K.face(tag, glass, [(*ring[i], z + curb), (*ring[(i + 1) % len(ring)], z + curb), (cx, cy, z + curb + rise)], (0, 0, 1))


def stairs(K, w, u0, u1, z0, z1, n, mat, run=0.3, tag="hi"):
    """n steps from the wall (landing level z1) down and out to z0."""
    r = (z1 - z0) / n
    for i in range(n):
        w.box(K, tag, mat, u0, u1, z0, z1 - i * r, i * run, (i + 1) * run)


def railing(K, pts, z, mat, h=1.05, post=1.5, tag="hi"):
    """Top rail plus posts along an open polyline (close it by repeating the first point)."""
    for a, b in zip(pts, pts[1:]):
        w = Wall(a, b)
        w.box(K, tag, mat, 0, w.L, z + h - 0.05, z + h, -0.025, 0.025, back=True)
        for i in range(max(1, round(w.L / post))):
            u = min(i * post, w.L - 0.04)
            w.box(K, tag, mat, u, u + 0.04, z, z + h - 0.05, -0.02, 0.02, back=True)


# ----------------------------------------------------------- self-check ----
def _area(pts):
    return math.hypot(*newell(pts)) / 2


def _selfcheck():
    K = Kit()
    w = Wall((0, 0), (10, 0))                          # faces -y (south)
    assert w.n == (0.0, -1.0)
    ops = grid(spaced(10, 1.2, 4.0), rows(0, 2, 4.0)) + [(4.4, 5.6, 0, 2.4, "cf_glass_dark")]
    punched(K, w, 0, 8, "wall", ops, "glass", mullion=0.6, sill="sill")
    hole = sum(_area(f) for f in K.parts[("md", "glass")] + K.parts[("md", "cf_glass_dark")])
    flat = sum(_area(f) for f in K.parts[("md", "wall")] if all(abs(p[1]) < 1e-9 for p in f))
    assert abs(hole + flat - 80) < 1e-6, (hole, flat)
    lo = sum(_area(f) for (t, _), fs in K.parts.items() if t == "lo_only" for f in fs)
    assert abs(lo - 80) < 1e-6, lo
    for f in K.parts[("md", "wall")] + K.parts[("lo_only", "wall")]:
        if all(abs(p[1]) < 1e-9 for p in f):
            assert newell(f)[1] < 0, "facade quad faces inward"
    assert K.parts[("hi", "sill")] and K.parts[("md", "cf_mullion_black")]
    sq = [(0, 0), (10, 0), (10, 10), (0, 10)]
    assert all(math.dist(p, q) < 1e-9 for p, q in zip(offset_ring(sq, -1), [(1, 1), (9, 1), (9, 9), (1, 9)]))
    parapet(K, sq, 8, 1, "wall", "cope", "roof")
    pitched(K, sq, 9, 3, "tile", "wall", hip=True)
    assert abs(K.top(("lo",)) - 12) < 1e-9
    with K.tinted((0.5, 1, 1)), K.tinted((1, 0.5, 1)):
        K.poly("lo", "roof", sq, 13)
    assert K.cols[("lo", "roof")][-1] == (0.5, 0.5, 1) and K.shade == (1, 1, 1)
    assert all(len(K.cols[k]) == len(fs) for k, fs in K.parts.items())
    print("archgeo self-check ok:", {f"{t}.{m}": len(fs) for (t, m), fs in sorted(K.parts.items())})


if __name__ == "__main__":
    _selfcheck()
