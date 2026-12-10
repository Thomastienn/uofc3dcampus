"""Blender side of the remodel kit: library PBR materials, LOD collections, per-tier export
(Draco, one primitive per material, external webp textures), budgets, meta.json, .blend source,
renders. Geometry helpers live in archgeo.py and are re-exported here. Recipe: REMODEL.md.

    import sys; sys.path.insert(0, "/abs/models/_tools"); import archkit as ak
    K = ak.Kit()
    ak.prism(K, ring, 0, 8, "cf_brick_red", "cf_roof_gravel")
    meta = ak.run(K, "CODE", "/abs/models/CODE", outlines)
"""

import json
import os
from collections import defaultdict

import numpy as np

import modelkit as mk
from archgeo import *  # noqa: F401,F403  (the geometry API: Kit, Wall, walls, punched, curtain, ...)
from archshapes import *  # noqa: F401,F403  (circle, half_round, stadium, loft, dome, vault, cylinder, ...)
from archcams import overview, sv_cam  # noqa: F401
from archentry import entrance, rod  # noqa: F401

try:
    import bmesh
    import bpy
except ImportError:
    bpy = bmesh = None

LIB_DIR = os.path.join(mk.SHARED, "materials")
LIB = json.load(open(os.path.join(LIB_DIR, "library.json")))["materials"]
TIERS = {"lo": ("lo_only", "lo"), "md": ("lo", "md"), "hi": ("lo", "md", "hi")}
LIMITS = {"hi": (30_000, 8), "md": (12_000, 8), "lo": (3_000, 3)}     # triangles, materials (= draw calls)
MAX_BYTES = 400_000


def srgb(hexcol):
    """'#rrggbb' -> linear rgb (glTF factors, Blender colours)."""
    return [mk.lin(int(hexcol[i:i + 2], 16) / 255) for i in (1, 3, 5)]


def reset():
    """Empty the open .blend, collections included."""
    mk.reset()
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)


# ------------------------------------------------------------ materials ----
def material(name):
    """Library material as Principled BSDF: (texture x factor) x vertex colour 'Col', normal map."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    d = LIB[name]
    mat = bpy.data.materials.new(name)
    mat.use_backface_culling = True
    col = (*srgb(d["color"]), 1.0)
    mat.diffuse_color = col
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Metallic"].default_value = d["metallic"]
    bsdf.inputs["Roughness"].default_value = d["roughness"]

    def multiply(a, b):
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
        mix.inputs["Factor"].default_value = 1.0
        sa, sb = [s for s in mix.inputs if s.type == "RGBA"][:2]
        for sock, v in ((sa, a), (sb, b)):
            if isinstance(v, tuple):
                sock.default_value = v
            else:
                nt.links.new(v, sock)
        return [s for s in mix.outputs if s.type == "RGBA"][0]

    def image(f, data=False):
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = bpy.data.images.load(os.path.join(LIB_DIR, f), check_existing=True)
        if data:
            node.image.colorspace_settings.name = "Non-Color"
        return node

    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    base = multiply(image(d["base"]).outputs["Color"], col) if "base" in d else col
    nt.links.new(multiply(base, vc.outputs["Color"]), bsdf.inputs["Base Color"])
    if "normal" in d:
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nt.links.new(image(d["normal"], True).outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def set_uvs(me, tile):
    """World-scale box projection: walls u = metres along the face, v = z; tops/bottoms u = x, v = y.
    Divided by the material's tile_m, so the texture repeats at real size on any face."""
    nv, nl, npo = len(me.vertices), len(me.loops), len(me.polygons)
    co, vi = np.empty(nv * 3), np.empty(nl, np.int64)
    pn, start, tot = np.empty(npo * 3), np.empty(npo, np.int64), np.empty(npo, np.int64)
    me.vertices.foreach_get("co", co)
    me.loops.foreach_get("vertex_index", vi)
    me.polygons.foreach_get("normal", pn)
    me.polygons.foreach_get("loop_start", start)
    me.polygons.foreach_get("loop_total", tot)
    assert np.all(np.diff(start) > 0), "loops not in polygon order"
    p, ln = co.reshape(-1, 3)[vi], np.repeat(pn.reshape(-1, 3), tot, 0)
    t = np.stack([-ln[:, 1], ln[:, 0]], 1)
    t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12
    top = np.abs(ln[:, 2]) > 0.7
    uv = np.stack([np.where(top, p[:, 0], (p[:, :2] * t).sum(1)), np.where(top, p[:, 1], p[:, 2])], 1)
    me.uv_layers["UVMap"].data.foreach_set("uv", (uv / tile).ravel())


