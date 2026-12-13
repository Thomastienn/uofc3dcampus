"""Stage 11, inside Blender: render a named camera at a stage. blender -b city.blend -P b11_render.py -- --cam hero --stage final --w 960"""
import argparse
import sys
from pathlib import Path
import bpy
sys.path.insert(0, str(Path(__file__).resolve().parent))
from config import CACHE, OUT, FULL_HALF, CAMERAS
from mathutils import Vector

ap = argparse.ArgumentParser()
ap.add_argument("--cam", default="hero"); ap.add_argument("--stage", default="final"); ap.add_argument("--w", type=int, default=960); ap.add_argument("--h", type=int, default=0)
ap.add_argument("--spp", type=int, default=64); ap.add_argument("--lod", default="core=2,sharp=2,mid=2,far=2"); ap.add_argument("--exp", type=float, default=.2); ap.add_argument("--tag", default="")
a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:])
sc = bpy.context.scene; pr = bpy.context.preferences.addons["cycles"].preferences
pr.compute_device_type = "OPTIX"; pr.get_devices()
for d in pr.devices:
    d.use = d.type == "OPTIX"
cy = sc.cycles; cy.device = "GPU"; cy.samples = a.spp; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02; cy.use_denoising = True; cy.denoiser = "OPENIMAGEDENOISE"; cy.denoising_use_gpu = True
cy.max_bounces = 6; cy.diffuse_bounces = 3; cy.glossy_bounces = 3; cy.transparent_max_bounces = 4; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 6
cy.use_light_tree = False; sc.world.cycles.sampling_method = "MANUAL"; sc.world.cycles.sample_map_resolution = 1024
lod = dict(x.split("=") for x in a.lod.split(","))  # 1 = full size; each step of 2 is a quarter of the memory
for im in bpy.data.images:
    nm = Path(im.filepath).name
    d = lod.get(nm.split("_")[1], "1") if nm.startswith("img_") else "2" if nm.startswith("water") else "1"
    if d != "1":
        im.filepath = str(CACHE / f"lod{d}" / nm)
sc.view_settings.exposure = a.exp - (1.1 if a.stage == "grey" else 0)
for c in a.cam.split(","):
    if c in CAMERAS:  # config wins over the saved file, so framing needs no rebuild
        p, q, f = CAMERAS[c]; o = bpy.data.objects[c]; o.location = p; o.rotation_euler = (Vector(q) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); o.data.lens = f
col = bpy.data.collections


def cull(cam):
    """Delete tiles and tree points outside this camera's view. The file on disk is untouched."""
    import math
    import numpy as np
    M = cam.matrix_basis; pos = np.array(M.translation); fwd = np.array(M.to_3x3() @ Vector((0, 0, -1)))
    half = math.atan(18 / cam.data.lens * math.hypot(1, (a.h or a.w * 9 / 16) / a.w)) + .03

    def seen(c, r):
        v = c - pos; d = np.linalg.norm(v, axis=-1)
        ang = np.arccos(np.clip(v @ fwd / np.maximum(d, 1e-6), -1, 1))
        return (d < r + 350) | (ang < half + np.arcsin(np.clip(r / np.maximum(d, 1e-6), 0, 1)))  # 350 m: casters just out of frame
    gone = 0
    for n in ("Ground", "Buildings inner", "Buildings outer"):
        for o in list(col[n].objects):
            b = np.array(o.bound_box)
            if not seen(b.mean(0), np.linalg.norm(b.max(0) - b.min(0)) / 2):
                me = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me); gone += 1
    for o in [*col["Trees"].objects]:
        me = o.data; k = len(me.vertices); co = np.empty(k * 3, "f4"); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); m = seen(co, 25.)
        new = bpy.data.meshes.new(me.name); new.vertices.add(int(m.sum())); new.vertices.foreach_set("co", co[m].ravel())
        for nm, ty, f, w, dt in (("scl", "FLOAT_VECTOR", "vector", 3, "f4"), ("rot", "FLOAT", "value", 1, "f4"), ("idx", "INT", "value", 1, "i4")):
            x = np.empty(k * w, dt); me.attributes[nm].data.foreach_get(f, x); new.attributes.new(nm, ty, "POINT").data.foreach_set(f, x.reshape(k, w)[m].ravel())
        o.data = new; print(o.name, k, "->", int(m.sum()))
    print("culled tiles", gone, "left", sum(len(col[n].objects) for n in ("Ground", "Buildings inner", "Buildings outer")), flush=True)


assert "," not in a.cam, "one camera per run: culling is destructive"
cull(bpy.data.objects[a.cam])


def flat_mat(name, rgb, img=None):
    m = bpy.data.materials.new(name); t = m.node_tree; b = next(n for n in t.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Roughness"].default_value = .9
    if img:
        g = t.nodes.new("ShaderNodeNewGeometry"); mp = t.nodes.new("ShaderNodeMapping"); i = t.nodes.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(str(CACHE / img[0])); i.extension = "EXTEND"
        mp.inputs["Location"].default_value = (.5, .5, 0); mp.inputs["Scale"].default_value = (.5 / img[1], .5 / img[1], 0)
        t.links.new(g.outputs["Position"], mp.inputs[0]); t.links.new(mp.outputs[0], i.inputs[0]); t.links.new(i.outputs[0], b.inputs["Base Color"])
    return m


def put(o, m):
    o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set("material_index", [0] * len(o.data.polygons))


if a.stage in ("grey", "flat", "map"):
    W = sc.world.node_tree; W.nodes.clear(); bg = W.nodes.new("ShaderNodeBackground"); bg.inputs[0].default_value = (.62, .74, .88, 1); bg.inputs[1].default_value = .7; W.links.new(bg.outputs[0], W.nodes.new("ShaderNodeOutputWorld").inputs[0])
    if a.stage == "grey":
        col["Trees"].hide_render = True
    g = flat_mat("g", (.55, .55, .55)); wl = flat_mat("wl", (.72, .69, .64)); rf = flat_mat("rf", (.50, .47, .44)); hr = flat_mat("hr", (.34, .27, .23))
    go = flat_mat("go", (1, 1, 1), ("flat_mid.png", FULL_HALF))
    for o in [*col["Buildings inner"].objects, *col["Buildings outer"].objects]:
        put(o, g if a.stage == "grey" else (hr if "houseroof" in o.name or "outroof" in o.name else rf if "roof" in o.name or "gravel" in o.name else wl))
    if a.stage != "map":
        for o in col["Ground"].objects:
            put(o, g if a.stage == "grey" else go)
r = sc.render; r.resolution_x = a.w; r.resolution_y = a.h or round(a.w * 9 / 16); r.resolution_percentage = 100; r.image_settings.file_format = "PNG"; r.use_persistent_data = False
for c in a.cam.split(","):
    sc.camera = bpy.data.objects[c]; r.filepath = str(OUT / f"{c}_{a.stage}{a.tag}.png"); bpy.ops.render.render(write_still=True); print("wrote", r.filepath, flush=True)
