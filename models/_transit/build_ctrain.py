"""Low-poly Calgary CTrain Siemens S200 car (one double-ended, single-articulated car).

    flatpak run org.blender.Blender -b --factory-startup --python models/_transit/build_ctrain.py

Writes models/_transit/ctrain.glb (one mesh, one white material, vertex colours COLOR_0, Draco)
and renders/ctrain_oblique.png + renders/ctrain_side.png.
Blender frame: +X along the car, +Y across, +Z up, z=0 top of rail. glTF export turns it
into three.js: length +X, width Z, Y up. Sources: SOURCES.md.
"""

import json
import os
import struct

import bmesh
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "ctrain.glb")

# ------------------------------------------------------------------ dimensions ----
L_COUPLERS = 25.8   # m, length over couplers: Siemens Calgary S200 data sheet
HALF_BODY = 12.35   # m, half carbody length; couplers stick ~0.55 m out (estimated from photos)
WIDTH = 2.654       # m, carbody width: Siemens data sheet
FLOOR = 0.99        # m, high floor above top of rail: Siemens data sheet
ROOF = 3.40         # m, carbody roof; folded pantograph top 3.854 m (data sheet), roof from photos
PANTO_TOP = 3.854   # m, height with pantograph locked down: Siemens data sheet
WHEELBASE = 1.8     # m, truck wheelbase: Siemens data sheet
GAUGE = 1.435       # m, track gauge: Siemens data sheet
DOOR_W = 1.3        # m, door leaf pair width, estimated from photos
DOORS_X = (1.8, 7.0)  # m, door centres from car centre on each half (4 doors per side: data sheet)
TRUCK_X = 9.3       # m, power truck centre from car centre (estimated from photos)
W2 = WIDTH / 2