# ---------------------------------------------------------------- scene ----
def to_blender(K):
    """One object '<tag>.<material>' per Kit part, in collection LOD_<tag>."""
    scene = bpy.context.scene
    for tag in TAGS:
        if any(t == tag for t, _ in K.parts) and f"LOD_{tag}" not in bpy.data.collections:
            scene.collection.children.link(bpy.data.collections.new(f"LOD_{tag}"))
    for (tag, mat), faces in sorted(K.parts.items()):
        verts = [p for f in faces for p in f]
        polys, i = [], 0
        for f in faces:
            polys.append(range(i, i + len(f)))
            i += len(f)
        me = bpy.data.meshes.new(f"{tag}.{mat}")
        me.from_pydata(verts, [], polys)
        me.uv_layers.new(name="UVMap")
        col = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
        tint = K.tint.get(mat, (1, 1, 1))
        shades = K.cols.get((tag, mat), [])
        shades = shades + [(1, 1, 1)] * (len(faces) - len(shades))    # faces appended to K.parts directly
        rgba = [[mk.lin(t * s) for t, s in zip(tint, sh)] + [1.0] for sh in shades]
        col.data.foreach_set("color", np.repeat(np.array(rgba, np.float32), [len(f) for f in faces], 0).ravel())
        me.color_attributes.active_color_name = "Col"
        me.materials.append(material(mat))
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bm.to_mesh(me)
        bm.free()
        set_uvs(me, LIB[mat].get("tile_m", 1.0))
        bpy.data.collections[f"LOD_{tag}"].objects.link(bpy.data.objects.new(me.name, me))


def show_tier(tier):
    """Include only the LOD collections a tier draws (None: exclude them all)."""
    for lc in bpy.context.view_layer.layer_collection.children:
        if lc.name.startswith("LOD_"):
            lc.exclude = tier is None or lc.name[4:] not in TIERS[tier]


def save_blend(path):
    """Save the editable source: LOD collections, named objects, library materials with relative
    texture paths (nothing packed). Call before export/render so their temporaries are not saved."""
    for im in bpy.data.images:
        if im.filepath and not im.filepath.startswith("//"):
            im.filepath = "//" + os.path.relpath(bpy.path.abspath(im.filepath), os.path.dirname(path)).replace(os.sep, "/")
    bpy.context.preferences.filepaths.save_version = 0         # no <CODE>.blend1 backups
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)


# --------------------------------------------------------------- export ----
def tier_object(tier, lo_merge):
    """Merge a tier into one temporary object, one material slot per material (lo: lo_merge
    renames materials, e.g. {"cf_trim_dark": "cf_brick_red"}, to stay within 3)."""
    groups = defaultdict(list)
    for tag in TIERS[tier]:
        for o in getattr(bpy.data.collections.get(f"LOD_{tag}"), "objects", []):
            m = o.data.materials[0].name
            groups[lo_merge.get(m, m) if tier == "lo" else m].append(o)
    tmp = bpy.data.collections.new("_export")
    bpy.context.scene.collection.children.link(tmp)
    show_tier(None)
    parts = []
    for m, objs in sorted(groups.items()):
        bm = bmesh.new()
        for o in objs:
            bm.from_mesh(o.data)                       # appends
        me = bpy.data.meshes.new(f"_export.{m}")
        bm.to_mesh(me)
        bm.free()
        me.materials.append(material(m))
        set_uvs(me, LIB[m].get("tile_m", 1.0))          # lo_merge may change the tile size
        ob = bpy.data.objects.new(me.name, me)
        tmp.objects.link(ob)
        parts.append(ob)
    bpy.ops.object.select_all(action="DESELECT")
    for ob in parts:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    parts[0].name = parts[0].data.name = tier
    return parts[0]


def gltf_materials(js, glb_dir):
    """Replace exported materials by their library definition (same name = same factors everywhere);
    textures are relative URIs into models/_shared/materials/, EXT_texture_webp, repeat."""
    rel = os.path.relpath(LIB_DIR, glb_dir).replace(os.sep, "/")
    files = []

    def tex(f):
        if f not in files:
            files.append(f)
        return {"index": files.index(f)}

    mats = []
    for m in js["materials"]:
        d = LIB[m["name"]]
        pbr = {"baseColorFactor": [*srgb(d["color"]), 1.0], "metallicFactor": d["metallic"], "roughnessFactor": d["roughness"]}
        out = {"name": m["name"], "pbrMetallicRoughness": pbr}
        if "base" in d:
            pbr["baseColorTexture"] = tex(d["base"])
            out["normalTexture"] = tex(d["normal"])
        mats.append(out)
    js["materials"] = mats
    for k in ("images", "textures", "samplers"):
        js.pop(k, None)
    ext = {e for e in js.get("extensionsUsed", []) if not e.startswith("KHR_materials") and e != "KHR_texture_transform"}
    if files:
        js["images"] = [{"uri": f"{rel}/{f}", "mimeType": "image/webp"} for f in files]
        js["samplers"] = [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}]
        js["textures"] = [{"sampler": 0, "extensions": {"EXT_texture_webp": {"source": i}}} for i in range(len(files))]
        ext.add("EXT_texture_webp")
    js["extensionsUsed"] = sorted(ext)
    js["extensionsRequired"] = sorted(ext & {"EXT_texture_webp", "KHR_draco_mesh_compression"})


