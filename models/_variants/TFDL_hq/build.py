"""Uncapped high-detail exterior model of TFDL (Taylor Family Digital Library, UCalgary).

Quality experiment: no triangle / texture / draw-call budget. Real geometry for
panels, mullions, fins, recessed glass band, curtain walls with a simple
interior behind them, canopy, copings and roof. PBR materials (metallic /
roughness, alpha glass) with per-face vertex colours for pane-to-pane variation,
plus two generated tiling textures (cream precast, roof membrane).

The slab's north end pattern is traced from ref1 (CC0) by tools/trace_north.py:
one W/B string per storey, 0.25 m per char, east end first. Other slab faces use
generated rows with the same 1.75 m module and run-length statistics.

Run inside Blender (headless is fine), from any .blend:

    import runpy
    ns = runpy.run_path("/abs/path/models/_variants/TFDL_hq/build.py")
    ns["main"](render=True)   # render=False skips the reference renders

Outputs, next to this file: TFDL.glb, meta.json, tex/*.png, renders/*.png.
Axes: Blender +X = east, +Y = north, +Z = up, metres. Origin = footprint
centroid at ground level. glTF export converts to +Y up.
"""

import json
import math
import os
import random

import bmesh
import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
BUILDING = "TFDL"

# ---------------------------------------------------------------- CONFIG ----
# OSM way/539331376 (ODbL), [lat, lon], closed ring, from data/osm.json.
RING_LATLON = [
    (51.0777677, -114.1306511), (51.0778411, -114.1304543), (51.0779753, -114.1300800),
    (51.0778926, -114.1299544), (51.0779147, -114.1298657), (51.0778055, -114.1297927),
    (51.0775907, -114.1296482), (51.0775862, -114.1296452), (51.0775573, -114.1296264),
    (51.0775342, -114.1296111), (51.0772583, -114.1294287), (51.0771524, -114.1293592),
    (51.0770446, -114.1292920), (51.0770001, -114.1294644), (51.0769926, -114.1294599),
    (51.0768791, -114.1297925), (51.0768971, -114.1298116), (51.0773333, -114.1302105),
    (51.0773810, -114.1302522), (51.0774293, -114.1300662), (51.0774667, -114.1300918),
    (51.0775033, -114.1301156), (51.0775151, -114.1301239), (51.0775687, -114.1305187),
    (51.0777677, -114.1306511),
]

# Podium wall finish per OSM edge i (ring point i -> i+1), as in v2. Edges 3-11
# lie under the slab's east face, which is clad down to the ground.
EDGE_STYLE = {0: "glass", 1: "glass", 2: "glass",
              12: "cream", 13: "cream", 14: "cream", 15: "cream", 16: "cream",
              17: "cream", 18: "entry", 19: "entry", 20: "entry", 21: "entry",
              22: "cream", 23: "screen"}

# Upper slab corners, local metres: NE, NW, SW, SE (CCW). From v2's camera fit.
TOWER_XY = [(1.88, 51.09), (-33.1, 36.3), (7.3, -60.3), (42.28, -45.71)]

PODIUM_H = 13.0                       # floors 01-02
STOREY_H = 4.3
BAND_Z = (PODIUM_H, PODIUM_H + STOREY_H)          # floor-03 recessed glass band
PANEL_TOP = BAND_Z[1] + 3 * STOREY_H              # 30.2 m, top of panel zone
COPING_H = 0.45
TOWER_H = PANEL_TOP + COPING_H                    # 30.65 m
MODULE = 1.75                          # facade module, from ref1 run lengths
EAST_STRIP = 6.0                       # north face part east of the wing, clad to ground

# Traced from ref1 (tools/trace_north.py), top storey first, 0.25 m/char, east -> west.
NORTH_ROWS = [
    "BBBBBWWWWWWWBBBBWWWBBBBBBBBBBBBBWWWWWWWWWWWWWBBBBBBBWWWWWWBBBBBBBBBBBBBBWWWWWWWBBBBBBWWWBBBBWWWWWWWBBBBBBBBBBBBBBWWWWWWBBBBBBBWBBWWWWBBBBBBBWWWWWWWBBBBB",
    "WBBBBBBBBBBBWWWWWWWWWWWWWBBBBBBBBBBBBBBWWWWWWBBBBBBBBBBBBBBWWWWWWWWWBBBBWWWWWWWBBBBBBBWWWWWWBBBBBBBBBBBBBBWWWWWWWWWWWWWWWWWWWWWBBBBBBBWWWWWWBBBBBBBBWWWW",
    "BBBBBWWWWWWWBBBBBBBBBBBWWBBBBBBBBBBWWWWWWWWWWBBBBBBBWWWWWWWBBBBBBBWWBBBBWWWWWWWBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWWWWWBBBBBBBWWWWWWWBBBBBBBWWWWWWWBBBBBBBBBBB",
]
CHAR_M = 0.25

