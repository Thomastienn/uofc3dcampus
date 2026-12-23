"""ART_KNA_DINO: the red Tyrannosaurus statue under the crabapple at the Kinesiology A east entrance:
hand-painted fibreglass, long boxy head with open jaws, one yellow band from throat to groin and along the
underside of the tail, which sweeps down and curls forward round the left side; a low irregular concrete pad
and a lectern plaque on a post. Sections lofted along the spine and the limbs, fused by booleans whose seams
are smoothed; every paint border is an edge loop. References: refpack/REFS.md.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/ART_KNA_DINO/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon. Built standing on z = 0 for the
AO bake, then lowered by DROP onto the plaza the viewer draws there (osmGround.ts
MAP_KINDS.plaza, z = -0.13) with the base run down to -0.4, under the lawn beside it.
Writes <CODE>.glb, <CODE>_md.glb, <CODE>_lo.glb, meta.json, <CODE>.blend and renders/.
"""

import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import blobkit as bk  # noqa: E402
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = {"centroid_latlon": [51.0774258, -114.1324377], "osm": None}
REFS = 0                         # committable photos in refs/ (all view-only)
EXTRA = {"name": "Dinosaur statue (Kinesiology entrance)",
         "note": "position from photos and the OSM wall 1.4 m south-west, about 1 m"}

HEADING = 60.0                   # nose, deg east of north [seen front-on from the NE pano; faces out from the
                                 # glass wall (OSM way bearing 150.6), sideways in the SE photos]
DROP = 0.12
PAD = 0.12                       # pad height; the sculpt below is measured from the pad top
HEIGHT = 2.18 - DROP             # top of head 2.18 m above the paving [seen: NE pano at 14.9 m, sign photo]

# paint: (sRGB, trim swatch). "white" is semi-gloss, the rest matt
RED, YELLOW, WHITE, PALATE, BLACK, STONE, STEEL, INK = range(8)
PAINT = [((0.68, 0.06, 0.045), "white"), ((0.93, 0.66, 0.08), "white"), ((0.97, 0.95, 0.88), "white"),
         ((0.42, 0.05, 0.05), "neutral"), ((0.07, 0.05, 0.05), "neutral"), ((0.70, 0.71, 0.70), "neutral"),
         ((0.72, 0.74, 0.76), "white"), ((0.30, 0.31, 0.33), "neutral")]

# (s forward, t left, z, depth radius, side radius, half angle of the yellow band), neck to tail tip. Side profile from
# the 2019 sign photo (342 px/m, seen 25 deg off square), widths and the tail's sweep from the 2026 NE pano [seen]
SPINE = [(0.27, 0, 1.74, .16, .15, 5), (0.28, 0, 1.58, .175, .165, 5), (0.25, 0, 1.43, .185, .185, 12), (0.20, 0, 1.345, .212, .20, 44),
         (0.13, 0, 1.25, .25, .225, 57), (-0.06, 0, 1.08, .32, .26, 57), (-0.27, 0, 0.91, .33, .27, 50),
         (-0.48, 0.01, 0.74, .27, .24, 42), (-0.65, 0.05, 0.55, .20, .19, 42), (-0.83, 0.18, 0.37, .17, .165, 42),
         (-0.97, 0.38, 0.215, .15, .15, 42), (-1.00, 0.63, 0.14, .132, .132, 42), (-0.80, 0.82, 0.115, .115, .115, 42),
         (-0.45, 0.87, 0.12, .10, .10, 42), (-0.12, 0.84, 0.19, .085, .085, 44), (0.10, 0.76, 0.33, .066, .066, 46),
         (0.17, 0.69, 0.48, .046, .046, 48), (0.185, 0.67, 0.535, .012, .012, 48)]
