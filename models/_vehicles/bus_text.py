"""Lettering and decals of the buses as flat faces (build_bus.py): the Calgary Transit wordmark, fleet numbers, the
wheelchair symbol, the rear yield sign and the licence plate. Text is Blender's built-in font at the coarsest curve
step (lettering.py's costs three times the triangles)."""

import math

import bmesh
import bpy

import propshapes as ps

CAP = 0.729                                   # cap height of Blender's font per unit of size
BLUE = ("white", (0.07, 0.36, 0.72))
INK = ("grey_dark", (0.35, 0.35, 0.35))
GREY = ("grey_mid", (0.95, 0.95, 0.95))
_glyphs = {}


def _tess(text, weight, squeeze):
    key = (text, weight, squeeze)
    if key not in _glyphs:
        cu = bpy.data.curves.new("txt", "FONT")
        cu.body, cu.size, cu.resolution_u, cu.offset, cu.align_x = text, 1 / CAP, 1, weight, "CENTER"
        ob = bpy.data.objects.new("txt", cu)
        bpy.context.scene.collection.objects.link(ob)
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = ev.to_mesh()
        bm = bmesh.new()
        bm.from_mesh(me)
        ev.to_mesh_clear()
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.004)
        bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(24), verts=bm.verts, edges=bm.edges)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.verts.index_update()
        pts, polys = [(v.co.x * squeeze, v.co.y) for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]
        bm.free()
        bpy.data.objects.remove(ob)
        bpy.data.curves.remove(cu)
        assert polys, text
        _glyphs[key] = pts, polys
    return _glyphs[key]


def text(B, s, at, h, right, look, up=(0, 0, 1), weight=0.02, squeeze=0.85):
    """Text s of cap height h centred on the 3D point `at` (middle of the baseline), reading along `right`."""
    pts, polys = _tess(s, weight, squeeze)
    p = [tuple(a + h * (x * r + y * u) for a, r, u in zip(at, right, up)) for x, y in pts]
    n = (right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0])
    for q in polys:
        ps.face(B, [p[i] for i in q], look, n)


def flat(at, right):
    """(u, v) -> 3D point on the upright plane through `at` reading along `right`; and its outward normal."""
    return (lambda u, v: (at[0] + u * right[0], at[1] + u * right[1], at[2] + v)), (right[1], -right[0], 0)


def lift(at, right, k):
    return (at[0] + k * right[1], at[1] - k * right[0], at[2])


def rect(B, at, right, w, h, look, k=0.0):
    f, n = flat(lift(at, right, k), right)
    ps.face(B, [f(-w / 2, -h / 2), f(w / 2, -h / 2), f(w / 2, h / 2), f(-w / 2, h / 2)], look, n)


def access(B, at, right, s=0.17):
    """Blue wheelchair symbol, side s, centred on `at`."""
    rect(B, at, right, s, s, BLUE)
    f, n = flat(lift(at, right, 0.002), right)
    ring = [(-0.06 + 0.24 * math.cos(math.radians(a)), -0.14 + 0.24 * math.sin(math.radians(a))) for a in (110, 170, 230, 290, 350)]
    inner = [(-0.06 + 0.15 * math.cos(math.radians(a)), -0.14 + 0.15 * math.sin(math.radians(a))) for a in (110, 170, 230, 290, 350)]
    quads = [(a, b, d, c) for a, b, c, d in zip(ring, ring[1:], inner, inner[1:])]
    quads += [[(-0.12, 0.24), (-0.02, 0.24), (-0.02, -0.12), (-0.10, -0.12)], [(-0.02, -0.03), (0.16, -0.03), (0.16, -0.11), (-0.02, -0.11)],
              [(0.09, -0.11), (0.17, -0.11), (0.28, -0.36), (0.20, -0.36)], [(-0.13, 0.30), (-0.03, 0.30), (-0.03, 0.40), (-0.13, 0.40)]]
    for q in quads:
        ps.face(B, [f(u * s, v * s) for u, v in q], ("white", ps.ONE), n)


def yield_sign(B, at, right):
    """White plate with the red yield triangle on the rear of every big bus."""
    rect(B, at, right, 0.17, 0.23, ("white", ps.ONE))
    f, n = flat(lift(at, right, 0.002), right)
    ps.face(B, [f(-0.07, 0.03), f(0.07, 0.03), f(0.0, -0.09)], ("white", (0.75, 0.1, 0.14)), n)
    rect(B, (at[0], at[1], at[2] + 0.075), right, 0.13, 0.035, ("white", (0.75, 0.1, 0.14)), 0.002)


def plate(B, at, right):
    rect(B, at, right, 0.31, 0.16, ("white", ps.ONE))
    rect(B, at, right, 0.23, 0.06, ("white", (0.7, 0.12, 0.16)), 0.002)


def city_tag(B, at, right, s=0.24):
    """City of Calgary tag beside the front fleet number: red square with a bar for the word, dark square with the crest."""
    f = lambda u, v: (at[0] + u * right[0], at[1] + u * right[1], at[2] + v)
    rect(B, f(0, 0.02), right, s, s, ("white", (0.80, 0.08, 0.17)))
    rect(B, f(0.72 * s, 0.02), right, 0.44 * s, s, INK)
    rect(B, f(-0.03 * s, 0.03), right, 0.55 * s, 0.022, ("white", ps.ONE), 0.002)      # the word, too small to spell
    rect(B, f(0.72 * s, 0.04), right, 0.05, 0.08, ("white", ps.ONE), 0.002)