# Cameras fitted to the reference photos (from v2): location, look-at,
# focal length (mm, 36 mm sensor width), render size.
CAMERAS = {
    "ref1_daderot": ((-26.8, 117.3, 1.7), (-14.7, 19.9, 21.3), 45.0, (640, 427)),
    "ref2_quad": ((-184.2, -27.6, 1.7), (-87.2, -16.9, 23.5), 30.0, (640, 480)),
    "ref3_jgcab": ((-93.7, 77.4, 7.6), (-9.1, 25.5, 19.6), 28.0, (640, 360)),
}

# Palette, sRGB 0-255 (multiplied into each material's base colour).
WHITE = (224, 230, 234)        # back-painted glass, faint blue cast
JOINT = (52, 58, 66)
BLUE = (60, 108, 168)
BLUE_SPANDREL = (36, 66, 124)
MULLION = (118, 128, 142)
BAND_GLASS = (150, 186, 208)
CLEAR = (128, 154, 164)
LIGHT = (122, 156, 178)       # pale glass on the long faces (ref3, ref4)
LIGHT_SPANDREL = (92, 112, 132)
FIN = (226, 230, 233)
DARK = (64, 70, 78)
INT_WALL = (196, 190, 178)
INT_FLOOR = (92, 92, 98)
CEILING = (226, 226, 220)
RED = (186, 36, 44)
ROOFBOX = (168, 170, 172)
MAST = (80, 80, 84)

MATS = ["glass", "glass_clear", "panel", "metal", "matte", "cream", "roof"]


# ------------------------------------------------------------- geometry ----
def project(ring):
    """Equirectangular projection about the ring centroid -> (x east, y north) m."""
    pts = ring[:-1] if ring[0] == ring[-1] else ring
    lat0 = sum(p[0] for p in pts) / len(pts)
    lon0 = sum(p[1] for p in pts) / len(pts)
    kx = 111320.0 * math.cos(math.radians(lat0))
    ky = 110540.0
    return [((lon - lon0) * kx, (lat - lat0) * ky) for lat, lon in pts], (lat0, lon0)


def signed_area(pts):
    return sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(len(pts))) / 2


def lin(c):
    """sRGB 0-255 -> linear RGBA, as glTF COLOR_0 expects."""
    out = [(v / 255) / 12.92 if v <= 10 else ((v / 255 + 0.055) / 1.055) ** 2.4 for v in c]
    return (*out, 1.0)


def jitter(rng, c, amt):
    k = 1 + rng.uniform(-amt, amt)
    return tuple(max(0, min(255, v * k)) for v in c)


def runs(s):
    """'WWBB' -> [(0, 2, 'W'), (2, 4, 'B')]"""
    out, i = [], 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        out.append((i, j, s[i]))
        i = j
    return out


class Builder:
    """Flat faces with material index, vertex colour and metric UVs, one bmesh."""
    UV_M = 6.0   # metres per texture tile

    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.float_color.new("Col")
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.mi = {m: i for i, m in enumerate(MATS)}

    def face(self, pts, mat, color):
        f = self.bm.faces.new([self.bm.verts.new(p) for p in pts])
        f.material_index = self.mi[mat]
        f.normal_update()
        nx, ny, nz = f.normal
        c = lin(color)
        for loop in f.loops:
            x, y, z = loop.vert.co
            if abs(nz) > 0.7:
                uv = (x / self.UV_M, y / self.UV_M)
            else:
                h = math.hypot(nx, ny) or 1
                uv = ((x * -ny + y * nx) / h / self.UV_M, z / self.UV_M)
            loop[self.uv].uv = uv
            loop[self.col] = c
        return f

    def poly(self, pts2d, z, mat, color, down=False):
        pts = [(x, y, z) for x, y in pts2d]
        f = self.face(pts[::-1] if down else pts, mat, color)
        bmesh.ops.triangulate(self.bm, faces=[f])

    def prism(self, pts2d, z0, z1, mat, color, bottom=False):
        ring = pts2d if signed_area(pts2d) > 0 else pts2d[::-1]
        for i in range(len(ring)):
            Wall(self, ring[i], ring[(i + 1) % len(ring)]).quad(0, None, z0, z1, 0, mat, color)
        self.poly(ring, z1, mat, color)
        if bottom:
            self.poly(ring, z0, mat, color, down=True)