# head: (s, top, bottom, half width); the step after s = 0.355 is the back of the mouth [seen, 2015 close view]
SKULL = [(.095, 1.84, 1.70, .09), (.13, 1.92, 1.60, .135), (.21, 1.98, 1.52, .172), (.30, 2.01, 1.49, .188),
         (.355, 2.025, 1.49, .190), (.365, 2.028, 1.638, .190), (.42, 2.045, 1.71, .186), (.49, 2.045, 1.745, .176),
         (.57, 2.015, 1.76, .160), (.67, 1.985, 1.765, .145), (.76, 1.98, 1.77, .138), (.83, 1.96, 1.78, .125),
         (.88, 1.915, 1.785, .095), (.90, 1.865, 1.80, .055)]
JAW = [(.26, 1.64, 1.44, .15), (.36, 1.642, 1.435, .182), (.46, 1.642, 1.455, .170), (.57, 1.64, 1.475, .150),
       (.67, 1.638, 1.49, .135), (.76, 1.64, 1.50, .125), (.81, 1.638, 1.52, .100), (.835, 1.62, 1.555, .055)]
# half section of the head, top to bottom: (share of the half width, share of the height, metres added)
SK_COL = [(0, 1, 0), (.55, 1, -.004), (.84, .90, .004), (1, .62, 0), (.99, .28, 0), (.93, 0, 0), (.74, 0, .004), (.62, 0, .035), (0, 0, .05)]
JW_COL = [(0, 1, -.045), (.62, 1, -.04), (.74, 1, -.004), (.93, 1, 0), (1, .62, 0), (.90, .2, 0), (.55, 0, .003), (0, 0, 0)]
# leg of the left side: (s, t, z, depth radius, side radius) [seen]: deep thigh, knee, slim shin, ankle
LEG = [(-.27, .13, .98, .13, .08), (-.29, .185, .88, .19, .125), (-.25, .235, .73, .175, .13), (-.185, .285, .59, .13, .112),
       (-.155, .31, .52, .118, .102), (-.15, .33, .42, .096, .088), (-.135, .345, .27, .082, .076), (-.11, .352, .14, .082, .078),
       (-.095, .355, .06, .098, .092), (-.095, .355, -.01, .10, .095)]
PADS = [(.52, -.1), (.55, .22), (.45, .56), (.18, .87), (-.2, 1.02), (-.60, 1.06), (-.98, .95), (-1.15, .58), (-1.0, .1),
        (-.72, -.28), (-.38, -.54), (0, -.67), (.30, -.60), (.46, -.38)]
# per tier: spine rings, sides, head rings (indices), head columns, jaw rings, jaw columns, leg rings, leg sides
SPEC = {"hi": (46, 20, range(14), range(9), range(8), range(8), range(10), 12),
        "md": (24, 12, (0, 2, 4, 5, 6, 7, 9, 11, 13), (0, 1, 2, 3, 5, 6, 8), (0, 1, 3, 5, 7), (0, 2, 3, 4, 6, 7), (0, 1, 2, 4, 5, 7, 9), 8),
        "lo": (10, 6, (0, 2, 4, 5, 7, 13), (0, 2, 5, 8), (0, 1, 6), (0, 3, 5, 7), (0, 2, 4, 9), 4)}


def P(p):
    """Statue frame (s forward, t left, z up from the pad top) -> model frame."""
    a = math.radians(HEADING)
    s, t, z = p
    return (s * math.sin(a) - t * math.cos(a), s * math.cos(a) + t * math.sin(a), z + PAD)


def spline(pts, n):
    """n points of the Catmull-Rom curve through pts (all columns), evenly spread over its length."""
    p = np.array(pts, float)
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(len(p) - 1):
        a, b, c, d = q[i:i + 4]
        for u in np.linspace(0, 1, 24, endpoint=False):
            out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    out = np.array(out + [p[-1]])
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(out[:, :3], axis=0), axis=1))]
    return np.array([[np.interp(x, L, out[:, k]) for k in range(p.shape[1])] for x in np.linspace(0, L[-1], n)])


