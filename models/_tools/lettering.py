"""Plain wall and sign lettering as flat trim-swatch faces, from Blender's built-in font.

    letters(B, "Science A", (x, y, z), 0.2, right=W.d)

(x, y, z) = middle of the baseline; `right` = reading direction in plan. The text faces
(right_y, -right_x), the outward side of an mk.Wall with the same direction.
"""

import math

import bpy

CAP = 0.729  # cap height of Blender's font per unit of size


def letters(B, text, at, h, right=(1.0, 0.0), tint=(1, 1, 1), max_w=None, sw="white", align="CENTER", weight=0.0, spacing=1.0, res=3):
    """Add `text` with cap height h (m) to mk.Builder B; max_w squeezes a long line;
    weight thickens the strokes (share of the font size), spacing spreads the letters; res = curve steps
    (1 for small print on a budget). Returns its width (m)."""
    cu = bpy.data.curves.new("txt", "FONT")
    cu.body, cu.size, cu.align_x, cu.resolution_u, cu.offset = text, h / CAP, align, res, weight * h / CAP
    cu.space_character = spacing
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


class Pen:
    """letters() draws into an mk.Builder; this forwards its faces to an archkit Kit as one material:
    letters(Pen(K, "cf_metal_white"), "Science A", w.p(u, 0.04, z), 0.5, right=w.t, tint=(0.2, 0.2, 0.2))"""

    def __init__(self, K, mat, tag="md"):
        self.K, self.mat, self.tag = K, mat, tag

    def uv_flat(self, *_):
        return None                                   # archkit sets the UVs itself

    def face(self, q, _uv, tint, facing=None):
        with self.K.tinted(tint):
            self.K.face(self.tag, self.mat, q, facing)


def schulich(K, w, u0, u1, z, h, gear, mat="cf_metal_white"):
    """Schulich School of Engineering wall sign: the name (two lines, u0..u1, foot z, cap height h) and right of it
    the round gear (u, z, radius), open to the left. mat: any pale material the building already has."""
    for text, zz, hh in (("SCHULICH", z, h), ("School of Engineering", z - 0.65 * h, 0.4 * h)):
        letters(Pen(K, mat), text, w.p((u0 + u1) / 2, 0.04, zz), hh, right=w.t,
                tint=(0.4, 0.37, 0.32), max_w=u1 - u0)
    cu, cz, r = gear
    n, ring = 60, []
    for i in range(n + 1):
        a = math.radians(-162 + 324 * i / n)
        ro = r if i % 4 < 2 else 0.87 * r
        c, s = math.cos(a), math.sin(a)
        cx = -0.2 * r                                        # inner circle off centre: a crescent
        ring.append(((cu + ro * c, cz + ro * s), (cu + cx + 0.68 * r * c, cz + 0.68 * r * s)))
    for i, ((p, q), (p1, q1)) in enumerate(zip(ring, ring[1:])):
        t = 0.62 + 0.22 * math.sin(math.radians(-162 + 324 * i / n))           # brushed metal: pale top, darker foot
        with K.tinted((t, t, t * 1.03)):
            K.face("md", mat, [w.p(u, 0.05, v) for u, v in (p1, p, q, q1)], (*w.n, 0))
    with K.tinted((0.8, 0.62, 0.25)):                        # small gold crest in its middle
        K.face("md", mat, [w.p(cu + a * r, 0.05, cz + b * r) for a, b in
                            ((-0.35, -0.05), (-0.2, -0.22), (-0.05, -0.05), (-0.05, 0.22), (-0.35, 0.22))], (*w.n, 0))
