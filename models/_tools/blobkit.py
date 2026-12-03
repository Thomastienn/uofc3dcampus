"""Organic (sculpted-looking) parts for modelkit builds, and a tier export that builds each tier at
its own resolution. Used by the ART_* statues (models/ART_KNA_DINO is the worked example).

    import blobkit as bk
    v, f = bk.blob(bk.tube([(x, y, z, r), ...]) + [((x, y, z), r)], tris=6000)
    bk.add(B, v, f, lambda p, n: RED)                  # smooth-shaded faces on the white swatch
    bud, lods = bk.export(lambda B, tier: build(B, tier), CODE, OUT, max_tris, max_bytes)

A blob is the iso-surface of metaball balls ((x, y, z), r): `r` is the radius the surface has
around a lone ball; balls closer than their radii fuse smoothly. `tube` strings balls along a
polyline whose points carry the radius there. The surface is decimated to `tris` triangles.
"""

import math
import os

import bpy
import numpy as np

import modelkit as mk

LONE = 0.574        # surface radius / element radius of a lone ball (stiffness 2, threshold 0.6)
CHAIN = 0.66        # the same along a tube with balls every STEP element radii
STEP = 0.4
TIERS = {"md": 12_000, "lo": 3_000}     # archkit LIMITS (triangles)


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