def loft(rings, paint, part):
    """Closed solid through equal rings of points; paint(i, k) -> colour of the quad after ring i, column k."""
    bm = bmesh.new()
    col, prt = bm.faces.layers.int.new("paint"), bm.faces.layers.int.new("part")
    v = [[bm.verts.new(p) for p in r] for r in rings]
    n = len(v[0])
    for i in range(len(v) - 1):
        for k in range(n):
            f = bm.faces.new((v[i][k], v[i][(k + 1) % n], v[i + 1][(k + 1) % n], v[i + 1][k]))
            f[col] = paint(i, k)
    for r, i in ((v[0], 0), (v[-1], len(v) - 2)):
        bm.faces.new(r)[col] = paint(i, 0) if paint(i, 0) == WHITE else RED
    for f in bm.faces:
        f[prt] = part
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("part")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("part", me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def tube(pts, n, paint, part, down=(0, 0, -1)):
    """Loft along (s, t, z, r_down, r_side) sections of n sides; column 0 is the side towards `down`."""
    p = np.array(pts, float)
    rings = []
    for i in range(len(p)):
        T = p[min(i + 1, len(p) - 1), :3] - p[max(i - 1, 0), :3]
        T /= np.linalg.norm(T)
        D = np.array(down, float) - np.dot(down, T) * T
        D /= np.linalg.norm(D)
        W = np.cross(T, D)
        rings.append([p[i, :3] + D * p[i, 3] * math.cos(a) + W * p[i, 4] * math.sin(a)
                      for a in (2 * math.pi * k / n for k in range(n))])
    return loft(rings, paint, part)


def body(n_ring, n):
    """Torso, neck and tail in one loft. Four columns of quads are the yellow band, their edges on its border."""
    p = spline(SPINE, n_ring)
    rings, band = [], []
    for i, (s, t, z, rd, rw, a) in enumerate(p):
        T = p[min(i + 1, n_ring - 1), :3] - p[max(i - 1, 0), :3]
        T /= np.linalg.norm(T)
        D = np.array((0.5, 0, -1.0) if t < 0.03 else (0.2, 0.3 * min(1, t), -1.0))          # belly side: forward and down; under the tail: down
        D = D - np.dot(D, T) * T
        D /= np.linalg.norm(D)
        W = np.cross(T, D)
        a = math.radians(min(max(a, 6), 55))
        ang = [-a, -a / 2, 0, a / 2] + [a + (2 * math.pi - 2 * a) * k / (n - 4) for k in range(n - 4)]
        rings.append([np.array((s, t, z)) + D * rd * math.cos(x) + W * rw * math.sin(x) for x in ang])
        band.append(z < 1.44)
    return loft(rings, lambda i, k: YELLOW if k < 4 and band[i] else RED, 0)


def mirror(cols):
    """Columns of a half section -> ring order: down one side, up the other (the ends are on the centre line)."""
    return [(c, 1) for c in cols] + [(c, -1) for c in cols[-2:0:-1]]


def skull(rows, cols, table, shape, mouth, back, part):
    cols = list(cols)
    ring = mirror(cols)
    rings = []
    for s, top, bot, hw in (table[i] for i in rows):
        r = []
        for c, sd in ring:
            w, h, dz = shape[c]
            if back and s < 0.36:                                  # behind the mouth: a round jowl, no palate
                w, dz = {5: .85, 6: .62, 7: .5}.get(c, w), 0
            if back and c in (1, 2) and .35 < s < .5:               # brow ridge over the eye [seen]
                w, dz = w + .04, dz + .014
            r.append((s, sd * w * hw, bot + h * (top - bot) + dz * min(1, (top - bot) / 0.12)))
        rings.append(r)
    S = [table[i][0] for i in rows]

    def paint(i, k):
        a, b = ring[k][0], ring[(k + 1) % len(ring)][0]
        inside = min(a, b) >= mouth[0] and max(a, b) <= mouth[1]
        wall = back and S[i] < 0.36 < S[i + 1] and min(a, b) >= 5
        return (PALATE if back and not wall else BLACK) if wall or (inside and (S[i] > 0.36 or not back)) else RED
    return loft(rings, paint, part)


def lerp(table, s, k):
    return float(np.interp(s, [r[0] for r in table], [r[k] for r in table]))


def fuse(parts, passes):
    """Boolean union, then the seams between parts smoothed, so limbs grow out of the body instead of poking through it."""
    base = parts[0]
    bpy.context.view_layer.objects.active = base
    for o in parts[1:]:
        m = base.modifiers.new("u", "BOOLEAN")
        m.operation, m.solver, m.object = "UNION", "EXACT", o
        bpy.ops.object.modifier_apply(modifier=m.name)
        bpy.data.objects.remove(o)
    bm = bmesh.new()
    bm.from_mesh(base.data)
    bpy.data.objects.remove(base)
    col, prt = bm.faces.layers.int["paint"], bm.faces.layers.int["part"]
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.004)
    seam = {v for v in bm.verts if len({f[prt] for f in v.link_faces}) > 1}
    near = seam if passes < 3 else seam | {e.other_vert(v) for v in seam for e in v.link_edges}
    near = [v for v in near if not any(f[col] in (PALATE, BLACK, YELLOW) for f in v.link_faces) and v.co.z > 0.01]
    for _ in range(passes):
        bmesh.ops.smooth_vert(bm, verts=near, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=0.004)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    return bm


