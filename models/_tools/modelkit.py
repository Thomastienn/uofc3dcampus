"""Blender helpers for mobile building exteriors on the shared trim sheet (factored from
models/_variants/TFDL_v3/build.py). One mesh, one material, facades as flat quads UV-mapped at real
scale to full-width strips of models/_shared/facade_trim.webp.

    import sys; sys.path.insert(0, "/abs/models/_tools"); import modelkit as mk
    mk.reset()
    B = mk.Builder()
    ring = mk.ring(mk.load_outlines("CSSH")["osm_footprint"])
    mk.extrude(B, ring, [(0, 4, "brick_punched_red")], roof="roof_gravel")
    obj = mk.finish(B, "CSSH")
    path = mk.export_glb(obj, "/abs/models/CSSH/CSSH.glb")
    meta = mk.budget(path, max_tris=10000, max_bytes=250_000)

Frame: Blender +X east, +Y north, +Z up, metres, origin = outlines.json frame (footprint
centroid at ground). glTF export converts to +Y up. Rings: lists of (x, y); walls face
outward on the right of a->b, so pass rings CCW (ring() does that).

Pure-numpy parts (offset_ring, fit_camera, project) work without bpy:
    python3 models/_tools/modelkit.py      # runs the self-checks
"""

import json
import math
import os
import random
import struct

import numpy as np

try:
    import bmesh
    import bpy
except ImportError:          # plain python: only the numpy helpers are usable
    bpy = bmesh = None

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.dirname(HERE)
SHARED = os.path.join(MODELS, "_shared")
TEX = ("facade_trim.webp", "facade_trim_mr.webp")
TRIM = json.load(open(os.path.join(SHARED, "facade_trim.json")))


# ------------------------------------------------------------------ geometry ----
def area(pts):
    return sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(len(pts))) / 2


def ccw(pts):
    return list(pts) if area(pts) > 0 else list(pts)[::-1]


def ring(coords):
    """outlines.json ring (closed, any winding) -> CCW list of (x, y) tuples, not closed."""
    pts = [tuple(p) for p in coords]
    if pts[0] == pts[-1]:
        pts = pts[:-1]
    return ccw(pts)


def load_outlines(code, path=None):
    """outlines.json written by extract_plans.py (default models/<CODE>/refpack/plans/)."""
    return json.load(open(path or os.path.join(MODELS, code, "refpack", "plans", "outlines.json")))


