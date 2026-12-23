"""Platform furniture and end ramps of University station, called by build.py: furnish(K, F) with F = build.py's frame and helpers.

Positions: City aerial of Sep 2026 rectified into build.py's (s, v) frame (s south along the platform, v east), 0.6 m lean and
offset taken out; looks: Flickr IMG_6145-6153 (Jun 2023), IMG_8868-8878 (Jun 2026). Per item: refpack/REFS.md, "Platform furniture".
Everything is painted trim ("cf_trim_white", tinted) or concrete, so it adds no draw call. Small pieces are in the hi tier only.
The export rounds positions to about 1 cm over this 160 m model: marks lie at least 1 cm proud of the face they sit on.
"""

import math

import archkit as ak
import bpy
import modelkit as mk
import numpy as np

CONC, WHITE = "cf_concrete_grey", "cf_trim_white"
GALV, ALU, STAINLESS = (0.66, 0.68, 0.69), (0.82, 0.83, 0.84), (0.6, 0.61, 0.62)
NAVY, DARK, CREAM = (0.1, 0.18, 0.38), (0.13, 0.14, 0.16), (0.93, 0.89, 0.72)
RED, BIN, AMBER, RUST = (0.78, 0.1, 0.14), (0.08, 0.32, 0.66), (1.0, 0.62, 0.1), (0.3, 0.22, 0.2)
YELLOW, GROOVE, SLAB, JOINT = (1.0, 0.76, 0.1), (0.88, 0.63, 0.07), (0.76, 0.75, 0.72), (0.56, 0.55, 0.53)
PAINT = (0.27, 0.39, 0.47)                       # blue-grey railings, as build.py RAIL
BARRIER = (0.95, 0.95, 0.93)

POLES = (-25.8, -18.3, 35.9, 48.3, 55.3, 62.8, 70.1)          # cluster light poles, v = AXIS [aerial]
HORNS = (-25.8, 48.3, 55.3)                                   # with a speaker or camera on the mast [IMG_8870, 8876, 6147]
DISPLAYS = (-18.3, 35.9)                                      # next-train display boxes on these poles [aerial, IMG_8874]
SIGNS = ((-18.1, -15.9, 2.85), (33.5, 35.7, 2.3), (60.4, 62.6, 2.85), (70.3, 72.5, 2.85))    # name signs: s0, s1, foot above platform
BENCHES = (64.9, 68.0)
MANHOLES = ((-25.7, 1.7), (57.7, 0.6), (62.7, 2.1), (62.7, -2.0), (72.5, 0.6))
RECYCLE, GARBAGE = (-19.1, 35.15, 49.1, 70.75), (36.75, 49.95)
AXIS = 0.15


class Pencil:
    """Faces in the platform frame: (s, v, z above the platform top) with a tint, a tier and always the trim paint."""

    def __init__(self, K, F):
        self.K, self.F = K, F

    def at(self, q):
        return (*self.F.P(q[0], q[1]), self.F.PLAT + q[2])

    def face(self, tag, rgb, pts, facing, mat=WHITE):
        d = facing[0] * self.F.D + facing[1] * self.F.N
        with self.K.tinted(rgb):
            self.K.face(tag, mat, [self.at(q) for q in pts], (*d, facing[2]))

    def flat(self, tag, rgb, s0, s1, v0, v1, z):
        self.face(tag, rgb, [(s0, v0, z), (s1, v0, z), (s1, v1, z), (s0, v1, z)], (0, 0, 1))

    def loft(self, tag, rgb, a, b, caps=(True, True), mat=WHITE):
        """Skin between two outlines of equal length, with their ends closed."""
        ca, cb = np.mean(a, axis=0), np.mean(b, axis=0)
        for i in range(len(a)):
            q = [a[i - 1], a[i], b[i], b[i - 1]]
            self.face(tag, rgb, q, np.mean(q, axis=0) - (ca + cb) / 2 if len(a) < 5 else
                      np.mean([a[i - 1], a[i]], axis=0) - ca, mat)
        for on, ring, f in zip(caps, (a, b), (ca - cb, cb - ca)):
            if on:
                self.face(tag, rgb, ring, f, mat)

    def box(self, tag, rgb, s0, s1, v0, v1, z0, z1, mat=WHITE, bottom=False):
        ring = lambda z: [(s0, v0, z), (s1, v0, z), (s1, v1, z), (s0, v1, z)]
        self.loft(tag, rgb, ring(z0), ring(z1), (bottom, True), mat)

    def rod(self, tag, rgb, p, q, r):
        with self.K.tinted(rgb):
            ak.rod(self.K, tag, WHITE, self.at(p), self.at(q), r)

    def disc(self, tag, rgb, s, v, z, r, n=12):
        self.face(tag, rgb, [(s + r * math.cos(2 * math.pi * i / n), v + r * math.sin(2 * math.pi * i / n), z) for i in range(n)], (0, 0, 1))

    def text(self, tag, rgb, body, o, right, up, h, width=None):
        """One line centred on o (its baseline), cap height h, squeezed to `width`; glyphs with few corners."""
        cu = bpy.data.curves.new("txt", "FONT")
        cu.body, cu.size, cu.align_x, cu.resolution_u = body, h / 0.7, "CENTER", 1
        ob = bpy.data.objects.new("txt", cu)
        bpy.context.scene.collection.objects.link(ob)
        me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        pts, polys = [v.co.copy() for v in me.vertices], [list(p.vertices) for p in me.polygons]
        bpy.data.objects.remove(ob)
        bpy.data.curves.remove(cu)
        w = max(p.x for p in pts) - min(p.x for p in pts)
        k = min(1.0, width / w) if width else 1.0
        o, right, up = (np.array(q, float) for q in (o, right, up))
        out = np.cross(right, up)
        for poly in polys:
            self.face(tag, rgb, [o + right * pts[i].x * k + up * pts[i].y for i in poly], out)