def put(B, pts, paint, smooth=False, out=None, rough=0.0):
    """One polygon of the statue frame into the Builder; rough: strength of the patchy brush work in the colour."""
    q = [P(p) for p in pts]
    tint, sw = PAINT[paint]
    f = B.face(q, B.uv_flat(sw, q) or [(0.5, sum(B.strip(sw)) / 2)] * len(q), tint, None if out is None else P(np.array(out)) - np.array(P((0, 0, 0))))
    f.smooth = smooth
    if rough:
        for loop, p in zip(f.loops, (l.vert.co for l in f.loops)):
            k = 1 + rough * (noise.noise(p * 9) + 0.6 * noise.noise(p * 23))
            loop[B.col] = (*[c * k for c in loop[B.col][:3]], 1)
    return f


def cone(B, base, tip, r, n):
    """Tooth: n-sided cone, open where it sinks into the gum."""
    b = [(base[0] + r * math.cos(2 * math.pi * k / n), base[1] + r * math.sin(2 * math.pi * k / n), base[2]) for k in range(n)]
    c = np.mean([*b, tip], 0)
    for k in range(n):
        q = [b[k], b[(k + 1) % n], tip]
        put(B, q, WHITE, True, np.mean(q, 0) - c)


def decal(B, tree, c, look, ax, rx, ry, paint, lift, n=10, sharp=0.0):
    """Painted patch on the skin: an ellipse (sharp > 0: an almond) seen along `look`, laid on the surface."""
    look = Vector(look).normalized()
    U = (Vector(ax) - Vector(ax).dot(look) * look).normalized()
    V = look.cross(U)
    ring = []
    for k in range(n + 1):
        a = 2 * math.pi * k / n
        u, v = (math.cos(a) * rx, math.sin(a) * ry * (1 - sharp * abs(math.cos(a)))) if k < n else (0, 0)
        hit, nor, _, _ = tree.ray_cast(Vector(c) - look * 0.4 + U * u + V * v, look)
        assert hit, "decal misses the head"
        ring.append(hit - look * lift)
    for k in range(n):
        put(B, [ring[k], ring[(k + 1) % n], ring[n]], paint, True, -look)


