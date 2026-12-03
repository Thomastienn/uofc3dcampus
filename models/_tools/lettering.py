"""Plain wall and sign lettering as flat trim-swatch faces, from Blender's built-in font.

    letters(B, "Science A", (x, y, z), 0.2, right=W.d)

(x, y, z) = middle of the baseline; `right` = reading direction in plan. The text faces
(right_y, -right_x), the outward side of an mk.Wall with the same direction.
"""

import bpy

CAP = 0.729  # cap height of Blender's font per unit of size


def letters(B, text, at, h, right=(1.0, 0.0), tint=(1, 1, 1), max_w=None, sw="white", align="CENTER"):
    """Add `text` with cap height h (m) to mk.Builder B; max_w squeezes a long line. Returns its width (m)."""
    cu = bpy.data.curves.new("txt", "FONT")
    cu.body, cu.size, cu.align_x, cu.resolution_u = text, h / CAP, align, 3
    ob = bpy.data.objects.new("txt", cu)
    bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(dg).to_mesh()
    pts = [v.co.copy() for v in me.vertices]
    polys = [list(p.vertices) for p in me.polygons]
    ob.evaluated_get(dg).to_mesh_clear()
    bpy.data.objects.remove(ob)
    bpy.data.curves.remove(cu)
    assert polys, f"no glyphs for {text!r}"
    width = max(p.x for p in pts) - min(p.x for p in pts)
    k = min(1.0, max_w / width) if max_w else 1.0
    rx, ry = right
    for poly in polys:
        q = [(at[0] + pts[i].x * k * rx, at[1] + pts[i].x * k * ry, at[2] + pts[i].y) for i in poly]
        B.face(q, B.uv_flat(sw, q), tint, facing=(ry, -rx, 0))
    return width * k