def export_tier(tier, path, lo_merge=None, ao=True):
    """Write one tier glb (AO baked into COLOR_0 on the merged tier, so lower tiers are not shaded
    by detail they do not have). The source objects are untouched."""
    ob = tier_object(tier, lo_merge or {})
    if ao:
        mk.bake_ao(ob)
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
        export_image_format="NONE", export_vertex_color="NAME", export_vertex_color_name="Col",
        export_all_vertex_colors=False, export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=10, export_draco_texcoord_quantization=16,
        export_draco_color_quantization=8)
    js, bin_chunk = mk.read_glb(path)
    gltf_materials(js, os.path.dirname(os.path.abspath(path)))
    mk.write_glb(path, js, bin_chunk)
    me = ob.data
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    bpy.data.collections.remove(bpy.data.collections["_export"])
    show_tier("hi")
    return path


def budget(path, tier):
    """mk.budget with the tier limits; also checks every texture URI resolves inside models/."""
    tris, mats = LIMITS[tier]
    b = mk.budget(path, tris, MAX_BYTES, mats, mats)
    js, _ = mk.read_glb(path)
    for im in js.get("images", []):
        f = os.path.normpath(os.path.join(os.path.dirname(path), im["uri"]))
        assert not os.path.relpath(f, mk.MODELS).startswith(".."), f"{im['uri']} is outside models/"
    b["materials"] = [m["name"] for m in js["materials"]]
    return b


# ------------------------------------------------------------- pipeline ----
def run(K, code, out, outlines, refs=0, lo_merge=None, cameras=None, render=True, ao=True, views=None, **extra):
    """Kit -> <CODE>.blend, <CODE>.glb (hi), <CODE>_md.glb, <CODE>_lo.glb, meta.json, renders/.
    cameras: name -> ((loc, target, lens) or mk.fit_camera dict, (w, h)), rendered to renders/<name>.png;
    "overview" (default ak.overview(K)) goes to renders/overview.jpg. views: view-only cameras, rendered
    to renders/view_only/<name>.png only when named in env MK_CAMS=name1,name2 (which also limits
    `cameras` to those names). Raises if over budget."""
    reset()
    to_blender(K)
    show_tier("hi")                                # the .blend opens on the hi tier
    save_blend(os.path.join(out, f"{code}.blend"))
    buds = {}
    for tier in ("hi", "md", "lo"):
        f = os.path.join(out, f"{code}.glb" if tier == "hi" else f"{code}_{tier}.glb")
        buds[tier] = {"file": os.path.basename(f), **budget(export_tier(tier, f, lo_merge, ao), tier)}
    height = K.top(TIERS["hi"])
    meta = {"building": code, "centroid_latlon": outlines["centroid_latlon"], "height_m": round(height, 2),
            **{k: v for k, v in buds["hi"].items() if k != "file"},
            "lods": {t: buds[t] for t in ("md", "lo")}, "kit": "archkit (models/_tools/REMODEL.md)",
            "refs": refs, "osm": (outlines.get("osm") or {}).get("id"), **extra}
    with open(os.path.join(out, "meta.json"), "w") as f:
        json.dump(meta, f, indent=2)
    want = set(filter(None, os.environ.get("MK_CAMS", "").split(","))) or None
    cams = {"overview": (overview(K), (640, 480)), **(cameras or {})}
    todo = [(n, c, "overview.jpg" if n == "overview" else f"{n}.png") for n, c in cams.items() if not want or n in want]
    todo += [(n, c, f"view_only/{n}.png") for n, c in (views or {}).items() if want and n in want]
    if render:
        show_tier("hi")
        mk.render_setup()
        fmt = bpy.context.scene.render.image_settings
        for name, (cam, size), f in todo:
            fmt.file_format, fmt.quality = ("JPEG", 85) if f.endswith(".jpg") else ("PNG", fmt.quality)
            mk.render(os.path.join(out, "renders", f), cam, size)
    return meta