def slab(B, ring, z0, z1, paint, inset=0.0):
    """Upright prism with a flat top set in by `inset` (a worn edge)."""
    c = np.mean(ring, 0)
    top = [tuple(np.array(p) + (c - p) * inset) for p in ring]
    n = len(ring)
    for k in range(n):
        a, b = ring[k], ring[(k + 1) % n]
        out = (*(np.mean([a, b], 0) - c), 0)
        if inset:
            z = z1 - 0.025
            put(B, [(*a, z0), (*b, z0), (*b, z), (*a, z)], paint, False, out, 0.12)
            put(B, [(*a, z), (*b, z), (*top[(k + 1) % n], z1), (*top[k], z1)], paint, False, (0, 0, 1), 0.12)
        else:
            put(B, [(*a, z0), (*b, z0), (*b, z1), (*a, z1)], paint, False, out)
        put(B, [(*top[k], z1), (*top[(k + 1) % n], z1), (*c, z1)], paint, False, (0, 0, 1), 0.12)


def limbs(tier, n_leg, rows):
    out = []
    for sd in (-1, 1):
        flip = np.array((1, sd, 1, 1, 1))
        out.append(tube([np.array(LEG[i]) * flip for i in rows], n_leg, lambda i, k: RED, 1, down=(1, 0, 0)))
        toes = {"hi": (-26, 2, 30), "md": (-26, 2, 30), "lo": (2,)}[tier]
        for a in toes:                                             # three toes, each ending in a white claw [seen]
            a = math.radians(a)
            d = np.array((math.cos(a), sd * math.sin(a)))
            path = [(-.02, .05, .05), (.09, .052, .048), (.17, .045, .042), (.235, .034, .036), (.24, .030, .032), (.305, .008, .010)]
            path = path if tier == "hi" else [path[i] for i in (0, 2, 4, 5)]
            w = 2.6 if tier == "lo" else 1.0
            tips = len(path) - 2
            out.append(tube([(-.08 + d[0] * r, sd * .355 + d[1] * r, h * .8, h, b * w) for r, h, b in path],
                            {"hi": 8, "md": 5, "lo": 4}[tier], lambda i, k: WHITE if i >= tips else RED, 2))
        # small arm reaching forward and down, the left one further forward [seen 2015; right one also 2019 and 2025]
        e = 0.05 if sd > 0 else 0.0
        arm = [(.04, .15, 1.20, .085, .08), (.09, .225, 1.13, .075, .07), (.15, .25, 1.06, .062, .058),
               (.22 + e, .235, 1.00 + e / 2, .054, .05), (.29 + e, .205, .955 + e, .042, .046), (.325 + e, .195, .93 + e, .02, .024)]
        arm = arm if tier == "hi" else [arm[i] for i in ((0, 1, 3, 5) if tier == "md" else (0, 2, 5))]
        out.append(tube([np.array(a) * flip for a in arm], {"hi": 9, "md": 6, "lo": 4}[tier], lambda i, k: RED, 3))
    return out