# ---------------------------------------------------------------- pieces ----
def paving(p, ring, s0, s1):
    """Concrete slab with saw joints and, along both edges, the yellow dome tiles as ribs
    [seen IMG_6145, 6433, 8870; strip 0.75 m wide in the aerial]. ring: platform outline."""
    F = p.F
    K = p.K
    with K.tinted(SLAB):
        K.poly("md", WHITE, ring, F.PLAT)
    with K.tinted((0.9, 0.9, 0.88)):
        K.poly("lo_only", CONC, ring, F.PLAT)
    east, west = ([F.sv(F.clampv(F.P(s, 20 * e))) for s in (s0, s1)] for e in (1, -1))

    def edge(e, s, o):                                            # v of the line `o` inside the east (1) or west (-1) edge
        (sa, va), (sb, vb) = east if e > 0 else west
        return va + (vb - va) * (s - sa) / (sb - sa) - e * o

    def strip(tag, rgb, e, o0, o1, z):
        p.face(tag, rgb, [(s, edge(e, s, o), z) for s, o in ((s0, o0), (s1, o0), (s1, o1), (s0, o1))], (0, 0, 1))

    # full tier: bands side by side in one plane; thin strips lying on a face get dark specks from the app's ambient occlusion
    for e in (1, -1):
        strip("md", YELLOW, e, 0.02, 0.77, 0.03)
        cuts = [0.02] + [x for i in range(5) for x in (0.12 + 0.13 * i, 0.145 + 0.13 * i)] + [0.77]
        for i, (o0, o1) in enumerate(zip(cuts, cuts[1:])):
            strip("hi", GROOVE if i % 2 else YELLOW, e, o0, o1, 0.045)
    for a, b in ((s0, -7.25), (29.2, s1)):                        # north and south of the building, a joint every 3 m
        n = round((b - a) / 3.0)
        for i in range(n):
            x0, x1 = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
            for rgb, q0, q1 in ((SLAB, x0, x1 - 0.02), (JOINT, x1 - 0.02, x1)):
                p.face("hi", rgb, [(q0, edge(-1, q0, 0.77), 0.02), (q1, edge(-1, q1, 0.77), 0.02), (q1, edge(1, q1, 0.77), 0.02), (q0, edge(1, q0, 0.77), 0.02)], (0, 0, 1))
    for s, v in MANHOLES:                                         # cast iron covers [IMG_6148, 6150]
        p.disc("hi", RUST, s, v, 0.035, 0.45, 18)
        p.disc("hi", (0.2, 0.14, 0.13), s, v, 0.05, 0.37, 14)
        p.disc("hi", RUST, s, v, 0.065, 0.2, 8)


def blade(p, tag, rgb, a, b, across, r):
    """Thin bar from a to b as one flat strip seen from both sides (a picket, a wire): 4 triangles."""
    a, b, across = (np.array(q, float) for q in (a, b, across))
    d = b - a
    out = np.cross(across, d)
    for m in (-1, 1):
        p.face(tag, rgb, [a - across * r, a + across * r, b + across * r, b - across * r], m * out)


