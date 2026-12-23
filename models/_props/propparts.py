"""Looks and extra shape helpers shared by the street-furniture kinds (build_props.py).

Looks are (swatch, sRGB tint) over models/_shared/facade_trim.json swatches; a tint only darkens.
Frame as propkit: +X right, +Y back, +Z up, front -Y.
"""

import math
from contextlib import contextmanager

import bmesh
import propshapes as ps

ONE = ps.ONE
BLACK = ("white", (0.25, 0.25, 0.26))        # powder-coated black (over grey_dark it is too dark to read)
BLACK_DK = ("white", (0.17, 0.17, 0.18))     # slat shadow, openings, rubber
WOOD = ("white", (0.77, 0.56, 0.38))         # #b5835a on the picnic tables (OSM colour), benches too
WOOD_DK = ("white", (0.66, 0.47, 0.31))      # alternate planks
YELLOW = ("white", (0.97, 0.80, 0.18))       # bollards, hydrants (OSM colour=yellow)
RED = ("white", (0.82, 0.07, 0.17))          # UCalgary red: wayfinding headers, flag
WHITE = ("white", ONE)
CREAM = ("white", (0.93, 0.92, 0.86))        # sign and map faces
GALV = ("metal_light", ONE)                  # galvanized / aluminium
STEEL = ("metal_light", (0.82, 0.83, 0.85))  # brushed stainless
CONCRETE = ("concrete", ONE)
CHAR = ("grey_dark", (0.55, 0.45, 0.38))     # burnt logs
ASH = ("grey_dark", (0.75, 0.75, 0.75))
LAMP_LENS = ("white", (1.0, 0.97, 0.88))     # warm diffuser
# map colours for directory boards (abstract: lawns, water, buildings, paths; no lettering)
LAWN = ("white", (0.56, 0.72, 0.45))
WATER = ("white", (0.50, 0.70, 0.88))
BUILDING = ("white", (0.80, 0.74, 0.62))
# bus stops
SH_GLASS = ("white", (0.76, 0.86, 0.82))      # pale green safety glass (Street View Jul 2026, campus bus terminal)
SH_SHEEN = ("white", (0.86, 0.94, 0.91))     # reflections on it
SH_FRAME = ("white", (0.60, 0.62, 0.62))     # mill-finish aluminium posts and rails
SH_LINE = ("white", (0.20, 0.27, 0.42))      # dark blue line across the glass at waist height
TRANSIT_BLUE = ("white", (0.131, 0.399, 0.731))
POLE_GREY = ("white", (0.453, 0.466, 0.490))
PANE = ("white", (0.72, 0.82, 0.78))         # pay shelter panes (opaque: the props share one material)
FRAME = ("white", (0.45, 0.47, 0.50))        # pay shelter frames


def _sub(a, b):
    return [p - q for p, q in zip(a, b)]


def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _unit(v):
    ln = math.sqrt(sum(c * c for c in v))
    return [c / ln for c in v]


def rtube(B, path, r, n, look, side=(1, 0, 0), caps=(False, False), phase=0.5):
    """Round (n-gon) tube of radius r along a 3D polyline lying in the plane normal to `side`; corners mitred.
    n=4 is a square bar of side r*sqrt(2) with faces along `side`."""
    rings = []
    for i, p in enumerate(path):
        ds = [_unit(_sub(path[j + 1], path[j])) for j in (i - 1, i) if 0 <= j < len(path) - 1]
        t = _unit([a + b for a, b in zip(ds[0], ds[-1])])
        v, v0 = _unit(_cross(t, side)), _unit(_cross(ds[0], side))
        k = 1 / sum(a * b for a, b in zip(v, v0))              # mitre: keep the wall thickness through the bend
        ring = []
        for m in range(n):
            a = 2 * math.pi * (m + phase) / n
            cu, cv = r * math.cos(a), r * math.sin(a) * k
            ring.append(tuple(pc + cu * s + cv * vc for pc, s, vc in zip(p, side, v)))
        rings.append(ring)
    ps.solid(B, rings, look, caps)


def ycyl(B, cx, cz, r, y0, y1, look, n=8, caps=(False, True), phase=0.5):
    """Cylinder along Y (a nozzle, a button) from y0 to y1; caps[1] closes the y1 end."""
    ring = lambda y: [(cx + r * math.cos(2 * math.pi * (k + phase) / n), y, cz + r * math.sin(2 * math.pi * (k + phase) / n))
                      for k in range(n)]
    ps.solid(B, [ring(y0), ring(y1)], look, caps)