def build(B, tier="hi"):
    n_ring, n, sk, skc, jw, jwc, leg, n_leg = SPEC[tier]
    slab(B, [np.array(p) for p in PADS[::2]] if tier == "lo" else [np.array(p[:2]) for p in pad_ring()], -PAD, 0.0, STONE, 0.02)
    bm = fuse([body(n_ring, n), skull(sk, skc, SKULL, SK_COL, (6, 8), True, 4), skull(jw, jwc, JAW, JW_COL, (0, 2), False, 4),
               *limbs(tier, n_leg, leg)], {"hi": 4, "md": 2, "lo": 0}[tier])
    if tier == "hi":                                               # hand-laid fibreglass: slightly lumpy
        bm.normal_update()
        for v, d in [(v, v.normal * 0.014 * noise.noise(v.co * 8)) for v in bm.verts if v.co.z > 0.02]:
            v.co += d
    tree = BVHTree.FromBMesh(bm)
    col = bm.faces.layers.int["paint"]
    for f in bm.faces:
        if f.calc_center_median().z > -0.005:                      # nothing under the pad top
            put(B, [v.co[:] for v in f.verts], f[col], True, None, 0.28 if f[col] == RED else 0.05)
    bm.free()

    for sd in (-1, 1):
        m = {"hi": 12, "md": 8, "lo": 4}[tier]
        lift = 0.003 if tier == "hi" else 0.008
        side = (0.12, -sd, -0.15)
        decal(B, tree, (.415, sd * .17, 1.915), side, (1, 0, -.06), .054, .0225, WHITE, lift, m, .35)      # painted eye [seen]
        decal(B, tree, (.42, sd * .17, 1.914), side, (1, 0, -.06), .029, .0165, BLACK, 2 * lift, m, .2)
        if tier != "lo":
            decal(B, tree, (.80, sd * .085, 1.93), (-.25, -sd, -.6), (1, 0, .1), .024, .014, BLACK, lift, 8)  # nostril [seen]
        sides = {"hi": 6, "md": 3, "lo": 3}[tier]
        for i, s in enumerate(np.linspace(.43, .875, {"hi": 7, "md": 7, "lo": 3}[tier])):                # upper row [seen]
            w, z = .80 * lerp(SKULL, s, 3), lerp(SKULL, s, 2)
            cone(B, (s, sd * w, z + .005), (s + .008, sd * w * .97, z - (.046 if i % 2 else .058)), .0165 if tier == "hi" else .021, sides)
        for i, s in enumerate(np.linspace(.47, .805, {"hi": 6, "md": 5, "lo": 0}[tier])):                # lower row [seen]
            w = .83 * lerp(JAW, s, 3)
            cone(B, (s, sd * w, 1.63), (s + .004, sd * w, 1.682 if i % 2 else 1.672), .0145 if tier == "hi" else .018, sides)
        if tier == "hi":
            decal(B, tree, (.235, sd * .17, 1.85), (0, -sd, 0), (.3, 0, 1), .026, .013, PALATE, lift, 8)      # ear hole [seen]
            for j in (-1, 1):                                      # two white claws on each hand [seen]
                e = 0.05 if sd > 0 else 0.0
                bk_tip = (.352 + e, sd * .19 + j * .028, .895 + e)
                b = np.array((.31 + e, sd * .195 + j * .02, .94 + e))
                q = [b + np.array(o) * .014 for o in ((0, 1, 0), (.8, -.5, .5), (-.8, -.5, -.5))]
                for k in range(3):
                    f = [q[k], q[(k + 1) % 3], bk_tip]
                    put(B, f, WHITE, True, np.mean(f, 0) - np.mean([*q, bk_tip], 0))
    if tier != "lo":                                               # dark throat, so the open mouth is no window, and the tongue [seen]
        wedge(B, (.35, .68), (.11, .04), 1.59, 1.80, BLACK)
        wedge(B, (.36, .79), (.135, .055), 1.655, 1.677, RED)
    plaque(B, tier)


def wedge(B, s, w, z0, z1, paint):
    """Block inside the mouth, from s[0] (half width w[0]) to s[1] (w[1])."""
    slab(B, [np.array(p) for p in ((s[0], -w[0]), (s[1], -w[1]), (s[1], w[1]), (s[0], w[0]))], z0, z1, paint)


def pad_ring():
    """Pad outline [seen]: long towards the tail's bend, its edge uneven."""
    p = np.array(PADS + PADS[:1])
    out = []
    q = np.vstack([p[-2], p, p[1]])
    for i in range(len(PADS)):
        a, b, c, d = q[i:i + 4]
        out += [b, 0.5 * (b + c) + (b + c - a - d) / 16]
    return [r * (1 + 0.02 * math.sin(2.7 * i)) for i, r in enumerate(out)]