class Wall:
    """Local frame on a vertical wall a->b: u along it, off outward (right of a->b), z up."""

    def __init__(self, B, a, b):
        self.B, self.a = B, a
        self.L = math.dist(a, b)
        self.d = ((b[0] - a[0]) / self.L, (b[1] - a[1]) / self.L)
        self.n = (self.d[1], -self.d[0])

    def p(self, u, off, z):
        a, d, n = self.a, self.d, self.n
        return (a[0] + d[0] * u + n[0] * off, a[1] + d[1] * u + n[1] * off, z)

    def quad(self, u0, u1, z0, z1, off, mat, col):
        u1 = self.L if u1 is None else u1
        p = self.p
        return self.B.face([p(u0, off, z0), p(u1, off, z0), p(u1, off, z1), p(u0, off, z1)], mat, col)

    def hquad(self, u0, u1, o0, o1, z, mat, col, up=True):
        p = self.p
        pts = [p(u0, o0, z), p(u0, o1, z), p(u1, o1, z), p(u1, o0, z)]
        return self.B.face(pts if up else pts[::-1], mat, col)

    def box(self, u0, u1, z0, z1, o0, o1, mat, col, bottom=True):
        """Box standing out of the wall: front, ends, top, (bottom). No back face."""
        p, B = self.p, self.B
        self.quad(u0, u1, z0, z1, o1, mat, col)
        B.face([p(u0, o0, z0), p(u0, o1, z0), p(u0, o1, z1), p(u0, o0, z1)], mat, col)
        B.face([p(u1, o1, z0), p(u1, o0, z0), p(u1, o0, z1), p(u1, o1, z1)], mat, col)
        self.hquad(u0, u1, o0, o1, z1, mat, col, up=True)
        if bottom:
            self.hquad(u0, u1, o0, o1, z0, mat, col, up=False)


# ------------------------------------------------------- slab cladding ----
def panel_storey(W, rng, row, z0, z1, u_lo=0.0, u_hi=None):
    """One storey of the white-panel / blue-glass cladding from a W/B row.
    Glass sits in the wall plane behind proud mullions; white panels are 80 mm
    proud boxes, 3 per storey height, with dark open joints between them."""
    u_hi = W.L if u_hi is None else u_hi
    cw = W.L / len(row)
    h = z1 - z0
    spand = z0 + 0.9
    transom = spand + (z1 - spand) * 0.72
    for i0, i1, kind in runs(row):
        u0, u1 = max(i0 * cw, u_lo), min(i1 * cw, u_hi)
        if u1 - u0 < 0.05:
            continue
        w = u1 - u0
        if kind == "W":
            W.quad(u0, u1, z0, z1, 0.0, "matte", JOINT)
            nu = max(1, math.ceil(w / (2 * MODULE) - 0.01))
            g = 0.012
            for i in range(nu):
                a, b = u0 + w * i / nu, u0 + w * (i + 1) / nu
                for k in range(3):
                    za, zb = z0 + h * k / 3, z0 + h * (k + 1) / 3
                    W.box(a + g, b - g, za + g, zb - g, 0.0, 0.08, "panel", jitter(rng, WHITE, 0.015))
        else:
            nu = max(1, round(w / MODULE))
            for i in range(nu):
                a, b = u0 + w * i / nu, u0 + w * (i + 1) / nu
                vis, sp = (BLUE, BLUE_SPANDREL) if kind == "B" else (LIGHT, LIGHT_SPANDREL)
                W.quad(a, b, z0, spand, 0.0, "glass", jitter(rng, sp, 0.06))
                W.quad(a, b, spand, transom, 0.0, "glass", jitter(rng, vis, 0.10))
                W.quad(a, b, transom, z1, 0.0, "glass", jitter(rng, vis, 0.08))
            for i in range(nu + 1):
                u = u0 + w * i / nu
                W.box(max(u - 0.03, u_lo), min(u + 0.03, u_hi), z0, z1, 0.0, 0.05, "metal", MULLION)
            for z in (spand, transom):
                W.box(u0, u1, z - 0.025, z + 0.025, 0.0, 0.05, "metal", MULLION)
    W.box(u_lo, u_hi, z0 - 0.03, z0 + 0.03, 0.0, 0.05, "metal", MULLION)   # floor line