def pole(p, s):
    """Cluster pole: four galvanised struts that open towards the top, navy foot, two lamp arms across the platform
    [IMG_6148, 8870, 8876; 4.6 m from its shadow in the aerial]."""
    v, top = AXIS, 4.55
    p.box("hi", NAVY, s - 0.17, s + 0.17, v - 0.17, v + 0.17, 0, 0.36)
    p.box("md", GALV, s - 0.05, s + 0.05, v - 0.045, v + 0.045, 0, top)
    p.box("hi", GALV, s - 0.14, s + 0.14, v - 0.14, v + 0.14, 0.36, 0.98)      # cover plate over the struts' feet
    for a in (-1, 1):
        r = lambda c, z: [(s + a * 0.03 + i, c + j, z) for i, j in ((0, -0.03), (a * 0.09, -0.03), (a * 0.09, 0.03), (0, 0.03))]
        for m in (-1, 1):
            p.loft("hi", GALV, r(v + m * 0.09, 0.98), r(v + m * 0.1, 3.2), (False, False))
            p.loft("hi", GALV, r(v + m * 0.1, 3.2), r(v + m * 0.17, top), (False, False))
    p.box("hi", GALV, s - 0.05, s + 0.05, v - 0.13, v + 0.13, 3.2, 3.25, bottom=True)
    p.box("hi", GALV, s - 0.16, s + 0.16, v - 0.25, v + 0.25, top, top + 0.08, bottom=True)
    for m in (-1, 1):
        for a in (-1, 1):
            p.rod("hi", GALV, (s + a * 0.09, v + m * 0.2, top + 0.02), (s + a * 0.02, v + m * 1.65, top - 0.12), 0.02)
        blade(p, "md", GALV, (s, v, top), (s, v + m * 1.65, top - 0.12), (0, 0, 1), 0.018)
        ring = lambda o, w, z0, z1: [(s - w, v + m * o, z0), (s + w, v + m * o, z0), (s + w * 0.7, v + m * o, z1), (s - w * 0.7, v + m * o, z1)]
        p.loft("hi", ALU, ring(1.6, 0.05, top - 0.17, top - 0.08), ring(1.95, 0.14, top - 0.27, top - 0.1))
        p.loft("md", ALU, ring(1.95, 0.14, top - 0.27, top - 0.1), ring(2.25, 0.09, top - 0.27, top - 0.17), (False, True))
        p.face("hi", (1, 1, 0.94), [(s - 0.1, v + m * 1.8, top - 0.272), (s + 0.1, v + m * 1.8, top - 0.272), (s + 0.08, v + m * 2.2, top - 0.282), (s - 0.08, v + m * 2.2, top - 0.282)], (0, 0, -1))
    if s in HORNS:                                                # grey speaker cylinder, tilted down
        o = lambda d, z, r: [(s + d + r * 0.35 * math.sin(t), v + r * math.cos(t), z + r * math.sin(t)) for t in (math.pi * i / 4 for i in range(8))]
        p.rod("hi", GALV, (s + 0.1, v, 3.32), (s + 0.25, v, 3.3), 0.02)
        p.loft("hi", ALU, o(0.18, 3.33, 0.08), o(0.52, 3.2, 0.11))


def display(p, s):
    """Next-train display: two six-sided boxes on the pole, one over each half of the platform, perforated speaker plate
    below, pale end caps, dark rims [IMG_8874; 4.1 m across in the aerial]. Screens and their text [inferred]."""
    sec = ((-0.2, 0.95), (0.2, 0.95), (0.42, 0.52), (0.2, 0.0), (-0.2, 0.0), (-0.42, 0.52))
    z0 = 2.38
    ring = lambda v, k=1.0: [(s + a * k, v, z0 + 0.45 + (z - 0.45) * k) for a, z in sec]
    for m in (-1, 1):
        v0, v1 = AXIS + m * 0.26, AXIS + m * 2.0
        p.loft("md", ALU, ring(v0), ring(v1))
        for v in (v0, v1):
            p.loft("hi", (0.25, 0.26, 0.3), ring(v - 0.035, 1.03), ring(v + 0.035, 1.03), (False, False))
        f = m * 0.045
        p.face("hi", (0.95, 0.94, 0.9), ring(v1 + f, 0.88), (0, m, 0))
        for a in (-0.09, 0.0, 0.09):                              # rows of holes
            p.face("hi", DARK, [(s + a - 0.02, v0 + m * 0.2, z0 - 0.004), (s + a + 0.02, v0 + m * 0.2, z0 - 0.004), (s + a + 0.02, v1 - m * 0.2, z0 - 0.004), (s + a - 0.02, v1 - m * 0.2, z0 - 0.004)], (0, 0, -1))
        for e in (-1, 1):                                         # screen on each face that leans down to the platform
            lo, hi = np.array((s + e * 0.2, 0, z0)), np.array((s + e * 0.42, 0, z0 + 0.52))
            up = (hi - lo) / np.linalg.norm(hi - lo)
            out = np.array((e * up[2], 0, -abs(up[0])))
            q = lambda v, h, o: lo + up * h + out * o + (0, v, 0)
            p.face("hi", DARK, [q(v0 + m * 0.14, 0.07, 0.014), q(v1 - m * 0.14, 0.07, 0.014), q(v1 - m * 0.14, 0.5, 0.014), q(v0 + m * 0.14, 0.5, 0.014)], out)
            p.text("hi", AMBER, "Somerset 4" if m > 0 else "Tuscany 2", q((v0 + v1) / 2, 0.21, 0.03), (0, e, 0), up, 0.15, 1.3)


