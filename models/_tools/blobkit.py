"""Organic (sculpted-looking) parts for modelkit builds, and a tier export that builds each tier at
its own resolution. Used by the ART_* statues (models/ART_KNA_DINO is the worked example).

    import blobkit as bk
    v, f = bk.blob(bk.tube([(x, y, z, r), ...]) + [((x, y, z), r)], tris=6000)
    bk.add(B, v, f, lambda p, n: RED)                  # smooth-shaded faces on the white swatch
    bud, lods = bk.export(lambda B, tier: build(B, tier), CODE, OUT, max_tris, max_bytes)

A blob is the iso-surface of metaball balls ((x, y, z), r): `r` is the radius the surface has
around a lone ball; balls closer than their radii fuse smoothly. `tube` strings balls along a
polyline whose points carry the radius there. The surface is decimated to `tris` triangles.

Flat-shaded solids for the same statues, at any angle: face, hull, box, ring, pipe.
    from blobkit import box, hull
    hull(B, box((0, 0, 0.1), (1, 1, 0.2), yaw=30), "concrete")
"""

import math
import os

import bmesh
import bpy
import numpy as np

import modelkit as mk

LONE = 0.574        # surface radius / element radius of a lone ball (stiffness 2, threshold 0.6)
CHAIN = 0.66        # the same along a tube with balls every STEP element radii
STEP = 0.4
TIERS = {"md": 12_000, "lo": 3_000}     # archkit LIMITS (triangles)


# --------------------------------------------------------------- solids ----
def face(B, pts, sw, tint=(1, 1, 1), out=None):
    """Planar polygon on a swatch, or anywhere inside a plain strip (neutral) for tinting."""
    pts = [tuple(float(c) for c in p) for p in pts]
    uv = B.uv_flat(sw, pts) or [(0.5, sum(B.strip(sw)) / 2)] * len(pts)
    f = B.face(pts, uv, tint, out)
    if len(pts) > 4:
        bmesh.ops.triangulate(B.bm, faces=[f])


def hull(B, pts, sw, tint=(1, 1, 1)):
    """Closed convex solid: the convex hull of 3D points (boxes, plinths, rocks, body parts)."""
    bm = bmesh.new()
    for p in pts:
        bm.verts.new([float(c) for c in p])
    bmesh.ops.convex_hull(bm, input=bm.verts)
    c = np.mean(np.array(pts, float), 0)
    for f in bm.faces:
        q = [v.co[:] for v in f.verts]
        face(B, q, sw, tint, out=tuple(np.mean(q, 0) - c))
    bm.free()


def box(c, size, yaw=0.0):
    """8 corners of a box centred on c, size (x, y, z) before a yaw (degrees, CCW) about z."""
    a = math.radians(yaw)
    ca, sa = math.cos(a), math.sin(a)
    out = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                x, y = sx * size[0] / 2, sy * size[1] / 2
                out.append((c[0] + ca * x - sa * y, c[1] + sa * x + ca * y, c[2] + sz * size[2] / 2))
    return out


def ring(c, r, z, n=8, rot=0.0):
    """n points of a horizontal circle; r may be (rx, ry)."""
    rx, ry = (r, r) if np.isscalar(r) else r
    return [(c[0] + rx * math.cos(rot + 2 * math.pi * k / n), c[1] + ry * math.sin(rot + 2 * math.pi * k / n), z)
            for k in range(n)]


def pipe(B, pts, r, sw, tint=(1, 1, 1), n=6, caps=True):
    """Round pipe of n sides along a 3D polyline (parallel-transport frames, no twist)."""
    P = np.array(pts, float)
    m = len(P)
    T = [P[min(i + 1, m - 1)] - P[max(i - 1, 0)] for i in range(m)]
    T = [t / np.linalg.norm(t) for t in T]
    U = np.cross(T[0], (0, 0, 1) if abs(T[0][2]) < 0.9 else (1, 0, 0))
    rings = []
    for i in range(m):
        U = U - np.dot(U, T[i]) * T[i]
        U /= np.linalg.norm(U)
        V = np.cross(T[i], U)
        rings.append([P[i] + r * (math.cos(2 * math.pi * k / n) * U + math.sin(2 * math.pi * k / n) * V) for k in range(n)])
    for i in range(m - 1):
        c = (P[i] + P[i + 1]) / 2
        for k in range(n):
            q = [rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]]
            face(B, q, sw, tint, out=tuple(np.mean(q, 0) - c))
    if caps:
        face(B, rings[0], sw, tint, out=tuple(-T[0]))
        face(B, rings[-1], sw, tint, out=tuple(T[-1]))