def glass_band(W, z0, z1, u0=0.0, u1=None, depth=0.45):
    """Floor-03 band: light glass recessed under the panel zone, 1.75 m mullions."""
    u1 = W.L if u1 is None else u1
    n = max(1, round((u1 - u0) / MODULE))
    w = (u1 - u0) / n
    W.quad(u0, u1, z0, z1, -depth, "glass", BAND_GLASS)
    for i in range(n + 1):
        u = u0 + i * w
        W.box(u - 0.04, u + 0.04, z0, z1, -depth, -depth + 0.12, "metal", MULLION, bottom=False)
    W.box(u0, u1, z0 + 2.9, z0 + 2.95, -depth, -depth + 0.08, "metal", MULLION)
    W.hquad(u0, u1, -depth, 0.0, z1, "panel", WHITE, up=False)      # soffit of the slab above
    W.hquad(u0, u1, -depth, 0.0, z0, "panel", WHITE, up=True)       # sill
    W.box(u0, u1, z1 - 0.35, z1, 0.0, 0.08, "panel", WHITE)         # slab edge fascia


def fins(W, rng, z_lo, z_hi):
    """Long-face fins (vo1, ref2, ref3): white aluminium blades on stand-offs,
    ~1-2 storeys long, staggered by half storeys so they read as a diagonal drift."""
    n = int(W.L / MODULE)
    phase = 0
    for i in range(1, n):
        if rng.random() < 0.2:
            continue
        phase = (phase + rng.choice((1, 1, 2, 3))) % 6
        z0 = z_lo + phase * STOREY_H / 2
        z1 = min(z_hi - 0.3, z0 + rng.choice((1.5, 2.0, 2.0, 2.5)) * STOREY_H)
        if z1 - z0 < 2.0:
            continue
        u = i * W.L / n
        W.box(u - 0.04, u + 0.04, z0, z1, 0.25, 0.70, "panel", FIN)
        for zz in (z0 + 0.4, z1 - 0.4):   # stand-off brackets
            W.box(u - 0.02, u + 0.02, zz - 0.05, zz + 0.05, 0.05, 0.25, "metal", MULLION)