def plaque(B, tier):
    """Tilted steel panel on a round post with a square foot plate, before the belly [seen]. The text is not readable in any
    photo, so its lines are plain strokes."""
    s, t, n = .36, -.04, {"hi": 10, "md": 6, "lo": 3}[tier]
    slab(B, [np.array((s + .021 * math.cos(2 * math.pi * k / n), t + .021 * math.sin(2 * math.pi * k / n))) for k in range(n)], 0, .80, STEEL)
    if tier == "hi":
        slab(B, [np.array((s + x * .1, t + y * .1)) for x, y in ((1, 0), (0, 1), (-1, 0), (0, -1))], 0, .008, STEEL)
    a = math.radians(38)
    X, Y, N = np.array((-math.sin(0), 1.0, 0)), np.array((-math.cos(a), 0, math.sin(a))), np.array((math.sin(a), 0, math.cos(a)))
    c = np.array((s, t, .81))

    def at(x, y, h):
        return c + X * x + Y * y + N * h
    w, d, h = .18, .125, .006
    for sg in (1, -1):
        put(B, [at(-w, -d, sg * h), at(w, -d, sg * h), at(w, d, sg * h), at(-w, d, sg * h)], STEEL, False, N * sg)
    for p, q, o in (((-w, -d), (w, -d), -Y), ((w, -d), (w, d), X), ((w, d), (-w, d), Y), ((-w, d), (-w, -d), -X)):
        put(B, [at(*p, -h), at(*q, -h), at(*q, h), at(*p, h)], STEEL, False, o)
    if tier == "hi":
        for y, wl, hl in ((.095, .025, .004), (.055, .085, .009), (.025, .05, .006), (-.015, .095, .006), (-.055, .045, .005), (-.075, .035, .005)):
            put(B, [at(-wl, y - hl, h + .002), at(wl, y - hl, h + .002), at(wl, y + hl, h + .002), at(-wl, y + hl, h + .002)], INK, False, N)


# ----------------------------------------------------------------- pipeline ----
def settle(ob):
    if not ob.name.endswith("_lo"):
        ob.data.set_sharp_from_angle(angle=math.radians(62))       # lips, pad and plaque edges stay crisp
    mt.stand(ob, -DROP, -0.4)


def main(render=True, max_tris=6_000, max_bytes=400_000):
    mk.reset()
    bud, lods = bk.export(build, CODE, OUT, max_tris, max_bytes, post=settle)   # hi/md/lo glbs + <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods, **EXTRA)
    if render:
        mk.render_setup()
        objs = {t: bpy.data.objects[CODE + s] for t, s in (("hi", ""), ("md", "_md"), ("lo", "_lo"))}
        for o in objs.values():
            o.location.z = DROP                                    # back onto the render ground (after the save)
        mk.render(os.path.join(OUT, "renders", "overview.png"), (P((3.4, 3.0, 1.5)), P((-.1, .2, .9)), 40.0), (960, 640))
        cams = {"photo_side": (P((6.3, -13.6, 1.45)), P((.05, 0, .93)), 215.0),     # 2019 sign photo
                "photo_close": (P((1.0, 1.95, 1.3)), P((-.12, .3, .85)), 23.0),    # 2015 Landmarks photo
                "front": (P((14.9, .6, 2.3)), P((0, .15, .93)), 215.0),            # 2026 NE pano
                "left": (P((0, 14, 1.4)), P((-.05, 0, .93)), 215.0), "right": (P((0, -14, 1.4)), P((-.05, 0, .93)), 215.0),
                "back": (P((-14, 0, 1.6)), P((0, .15, .93)), 215.0), "belly": (P((3.0, .9, 1.0)), P((0, .05, .95)), 80.0), "head": (P((2.0, 1.3, 1.75)), P((.45, 0, 1.72)), 70.0)}
        for name in filter(None, os.environ.get("MK_CAMS", "").split(",")):
            tier, _, cam = name.rpartition(":")
            for t, o in objs.items():
                o.hide_render = t != (tier or "hi")
            mk.render(os.path.join(OUT, "renders", "view_only", (tier and tier + "_") + cam + ".png"), cams[cam], (640, 640))
    print("MODEL", meta)
    return meta


if __name__ == "__main__":
    main()
