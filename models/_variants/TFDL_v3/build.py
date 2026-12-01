"""TFDL v3: mobile-budget exterior of the Taylor Family Digital Library (UCalgary).

One mesh, one material, one shared trim sheet (models/_shared/facade_trim.webp plus its
metallic-roughness companion). Facades are flat quads UV-mapped at real scale to
full-width strips of the trim sheet; geometry is only used for the silhouette.

Geometry ground truth: models/TFDL/refpack/plans/outlines.json (floor outlines, tower
rectangle, penthouse) and the OSM footprint ring stored there. Facade spec:
models/TFDL/refpack/REFS.md. Cameras and the traced north-face rows come from TFDL_hq.

Run inside Blender (headless is fine), from any .blend:

    import runpy
    ns = runpy.run_path("/abs/path/models/_variants/TFDL_v3/build.py")
    ns["main"](render=True)        # render=False skips the reference renders

Regenerate the trim sheet first if needed: python3 models/_shared/make_trim.py
Outputs, next to this file: TFDL.glb (textures referenced as ../../_shared/*.webp),
meta.json, renders/*.png. Axes: Blender +X east, +Y north, +Z up, metres; origin =
footprint centroid at ground. glTF export converts to +Y up.
"""

import json
import math
import os
import random
import struct

import bmesh
import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SHARED = os.path.normpath(os.path.join(HERE, "..", "..", "_shared"))
REFPACK = os.path.normpath(os.path.join(HERE, "..", "..", "TFDL", "refpack"))
BUILDING = "TFDL"
TEX = ("facade_trim.webp", "facade_trim_mr.webp")

OUT = json.load(open(os.path.join(REFPACK, "plans", "outlines.json")))
TRIM = json.load(open(os.path.join(SHARED, "facade_trim.json")))
P = [tuple(p) for p in OUT["osm_footprint"][:-1]]            # OSM ring, CW, point i
SW_, NW_, NE_, SE_ = [tuple(p) for p in OUT["tower_union_03_06"][:4]]
PENT = [[tuple(p) for p in poly["exterior"][:-1]] for poly in OUT["floors"]["P1"]["polygons"]]

# Heights (refpack estimates): podium 2 storeys, F03-F06 at 4.3 m, penthouse ~4.5 m.
F2 = 6.5
PODIUM_H = 13.0
STOREY = 4.3
BAND = (PODIUM_H, PODIUM_H + STOREY)       # F03, recessed glass band
PANEL_TOP = BAND[1] + 3 * STOREY           # 30.2
TOWER_H = PANEL_TOP + 0.45                 # coping top
BAND_D = 0.6                               # band recess depth
CREAM_H, GREY_H = 12.0, 7.0                # SW strip: cream block, lower grey block
CUT_Y = -25.0                              # cream / grey split along the SW strip [inferred]
MESH_OFF, MESH_Z, MESH_E = 1.2, 4.5, 8.0   # screen offset, bottom, plain-glass E end of edge 22
PENT_H = 5.0                               # P1 z 30.65-35 [plan]; ref2 reads a bit taller
MODULE, CHAR_M = 1.75, 0.25

# Traced from ref1 by TFDL_hq/tools/trace_north.py: top storey first, east -> west.
NORTH_ROWS = [
    "BBBBBWWWWWWWBBBBWWWBBBBBBBBBBBBBWWWWWWWWWWWWWBBBBBBBWWWWWWBBBBBBBBBBBBBBWWWWWWWBBBBBBWWWBBBBWWWWWWWBBBBBBBBBBBBBBWWWWWWBBBBBBBWBBWWWWBBBBBBBWWWWWWWBBBBB",
    "WBBBBBBBBBBBWWWWWWWWWWWWWBBBBBBBBBBBBBBWWWWWWBBBBBBBBBBBBBBWWWWWWWWWBBBBWWWWWWWBBBBBBBWWWWWWBBBBBBBBBBBBBBWWWWWWWWWWWWWWWWWWWWWBBBBBBBWWWWWWBBBBBBBBWWWW",
    "BBBBBWWWWWWWBBBBBBBBBBBWWBBBBBBBBBBWWWWWWWWWWBBBBBBBWWWWWWWBBBBBBBWWBBBBWWWWWWWBBBBBBBBBBBBBBBBBBBBBBBBBBBBWWWWWWBBBBBBBWWWWWWWBBBBBBBWWWWWWWBBBBBBBBBBB",
]
ROW_TILE = {"W": "panel_white", "B": "glass_blue", "L": "glass_pale"}