def name_sign(p, s0, s1, z):
    """Navy station name board along the platform: ring symbol, white name, red foot strip, both sides [IMG_6147, 8874]."""
    v = AXIS
    p.box("md", NAVY, s0, s1, v - 0.05, v + 0.05, z, z + 0.6, bottom=True)
    pole_end = s1 if min(abs(s1 - q) for q in POLES) < min(abs(s0 - q) for q in POLES) else s0
    e = 1 if pole_end == s1 else -1
    for m in (-1, 1):
        y = v + m * 0.066
        p.face("hi", RED, [(s0, y, z), (s1, y, z), (s1, y, z + 0.07), (s0, y, z + 0.07)], (0, m, 0))
        c, zc = pole_end - e * 0.32, z + 0.34
        for i in range(10):
            t0, t1 = (2 * math.pi * k / 10 for k in (i, i + 1))
            p.face("hi", (1, 1, 1), [(c + r * math.cos(t), y, zc + r * math.sin(t)) for r, t in ((0.15, t0), (0.19, t0), (0.19, t1), (0.15, t1))], (0, m, 0))
        p.box("hi", (1, 1, 1), c - 0.025, c + 0.025, y - 0.004, y + 0.004, zc - 0.09, zc + 0.09)
        p.text("hi", (1, 1, 1), "University", ((s0 + s1) / 2 - e * 0.25, y, z + 0.24), (-m, 0, 0), (0, 0, 1), 0.24, 1.45)


def board(p, stops, maps, head="?"):
    """Information stand: round aluminium posts with navy feet, a bowed white panel, navy header with a white "?", a framed
    poster on both sides of every bay [IMG_6148, 6149, 8870]. maps: per bay, True for the line map."""
    v = AXIS
    for s in stops:
        p.box("hi", ALU, s - 0.045, s + 0.045, v - 0.045, v + 0.045, 0.3, 2.62)
        p.box("hi", NAVY, s - 0.055, s + 0.055, v - 0.055, v + 0.055, 0, 0.32)
    for (a, b), is_map in zip(zip(stops, stops[1:]), maps):
        n = 4
        bow = lambda t: v + 0.13 * math.sin(math.pi * t)
        u = lambda t: a + 0.04 + (b - a - 0.08) * t
        foot = lambda t: 0.72 + 0.1 * math.sin(math.pi * t)
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n
            for m in (-1, 1):
                o = m * 0.02
                wall = lambda rgb, z0, z1, d, tag="hi", k0=t0, k1=t1: p.face(tag, rgb, [(u(k0), bow(k0) + o + m * d, z0(k0)), (u(k1), bow(k1) + o + m * d, z0(k1)), (u(k1), bow(k1) + o + m * d, z1), (u(k0), bow(k0) + o + m * d, z1)], (0, m, 0))
                wall((0.9, 0.91, 0.92), foot, 2.28, 0, "md")
                wall(NAVY, lambda _: 2.28, 2.62, 0.016)
                if i in (1, 2):
                    wall(NAVY, lambda _: 1.02, 2.2, 0.014)
                    ins = (0.045, 0.0) if i == 1 else (0.0, 0.045)
                    k0, k1 = t0 + ins[0], t1 - ins[1]
                    wall(CREAM if is_map else (1, 1, 1), lambda _: 1.07, 2.15, 0.028, k0=k0, k1=k1)
                    if is_map:                                    # the lines cross downtown
                        c, zc = (k0, 1.6) if i == 2 else (k1, 1.6)
                        far = k1 if i == 2 else k0
                        for rgb, dz in ((RED, 0.32 if i == 1 else -0.36), ((0.1, 0.35, 0.7), -0.05 if i == 1 else 0.2)):
                            w = 0.016
                            p.face("hi", rgb, [(u(c), bow(c) + o + m * 0.042, zc - w), (u(far), bow(far) + o + m * 0.042, zc + dz - w), (u(far), bow(far) + o + m * 0.042, zc + dz + w), (u(c), bow(c) + o + m * 0.042, zc + w)], (0, m, 0))
                    else:
                        for j in range(6):                        # paragraphs
                            z = 1.2 + 0.125 * j
                            wall((0.55, 0.55, 0.6), lambda _: z, z + 0.05, 0.042, k0=k0 + 0.02, k1=k1 - 0.02 - 0.03 * (j % 2))
                        wall(RED if i == 1 else NAVY, lambda _: 2.0, 2.1, 0.042, k0=k0 + 0.02, k1=k1 - 0.02)
        for m in (-1, 1):
            p.text("hi", (1, 1, 1), head, (u(0.5), bow(0.5) + m * 0.05, 2.37), (-m, 0, 0), (0, 0, 1), 0.18)
        p.flat("hi", NAVY, a, b, v - 0.03, v + 0.15, 2.625)