def obox(B, cx, cy, z0, z1, length, width, ang, look, bottom=False):
    """Box turned `ang` radians about Z (length along the turned X)."""
    c, s = math.cos(ang), math.sin(ang)
    sq = lambda z: [(cx + c * u - s * v, cy + s * u + c * v, z) for u, v in
                    ((-length / 2, -width / 2), (length / 2, -width / 2), (length / 2, width / 2), (-length / 2, width / 2))]
    ps.solid(B, [sq(z0), sq(z1)], look, (bottom, True))


def front(x0, x1, z0, z1, y):
    """Quad in the plane y facing -Y, wound for ps.patch (u along +x, v up)."""
    return [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]


def back(x0, x1, z0, z1, y):
    """Quad in the plane y facing +Y (u along -x seen from the back, v up)."""
    return [(x1, y, z0), (x0, y, z0), (x0, y, z1), (x1, y, z1)]


def both(B, x0, x1, z0, z1, yf, yb, patches, off=0.004):
    """Patches on a slab's front (plane yf) and back (plane yb) faces: [(u0, u1, v0, v1, look)], u left to right as
    seen by the viewer on that side."""
    for q in (front(x0, x1, z0, z1, yf), back(x0, x1, z0, z1, yb)):
        for u0, u1, v0, v1, look in patches:
            ps.patch(B, q, u0, u1, v0, v1, look, off)


def slats(B, x0, x1, y0, y1, z0, z1, n, gap, looks=(WOOD, WOOD_DK)):
    """n boards side by side across y0..y1 (gaps between), each a closed box: a bench seat, a table top."""
    w = (y1 - y0 - gap * (n - 1)) / n
    for k in range(n):
        ya = y0 + k * (w + gap)
        ps.box(B, x0, x1, ya, ya + w, z0, z1, looks[k % len(looks)], bottom=True)


def tilted_slats(B, x0, x1, a, b, th, n, gap, looks=(WOOD, WOOD_DK)):
    """n boards along the line a -> b ((y, z) points, a lower) in the YZ plane, th thick towards +Y: a bench back."""
    (ya, za), (yb, zb) = a, b
    ln = math.hypot(yb - ya, zb - za)
    dy, dz = (yb - ya) / ln, (zb - za) / ln
    w = (ln - gap * (n - 1)) / n
    for k in range(n):
        s0, s1 = k * (w + gap), k * (w + gap) + w
        q = [(x, ya + dy * s, za + dz * s) for x, s in ((x0, s0), (x1, s0), (x1, s1), (x0, s1))]
        ps.solid(B, [q, [(x, y + dz * th, z - dy * th) for x, y, z in q]], looks[k % len(looks)], caps=(True, True))


@contextmanager
def smooth(*Bs, angle=50):
    """Smooth-shade the faces drawn inside the `with` block; edges sharper than `angle` degrees stay hard."""
    had = {id(B): (B, set(B.bm.faces)) for B in Bs}
    yield
    for B, old in had.values():
        verts = {v for f in B.bm.faces if f not in old for v in f.verts}
        bmesh.ops.remove_doubles(B.bm, verts=list(verts), dist=1e-5)
        new = [f for f in B.bm.faces if f not in old]
        for f in new:
            f.smooth = True
        for e in {e for f in new for e in f.edges}:
            if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(angle):
                e.smooth = False


def board(B, x0, x1, y0, y1, z0, z1, look, c=0.007):
    """Plank along X with its two long top edges eased by c."""
    prof = [(y0, z0), (y1, z0), (y1, z1 - c), (y1 - c, z1), (y0 + c, z1), (y0, z1 - c)]
    ps.solid(B, [[(x, y, z) for y, z in prof] for x in (x0, x1)], look, (True, True))


def boards(B, x0, x1, y0, y1, z0, z1, n, gap, looks=(WOOD, WOOD_DK), c=0.007):
    """slats() with eased edges, for the hi tier."""
    w = (y1 - y0 - gap * (n - 1)) / n
    for k in range(n):
        board(B, x0, x1, y0 + k * (w + gap), y0 + k * (w + gap) + w, z0, z1, looks[k % len(looks)], c)


def disc(B, c, r, n, look, u=(1, 0, 0), v=(0, 0, 1), sy=1.0):
    """Flat n-gon decal (a bolt head, a round sign) around c, facing u x v (default the front, -Y); sy squashes it along v."""
    pts = [tuple(cc + r * (math.cos(a) * uu + sy * math.sin(a) * vv) for cc, uu, vv in zip(c, u, v))
           for a in (2 * math.pi * (k + 0.5) / n for k in range(n))]
    ps.face(B, pts, look, _cross(u, v))