# Cameras fitted to the reference photos in TFDL_hq (~10 px): location, look-at, lens mm, size.
CAMERAS = {
    "ref1_daderot": ((-26.8, 117.3, 1.7), (-14.7, 19.9, 21.3), 45.0, (640, 427)),
    "ref2_quad": ((-184.2, -27.6, 1.7), (-87.2, -16.9, 23.5), 30.0, (640, 480)),
    "ref3_jgcab": ((-93.7, 77.4, 7.6), (-9.1, 25.5, 19.6), 28.0, (640, 360)),
    "overview_se": ((105.0, -125.0, 80.0), (5.0, -5.0, 8.0), 35.0, (640, 480)),
    # view-only photo: renders/view_only/, never committed (cmp holds non-free pixels)
    "view_only/vo_cambridge_2": ((-165.0, 10.0, 1.7), (-15.0, -10.0, 6.0), 26.0, (640, 427)),
}


# ------------------------------------------------------------------ helpers ----
def area(pts):
    return sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(len(pts))) / 2


def ccw(pts):
    return list(pts) if area(pts) > 0 else list(pts)[::-1]


def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def at_y(a, b, y):
    return lerp(a, b, (y - a[1]) / (b[1] - a[1]))


def lin(v):
    return (v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def gen_rows(rng, nchars, nstoreys, keep=0.72):   # hq used 0.6; photos show longer vertical strips
    """Synthetic W/B/L rows (bottom storey first) on the 1.75 m module, from TFDL_hq."""
    per = round(MODULE / CHAR_M)
    nmod = math.ceil(nchars / per)
    pick = lambda: rng.choices("WBL", (0.5, 0.28, 0.22))[0]   # whiter than hq (ref3, vo_cambridge_2)
    cur = [pick() for _ in range(nmod)]
    rows = []
    for _ in range(nstoreys):
        cur = [c if rng.random() < keep else pick() for c in cur]
        row = "".join(c * per for c in cur)
        for _ in range(nmod // 8):
            i = rng.randrange(nchars - 3)
            n = rng.choice((2, 3))
            row = row[:i] + rng.choice("WB") * n + row[i + n:]
        rows.append(row[:nchars])
    return rows


def runs(s):
    out, i = [], 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        out.append((i, j, s[i]))
        i = j
    return out


# ------------------------------------------------------------------ builder ----
class Builder:
    PAD = 1.5 / TRIM["size"][1]     # keep V off the strip edges

    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.col = self.bm.loops.layers.float_color.new("Col")

    def strip(self, tile):
        """Blender-space V range (bottom, top) of a strip; glTF V is flipped."""
        v0, v1 = TRIM["tiles"][tile]["v"]
        return 1 - v1 + self.PAD, 1 - v0 - self.PAD

    def face(self, pts, uvs, tint=(1, 1, 1), facing=None):
        f = self.bm.faces.new([self.bm.verts.new(p) for p in pts])
        c = (*[lin(t) for t in tint], 1.0)
        for loop, uv in zip(f.loops, uvs):
            loop[self.uv].uv = uv
            loop[self.col] = c
        f.normal_update()
        if facing is not None and f.normal.dot(facing) < 0:
            f.normal_flip()
        return f

    def uv_flat(self, tile, pts):
        if tile in TRIM["swatches"]:
            u, v = TRIM["swatches"][tile]["uv"]
            return [(u, 1 - v)] * len(pts)
        return None

    def poly(self, pts2d, z, tile, up=True, tint=(1, 1, 1)):
        pts = [(x, y, z) for x, y in pts2d]
        uvs = self.uv_flat(tile, pts)
        if uvs is None:                          # planar: U wraps with x, V spans the y range
            w = TRIM["tiles"][tile]["width_m"]
            b, t = self.strip(tile)
            ys = [p[1] for p in pts2d]
            y0, y1 = min(ys), max(ys)
            k = math.floor(min(p[0] for p in pts2d) / w)
            uvs = [(x / w - k, b + (y - y0) / (y1 - y0) * (t - b)) for x, y in pts2d]
        f = self.face(pts, uvs, tint, facing=(0, 0, 1 if up else -1))
        bmesh.ops.triangulate(self.bm, faces=[f])

    def prism(self, ring, z0, z1, tile, top="roof_membrane", stack=False, tint=(1, 1, 1)):
        ring = ccw(ring)
        for i in range(len(ring)):
            Wall(self, ring[i], ring[(i + 1) % len(ring)]).quad(0, None, z0, z1, tile, tint=tint, stack=stack)
        self.poly(ring, z1, top)


class Wall:
    """Vertical wall a->b, outward normal on the right; u along it from a, off outward."""

    def __init__(self, B, a, b):
        self.B, self.a = B, a
        self.L = math.dist(a, b)
        self.d = ((b[0] - a[0]) / self.L, (b[1] - a[1]) / self.L)
        self.n = (self.d[1], -self.d[0])

    def p(self, u, off, z):
        a, d, n = self.a, self.d, self.n
        return (a[0] + d[0] * u + n[0] * off, a[1] + d[1] * u + n[1] * off, z)

    def u_of(self, pt):
        return (pt[0] - self.a[0]) * self.d[0] + (pt[1] - self.a[1]) * self.d[1]

    def quad(self, u0, u1, z0, z1, tile, off=0.0, tint=(1, 1, 1), stack=False, fit=False):
        """Facade quad mapped to a trim strip at real scale. stack: repeat the strip
        vertically every tile height_m; fit: U 0..1 across the quad (banners)."""
        u1 = self.L if u1 is None else u1
        if u1 - u0 < 0.02:
            return
        B, p = self.B, self.p
        if tile in TRIM["swatches"]:
            pts = [p(u0, off, z0), p(u1, off, z0), p(u1, off, z1), p(u0, off, z1)]
            B.face(pts, B.uv_flat(tile, pts), tint)
            return
        T = TRIM["tiles"][tile]
        n = max(1, round((z1 - z0) / T["height_m"])) if stack else 1
        b, t = B.strip(tile)
        if fit:
            U0, U1 = 0.0, 1.0
        else:
            k = math.floor(u0 / T["width_m"])
            U0, U1 = u0 / T["width_m"] - k, u1 / T["width_m"] - k
        for i in range(n):
            za, zb = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n
            B.face([p(u0, off, za), p(u1, off, za), p(u1, off, zb), p(u0, off, zb)],
                   [(U0, b), (U1, b), (U1, t), (U0, t)], tint)

    def hquad(self, u0, u1, o0, o1, z, tile, up=True):
        p = self.p
        pts = [p(u0, o0, z), p(u0, o1, z), p(u1, o1, z), p(u1, o0, z)]
        self.B.face(pts, self.B.uv_flat(tile, pts), facing=(0, 0, 1 if up else -1))

    def box(self, u0, u1, z0, z1, o0, o1, tile):
        """Box standing out of the wall (front, ends, top, bottom), one swatch."""
        p, B = self.p, self.B
        self.quad(u0, u1, z0, z1, tile, off=o1)
        for u, s in ((u0, -1), (u1, 1)):
            pts = [p(u, o0, z0), p(u, o1, z0), p(u, o1, z1), p(u, o0, z1)]
            B.face(pts, B.uv_flat(tile, pts), facing=(self.d[0] * s, self.d[1] * s, 0))
        self.hquad(u0, u1, o0, o1, z1, tile, up=True)
        self.hquad(u0, u1, o0, o1, z0, tile, up=False)


def osm_wall(B, i):
    """OSM edge i (point i -> i+1). The ring is CW, so reverse it to put outward on the right."""
    return Wall(B, P[(i + 1) % len(P)], P[i])


def tint(rng, lo, hi):
    k = rng.uniform(lo, hi)
    return (k, k, k)


# ------------------------------------------------------------------- tower ----
def pattern_row(W, rng, row, z0, z1, u_lo=0.0, u_hi=None):
    """One storey of the white-panel / blue / pale-glass strip cladding from a W/B/L row."""
    u_hi = W.L if u_hi is None else u_hi
    cw = W.L / len(row)
    for i0, i1, kind in runs(row):
        u0, u1 = max(i0 * cw, u_lo), min(i1 * cw, u_hi)
        if u1 - u0 > 0.05:
            W.quad(u0, u1, z0, z1, ROW_TILE[kind],
                   tint=tint(rng, 0.96, 1.0) if kind == "W" else tint(rng, 0.86, 1.0))


def ribbon(B, outer, inner, z, tile, up):
    for i in range(len(outer) - 1):
        pts = [(*outer[i], z), (*outer[i + 1], z), (*inner[i + 1], z), (*inner[i], z)]
        B.face(pts, B.uv_flat(tile, pts), facing=(0, 0, 1 if up else -1))


def tower(B, rng):
    north, west = Wall(B, NE_, NW_), Wall(B, NW_, SW_)
    south, east = Wall(B, SW_, SE_), Wall(B, SE_, NE_)
    up = [BAND[1] + k * STOREY for k in range(4)]                # 17.3 .. 30.2
    low = [PODIUM_H * k / 3 for k in range(4)]                   # 3 rows over the podium
    es = north.u_of(P[3])                                       # N face part E of the wing
    u13 = south.u_of(P[13])                                     # S lip ends here

    # North: traced rows above the band; east strip clad to the ground (ref1).
    for s, row in enumerate(NORTH_ROWS):
        pattern_row(north, rng, row, up[2 - s], up[3 - s])
    strip = [NORTH_ROWS[(k + 1) % 3] for k in range(4)]
    for k in range(3):
        pattern_row(north, rng, strip[k], low[k], low[k + 1], u_hi=es)
    pattern_row(north, rng, strip[3], *BAND, u_hi=es)

    # South (unseen): north rows mirrored and shifted; full height E of the lip.
    srows = [(r[::-1] * 2)[37:37 + len(r)] for r in NORTH_ROWS]
    for s, row in enumerate([srows[1], srows[2], srows[0]]):
        pattern_row(south, rng, row, up[2 - s], up[3 - s])
    for k in range(3):
        pattern_row(south, rng, srows[k], low[k], low[k + 1], u_lo=u13)

    # West: synthetic rows above the band; low exposures above the SW blocks.
    wrows = gen_rows(rng, int(round(west.L / CHAR_M)), 4)
    for k in range(3):
        pattern_row(west, rng, wrows[k + 1], up[k], up[k + 1])
    u22, u19 = west.u_of(P[22]), west.u_of(P[19])
    ucut = west.u_of(at_y(NW_, SW_, CUT_Y))
    for z0, z1 in ((0, F2), (F2, PODIUM_H)):                     # entrance atrium (edges 19-21)
        west.quad(u22, u19, z0, z1, "curtain_clear")
    west.quad(u19, ucut, CREAM_H, PODIUM_H, "dark_band")
    pattern_row(west, rng, wrows[0], GREY_H, PODIUM_H, u_lo=ucut)
    west.box(u22 - 1.5, u19 + 1.5, 4.0, 4.35, 0.0, 2.8, "white")  # entrance canopy

    # East (unseen): full height, F01-F06 (REFS: assume the W pattern); loading dock.
    erows = gen_rows(rng, int(round(east.L / CHAR_M)), 7)
    for k in range(3):
        pattern_row(east, rng, erows[k], low[k], low[k + 1])
        pattern_row(east, rng, erows[4 + k], up[k], up[k + 1])
    pattern_row(east, rng, erows[3], *BAND, u_lo=BAND_D)         # corner notch at SE
    for u in (9.0, 14.0, 19.0):                                  # overhead doors [inferred]
        east.quad(u, u + 4.0, 0.0, 4.5, "ribbed_metal", off=0.05, tint=(0.8, 0.8, 0.8))
    east.quad(8.5, 23.5, 4.5, 5.0, "dark_band", off=0.06)        # dock header

    # F03 band: recessed pale glass along N (W of the strip), W and S.
    outer = [north.p(es, 0, 0)[:2], NW_, SW_, SE_]
    d = BAND_D
    inner = [north.p(es, -d, 0)[:2], north.p(north.L - d, -d, 0)[:2],
             south.p(d, -d, 0)[:2], south.p(south.L, -d, 0)[:2]]
    for i in range(3):
        Wall(B, inner[i], inner[i + 1]).quad(0, None, *BAND, "glass_pale", tint=tint(rng, 0.9, 1.0))
    ribbon(B, outer, inner, BAND[1], "white", up=False)
    ribbon(B, outer, inner, BAND[0], "grey_mid", up=True)
    Wall(B, outer[0], inner[0]).quad(0, None, *BAND, "white")    # return at the strip end

    # Coping, roof, parapet.
    ring = [NE_, NW_, SW_, SE_]
    c = np.mean(ring, axis=0)
    inr = [tuple(c + (np.array(p) - c) * (1 - 0.35 / 17)) for p in ring]
    for w in (north, west, south, east):
        w.quad(0, None, PANEL_TOP, TOWER_H, "white")
    ribbon(B, ring + ring[:1], inr + inr[:1], TOWER_H, "white", up=True)
    for i in range(4):
        Wall(B, inr[(i + 1) % 4], inr[i]).quad(0, None, PANEL_TOP, TOWER_H, "metal_light")
    B.poly(inr, PANEL_TOP, "roof_membrane")


def roof_structures(B):
    """P1 plan: full-storey penthouse, SE stair/elevator core, mechanical boxes, masts."""
    z = PANEL_TOP
    B.prism(PENT[0], z, z + PENT_H, "louvres", stack=True, tint=(0.88, 0.83, 0.77))   # warm grey, ref2/ref3
    B.prism(PENT[1], z, z + 5.8, "ribbed_metal")
    B.prism(PENT[2], z, z + 5.0, "ribbed_metal", tint=(0.62, 0.52, 0.45))   # tall brown box, ref2/ref3
    for poly in PENT[3:]:
        B.prism(poly, z, z + 2.0, "ribbed_metal", tint=(0.85, 0.85, 0.85))
    pc = np.mean(PENT[0], axis=0)
    for (dx, dy), h in (((-4, 3), 7.0), ((5, -5), 5.5), ((2, 6), 4.0)):
        x, y = pc[0] + dx, pc[1] + dy
        tri = [(x + 0.18 * math.cos(a), y + 0.18 * math.sin(a)) for a in (0, 2.094, 4.189)]
        ring = ccw(tri)
        for i in range(3):
            Wall(B, ring[i], ring[(i + 1) % 3]).quad(0, None, z + PENT_H, z + PENT_H + h, "grey_dark")


# ------------------------------------------------------------------ podium ----
def curtain(W, u0=0.0, u1=None, z0=0.0, z1=PODIUM_H, rng=None):
    """2-storey clear curtain wall (NW wing NW faces, ref1) with a white fascia."""
    W.quad(u0, u1, z0, min(z1, F2), "curtain_clear")
    if z1 > F2:
        W.quad(u0, u1, F2, z1, "curtain_clear")
        W.quad(u0, u1, z1 - 0.6, z1, "white", off=0.02)


def nw_wing(B, rng):
    for i in (0, 1, 2):
        curtain(osm_wall(B, i))
    w22, w23 = osm_wall(B, 22), osm_wall(B, 23)     # u from p23 / p0 (W corner / N end)
    for w in (w22, w23):
        w.quad(0, None, 0, MESH_Z, "curtain_clear")
        w.quad(0, None, MESH_Z, PODIUM_H, "curtain_clear", tint=(0.6, 0.6, 0.6))
    w22.quad(w22.L - MESH_E, w22.L, PODIUM_H - 0.6, PODIUM_H, "white", off=0.02)
    # Woven stainless mesh screen, offset on outriggers, W face + wrapping onto the S face.
    a = w22.p(w22.L - MESH_E, MESH_OFF, 0)[:2]            # E end on edge 22
    a_in = w22.p(w22.L - MESH_E, 0, 0)[:2]
    t = MESH_OFF * math.tan(math.acos(max(-1, min(1, w22.d[0] * w23.d[0] + w22.d[1] * w23.d[1]))) / 2)
    corner = w23.p(w23.L + t, MESH_OFF, 0)[:2]           # offset lines meet past p23
    end = w23.p(0, MESH_OFF, 0)[:2]                      # N end at p0
    z0, z1 = MESH_Z, PODIUM_H + 0.3
    path = [end, corner, a]                              # CCW-consistent with the walls
    for i in range(2):
        Wall(B, path[i], path[i + 1]).quad(0, None, z0, z1, "mesh_screen")
    wall_path = [P[0], P[23], a_in]
    Wall(B, a, a_in).quad(0, None, z0, z1, "mesh_screen")         # returns to the glass
    Wall(B, P[0], end).quad(0, None, z0, z1, "mesh_screen")
    ribbon(B, path, wall_path, z1, "grey_dark", up=True)
    ribbon(B, path, wall_path, z0, "grey_dark", up=False)
    nw = [P[22], P[23], P[0], P[1], P[2], P[3], NW_]
    B.poly(ccw(nw), PODIUM_H, "roof_membrane")


def sw_blocks(B, rng):
    """SW strip (F01 only): cream precast block by the entrance, lower grey block S of it,
    plus the S podium lip (F01-F02) in front of the tower S face."""
    cut16, cutT = at_y(P[17], P[16], CUT_Y), at_y(NW_, SW_, CUT_Y)
    grey = (0.8, 0.8, 0.81)        # ref2 reads light; artychan_front darker
    # cream block
    e18, e17 = osm_wall(B, 18), osm_wall(B, 17)
    e16c = Wall(B, P[17], cut16)                          # N part of edge 16, u from P17
    for w in (e18, e17, e16c):
        w.quad(0, None, 0, CREAM_H, "cream_precast", stack=True)
    for u in (0.3, 0.45, 0.6):                            # slot windows facing the entrance
        e18.quad(u * e18.L, u * e18.L + 0.6, 1.0, 10.5, "glass_black", off=0.03)
    for k in range(3):                                    # 3 red banners near the N end
        u = 2.0 + 2.2 * k
        e16c.quad(u, u + 1.3, 5.0, 10.5, "red_banner", off=0.15, fit=True)
    Wall(B, cut16, cutT).quad(0, None, GREY_H, CREAM_H, "cream_precast", stack=True)
    B.poly(ccw([P[19], P[18], P[17], cut16, cutT]), CREAM_H, "roof_membrane")
    # grey block with a dark slat screen [seen, artychan_front; extent inferred]
    e16g = Wall(B, cut16, P[16])
    for w in (e16g, osm_wall(B, 15)):
        w.quad(0, None, 0, GREY_H, "cream_precast", stack=True, tint=grey)
    e16g.quad(4, 16, 0.8, 5.6, "ribbed_metal", off=0.1, tint=(0.32, 0.32, 0.34))
    B.poly(ccw([cutT, cut16, P[16], P[15], SW_]), GREY_H, "roof_membrane")
    # S lip
    for i in (13, 14):
        osm_wall(B, i).quad(0, None, 0, PODIUM_H, "cream_precast", stack=True, tint=(0.92, 0.92, 0.92))
    Wall(B, SW_, P[15]).quad(0, None, GREY_H, PODIUM_H, "cream_precast", stack=True, tint=(0.92, 0.92, 0.92))
    B.poly(ccw([SW_, P[13], P[14], P[15]]), PODIUM_H, "roof_membrane")


def pedway(B):
    """Level-02 pedway to MacKimmie Block [plan]; cladding unseen, so pale glass."""
    a, b = (15.5, 14.7), (17.0, 10.9)
    c, d = (44.5, 23.6), (42.6, 27.2)
    z0, z1 = F2 - 0.4, F2 + 3.9
    for w in (Wall(B, b, c), Wall(B, d, a)):
        w.quad(0, None, z0 + 0.6, z1, "glass_pale")
        w.quad(0, None, z0, z0 + 0.6, "dark_band")
    Wall(B, c, d).quad(0, None, z0, z1, "grey_mid")
    ring = [a, b, c, d]
    B.poly(ccw(ring), z1, "dark_band")
    B.poly(ccw(ring), z0, "grey_dark", up=False)


# ------------------------------------------------------------------- build ----
def clear_scene():
    for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.images,
                 bpy.data.cameras, bpy.data.lights, bpy.data.worlds):
        for block in list(coll):
            coll.remove(block)


def material():
    mat = bpy.data.materials.new("facade_trim")
    mat.use_backface_culling = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    base = nt.nodes.new("ShaderNodeTexImage")
    base.image = bpy.data.images.load(os.path.join(SHARED, TEX[0]))
    mr = nt.nodes.new("ShaderNodeTexImage")
    mr.image = bpy.data.images.load(os.path.join(SHARED, TEX[1]))
    mr.image.colorspace_settings.name = "Non-Color"
    mr.interpolation = "Closest"
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
    mix.inputs["Factor"].default_value = 1.0
    ca, cb = [s for s in mix.inputs if s.type == "RGBA"][:2]
    nt.links.new(base.outputs["Color"], ca)
    nt.links.new(vc.outputs["Color"], cb)
    nt.links.new([s for s in mix.outputs if s.type == "RGBA"][0], bsdf.inputs["Base Color"])
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(mr.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])
    return mat