def help_point(p, s, v):
    """Red "Help" header over a blank silver panel on two posts, across the platform [IMG_6145, 6147]."""
    for e in (-1, 1):
        c = v + e * 0.42
        p.box("hi", ALU, s - 0.045, s + 0.045, c - 0.045, c + 0.045, 0.3, 2.5)
        p.box("hi", NAVY, s - 0.055, s + 0.055, c - 0.055, c + 0.055, 0, 0.32)
    p.box("md", (0.78, 0.8, 0.82), s - 0.03, s + 0.03, v - 0.38, v + 0.38, 0.85, 2.15, bottom=True)
    p.box("md", RED, s - 0.05, s + 0.05, v - 0.47, v + 0.47, 2.15, 2.52, bottom=True)
    p.rod("hi", ALU, (s, v - 0.4, 0.6), (s, v + 0.4, 0.6), 0.025)
    for e in (-1, 1):
        p.text("hi", (1, 1, 1), "Help", (s + e * 0.066, v, 2.27), (0, e, 0), (0, 0, 1), 0.16)


def bench(p, s):
    """Backless slatted bench: spine tube on two fat posts, hoop armrests [IMG_6145, 6147]."""
    v, L = AXIS, 0.9
    p.box("hi", GALV, s - L, s + L, v - 0.2, v + 0.2, 0.41, 0.43, bottom=True)
    for i in range(6):
        c = v - 0.2 + 0.08 * i
        p.box("hi", ALU, s - L, s + L, c - 0.028, c + 0.028, 0.43, 0.46)
    p.rod("hi", ALU, (s - L - 0.06, v, 0.36), (s + L + 0.06, v, 0.36), 0.045)
    for e in (-0.6, 0.6):
        p.box("hi", GALV, s + e - 0.055, s + e + 0.055, v - 0.055, v + 0.055, 0.17, 0.36)
        p.box("hi", NAVY, s + e - 0.06, s + e + 0.06, v - 0.06, v + 0.06, 0, 0.18)
    for e in (-0.87, -0.29, 0.29, 0.87):
        pts = [(s + e, v - 0.23, 0.44), (s + e, v - 0.2, 0.6), (s + e, v + 0.2, 0.6), (s + e, v + 0.23, 0.44)]
        for a, b in zip(pts, pts[1:]):
            p.rod("hi", ALU, a, b, 0.013)


def recycle(p, s):
    """Blue plastic recycling bin with a rounded lid, white label band and notice [IMG_6153, 8874, 8876]."""
    v, h, w = AXIS, 0.38, 0.32
    p.box("md", BIN, s - h, s + h, v - w, v + w, 0.04, 1.08)
    lid = lambda k, z: [(s - h * k, v - w * k, z), (s + h * k, v - w * k, z), (s + h * k, v + w * k, z), (s - h * k, v + w * k, z)]
    p.loft("hi", BIN, lid(1.06, 1.08), lid(1.04, 1.18), (False, False))
    p.loft("hi", BIN, lid(1.04, 1.18), lid(0.78, 1.3), (False, True))
    for m in (-1, 1):
        q = lambda s0, s1, z0, z1, rgb, d: p.face("hi", rgb, [(s + s0, v + m * (w + d), z0), (s + s1, v + m * (w + d), z0), (s + s1, v + m * (w + d), z1), (s + s0, v + m * (w + d), z1)], (0, m, 0))
        q(-0.33, 0.33, 0.95, 1.05, (0.95, 0.96, 0.95), 0.014)
        q(-0.27, 0.27, 0.985, 1.015, DARK, 0.028)
        q(-0.3, 0.3, 0.76, 0.88, DARK, 0.014)                     # slot
        q(-0.22, 0.24, 0.24, 0.68, (0.95, 0.96, 0.95), 0.014)
        q(-0.17, 0.0, 0.56, 0.62, RED, 0.028)