def tubing(B, pts, r, sw, tint=(1, 1, 1), n=8, closed=False):
    """pipe() shaded round: smooth sides, flat ends; closed joins the last point to the first."""
    first = len(B.bm.faces)
    pipe(B, [*pts, *pts[:2]] if closed else pts, r, sw, tint, n, caps=not closed)
    for f in list(B.bm.faces)[first:]:
        f.smooth = len(f.verts) == 4 or closed


# ---------------------------------------------------------------- blobs ----

def tube(pts, n_min=2):
    """Balls along a polyline of (x, y, z, r) points, radius interpolated -> [((x, y, z), R)]."""
    out = []
    for a, b in zip(pts, pts[1:]):
        a, b = np.array(a, float), np.array(b, float)
        L = np.linalg.norm(b[:3] - a[:3])
        n = max(n_min, int(math.ceil(L / (STEP * min(a[3], b[3]) / CHAIN))))
        for k in range(n):
            p = a + (b - a) * k / n
            out.append((tuple(p[:3]), p[3] / CHAIN))
    out.append((tuple(pts[-1][:3]), pts[-1][3] / CHAIN))
    return out


def ball(c, r):
    """One lone ball whose surface radius is r."""
    return [(tuple(c), r / LONE)]


_count = [0]


def blob(balls, tris, res=None):
    """Iso-surface of the balls, decimated to about `tris` triangles -> (verts (N, 3), faces [[i..]])."""
    _count[0] += 1
    name = f"blob{_count[0]}x"                  # own metaball family (families join by base name)
    rmin = min(r for _, r in balls) * LONE
    mb = bpy.data.metaballs.new(name)
    mb.resolution = mb.render_resolution = res or max(0.012, rmin / 2.5)
    mb.threshold = 0.6
    for c, r in balls:
        e = mb.elements.new(type="BALL")
        e.co, e.radius, e.stiffness = c, r, 2.0
    ob = bpy.data.objects.new(name, mb)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob)
    bpy.data.metaballs.remove(mb)
    mo = bpy.data.objects.new(name + "m", me)
    bpy.context.scene.collection.objects.link(mo)
    n = sum(len(p.vertices) - 2 for p in me.polygons)
    if n > tris:
        mod = mo.modifiers.new("dec", "DECIMATE")
        mod.ratio = tris / n
        mod.use_collapse_triangulate = True
    bpy.context.view_layer.update()
    ev = mo.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    v = np.array([x.co[:] for x in ev.vertices])
    f = [list(p.vertices) for p in ev.polygons]
    mo.to_mesh_clear()
    bpy.data.objects.remove(mo)
    bpy.data.meshes.remove(me)
    return v, f


def add(B, verts, faces, tint, tile="white", xform=None):
    """Faces into the Builder, smooth shaded; tint(centroid, normal) -> sRGB per face.
    xform(p) maps the blob frame to the model frame (default: identity)."""
    q = np.array([xform(p) for p in verts]) if xform else np.asarray(verts)
    for f in faces:
        pts = [tuple(q[i]) for i in f]
        c = q[f].mean(0)
        nrm = np.cross(q[f[1]] - q[f[0]], q[f[2]] - q[f[0]])
        nrm = nrm / (np.linalg.norm(nrm) or 1)
        face = B.face(pts, B.uv_flat(tile, pts), tint(c, nrm))
        face.smooth = True


def export(build, code, out, max_tris=30_000, max_bytes=400_000, post=None):
    """build(B, tier) for tier in hi/md/lo -> objects <code>, <code>_md, <code>_lo (each AO-baked
    with the others hidden; post(obj) runs after the bake). Writes the three glbs and <code>.blend
    and returns (hi budget, {"md": {...}, "lo": {...}}) like mktiers.export. md/lo stay visible in
    the .blend but hidden from renders."""
    objs = {}
    for tier in ("hi", "md", "lo"):
        for o in objs.values():
            o.hide_render = True
        B = mk.Builder()
        build(B, tier)
        obj = mk.finish(B, code if tier == "hi" else f"{code}_{tier}")
        if post:
            post(obj)
        objs[tier] = obj
    bud = mk.budget(mk.export_glb(objs["hi"], os.path.join(out, f"{code}.glb")), max_tris, max_bytes)
    lods = {}
    for tier in ("md", "lo"):
        f = os.path.join(out, f"{code}_{tier}.glb")
        lods[tier] = {"file": os.path.basename(f), **mk.budget(mk.export_glb(objs[tier], f), TIERS[tier], max_bytes)}
    for tier, o in objs.items():
        o.hide_render = tier != "hi"
    bpy.context.preferences.filepaths.save_version = 0      # no <code>.blend1
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, f"{code}.blend"), compress=True)
    bpy.ops.file.make_paths_relative()
    bpy.ops.wm.save_mainfile(compress=True)
    return bud, lods