def gen_rows(rng, nchars, nstoreys, keep=0.6):
    """Synthetic rows (bottom storey first) on the 1.75 m module (7 chars).
    Each module keeps its type from the storey below with probability `keep`,
    so white strips run up through storeys as on the north face; long faces
    mix pale glass (L) with the blue (ref3, ref4)."""
    per = round(MODULE / CHAR_M)
    nmod = math.ceil(nchars / per)
    pick = lambda: rng.choices("WBL", (0.42, 0.33, 0.25))[0]
    cur = [pick() for _ in range(nmod)]
    rows = []
    for _ in range(nstoreys):
        cur = [c if rng.random() < keep else pick() for c in cur]
        row = "".join(c * per for c in cur)
        # occasional narrow strip (0.5-0.75 m), as in the traced rows
        for _ in range(nmod // 8):
            i = rng.randrange(nchars - 3)
            n = rng.choice((2, 3))
            row = row[:i] + rng.choice("WB") * n + row[i + n:]
        rows.append(row[:nchars])
    return rows


def coping(W, u0=0.0, u1=None):
    W.box(u0, W.L if u1 is None else u1, PANEL_TOP, TOWER_H, -0.35, 0.12, "panel", WHITE)


def slab(B, rng):
    ne, nw, sw, se = TOWER_XY
    north, west, south, east = (Wall(B, ne, nw), Wall(B, nw, sw),
                                Wall(B, sw, se), Wall(B, se, ne))
    up = [BAND_Z[1] + k * STOREY_H for k in range(4)]     # 17.3 .. 30.2
    low = [PODIUM_H * k / 3 for k in range(4)]            # 0 .. 13 in 3 storeys

    # North end: traced rows above the band; east strip clad to the ground.
    for s, row in enumerate(NORTH_ROWS):
        panel_storey(north, rng, row, up[2 - s], up[3 - s])
    glass_band(north, *BAND_Z, u0=EAST_STRIP)
    strip_rows = [NORTH_ROWS[(k + 1) % 3] for k in range(4)]
    for k in range(3):   # full width: the part behind the wing shows through its glass
        panel_storey(north, rng, strip_rows[k], low[k], low[k + 1])
    panel_storey(north, rng, strip_rows[3], *BAND_Z, u_hi=EAST_STRIP)

    # South end: the north rows mirrored and shifted (no photo of this face).
    south_rows = [(r[::-1] * 2)[37:37 + len(r)] for r in NORTH_ROWS]
    for s, row in enumerate([south_rows[1], south_rows[2], south_rows[0]]):
        panel_storey(south, rng, row, up[2 - s], up[3 - s])
    glass_band(south, *BAND_Z)

    # Long faces: synthetic rows, fins.
    for wall, full in ((west, False), (east, True)):
        nchars = int(round(wall.L / CHAR_M))
        rows = gen_rows(rng, nchars, 7)
        for k in range(3):
            panel_storey(wall, rng, rows[4 + k], up[k], up[k + 1])
        if full:
            for k in range(3):
                panel_storey(wall, rng, rows[k], low[k], low[k + 1])
            panel_storey(wall, rng, rows[3], *BAND_Z)
            fins(wall, rng, low[1], PANEL_TOP)
        else:
            glass_band(wall, *BAND_Z)
            fins(wall, rng, BAND_Z[1], PANEL_TOP)

    for w in (north, west, south, east):
        coping(w)

    ring = TOWER_XY
    B.poly(ring, PODIUM_H, "panel", WHITE, down=True)      # soffit over the entrance
    cx = sum(p[0] for p in ring) / 4
    cy = sum(p[1] for p in ring) / 4
    inner = [(cx + (x - cx) * 0.99, cy + (y - cy) * 0.99) for x, y in ring]
    B.poly(inner, PANEL_TOP - 0.2, "roof", (255, 255, 255))
    for i in range(4):   # inner parapet faces
        Wall(B, inner[(i + 1) % 4], inner[i]).quad(0, None, PANEL_TOP - 0.2, TOWER_H, 0, "panel", WHITE)
    # rooftop mechanical box with louvres, and the antenna mast (ref1, ref3)
    box = [(cx - 7, cy - 13), (cx + 5, cy - 13), (cx + 5, cy + 11), (cx - 7, cy + 11)]
    B.prism(box, PANEL_TOP - 0.2, PANEL_TOP + 2.6, "panel", ROOFBOX)
    for i in range(4):
        w = Wall(B, box[i], box[(i + 1) % 4])
        for z in np.arange(PANEL_TOP + 0.3, PANEL_TOP + 2.3, 0.25):
            w.box(0.5, w.L - 0.5, z, z + 0.05, 0, 0.06, "metal", MULLION, bottom=False)
    ax, ay = ne[0] + (nw[0] - ne[0]) * 0.3, ne[1] + (nw[1] - ne[1]) * 0.3 - 6
    B.prism([(ax - 0.12, ay - 0.12), (ax + 0.12, ay - 0.12), (ax + 0.12, ay + 0.12), (ax - 0.12, ay + 0.12)],
            PANEL_TOP, PANEL_TOP + 6.0, "metal", MAST)


# -------------------------------------------------------------- podium ----
def interior(W, u0, u1, z_floors, depth=7.0):
    """Cheap interior seen through clear glass: back wall, floor slabs, ceiling."""
    W.quad(u0, u1, 0, PODIUM_H, -depth, "matte", INT_WALL)
    W.hquad(u0, u1, -depth, -0.1, 0.02, "matte", INT_FLOOR)
    for z in z_floors:
        W.box(u0, u1, z - 0.45, z, -depth, -0.1, "matte", CEILING)
        W.hquad(u0, u1, -depth, -0.1, z, "matte", INT_FLOOR)
    W.hquad(u0, u1, -depth, -0.1, PODIUM_H - 0.8, "matte", CEILING, up=False)


def curtain_wall(W, rng, z_top=PODIUM_H - 0.8, floor_z=6.4, bay=1.6):
    """North-wing 2-storey glazing (ref1): clear glass, 1.6 m mullions with deep
    caps, transoms, a dark floor-edge band with louvres, white fascia on top."""
    n = max(1, round(W.L / bay))
    w = W.L / n
    for i in range(n):
        a, b = i * w, (i + 1) * w
        for z0, z1 in ((0, 3.2), (3.2, floor_z - 0.9), (floor_z + 0.25, floor_z + 3.6), (floor_z + 3.6, z_top)):
            W.quad(a, b, z0, z1, 0.0, "glass_clear", jitter(rng, CLEAR, 0.05))
    for i in range(n + 1):
        W.box(i * w - 0.04, i * w + 0.04, 0, z_top, 0.0, 0.22, "metal", FIN, bottom=False)
    for z in (3.2, floor_z + 3.6):
        W.box(0, W.L, z - 0.03, z + 0.03, 0.0, 0.08, "metal", FIN)
    W.quad(0, W.L, floor_z - 0.9, floor_z + 0.25, 0.0, "matte", DARK)     # floor-edge band
    for z in np.arange(floor_z - 0.8, floor_z + 0.2, 0.18):
        W.box(0, W.L, z, z + 0.05, 0.0, 0.10, "metal", MULLION)
    W.box(0, W.L, z_top, PODIUM_H, 0.0, 0.15, "panel", WHITE)           # fascia
    interior(W, 0, W.L, [floor_z])


def cream_wall(W, z0=0.0, z1=PODIUM_H):
    W.quad(0, W.L, z0, z1, 0.0, "cream", (255, 255, 255))
    W.box(0, W.L, z1 - 0.01, z1 + 0.35, -0.3, 0.06, "cream", (240, 240, 240))    # coping


def screen_wall(W):
    """Perforated metal screen (ref3): light sheet with fine horizontal ribs."""
    W.quad(0, W.L, 0, 0.6, 0.0, "matte", DARK)
    W.quad(0, W.L, 0.6, PODIUM_H, 0.0, "metal", (206, 208, 208))
    for z in np.arange(0.9, PODIUM_H - 0.2, 0.6):
        W.box(0, W.L, z, z + 0.04, 0.0, 0.05, "metal", (186, 188, 190))
    W.box(0, W.L, PODIUM_H - 0.01, PODIUM_H + 0.35, -0.3, 0.06, "panel", WHITE)


def entry_wall(W, rng, door_h=6.0):
    """Glazed entrance storefront, cream above (ref2)."""
    n = max(1, round(W.L / 1.5))
    w = W.L / n
    for i in range(n):
        for z0, z1 in ((0, 3.0), (3.0, door_h)):
            W.quad(i * w, (i + 1) * w, z0, z1, 0.0, "glass_clear", jitter(rng, CLEAR, 0.05))
    for i in range(n + 1):
        W.box(i * w - 0.05, i * w + 0.05, 0, door_h, 0.0, 0.12, "metal", MULLION, bottom=False)
    W.box(0, W.L, 2.97, 3.03, 0, 0.12, "metal", MULLION)
    W.box(0, W.L, door_h, door_h + 0.3, 0, 0.12, "metal", MULLION)
    interior(W, 0, W.L, [], depth=9.0)
    cream_wall(W, door_h + 0.3, PODIUM_H)


def podium(B, ring, rng):
    n = len(ring)
    for i in range(n):
        style = EDGE_STYLE.get(i)
        if style is None:
            continue
        W = Wall(B, ring[i], ring[(i + 1) % n])
        if style == "glass":
            curtain_wall(W, rng)
        elif style == "screen":
            screen_wall(W)
        elif style == "cream":
            cream_wall(W)
        elif style == "entry":
            entry_wall(W, rng)
    B.poly(ring, PODIUM_H, "roof", (255, 255, 255))


def entrance(B, ring):
    """Canopy and red banners at the west entrance (OSM edges 18-21, ref2)."""
    a, b = ring[19], ring[22]
    W = Wall(B, a, b)
    if W.n[0] > 0:               # make the frame face west (outward)
        W = Wall(B, b, a)
    L = W.L
    W.box(-2.0, L + 2.0, 6.3, 6.75, 0.0, 4.5, "panel", WHITE)          # canopy slab
    W.box(-2.0, L + 2.0, 6.75, 6.95, 4.2, 4.5, "metal", MULLION)        # canopy edge upstand
    for u in np.linspace(0, L, 5):                                     # posts
        W.box(u - 0.1, u + 0.1, 0, 6.3, 4.0, 4.2, "metal", MULLION)
    for u in (0.3 * L, 0.7 * L):                                       # banners
        W.box(u, u + 1.6, 7.4, 12.2, 0.25, 0.3, "matte", RED)
        W.box(u - 0.1, u + 1.7, 12.2, 12.3, 0.0, 0.35, "metal", MULLION)


# ------------------------------------------------------------ textures ----
def make_texture(name, base, joints, seed, size=1024):
    """Tiling texture over Builder.UV_M metres: base colour, noise, joint lines.
    joints = (spacing_u_m, spacing_v_m, line_px, darken)."""
    rng = np.random.default_rng(seed)
    px_m = size / Builder.UV_M
    img = np.ones((size, size, 3)) * np.array(base) / 255
    img *= 1 + rng.normal(0, 0.025, (size, size, 1))
    coarse = rng.normal(0, 0.03, (size // 32, size // 32, 1)).repeat(32, 0).repeat(32, 1)
    img *= 1 + coarse
    su, sv, lw, dk = joints
    for k in np.arange(0, Builder.UV_M, sv):
        r = int(k * px_m)
        img[r:r + lw] *= dk
    for k in np.arange(0, Builder.UV_M, su):
        c = int(k * px_m)
        img[:, c:c + lw] *= dk
    img = np.clip(img, 0, 1)
    rgba = np.concatenate([img, np.ones((size, size, 1))], axis=2)
    im = bpy.data.images.new(name, size, size)
    im.pixels.foreach_set(rgba.astype(np.float32).ravel())
    os.makedirs(os.path.join(HERE, "tex"), exist_ok=True)
    im.filepath_raw = os.path.join(HERE, "tex", f"{name}.png")
    im.file_format = "PNG"
    im.save()
    return im


# ------------------------------------------------------------- materials ----
def material(name, metallic=0.0, roughness=0.5, alpha=1.0, image=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if image is not None:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = image
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Col"
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    if alpha < 1:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.surface_render_method = "BLENDED"
    return mat


def materials():
    cream = make_texture("tfdl_cream", (222, 212, 192), (3.0, 1.0, 3, 0.82), 1)
    roof = make_texture("tfdl_roof", (132, 134, 136), (1.0, 6.0, 2, 1.12), 2)
    return [
        material("glass", metallic=0.45, roughness=0.06),
        material("glass_clear", metallic=0.5, roughness=0.03, alpha=0.5),
        material("panel", roughness=0.15),
        material("metal", metallic=0.8, roughness=0.32),
        material("matte", roughness=0.85),
        material("cream", roughness=0.8, image=cream),
        material("roof", roughness=0.9, image=roof),
    ]


# ---------------------------------------------------------------- build ----
def clear_scene():
    for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.materials,
                 bpy.data.images, bpy.data.cameras, bpy.data.lights, bpy.data.worlds):
        for block in list(coll):
            coll.remove(block)


def build():
    clear_scene()
    footprint, centroid = project(RING_LATLON)
    osm_order = footprint
    if signed_area(footprint) < 0:   # OSM ring is CW; walls face right of a->b
        footprint = footprint[::-1]
        global EDGE_STYLE
        n = len(footprint)
        EDGE_STYLE = {(n - 2 - i) % n: s for i, s in EDGE_STYLE.items()}
    rng = random.Random(11)
    B = Builder()
    podium(B, footprint, rng)
    entrance(B, osm_order)   # indexed by OSM point number
    slab(B, rng)

    mesh = bpy.data.meshes.new(BUILDING)
    B.bm.to_mesh(mesh)
    B.bm.free()
    for m in materials():
        mesh.materials.append(m)
    mesh.color_attributes.active_color_name = "Col"
    mesh.color_attributes.render_color_index = 0
    obj = bpy.data.objects.new(BUILDING, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return [obj], centroid


def triangles(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    n = 0
    for o in objs:
        me = o.evaluated_get(dg).to_mesh()
        me.calc_loop_triangles()
        n += len(me.loop_triangles)
        o.evaluated_get(dg).to_mesh_clear()
    return n


def export(objs, centroid):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    path = os.path.join(HERE, f"{BUILDING}.glb")
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True,
        export_apply=True, export_yup=True,
        export_draco_mesh_compression_enable=True,
    )
    used = sorted({p.material_index for o in objs for p in o.data.polygons})
    imgs = [im for im in bpy.data.images if im.source == "FILE" or im.packed_file or im.filepath_raw]
    refs = sorted(f for d in ("refs", os.path.join("..", "..", "TFDL", "refs"))
                  for f in (os.listdir(os.path.join(HERE, d)) if os.path.isdir(os.path.join(HERE, d)) else [])
                  if f.endswith(".jpg"))
    meta = {
        "building": BUILDING,
        "centroid_latlon": [round(centroid[0], 7), round(centroid[1], 7)],
        "height_m": round(TOWER_H, 2),
        "triangles": triangles(objs),
        "bytes": os.path.getsize(path),
        "draw_calls": len(used),
        "materials": len(used),
        "texture_px": [list(im.size) for im in imgs],
        "refs": len(set(refs)),
    }
    with open(os.path.join(HERE, "meta.json"), "w") as f:
        json.dump(meta, f, indent=2)
    return meta


# --------------------------------------------------------------- render ----
def setup_render_world(scene):
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = -0.9
    world = bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes["Background"]
    sky = nt.nodes.new("ShaderNodeTexSky")
    for t in ("NISHITA", "MULTIPLE_SCATTERING", "SINGLE_SCATTERING", "HOSEK_WILKIE"):
        try:
            sky.sky_type = t
            break
        except TypeError:
            continue
    try:
        sky.sun_elevation = math.radians(35)
        sky.sun_rotation = math.radians(150)
    except AttributeError:
        pass
    nt.links.new(sky.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 0.12
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 2.5
    sun.rotation_euler = (math.radians(50), 0, math.radians(150))
    scene.collection.objects.link(sun)
    gmesh = bpy.data.meshes.new("ground")
    gb = Builder()
    gb.poly([(-800, -800), (800, -800), (800, 800), (-800, 800)], -0.02, "matte", (105, 112, 100))
    gb.bm.to_mesh(gmesh)
    gb.bm.free()
    gmesh.color_attributes.active_color_name = "Col"
    gmesh.color_attributes.render_color_index = 0
    gmesh.materials.append(bpy.data.materials["matte"])
    ground = bpy.data.objects.new("ground", gmesh)
    scene.collection.objects.link(ground)
    return [ground, sun]


def render_refs(only=None):
    scene = bpy.context.scene
    temp = setup_render_world(scene)
    out = []
    os.makedirs(os.path.join(HERE, "renders"), exist_ok=True)
    for name, (loc, target, lens, size) in CAMERAS.items():
        if only and name not in only:
            continue
        cam = bpy.data.objects.new(name, bpy.data.cameras.new(name))
        scene.collection.objects.link(cam)
        cam.location = loc
        d = np.subtract(target, loc)
        cam.rotation_euler = (math.atan2(math.hypot(d[0], d[1]), -d[2]), 0.0,
                              math.atan2(d[1], d[0]) - math.pi / 2)
        cam.data.lens = lens
        cam.data.sensor_fit = "HORIZONTAL"
        cam.data.sensor_width = 36.0
        cam.data.clip_end = 3000
        scene.camera = cam
        scene.render.resolution_x, scene.render.resolution_y = size
        scene.render.filepath = os.path.join(HERE, "renders", f"{name}.png")
        bpy.ops.render.render(write_still=True)
        out.append(scene.render.filepath)
        temp.append(cam)
    for o in temp:
        bpy.data.objects.remove(o)
    return out


def main(render=True, only=None):
    objs, centroid = build()
    meta = export(objs, centroid)
    if render:
        meta["renders"] = render_refs(only)
    return meta


if __name__ == "__main__":
    main()