def garbage(p, s):
    """Round bin of dark steel straps with a flared silver rim and a white label band [IMG_6153, 8874]."""
    v, n = AXIS, 14
    ring = lambda r, z: [(s + r * math.cos(2 * math.pi * i / n), v + r * math.sin(2 * math.pi * i / n), z) for i in range(n)]
    p.loft("hi", (0.12, 0.11, 0.11), ring(0.28, 0.03), ring(0.3, 0.74), (False, False))
    for i in range(n):
        t = 2 * math.pi * (i + 0.5) / n
        c = np.array((math.cos(t), math.sin(t), 0))
        e = np.array((-c[1], c[0], 0)) * 0.026
        o = np.array((s, v, 0))
        p.face("hi", (0.36, 0.33, 0.32), [o + c * 0.29 - e + (0, 0, 0.06), o + c * 0.29 + e + (0, 0, 0.06), o + c * 0.312 + e + (0, 0, 0.74), o + c * 0.312 - e + (0, 0, 0.74)], c)
    p.loft("hi", (0.93, 0.93, 0.92), ring(0.32, 0.74), ring(0.325, 0.85), (False, False))
    p.loft("hi", GALV, ring(0.31, 0.85), ring(0.37, 0.98), (False, False))
    p.face("hi", DARK, ring(0.36, 0.965), (0, 0, 1))


def gooseneck(p, s, v):
    """Thin post with a bent top and a dome camera at the platform's corners [IMG_8870; height from the aerial shadow]."""
    e = -1 if v > 0 else 1
    p.rod("hi", GALV, (s, v, 0), (s, v, 2.75), 0.045)
    for a, b in (((0, 2.75), (0.09, 2.92)), ((0.09, 2.92), (0.27, 2.92)), ((0.27, 2.92), (0.34, 2.78))):
        p.rod("hi", GALV, (s, v + e * a[0], a[1]), (s, v + e * b[0], b[1]), 0.022)
    r = lambda k, z: [(s + k * math.cos(t), v + e * 0.34 + k * math.sin(t), z) for t in (math.pi * i / 4 for i in range(8))]
    p.loft("hi", ALU, r(0.05, 2.78), r(0.11, 2.66), (False, False))
    p.loft("hi", DARK, r(0.1, 2.66), r(0.05, 2.56), (False, True))


def gates(p, s, out, vs, signs):
    """Railing gates across a platform end: picket leaves between posts; "No Entry" towards the ramp, "Emergency Exit"
    towards the platform [four gates on the north end: OSM nodes; signs: IMG_8869, Jun 2026, and Flickr 4523477144, 2010].
    out: -1 north, 1 south. signs: the leaves that carry one."""
    for v in vs:
        p.box("md", PAINT, s - 0.05, s + 0.05, v - 0.05, v + 0.05, 0, 1.3)
    for j, (a, b) in enumerate(zip(vs, vs[1:])):
        a, b = a + 0.08, b - 0.08
        blade(p, "md", PAINT, (s, a, 1.2), (s, b, 1.2), (0, 0, 1), 0.018)
        for z in (0.12, 1.2):
            p.rod("hi", PAINT, (s, a, z), (s, b, z), 0.02)
        n = round((b - a) / 0.13)
        for i in range(n + 1):
            v = a + (b - a) * i / n
            blade(p, "hi", PAINT, (s, v, 0.13), (s, v, 1.19), (0, 1, 0), 0.01)
        if j not in signs:
            continue
        c, h = (a + b) / 2, min(0.42, (b - a) / 2 - 0.02)
        p.box("md", (0.93, 0.93, 0.9), s - 0.03, s + 0.03, c - h, c + h, 0.76, 1.16, bottom=True)
        for e in (-1, 1):
            f = s + e * 0.046
            p.face("hi", RED, [(f, c - h, 0.76), (f, c + h, 0.76), (f, c + h, 0.83), (f, c - h, 0.83)], (e, 0, 0))
            if e == out:
                left = -e * (h - 0.17)                            # left as read from outside
                p.face("hi", RED, [(f, c + left + 0.13 * math.cos(t), 1.0 + 0.13 * math.sin(t)) for t in (math.pi * i / 6 for i in range(12))], (e, 0, 0))
                p.face("hi", (1, 1, 1), [(f + e * 0.014, c + left + i * 0.09, 1.0 + j * 0.022) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], (e, 0, 0))
                for t, z in (("No", 1.03), ("Entry", 0.88)):
                    p.text("hi", RED, t, (f, c + e * 0.15, z), (0, e, 0), (0, 0, 1), 0.105)
            else:
                for t, z in (("Emergency", 1.02), ("Exit", 0.87)):
                    p.text("hi", RED, t, (f, c, z), (0, e, 0), (0, 0, 1), 0.11, 2 * h - 0.06)


