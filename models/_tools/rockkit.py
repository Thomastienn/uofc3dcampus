"""Boulders for modelkit builds: rounded block shapes, smooth shaded, with paint that keeps a crisp edge.

    import rockkit as rk
    v, f = rk.boulder(corners, tris, rough=0.03, seed=3)         # a worn block inside the hull of `corners`, open below z = 0
    rk.add(B, v, f, [(None, WHITE), (field, RED)], wear=[...])   # field(p) > 0 is painted; the last layer that matches wins
    rk.stroke(B, v, f, points, out, width, PALE)                 # a brushed line on the surface

The mesh is cut along each field's zero line, so a paint edge is as sharp as the texture of a photo without needing one.
Used by models/ART_ROCK_*; ART_BEAR takes add() for its hide.
"""

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

from modelkit import lin


def fbm(p, scale, seed=0, octaves=4):
    """Smooth noise in about [-1, 1] at features of `scale` metres."""
    return noise.fractal(Vector(p) / scale + Vector((seed * 7.3, seed * 3.1, seed * 5.7)), 1.0, 2.0, octaves)


def boulder(corners, tris, rough=0.03, seed=0, edge=12, lump=0.35, subdiv=5):
    """Star-shaped stone: the convex hull of `corners` with worn edges (a larger `edge` is a sharper one) and
    lumps `rough` metres deep, `lump` metres wide. -> (verts (N, 3), triangles)."""
    bm = bmesh.new()
    for p in corners:
        bm.verts.new(p)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    c = np.mean(np.array(corners, float), 0)
    planes = []
    for f in bm.faces:
        n = np.array(f.normal)
        h = float(np.dot(n, np.array(f.verts[0].co) - c))
        planes.append(n / h if h > 0 else -n / -h)
    bm.free()
    planes = np.unique(np.round(planes, 3), axis=0)             # coplanar triangles count once
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1)
    for v in bm.verts:
        d = np.array(v.co)
        p = c + d / (np.maximum(planes @ d, 0) ** edge).sum() ** (1 / edge)
        p += d * rough * (fbm(p, lump, seed) + 0.35 * fbm(p, lump / 5, seed + 1))
        v.co = (p[0], p[1], max(p[2], 0.0))
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.co.z <= 0 for v in f.verts)], context="FACES")
    me = bpy.data.meshes.new("rock")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("rock", me)
    bpy.context.scene.collection.objects.link(ob)
    if len(me.polygons) > tris:
        mod = ob.modifiers.new("dec", "DECIMATE")
        mod.ratio = tris / len(me.polygons)
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    ev.calc_loop_triangles()
    v = np.array([x.co[:] for x in ev.vertices])
    f = [tuple(t.vertices) for t in ev.loop_triangles]
    ob.to_mesh_clear()
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return v, f


def cut(verts, faces, field):
    """Split the triangles along field(p) = 0. A crossing close to a corner snaps to it (no slivers)."""
    v = [np.array(p, float) for p in verts]
    s = [field(p) for p in v]
    edges = {tuple(sorted(e)) for f in faces for e in zip(f, f[1:] + f[:1])}
    for a, b in edges:
        if s[a] * s[b] < 0:
            t = s[a] / (s[a] - s[b])
            if t < 0.15:
                s[a] = 0.0
            elif t > 0.85:
                s[b] = 0.0
    mid = {}

    def cross(a, b):
        k = (min(a, b), max(a, b))
        if k not in mid:
            t = s[a] / (s[a] - s[b])
            mid[k] = len(v)
            v.append(v[a] + (v[b] - v[a]) * t)
        return mid[k]
    out = []
    for f in faces:
        ring = []
        for a, b in zip(f, f[1:] + f[:1]):
            ring.append((a, s[a]))
            if s[a] * s[b] < 0:
                ring.append((cross(a, b), 0.0))
        if len(ring) == 3:
            out.append(tuple(f))
            continue
        for sign in (1, -1):
            q = [i for i, x in ring if x * sign >= 0]
            out += [(q[0], q[k], q[k + 1]) for k in range(1, len(q) - 1)]
    return np.array(v), out


def add(B, verts, faces, layers, wear=(), shade=None, tile="white", crisp=True):
    """Smooth faces into the Builder. layers: [(field or None, sRGB)], crisp edges. wear: [(field, sRGB)] fades in per corner
    as field(p) goes 0 -> 1 (weathering, old coats). shade(p) -> brightness factor per corner."""
    if crisp:
        for field, _ in layers:
            if field:
                verts, faces = cut(verts, faces, field)
    for f in faces:
        pts = [tuple(verts[i]) for i in f]
        c = np.mean(pts, 0)
        tint = next(col for field, col in reversed(layers) if field is None or field(c) > 0)
        face = B.face(pts, B.uv_flat(tile, pts), tint)
        face.smooth = True
        for lp, p in zip(face.loops, pts):
            col = np.array(tint)
            for field, old in wear:
                k = min(1.0, max(0.0, field(p)))
                col = col + (np.array(old) - col) * k
            lp[B.col] = (*[lin(min(1.0, t * (shade(p) if shade else 1))) for t in col], 1.0)


def stroke(B, verts, faces, points, out, width, tint, closed=False, lift=0.012):
    """A flat brushed line through 3D points near the surface, laid onto it along -out."""
    tree = BVHTree.FromPolygons([tuple(p) for p in verts], faces)
    out = np.array(out, float) / np.linalg.norm(out)
    P = np.array(points + (points[:1] if closed else []), float)
    left, right = [], []
    for i, p in enumerate(P):
        a, b = (P[i - 1] if i else P[-2] if closed else p), (P[i + 1] if i + 1 < len(P) else P[1] if closed else p)
        side = np.cross(out, b - a)
        side *= width / 2 / np.linalg.norm(side)
        for q, row in ((p + side, left), (p - side, right)):
            hit = tree.ray_cast(Vector(q + out), Vector(-out))[0]
            if hit is None:
                return
            row.append(np.array(hit) + out * lift)
    for i in range(len(P) - 1):
        for q in ((left[i], right[i], right[i + 1]), (left[i], right[i + 1], left[i + 1])):
            B.face([tuple(x) for x in q], B.uv_flat("white", q), tint, tuple(out))