def lin(v):
    return (v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


# sRGB palette read off reference photos
PALETTE = {
    "red": (0.78, 0.09, 0.13),      # Calgary Transit red: lower stripe, cab hood, front corners
    "white": (0.92, 0.92, 0.90),    # belt band under the windows
    "silver": (0.62, 0.63, 0.65),   # lower skirt panel
    "glass": (0.05, 0.06, 0.08),    # black window band + windscreen
    "door": (0.22, 0.23, 0.25),     # door leaves (dark grey, lighter than glass)
    "roof": (0.72, 0.73, 0.74),     # light grey roof
    "black": (0.07, 0.07, 0.07),    # underframe, front lower nose, bogies, couplers, bellows
    "hvac": (0.50, 0.51, 0.53),     # roof HVAC housings
    "panto": (0.16, 0.16, 0.18),    # pantograph
}
COL = {k: (*[lin(c) for c in v], 1.0) for k, v in PALETTE.items()}

# Half cross-section (|y|, z), bottom to roof edge; band i = between point i and i+1.
PROFILE = [(1.22, 0.35), (1.30, 0.85), (W2, 1.20), (W2, 1.60), (1.30, 3.05), (1.20, 3.30), (0.95, ROOF)]
BANDS = ["silver", "red", "white", "glass", "glass", "roof"]   # side bands; then roof top
# Stations along +X (mirrored): (x, width scale, rake: x pull-back per z above window sill)
STATIONS = [(0.0, 0.88), (0.35, 1.0), (DOORS_X[0] - DOOR_W / 2, 1.0), (DOORS_X[0] + DOOR_W / 2, 1.0),
            (DOORS_X[1] - DOOR_W / 2, 1.0), (DOORS_X[1] + DOOR_W / 2, 1.0), (10.0, 1.0),
            (11.3, 1.0), (11.95, 1.0), (HALF_BODY, 0.86)]
RAKE = 0.22         # m, windscreen top sits this far behind the nose (photos)


def band_colour(xa, xb, band):
    """Colour of the side quad between stations xa < xb (|x|), band index (6 = roof top)."""
    if xa < 0.35:
        return "black"                                   # articulation bellows
    door = any(abs((xa + xb) / 2 - d) < DOOR_W / 2 for d in DOORS_X)
    if door and band in (1, 2, 3):
        return "door"
    if xa >= 11.95:                                     # cab corner: red frame, glass above
        return {0: "black", 1: "red", 2: "red", 3: "glass", 4: "glass"}.get(band, "red")
    if xa >= 10.0 and band >= 5:
        return "red"                                    # red cab hood over the roof
    if xa >= 11.3 and band == 2:
        return "red"                                    # red stripe sweeps up at the cab
    return BANDS[band] if band < 6 else "roof"


def ring(x, s, sign):
    """Closed loop of profile points at station x: right side bottom->top, left top->bottom."""
    nose = abs(x) >= HALF_BODY - 1e-6
    pts = []
    for y, z in PROFILE:
        dx = -RAKE * min(1.0, max(0.0, (z - 1.6) / (ROOF - 1.6))) if nose else 0.0
        pts.append((sign * (abs(x) + dx), -y * s, z))
    return pts + [(px, -py, pz) for px, py, pz in reversed(pts)]


class Mesh:
    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.float_color.new("Col")

    def face(self, pts, colour):
        f = self.bm.faces.new([self.bm.verts.new(p) for p in pts])
        for lp in f.loops:
            lp[self.col] = COL[colour]
        return f

    def hexa(self, c, colour):
        """8 corners, order: bottom (x0y0, x1y0, x1y1, x0y1), then top in the same order."""
        for q in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            self.face([c[i] for i in q], colour)

    def box(self, x0, x1, y0, y1, z0, z1, colour):
        self.hexa([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
                   (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], colour)


def build():
    M = Mesh()
    n = len(PROFILE)
    for sign in (1, -1):
        for (xa, sa), (xb, sb) in zip(STATIONS, STATIONS[1:]):
            ra, rb = ring(xa, sa, sign), ring(xb, sb, sign)
            loop = len(ra)
            for i in range(loop):             # side bands, roof top, bottom
                j = (i + 1) % loop
                if i < n - 1:
                    c = band_colour(xa, xb, i)
                elif i == n - 1:
                    c = band_colour(xa, xb, 6)
                elif i == loop - 1:
                    c = "black"
                else:
                    c = band_colour(xa, xb, loop - 2 - i)
                M.face([ra[i], rb[i], rb[j], ra[j]], c)
        # nose: horizontal strips between the left and right profile points
        front = ring(HALF_BODY, STATIONS[-1][1], sign)
        nose = ["black", "black", "black", "glass", "red", "red"]
        for i in range(n - 1):
            a, b = front[i], front[i + 1]
            M.face([a, b, front[-2 - i], front[-1 - i]], nose[i])
        M.box(sign * HALF_BODY - 0.05 * sign, sign * L_COUPLERS / 2, -0.30, 0.30, 0.45, 0.85, "black")
        # roof HVAC unit on each half
        M.box(sign * 6.2, sign * 8.6, -0.8, 0.8, ROOF - 0.02, ROOF + 0.30, "hvac")
    # trucks: two side frames (stand on the rail, z=0) + bolster
    for x in (-TRUCK_X, 0.0, TRUCK_X):
        hl = WHEELBASE / 2 + 0.45
        for y in (-GAUGE / 2 - 0.05, GAUGE / 2 + 0.05):
            M.box(x - hl, x + hl, y - 0.07, y + 0.07, 0.0, 0.75, "black")
        M.box(x - 0.35, x + 0.35, -GAUGE / 2, GAUGE / 2, 0.35, 0.60, "black")
    # pantograph (folded) on the +X half: base frame, slanted arm, collector head
    px = 3.0
    M.box(px - 0.9, px + 0.9, -0.6, 0.6, ROOF - 0.02, ROOF + 0.14, "hvac")
    arm = [(px - 0.8, -0.35, ROOF + 0.14), (px - 0.6, -0.35, ROOF + 0.14), (px - 0.6, 0.35, ROOF + 0.14),
           (px - 0.8, 0.35, ROOF + 0.14), (px + 0.9, -0.35, PANTO_TOP - 0.12), (px + 1.1, -0.35, PANTO_TOP - 0.12),
           (px + 1.1, 0.35, PANTO_TOP - 0.12), (px + 0.9, 0.35, PANTO_TOP - 0.12)]
    M.hexa(arm, "panto")
    M.box(px + 0.85, px + 1.15, -0.95, 0.95, PANTO_TOP - 0.12, PANTO_TOP, "panto")

    bm = M.bm
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("ctrain")
    bm.to_mesh(mesh)
    bm.free()
    mesh.color_attributes.active_color_name = "Col"
    mat = bpy.data.materials.new("ctrain")
    mat.use_backface_culling = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (1, 1, 1, 1)
    bsdf.inputs["Roughness"].default_value = 0.6
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("ctrain", mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def export(obj):
    """Same glTF settings as models/_tools/modelkit.export_glb, minus its texture rewrite."""
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=OUT, export_format="GLB", use_selection=True, export_apply=True,
        export_yup=True, export_image_format="NONE", export_vertex_color="NAME", export_vertex_color_name="Col",
        export_all_vertex_colors=False,
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=10,
        export_draco_texcoord_quantization=16, export_draco_color_quantization=8)


def check():
    """Read the glb back and assert the viewer contract."""
    data = open(OUT, "rb").read()
    jlen = struct.unpack("<I", data[12:16])[0]
    js = json.loads(data[20:20 + jlen])
    prims = [p for m in js["meshes"] for p in m["primitives"]]
    acc = js["accessors"]
    tris = sum(acc[p["indices"]]["count"] // 3 for p in prims)
    lo, hi = acc[prims[0]["attributes"]["POSITION"]]["min"], acc[prims[0]["attributes"]["POSITION"]]["max"]
    rep = {"triangles": tris, "bytes": len(data), "min": lo, "max": hi,
           "size_LxHxW": [round(hi[i] - lo[i], 3) for i in range(3)]}
    assert len(js["meshes"]) == 1 and len(prims) == 1, "one mesh, one primitive"
    assert len(js.get("materials", [])) == 1 and not js.get("textures") and not js.get("images"), "one material, no textures"
    assert "COLOR_0" in prims[0]["attributes"], "COLOR_0 missing"
    assert "KHR_draco_mesh_compression" in js.get("extensionsUsed", []), "draco missing"
    assert tris <= 1500 and len(data) < 60_000, f"over budget: {rep}"
    assert abs(lo[0] + hi[0]) < 0.01 and abs(lo[2] + hi[2]) < 0.01 and abs(lo[1]) < 0.01, f"frame off: {rep}"
    assert abs(hi[0] - lo[0] - L_COUPLERS) < 0.01, f"length off: {rep}"
    print("CTRAIN", json.dumps(rep))


def render(obj):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 768, 432
    scene.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("w")
    world.color = (0.55, 0.6, 0.65)
    scene.world = world
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 3.5
    sun.rotation_euler = (0.7, 0.3, 0.6)
    scene.collection.objects.link(sun)
    gm = bpy.data.meshes.new("ground")
    gm.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)])
    ground = bpy.data.objects.new("ground", gm)
    gmat = bpy.data.materials.new("ground")
    gmat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.12, 0.14, 0.1, 1)
    gm.materials.append(gmat)
    scene.collection.objects.link(ground)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    from mathutils import Vector
    shots = {"ctrain_oblique": ((22, -14, 9), (2.0, 0, 1.0), "PERSP", 35),
             "ctrain_side": ((0, -60, 1.9), (0, 0, 1.9), "ORTHO", 27.5)}
    for name, (loc, tgt, kind, k) in shots.items():
        cam.location = loc
        cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        cam.data.type = kind
        if kind == "ORTHO":
            cam.data.ortho_scale = k
        else:
            cam.data.lens = k
        scene.render.filepath = os.path.join(HERE, "renders", name + ".png")
        bpy.ops.render.render(write_still=True)


for block in list(bpy.data.objects):
    bpy.data.objects.remove(block)
car = build()
export(car)
check()
render(car)