def handrail(p, secs, side, inset=0.12, z=0.8):
    """Grab rail inside a ramp's picket railing [IMG_8868, 8869]."""
    (a, b) = (np.array(q[side], float) for q in (secs[0], secs[-1]))
    c = np.array(secs[0][1 - side], float) - a
    c = c / np.linalg.norm(c) * inset
    a, b = a + c + (0, 0, z), b + c + (0, 0, z)
    with p.K.tinted(PAINT):
        ak.rod(p.K, "hi", WHITE, a, b, 0.02)
        n = round(np.linalg.norm(b - a) / 1.8)
        for i in range(n + 1):
            q = a + (b - a) * i / n
            for m in (-1, 1):
                x = (b - a) / np.linalg.norm(b - a) * 0.02
                p.K.face("hi", WHITE, [q - x - (0, 0, z), q + x - (0, 0, z), q + x, q - x], m * c)


def ends(p):
    """Both platform ends: landing, gates, stairs and ramp down to the ballast [aerial Sep 2026; north: IMG_8868, 8869, Jun 2026;
    south railings as on the north, inferred]."""
    F, K = p.F, p.K
    top = lambda s, v: (*F.P(s, v), F.PLAT)
    foot = lambda s, v: (*F.P(s, v), F.land(*F.P(s, v)) + 0.03)

    def landing(s0, s1, v0, v1):
        ring = mk.ring([F.P(a, b) for a, b in ((s0, v0), (s1, v0), (s1, v1), (s0, v1))])
        with K.tinted((0.8, 0.8, 0.8)):
            ak.prism(K, ring, F.GROUND - 0.9, F.PLAT, CONC, tag="md")
        with K.tinted(SLAB):
            K.poly("md", WHITE, ring, F.PLAT)

    def ramp(s0, s1, vm, w):
        secs = F.straight(top(s0, vm), foot(s1, vm), w)
        F.walkway(K, secs, 3.0, "md")
        for side in (0, 1):
            handrail(p, secs, side)
        return secs

    # north
    landing(-31.0, -29.3, -3.0, 1.45)
    F.flight(K, foot(-32.9, -2.0), top(-31.0, -2.0), 1.7)
    ramp(-31.0, -46.4, 0.25, 2.3)
    F.rail3(K, [top(-31.0, -3.0), top(-29.5, -3.0)])
    gates(p, -29.35, -1, (-3.45, -2.35, -1.25, 0.05, 1.35), (0, 1, 2, 3))       # posts beside the OSM gate nodes at v -2.5, -1.5, -0.4, 1.0
    # equipment kiosk east of the ramp, sloped sheet top [IMG_8869; 2.2 m above the rails from its shadow]
    k = lambda s, z: [(s, 1.6, z[0]), (s, 3.4, z[0]), (s, 3.4, z[1]), (s, 1.6, z[1])]
    p.loft("md", (0.68, 0.71, 0.73), k(-32.5, (-1.9, 1.05)), k(-29.6, (-1.9, 1.3)))
    for s in (-31.55, -30.55):
        p.box("hi", (0.5, 0.53, 0.55), s - 0.008, s + 0.008, 1.592, 1.6, 0.05, 1.05)
    p.box("hi", (0.75, 0.77, 0.78), -29.6, -29.59, 1.9, 2.5, 0.35, 0.95)

    # south
    landing(75.7, 78.4, -3.0, 2.6)
    p.flat("md", YELLOW, 77.7, 78.35, -2.9, 2.5, 0.03)           # tactile strip before the steps and the ramp
    F.flight(K, foot(80.6, -1.0), top(78.4, -1.0), 3.9)
    lo, hi = foot(80.6, -0.9), top(78.4, -0.9)
    F.rail3(K, [hi, lo], pitch=0, post=1.1)                       # middle rail
    secs = ramp(78.4, 94.0, 1.85, 1.5)
    a, b = (np.array(q[0]) for q in secs), (np.array(q[1]) for q in secs)
    (l0, l1), (r0, r1) = a, b
    for t0, t1 in ((0.585, 0.635), (0.955, 0.995)):               # yellow strips at the turn of the slope and the foot
        with K.tinted(YELLOW):
            K.face("hi", WHITE, [q + (0, 0, 0.03) for q in (l0 + (l1 - l0) * t0, l0 + (l1 - l0) * t1, r0 + (r1 - r0) * t1, r0 + (r1 - r0) * t0)], (0, 0, 1))
    for v in (-3.0, 2.6):
        F.rail3(K, [top(76.0, v), top(78.4, v)])
    gates(p, 75.85, 1, (-3.0, -1.6, -0.2, 1.2, 2.6), (1, 2))
    z = F.land(*F.P(88.3, -2.0)) - F.PLAT
    p.box("md", (0.7, 0.7, 0.68), 87.3, 89.3, -2.7, -1.4, z - 0.4, z + 2.0)        # equipment cabinet on the ballast [aerial]


