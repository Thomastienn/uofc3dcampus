"""Shared kit of the interior props: palette, Mesh, materials, glTF export, budget check, preview renders.

Every build script here and in <area>/build.py imports it as `bi`, adds its own colours to COL and calls
finish(), export() and check() per prop. The output format is described in build_interior.py.
"""

import json
import math
import os
import struct
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "_tools"))
from modelcam import pick_device  # noqa: E402  (importing it also takes this build's turn)


def lin(v):
    return (v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


# sRGB hex from REFERENCE.md "Common palette"
PALETTE = {
    "frame": "4A4D50",      # hollow-metal frame paint
    "leaf": "C9C4B8",       # painted hollow-metal leaf
    "steel": "B5B8BA",      # stainless #4 brushed
    "steel_dk": "8E9295",   # stainless in shade: elevator door edges, reveals
    "chrome": "B8B8B5",     # hardware 626
    "alu": "A9ACAE",        # clear anodized entrance frame
    "white": "F4F4F2",      # sign field / pictograms
    "dark": "54585A",       # Pantone 425C sign field
    "mid": "9EA2A2",        # Pantone 422C brackets
    "red": "DA291C",        # Pantone 485C badge
    "green": "237F52",      # exit sign field
    "housing": "ECECEA",    # exit sign housing
    "led": "FF3B30",        # call button LEDs
    "amber": "FFB000",      # floor indicator digits
    "black": "1A1A1A",      # indicator face, door gaps
    "concrete": "B9BBB6",   # square board-form column
    "column": "EDEDEA",     # round painted column
    "glass": "FFFFFF",      # glass faces: tint comes from the glass material
}
COL = {k: (*[lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0) for k, h in PALETTE.items()}
GLASS = (0x9F / 255, 0xC4 / 255, 0xC8 / 255)


class Mesh:
    """One bmesh; faces carry a corner colour and a material slot (0 opaque, 1 glass)."""

    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.float_color.new("Col")

    def face(self, pts, colour, facing, mat=0, smooth=False):
        f = self.bm.faces.new([self.bm.verts.new(p) for p in pts])
        f.normal_update()
        if f.normal.dot(Vector(facing)) < 0:
            f.normal_flip()
        f.material_index, f.smooth = mat, smooth
        for lp in f.loops:
            lp[self.col] = COL[colour]
        return f

    def box(self, x0, x1, y0, y1, z0, z1, colour, skip=(), mat=0):
        """Axis box; skip: faces to leave out, any of '-x', '+x', '-y', '+y', '-z', '+z'."""
        sides = {
            "-x": ([(x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)], (-1, 0, 0)),
            "+x": ([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], (1, 0, 0)),
            "-y": ([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], (0, -1, 0)),
            "+y": ([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], (0, 1, 0)),
            "-z": ([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], (0, 0, -1)),
            "+z": ([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], (0, 0, 1)),
        }
        for k, (pts, n) in sides.items():
            if k not in skip:
                self.face(pts, colour, n, mat)

    def decal(self, pts2d, y, colour, side, mat=0):
        """Flat polygon in the plane y (xz points), facing -Y (side=-1) or +Y (side=1)."""
        self.face([(x, y, z) for x, z in pts2d], colour, (0, side, 0), mat)

    def disc(self, cx, cz, r, y, colour, side, n=8):
        self.decal([(cx + r * math.cos(2 * math.pi * i / n), cz + r * math.sin(2 * math.pi * i / n)) for i in range(n)], y, colour, side)


def rect(x0, x1, z0, z1):
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


# ------------------------------------------------------------------- pipeline ----
def materials():
    """interior: white x vertex colour, opaque; interior_glass: tinted, alpha 0.3, two-sided."""
    mat = bpy.data.materials.new("interior")
    mat.use_backface_culling = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.6
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    glass = bpy.data.materials.new("interior_glass")
    glass.use_backface_culling = False
    glass.surface_render_method = "BLENDED"
    g = glass.node_tree.nodes["Principled BSDF"]
    g.inputs["Base Color"].default_value = (*[lin(c) for c in GLASS], 1)
    g.inputs["Alpha"].default_value = 0.3
    g.inputs["Roughness"].default_value = 0.1
    return mat, glass


def finish(M, name, mats):
    bm = M.bm
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.color_attributes.active_color_name = "Col"
    for m in mats:
        mesh.materials.append(m)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def export(obj, path):
    """Same glTF settings as models/_transit/build_ctrain.py."""
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_apply=True,
        export_yup=True, export_image_format="NONE", export_vertex_color="NAME", export_vertex_color_name="Col",
        export_all_vertex_colors=False,
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=10,
        export_draco_texcoord_quantization=16, export_draco_color_quantization=8)


def check(path, max_tris=2000):
    """Read the glb back: budget, no textures, materials named as the viewer expects; returns stats."""
    data = open(path, "rb").read()
    js = json.loads(data[20:20 + struct.unpack("<I", data[12:16])[0]])
    prims = [p for m in js["meshes"] for p in m["primitives"]]
    acc = js["accessors"]
    tris = sum(acc[p["indices"]]["count"] // 3 for p in prims)
    lo = [min(acc[p["attributes"]["POSITION"]]["min"][i] for p in prims) for i in range(3)]
    hi = [max(acc[p["attributes"]["POSITION"]]["max"][i] for p in prims) for i in range(3)]
    names = [js["materials"][p["material"]]["name"] for p in prims]
    rep = {"triangles": tris, "bytes": len(data), "materials": names,
           "min": [round(v, 3) for v in lo], "max": [round(v, 3) for v in hi]}
    assert len(js["meshes"]) == 1 and not js.get("textures") and not js.get("images"), rep
    assert set(names) <= {"interior", "interior_glass"} and all("COLOR_0" in p["attributes"] for p in prims), rep
    assert "KHR_draco_mesh_compression" in js.get("extensionsUsed", []), rep
    assert tris <= max_tris and len(data) < 60_000, f"over budget: {rep}"
    assert -0.01 < lo[1] < 2.5, f"origin not at the floor: {rep}"
    if any(n == "interior_glass" for n in names):
        assert js["materials"][names.index("interior_glass")].get("alphaMode") == "BLEND", rep
    return rep


def render_setup():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    pick_device(scene)
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 480, 480
    scene.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("w")
    world.color = (0.55, 0.58, 0.62)
    scene.world = world
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 3.0
    sun.rotation_euler = (0.8, 0.2, -0.5)            # from front-left (-X, -Y), above
    scene.collection.objects.link(sun)
    gm = bpy.data.meshes.new("floor")
    gm.from_pydata([(-5, -5, 0), (5, -5, 0), (5, 5, 0), (-5, 5, 0)], [], [(0, 1, 2, 3)])
    gmat = bpy.data.materials.new("floor")
    gmat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.35, 0.33, 0.3, 1)
    gm.materials.append(gmat)
    scene.collection.objects.link(bpy.data.objects.new("floor", gm))
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    return cam


def render(cam, path, loc, tgt, lens=50):
    cam.location = loc
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = lens
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
