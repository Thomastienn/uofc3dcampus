"""Inside Blender: photograph the saved world (sky only) as seen by the camera and as seen by surfaces.
blender.sh out/city.blend -P w4_sky.py"""
import math
from pathlib import Path
import bpy
import numpy as np

DATA = Path(__file__).resolve().parents[1] / "data"
sc = bpy.context.scene
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
cam = bpy.data.objects.new("pano", bpy.data.cameras.new("pano")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = "PANO"; cam.data.panorama_type = "EQUIRECTANGULAR"; cam.rotation_euler = (math.pi / 2, 0, 0)  # image centre looks along +y
sc.cycles.device = "CPU"; sc.cycles.samples = 4; sc.cycles.use_denoising = False; sc.view_layers[0].use_pass_combined = True
sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_depth = "32"; sc.render.resolution_percentage = 100


def shoot(w, name):
    sc.render.resolution_x, sc.render.resolution_y = w, w // 2; p = str(DATA / f"{name}.exr"); sc.render.filepath = p
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(p); im.colorspace_settings.name = "Non-Color"; a = np.empty(len(im.pixels), "f4"); im.pixels.foreach_get(a)
    a = a.reshape(w // 2, w, 4)[::-1, :, :3]; Path(p).unlink(); print(name, a.shape, a.min(), a.max(), a.mean((0, 1)), flush=True); return a


cam_sky = shoot(8192, "cam")
nt = sc.world.node_tree; out = next(n for n in nt.nodes if n.type == "OUTPUT_WORLD"); mix = out.inputs[0].links[0].from_node
nt.links.new(mix.inputs[1].links[0].from_socket, out.inputs[0])  # the branch that lights surfaces
np.save(DATA / "lit_sky.npy", shoot(256, "lit"))


def r11g11b10(a):
    def f(x, m):  # unsigned float, 5 exponent bits, m mantissa bits
        x = np.clip(x, 0, 60000.).astype("f4"); h = x.astype("<f2").view("<u2").astype("u4"); return h >> (10 - m)
    return f(a[..., 0], 6) | f(a[..., 1], 6) << 11 | f(a[..., 2], 5) << 22


up = cam_sky[:2112]  # sky down to 3 degrees below the horizon; the land covers the rest
with open(DATA / "sky.r11", "wb") as fh:
    lv = [(8192, 2112)]
    while True:
        r11g11b10(up).astype("<u4").tofile(fh)
        if up.shape[0] <= 33:
            break
        up = (up[::2, ::2] + up[1::2, ::2] + up[::2, 1::2] + up[1::2, 1::2]) / 4; lv.append((up.shape[1], up.shape[0]))
print("sky levels", lv)