def crowchild(p):
    """Concrete barrier beside southbound Crowchild, and the wire fence (on a low wall north of the bridge) beside northbound
    [aerial Sep 2026: posts 3.1 m apart; IMG_6147, 6148, 8868]."""
    F = p.F
    g = lambda s, v: F.land(*F.P(s, v)) - F.PLAT

    def wall(pts, h, w0, w1):
        sec = lambda s, v: [(s, v - w0, g(s, v) - 0.4), (s, v - w1, g(s, v) + h), (s, v + w1, g(s, v) + h), (s, v + w0, g(s, v) - 0.4)]
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            for j, out in enumerate(((0, -1, 0.2), (0, 0, 1), (0, 1, 0.2))):
                p.face("md", BARRIER, [sec(*a)[j], sec(*b)[j], sec(*b)[j + 1], sec(*a)[j + 1]], out, CONC)
        for q, e in ((pts[0], -1), (pts[-1], 1)):
            p.face("md", BARRIER, sec(*q), (e, 0, 0), CONC)

    wall([(s, -8.75) for s in range(-60, 101, 10)], 0.85, 0.26, 0.11)
    line = lambda s: 11.1 if s < -18 else 11.1 - (s + 18) / 38 * 1.0 if s < 20 else 10.1
    wall([(s, line(s)) for s in (-60, -50, -40, -30, -18)], 0.75, 0.2, 0.14)
    n = 51
    at = [(-59.5 + 3.1 * i, line(-59.5 + 3.1 * i)) for i in range(n)]
    base = [(s, v, g(s, v) + (0.7 if s < -18 else -0.05)) for s, v in at]
    for s, v, z in base:
        for x in ((1, 0, 0), (0, 1, 0)):
            blade(p, "hi", GALV, (s, v, z), (s, v, z + 1.2), x, 0.028)
    for a, b in zip(base[::2], base[2::2]):                       # wires, straight over two bays
        for h in (0.12, 0.62, 1.15):
            blade(p, "hi", GALV, (*a[:2], a[2] + h), (*b[:2], b[2] + h), (0, 0, 1), 0.009)


def canopy_lights(p):
    """Fluorescent battens under the eaves along both brick walls [IMG_8466, 8872, 8873]."""
    for m in (-1, 1):
        v = 0.1 + m * 3.15
        for i in range(12):
            s = -6.6 + 2.95 * i
            p.face("hi", (1, 1, 0.95), [(s, v - 0.05, 2.76), (s + 2.5, v - 0.05, 2.76), (s + 2.5, v + 0.05, 2.76), (s, v + 0.05, 2.76)], (0, 0, -1))
            p.face("hi", (1, 1, 0.95), [(s, v + m * 0.05, 2.76), (s + 2.5, v + m * 0.05, 2.76), (s + 2.5, v + m * 0.05, 2.84), (s, v + m * 0.05, 2.84)], (0, m, 0))


def furnish(K, F):
    p = Pencil(K, F)
    for s in POLES:
        pole(p, s)
    for s in DISPLAYS:
        display(p, s)
    for q in SIGNS:
        name_sign(p, *q)
    board(p, (59.9, 61.05, 62.2), (True, False))
    board(p, (-20.6, -19.7), (True,))
    help_point(p, 63.4, -1.0)
    for s in BENCHES:
        bench(p, s)
    for s in RECYCLE:
        recycle(p, s)
    for s in GARBAGE:
        garbage(p, s)
    for s, v in ((-29.0, 3.85), (75.4, 3.85), (75.4, -3.6)):
        gooseneck(p, s, v)
    p.box("hi", (0.7, 0.7, 0.68), 51.55, 53.65, -0.25, 0.65, 0, 0.12)          # stainless equipment cabinet on a plinth [IMG_6152]
    p.box("md", STAINLESS, 51.6, 53.6, -0.2, 0.6, 0.1, 2.05)
    for v in (-0.208, 0.608):
        p.box("hi", (0.45, 0.46, 0.47), 51.6, 53.6, v - 0.006, v + 0.006, 0.55, 0.562)
        p.box("hi", (0.45, 0.46, 0.47), 52.594, 52.606, v - 0.006, v + 0.006, 0.56, 2.03)
    canopy_lights(p)
    ends(p)
    crowchild(p)