def build():
    clear_scene()
    assert area(P) < 0, "OSM ring expected CW"
    assert area([NE_, NW_, SW_, SE_]) > 0
    rng = random.Random(11)
    B = Builder()
    tower(B, rng)
    roof_structures(B)
    nw_wing(B, rng)
    sw_blocks(B, rng)
    pedway(B)
    bmesh.ops.remove_doubles(B.bm, verts=B.bm.verts, dist=0.001)
    mesh = bpy.data.meshes.new(BUILDING)
    B.bm.to_mesh(mesh)
    B.bm.free()
    mesh.materials.append(material())
    mesh.color_attributes.active_color_name = "Col"
    obj = bpy.data.objects.new(BUILDING, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


# ------------------------------------------------------------------ export ----
def read_glb(path):
    data = open(path, "rb").read()
    jlen = struct.unpack("<I", data[12:16])[0]
    return json.loads(data[20:20 + jlen]), data[20 + jlen:]


def write_glb(path, js, bin_chunk):
    j = json.dumps(js, separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    body = struct.pack("<II", len(j), 0x4E4F534A) + j + bin_chunk
    open(path, "wb").write(struct.pack("<4sII", b"glTF", 2, 12 + len(body)) + body)


def export(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    path = os.path.join(HERE, f"{BUILDING}.glb")
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_apply=True,
        export_yup=True, export_image_format="NONE", export_vertex_color="ACTIVE", export_all_vertex_colors=False,
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=10,
        export_draco_texcoord_quantization=16)
    # Point the material at the shared trim sheet instead of embedding it.
    js, bin_chunk = read_glb(path)
    js["images"] = [{"uri": f"../../_shared/{t}", "mimeType": "image/webp"} for t in TEX]
    js["samplers"] = [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}]
    js["textures"] = [{"sampler": 0, "extensions": {"EXT_texture_webp": {"source": i}}} for i in (0, 1)]
    js["materials"] = [{"name": "facade_trim", "pbrMetallicRoughness": {
        "baseColorTexture": {"index": 0}, "metallicRoughnessTexture": {"index": 1},
        "metallicFactor": 1.0, "roughnessFactor": 1.0}}]
    for k in ("extensionsUsed", "extensionsRequired"):
        js[k] = sorted(set(js.get(k, [])) | {"EXT_texture_webp"})
    write_glb(path, js, bin_chunk)
    return path


def verify(path):
    """Budget numbers read back from the exported files."""
    js, _ = read_glb(path)
    prims = [p for m in js["meshes"] for p in m["primitives"]]
    assert all(p.get("mode", 4) == 4 for p in prims)
    tris = sum(js["accessors"][p["indices"]]["count"] // 3 for p in prims)
    glb = os.path.getsize(path)
    tex = sum(os.path.getsize(os.path.join(SHARED, t)) for t in TEX)
    px = [list(bpy.data.images.load(os.path.join(SHARED, t), check_existing=True).size) for t in TEX]
    meta = {
        "building": BUILDING,
        "centroid_latlon": OUT["centroid_latlon"],
        "height_m": round(TOWER_H, 2),
        "triangles": tris,
        "bytes": glb,
        "bytes_with_texture": glb + tex,
        "draw_calls": len(prims),
        "materials": len(js["materials"]),
        "texture_px": px,
        "refs": 4,
    }
    assert tris <= 10000 and glb <= 250_000 and len(prims) == 1 and meta["materials"] == 1, meta
    assert "KHR_draco_mesh_compression" in js["extensionsUsed"], "draco missing"
    with open(os.path.join(HERE, "meta.json"), "w") as f:
        json.dump(meta, f, indent=2)
    return meta


# ------------------------------------------------------------------ render ----
def setup_render_world(scene):
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = -0.9
    world = bpy.data.worlds.new("World")
    scene.world = world
    nt = world.node_tree
    bg = nt.nodes["Background"]
    sky = nt.nodes.new("ShaderNodeTexSky")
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
    gm = bpy.data.meshes.new("ground")
    gm.from_pydata([(-800, -800, -0.02), (800, -800, -0.02), (800, 800, -0.02), (-800, 800, -0.02)], [], [(0, 1, 2, 3)])
    mat = bpy.data.materials.new("ground")
    mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.14, 0.16, 0.13, 1)
    gm.materials.append(mat)
    ground = bpy.data.objects.new("ground", gm)
    scene.collection.objects.link(ground)
    return [ground, sun]


def render(only=None):
    scene = bpy.context.scene
    temp = setup_render_world(scene)
    out = []
    os.makedirs(os.path.join(HERE, "renders", "view_only"), exist_ok=True)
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
        out.append(name)
        temp.append(cam)
    for o in temp:
        bpy.data.objects.remove(o)
    return out


def main(render_refs=True, only=None):
    obj = build()
    meta = verify(export(obj))
    if render_refs:
        meta["renders"] = render(only)
    return meta


if __name__ == "__main__":
    main()