def rect(cx, cy, w, d, angle_deg=0.0):
    """Rectangle w (along angle) x d centred on (cx, cy), CCW."""
    a = math.radians(angle_deg)
    ux, uy, vx, vy = math.cos(a), math.sin(a), -math.sin(a), math.cos(a)
    return [(cx + sx * w / 2 * ux + sy * d / 2 * vx, cy + sx * w / 2 * uy + sy * d / 2 * vy)
            for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def offset_ring(pts, d):
    """Offset a CCW ring by d metres (d < 0 = inward), mitred corners."""
    p = np.asarray(pts, float)
    e = np.roll(p, -1, 0) - p
    t = e / np.linalg.norm(e, axis=1)[:, None]
    n = np.stack([t[:, 1], -t[:, 0]], 1)                 # outward normal of a CCW ring
    out = []
    for i in range(len(p)):
        j = i - 1                                        # previous edge
        a0, a1 = p[j] + n[j] * d, p[i] + n[i] * d
        den = t[j][0] * t[i][1] - t[j][1] * t[i][0]
        if abs(den) < 1e-9:                              # collinear edges
            out.append(tuple(a1))
            continue
        s = ((a1[0] - a0[0]) * t[i][1] - (a1[1] - a0[1]) * t[i][0]) / den
        out.append(tuple(a0 + t[j] * s))
    return out


def lin(v):
    return (v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def jitter(rng, lo, hi):
    """Grey vertex tint in [lo, hi] (per-pane variation). Tints only darken the sheet."""
    k = rng.uniform(lo, hi)
    return (k, k, k)


# ------------------------------------------------------------------- builder ----
class Builder:
    """Accumulates trim-mapped faces in one bmesh (UVMap + float colour 'Col')."""
    PAD = 1.5 / TRIM["size"][1]     # keep V 1.5 px off the strip edges

    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.col = self.bm.loops.layers.float_color.new("Col")
        self.tier = self.bm.faces.layers.int.new("tier")     # LOD tier of each face (models/_tools/mktiers.py)
        self.tag = "lo"                                      # tier of the next faces: "lo" | "md" | "hi" | "lo_only"

    def strip(self, tile):
        """Blender-space V range (bottom, top) of a strip; glTF V is flipped."""
        v0, v1 = TRIM["tiles"][tile]["v"]
        return 1 - v1 + self.PAD, 1 - v0 - self.PAD

    def face(self, pts, uvs, tint=(1, 1, 1), facing=None):
        f = self.bm.faces.new([self.bm.verts.new(p) for p in pts])
        f[self.tier] = ("lo", "md", "hi", "lo_only").index(self.tag)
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
        """Horizontal polygon (roof, soffit). Tiles: U wraps with x, V spans the y range."""
        pts = [(x, y, z) for x, y in pts2d]
        uvs = self.uv_flat(tile, pts)
        if uvs is None:
            w = TRIM["tiles"][tile]["width_m"]
            b, t = self.strip(tile)
            ys = [p[1] for p in pts2d]
            y0, y1 = min(ys), max(ys)
            k = math.floor(min(p[0] for p in pts2d) / w)
            uvs = [(x / w - k, b + (y - y0) / (y1 - y0 or 1) * (t - b)) for x, y in pts2d]
        f = self.face(pts, uvs, tint, facing=(0, 0, 1 if up else -1))
        bmesh.ops.triangulate(self.bm, faces=[f])

    def ribbon(self, outer, inner, z, tile, up, closed=True):
        """Horizontal band between two matching polylines (soffit, sill, parapet cap)."""
        n = len(outer) if closed else len(outer) - 1
        for i in range(n):
            j = (i + 1) % len(outer)
            pts = [(*outer[i], z), (*outer[j], z), (*inner[j], z), (*inner[i], z)]
            self.face(pts, self.uv_flat(tile, pts) or self.uv_flat("grey_mid", pts), facing=(0, 0, 1 if up else -1))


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
        vertically every tile height_m; fit: U 0..1 across the quad (banners, doors)."""
        u1 = self.L if u1 is None else u1
        if u1 - u0 < 0.02 or z1 - z0 < 0.02:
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
        """Box standing out of the wall (canopy, fin, sign): front, ends, top, bottom; one swatch."""
        p, B = self.p, self.B
        self.quad(u0, u1, z0, z1, tile, off=o1)
        for u, s in ((u0, -1), (u1, 1)):
            pts = [p(u, o0, z0), p(u, o1, z0), p(u, o1, z1), p(u, o0, z1)]
            B.face(pts, B.uv_flat(tile, pts), facing=(self.d[0] * s, self.d[1] * s, 0))
        self.hquad(u0, u1, o0, o1, z1, tile, up=True)
        self.hquad(u0, u1, o0, o1, z0, tile, up=False)


def walls(B, ring_ccw):
    return [Wall(B, ring_ccw[i], ring_ccw[(i + 1) % len(ring_ccw)]) for i in range(len(ring_ccw))]


def storeys(z0, z1, n, tile, tint=(1, 1, 1)):
    """n equal storey bands from z0 to z1, all with one tile."""
    return [(z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n, tile, tint) for i in range(n)]


def extrude(B, ring_ccw, bands, roof="roof_membrane", rng=None, jit=(1.0, 1.0)):
    """Footprint/outline extrude. bands: [(z0, z1, tile[, tint])], bottom first; each wall
    gets one quad per band (stacked every tile height_m). roof=None skips the top.
    rng + jit=(lo, hi): random grey tint per wall and band."""
    for W in walls(B, ring_ccw):
        for band in bands:
            z0, z1, tile = band[:3]
            tint = band[3] if len(band) > 3 else (1, 1, 1)
            if rng is not None:
                k = rng.uniform(*jit)
                tint = tuple(c * k for c in tint)
            W.quad(0, None, z0, z1, tile, tint=tint, stack=tile in TRIM["tiles"])
    if roof:
        B.poly(ring_ccw, max(b[1] for b in bands), roof)


def prism(B, ring_ccw, z0, z1, tile, top="roof_membrane", tint=(1, 1, 1)):
    """Roof box / penthouse / mechanical unit: walls stacked on the tile height, flat top."""
    extrude(B, ring_ccw, [(z0, z1, tile, tint)], roof=top)


def inset_band(B, ring_ccw, z0, z1, depth, tile, soffit="white", sill="grey_mid", tint=(1, 1, 1)):
    """Recessed storey band (TFDL F03): walls on the ring offset inward by depth, plus the
    soffit (facing down at z1) and sill (facing up at z0). Build the walls above and below
    on the outer ring yourself."""
    inner = offset_ring(ring_ccw, -depth)
    extrude(B, inner, [(z0, z1, tile, tint)], roof=None)
    B.ribbon(ring_ccw, inner, z1, soffit, up=False)
    B.ribbon(ring_ccw, inner, z0, sill, up=True)
    return inner


def parapet(B, ring_ccw, z_roof, h=1.0, t=0.3, outer="white", inner="metal_light",
            cap="white", roof="roof_membrane"):
    """Parapet: outer face z_roof..z_roof+h, cap, inner face, roof surface at z_roof.
    outer=None if the facade tiles already run up to z_roof + h."""
    inr = offset_ring(ring_ccw, -t)
    if outer:
        extrude(B, ring_ccw, [(z_roof, z_roof + h, outer)], roof=None)
    B.ribbon(ring_ccw, inr, z_roof + h, cap, up=True)
    for W in walls(B, inr[::-1]):                         # reversed ring: faces point inward
        W.quad(0, None, z_roof, z_roof + h, inner)
    if roof:
        B.poly(inr, z_roof, roof)
    return inr


# ---------------------------------------------------------------- scene / mesh ----
def reset():
    """Empty the open .blend (objects, meshes, materials, images, cameras, lights, worlds)."""
    for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.images,
                 bpy.data.cameras, bpy.data.lights, bpy.data.worlds):
        for block in list(coll):
            coll.remove(block)


def material():
    """Trim material: base x vertex colour, MR texture (G rough, B metal), opaque."""
    mat = bpy.data.materials.new("facade_trim")
    mat.use_backface_culling = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    base = nt.nodes.new("ShaderNodeTexImage")
    base.image = bpy.data.images.load(os.path.join(SHARED, TEX[0]), check_existing=True)
    mr = nt.nodes.new("ShaderNodeTexImage")
    mr.image = bpy.data.images.load(os.path.join(SHARED, TEX[1]), check_existing=True)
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


def finish(B, name):
    """Builder -> one merged mesh object with the single trim material, linked to the scene.
    Faces tagged "lo_only" go to a second object <name>_lo_only (mktiers adds it to lo only)."""
    lo_only = [f for f in B.bm.faces if f[B.tier] == 3]
    if lo_only:                                          # split first: the main mesh bakes as without them
        ebm = B.bm.copy()
        lay = ebm.faces.layers.int["tier"]
        bmesh.ops.delete(ebm, geom=[f for f in ebm.faces if f[lay] != 3], context="FACES")
        bmesh.ops.delete(B.bm, geom=lo_only, context="FACES")
    bmesh.ops.remove_doubles(B.bm, verts=B.bm.verts, dist=0.001)
    mesh = bpy.data.meshes.new(name)
    B.bm.to_mesh(mesh)
    B.bm.free()
    mesh.materials.append(material())
    mesh.color_attributes.active_color_name = "Col"
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    bake_ao(obj)
    if lo_only:
        em = bpy.data.meshes.new(f"{name}_lo_only")
        ebm.to_mesh(em)
        ebm.free()
        em.materials.append(mesh.materials[0])
        em.color_attributes.active_color_name = "Col"
        eo = bpy.data.objects.new(em.name, em)
        bpy.context.scene.collection.objects.link(eo)
        bake_ao(eo)
    return obj


AO_DIST = 5.0       # metres: occluders farther than this do not darken
AO_STRENGTH = 0.6   # 0 = no AO; 1 = full baked AO (a wall foot on the ground reaches ~0.5)


def bake_ao(obj, samples=64):
    """Multiply ambient occlusion (self + a ground plane at z = 0) into the 'Col' face-corner colours.
    Free at runtime: the viewer already multiplies COLOR_0 into the base colour."""
    scene = bpy.context.scene
    engine, world = scene.render.engine, scene.world
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.world = bpy.data.worlds.new("ao")
    scene.world.light_settings.distance = AO_DIST
    gm = bpy.data.meshes.new("ao_ground")
    gm.from_pydata([(-2000, -2000, 0), (2000, -2000, 0), (2000, 2000, 0), (-2000, 2000, 0)], [], [(0, 1, 2, 3)])
    ground = bpy.data.objects.new("ao_ground", gm)
    scene.collection.objects.link(ground)
    mesh = obj.data
    ao = mesh.color_attributes.new("AO", "FLOAT_COLOR", "CORNER")
    mesh.color_attributes.active_color = ao
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    n = len(mesh.loops)
    col, occ = np.empty(n * 4, np.float32), np.empty(n * 4, np.float32)
    mesh.color_attributes["Col"].data.foreach_get("color", col)
    ao.data.foreach_get("color", occ)
    k = 1 - AO_STRENGTH * (1 - occ.reshape(n, 4)[:, :1])  # AO is grey: any channel
    mesh.color_attributes["Col"].data.foreach_set("color", (col.reshape(n, 4) * np.hstack([k, k, k, np.ones_like(k)])).ravel())
    mesh.color_attributes.remove(ao)
    mesh.color_attributes.active_color_name = "Col"
    bpy.data.objects.remove(ground)
    bpy.data.meshes.remove(gm)
    bpy.data.worlds.remove(scene.world)
    scene.world, scene.render.engine = world, engine


# -------------------------------------------------------------------- export ----
def read_glb(path):
    data = open(path, "rb").read()
    jlen = struct.unpack("<I", data[12:16])[0]
    return json.loads(data[20:20 + jlen]), data[20 + jlen:]


def write_glb(path, js, bin_chunk):
    j = json.dumps(js, separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    body = struct.pack("<II", len(j), 0x4E4F534A) + j + bin_chunk
    open(path, "wb").write(struct.pack("<4sII", b"glTF", 2, 12 + len(body)) + body)


def export_glb(obj, path, **draco):
    """Draco glb, no embedded images; material rewritten to point at models/_shared/*.webp
    (relative URI, EXT_texture_webp, repeat sampler)."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_apply=True,
        export_yup=True, export_image_format="NONE", export_vertex_color="NAME", export_vertex_color_name="Col", export_all_vertex_colors=False,
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=10,
        export_draco_texcoord_quantization=16, export_draco_color_quantization=8, **draco)
    rel = os.path.relpath(SHARED, os.path.dirname(os.path.abspath(path))).replace(os.sep, "/")
    js, bin_chunk = read_glb(path)
    js["images"] = [{"uri": f"{rel}/{t}", "mimeType": "image/webp"} for t in TEX]
    js["samplers"] = [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}]
    js["textures"] = [{"sampler": 0, "extensions": {"EXT_texture_webp": {"source": i}}} for i in (0, 1)]
    js["materials"] = [{"name": "facade_trim", "pbrMetallicRoughness": {
        "baseColorTexture": {"index": 0}, "metallicRoughnessTexture": {"index": 1},
        "metallicFactor": 1.0, "roughnessFactor": 1.0}}]
    for k in ("extensionsUsed", "extensionsRequired"):
        js[k] = sorted(set(js.get(k, [])) | {"EXT_texture_webp"})
    write_glb(path, js, bin_chunk)
    return path


def budget(path, max_tris=10000, max_bytes=250_000, max_draw_calls=1, max_materials=1):
    """Numbers read back from the exported glb; asserts the limits. No bpy needed."""
    js, _ = read_glb(path)
    prims = [p for m in js["meshes"] for p in m["primitives"]]
    assert all(p.get("mode", 4) == 4 for p in prims), "non-triangle primitive"
    tris = sum(js["accessors"][p["indices"]]["count"] // 3 for p in prims)
    glb = os.path.getsize(path)
    tex = [os.path.normpath(os.path.join(os.path.dirname(path), im["uri"])) for im in js.get("images", [])]
    assert all(os.path.exists(t) for t in tex), f"texture URI does not resolve: {tex}"
    b = {"triangles": tris, "bytes": glb, "bytes_with_texture": glb + sum(os.path.getsize(t) for t in tex),
         "draw_calls": len(prims), "materials": len(js.get("materials", []))}
    assert tris <= max_tris and glb <= max_bytes and len(prims) <= max_draw_calls \
        and b["materials"] <= max_materials, f"over budget: {b}"
    assert "KHR_draco_mesh_compression" in js.get("extensionsUsed", []), "draco missing"
    return b


def write_meta(out_dir, code, outlines, height_m, bud, refs, **extra):
    """Write meta.json next to the glb (schema: models/_tools/TEMPLATE.md); returns the dict."""
    meta = {"building": code, "centroid_latlon": outlines["centroid_latlon"], "height_m": round(height_m, 2),
            **bud, "texture_px": [TRIM["size"], [s // 4 for s in TRIM["size"]]],
            "trim": "models/_shared/facade_trim.json (v2, 1024x2048)", "refs": refs,
            "osm": (outlines.get("osm") or {}).get("id"), **extra}
    with open(os.path.join(out_dir, "meta.json"), "w") as f:
        json.dump(meta, f, indent=2)
    return meta


# -------------------------------------------------------------------- camera ----
# camera fit and render helpers live in modelcam.py; re-exported so mk.fit_camera etc. keep working
from modelcam import (euler_matrix, look_euler, project, _dlt_guess, fit_camera,  # noqa: F401,E402
                      render_setup, render, overview_cam)  # noqa: F401,E402


# ---------------------------------------------------------------- self-check ----
def _selfcheck():
    sq = [(0, 0), (10, 0), (10, 10), (0, 10)]
    r = ring([(0, 0), (0, 10), (10, 10), (10, 0), (0, 0)])
    assert area(sq) > 0 and area(r) > 0 and len(r) == 4
    inner = offset_ring(sq, -1)
    assert np.allclose(sorted(inner), sorted([(1, 1), (9, 1), (9, 9), (1, 9)])), inner
    true = (-60.0, 80.0, 1.7, *look_euler((-60, 80, 1.7), (0, 0, 12)), 32.0)
    rng = np.random.default_rng(1)
    world = np.column_stack([rng.uniform(-20, 20, 10), rng.uniform(-20, 20, 10), rng.uniform(0, 25, 10)])
    px = project(true, world, (640, 427)) + rng.normal(0, 0.3, (10, 2))
    for guess in (None, ((-50, 70, 5), (0, 0, 10), 40.0)):
        fit = fit_camera(world, px, (640, 427), guess)
        assert fit["rms_px"] < 1.0 and np.allclose(fit["loc"], true[:3], atol=1.5) and abs(fit["lens"] - 32) < 1.5, fit
    print("modelkit self-check ok", {k: np.round(v, 2).tolist() for k, v in fit.items()})


if __name__ == "__main__":
    _selfcheck()
