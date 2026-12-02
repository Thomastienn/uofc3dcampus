"""Low-poly interior props for the viewer, from REFERENCE.md (UCalgary design standards).

    flatpak run org.blender.Blender -b --factory-startup --python models/_interior/build_interior.py

Writes models/_interior/<name>.glb for door, entrance, elevator, pillar_square, pillar_round and
washroom_sign, plus renders/<name>.png. Like models/_transit/ctrain.glb: vertex colours (COLOR_0),
Draco, no textures; one opaque material "interior" shared by every prop, and a second
"interior_glass" (transparent) only where there is glass. Atlas decals are modelled as flat quads.
Blender frame: +X across the prop (prop w), -Y = front = glTF/three.js +Z, +Z up, origin at the
floor. Fronts: door = corridor side, entrance = outside, elevator = lobby, sign = either side.
"""

import json
import math
import os
import struct

import bmesh
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))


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


# ------------------------------------------------------------------------ props ----
LEAF_W, LEAF_H, LEAF_T = 0.915, 2.134, 0.044   # UCalgary standard leaf [U 5.5]
UNDERCUT, CLEAR, FACE, FRAME_D = 0.010, 0.003, 0.050, 0.15


def door(M):
    """Single interior door: pressed-steel frame, painted leaf (stop on the room side), lite, levers, kick plate."""
    hw = LEAF_W / 2 + CLEAR                         # half opening
    top = LEAF_H + CLEAR
    for s in (-1, 1):                               # jambs
        M.box(min(s * hw, s * (hw + FACE)), max(s * hw, s * (hw + FACE)), -FRAME_D / 2, FRAME_D / 2, 0, top + FACE, "frame", skip=("-z",))
    M.box(-hw, hw, -FRAME_D / 2, FRAME_D / 2, top, top + FACE, "frame", skip=("-x", "+x", "+z"))
    # leaf, closed against the stop near the room side (+Y): the corridor sees a 0.1 m frame reveal
    y0, y1 = FRAME_D / 2 - 0.005 - LEAF_T, FRAME_D / 2 - 0.005
    x0, x1, z0, z1 = -LEAF_W / 2, LEAF_W / 2, UNDERCUT, LEAF_H
    lx0, lx1, lz0, lz1 = x1 - 0.15 - 0.15, x1 - 0.15, 1.10, 1.85   # vision lite 0.15 x 0.75, 150 mm off the latch edge
    M.box(x0, x1, y0, y1, z0, lz0, "leaf", skip=("+z",))
    M.box(x0, x1, y0, y1, lz1, z1, "leaf", skip=("-z",))
    M.box(x0, lx0, y0, y1, lz0, lz1, "leaf", skip=("-z", "+z"))
    M.box(lx1, x1, y0, y1, lz0, lz1, "leaf", skip=("-z", "+z"))
    for z in (lz0, lz1):                            # lite sill and head inside the hole
        M.face([(lx0, y0, z), (lx1, y0, z), (lx1, y1, z), (lx0, y1, z)], "leaf", (0, 0, 1 if z == lz0 else -1))
    M.face([(lx0, (y0 + y1) / 2, lz0), (lx1, (y0 + y1) / 2, lz0), (lx1, (y0 + y1) / 2, lz1), (lx0, (y0 + y1) / 2, lz1)], "glass", (0, -1, 0), mat=1)
    # lever handles, satin chrome, both faces, latch side (+X), centre 1.0 m
    for s, yf in ((-1, y0), (1, y1)):
        M.box(0.36, 0.42, min(yf, yf + s * 0.012), max(yf, yf + s * 0.012), 0.96, 1.04, "chrome", skip=("-y" if s > 0 else "+y",))
        M.box(0.27, 0.41, min(yf + s * 0.05, yf + s * 0.07), max(yf + s * 0.05, yf + s * 0.07), 0.99, 1.01, "chrome")
        M.box(0.38, 0.40, min(yf + s * 0.012, yf + s * 0.05), max(yf + s * 0.012, yf + s * 0.05), 0.99, 1.01, "chrome", skip=("-y", "+y"))
    # stainless kick plate on the push (corridor) side
    M.decal(rect(x0 + 0.025, x1 - 0.025, z0 + 0.01, z0 + 0.26), y0 - 0.001, "steel", -1)


def entrance():
    """Exterior pair: wide-stile clear-anodized aluminium leaves (SL-15) in one frame with a
    centre mullion, panic bars inside, D-pulls outside (-Y), green running-man exit sign above
    the head on the inside. Returns the mesh."""
    M = Mesh()
    mul = 0.025                                     # half mullion
    lx = mul + CLEAR + LEAF_W / 2                   # leaf centre |x|
    jx = mul + 2 * CLEAR + LEAF_W                   # inner face of the outer jambs
    top = LEAF_H + CLEAR
    d = FRAME_D / 2
    for x0, x1 in ((-jx - FACE, -jx), (-mul, mul), (jx, jx + FACE)):
        M.box(x0, x1, -d, d, 0, top, "alu", skip=("-z", "+z"))
    M.box(-jx - FACE, jx + FACE, -d, d, top, top + 0.10, "alu")
    t = LEAF_T / 2
    for s in (-1, 1):
        cx = s * lx
        x0, x1 = cx - LEAF_W / 2, cx + LEAF_W / 2
        st = 0.125                                   # stiles; rails: top 0.25, mid and bottom 0.30
        M.box(x0, x0 + st, -t, t, UNDERCUT, LEAF_H, "alu", skip=("-z",))
        M.box(x1 - st, x1, -t, t, UNDERCUT, LEAF_H, "alu", skip=("-z",))
        for z0, z1 in ((UNDERCUT, 0.30), (0.80, 1.10), (LEAF_H - 0.25, LEAF_H)):
            M.box(x0 + st, x1 - st, -t, t, z0, z1, "alu", skip=("-x", "+x"))
        for z0, z1 in ((0.30, 0.80), (1.10, LEAF_H - 0.25)):
            M.face([(x0 + st, 0, z0), (x1 - st, 0, z0), (x1 - st, 0, z1), (x0 + st, 0, z1)], "glass", (0, -1, 0), mat=1)
        # panic bar (inside, +Y): 40 x 60 mm bar plus end caps, across the mid-rail
        M.box(x0 + 0.15, x1 - 0.15, t + 0.03, t + 0.07, 0.97, 1.01, "chrome")
        for ex in (x0 + 0.12, x1 - 0.18):
            M.box(ex, ex + 0.06, t, t + 0.08, 0.93, 1.05, "chrome", skip=("-y",))
        # D-pull (outside, -Y) on the meeting stile, 0.6 m tall
        px = cx - s * (LEAF_W / 2 - 0.07)
        M.box(px - 0.0125, px + 0.0125, -t - 0.08, -t - 0.055, 0.75, 1.35, "chrome")
        for pz in (0.78, 1.32):
            M.box(px - 0.01, px + 0.01, -t - 0.055, -t, pz - 0.01, pz + 0.01, "chrome", skip=("+y",))
    # exit sign housing 0.305 x 0.178 x 0.05, inside face of the wall above the head
    hz = top + 0.10 + 0.08
    y0, y1 = d, d + 0.05
    M.box(-0.1525, 0.1525, y0, y1, hz, hz + 0.178, "housing", skip=("-y", "+y"))
    M.decal(rect(-0.1525, 0.1525, hz, hz + 0.178), y1, "green", 1)
    yf = y1 + 0.001
    # pictogram, seen from inside (+Y, viewer's left = +X): door on the left, running man to its right
    M.decal(rect(0.06, 0.12, hz + 0.03, hz + 0.15), yf, "white", 1)
    M.disc(0.035, hz + 0.135, 0.014, yf, "white", 1)
    M.decal([(0.005, hz + 0.115), (0.03, hz + 0.115), (0.0, hz + 0.065), (-0.025, hz + 0.065)], yf, "white", 1)   # torso
    M.decal([(-0.025, hz + 0.07), (0.0, hz + 0.07), (0.035, hz + 0.03), (0.015, hz + 0.025)], yf, "white", 1)      # front leg
    M.decal([(-0.02, hz + 0.075), (-0.005, hz + 0.065), (-0.06, hz + 0.035), (-0.07, hz + 0.05)], yf, "white", 1)  # back leg
    M.decal([(0.01, hz + 0.11), (0.02, hz + 0.1), (0.05, hz + 0.12), (0.045, hz + 0.13)], yf, "white", 1)          # arm
    return M


def elevator(M):
    """Elevator front on the shaft's door wall (y = 0, lobby = -Y): stainless return frame,
    two door panels with a 5 mm gap, sill, call station and floor indicator. The viewer's shaft
    walls are 0.15 m thick and centred on y = 0, so everything visible sits at y < -0.075."""
    hw, top, fw = 1.067 / 2, 2.134, 0.10
    wall = -0.075
    fy = -0.13                                       # frame face, 55 mm proud of the wall
    for s in (-1, 1):
        x0, x1 = sorted((s * hw, s * (hw + fw)))
        M.box(x0, x1, fy, wall, 0, top + fw, "steel", skip=("-z", "+y"))
    M.box(-hw, hw, fy, wall, top, top + fw, "steel", skip=("-x", "+x", "+y"))
    dy0, dy1 = -0.098, -0.078                        # panels recessed 32 mm behind the frame face
    M.decal(rect(-hw, hw, 0.0, top), dy1 + 0.001, "black", -1)   # shows through the gap
    M.box(-hw, -0.0025, dy0, dy1, 0.003, top, "steel", skip=("+y", "-z"))
    M.box(0.0025, hw, dy0, dy1, 0.003, top, "steel", skip=("+y", "-z"))
    for s in (-1, 1):                                # return-frame reveals inside the opening
        M.face([(s * hw, fy, 0), (s * hw, wall, 0), (s * hw, wall, top), (s * hw, fy, top)], "steel_dk", (-s, 0, 0))
    M.face([(-hw, fy, top), (hw, fy, top), (hw, wall, top), (-hw, wall, top)], "steel_dk", (0, 0, -1))
    M.face([(-hw, -0.18, 0.002), (hw, -0.18, 0.002), (hw, fy, 0.002), (-hw, fy, 0.002)], "alu", (0, 0, 1))   # sill
    # hall station: 0.10 x 0.30 faceplate, centre 1.05 m, up and down buttons with red LED rings
    px = 0.90
    M.box(px - 0.05, px + 0.05, wall - 0.012, wall, 0.90, 1.20, "steel", skip=("+y",))
    for bz in (1.0, 1.10):
        M.box(px - 0.018, px + 0.018, wall - 0.018, wall - 0.012, bz - 0.018, bz + 0.018, "led", skip=("+y",))
    # hall position indicator above the head: dark face, amber digit, up/down arrows
    iz = 2.40
    M.box(-0.15, 0.15, wall - 0.03, wall, iz - 0.06, iz + 0.06, "black", skip=("+y",))
    yf = wall - 0.031
    M.decal(rect(-0.03, 0.03, iz - 0.04, iz + 0.04), yf, "amber", -1)
    M.decal([(0.07, iz + 0.005), (0.11, iz + 0.005), (0.09, iz + 0.04)], yf, "led", -1)
    M.decal([(0.07, iz - 0.005), (0.09, iz - 0.04), (0.11, iz - 0.005)], yf, "led", -1)


def pillar_square(M):
    """Unit 1 x 1 x 1 m open box, origin at the floor centre; three.js scales it to w x storey."""
    M.box(-0.5, 0.5, -0.5, 0.5, 0, 1, "concrete", skip=("-z", "+z"))


def pillar_round(M, n=16):
    """Unit open cylinder, diameter 1 m, 1 m tall, smooth shaded."""
    for i in range(n):
        a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        p, q = (0.5 * math.cos(a), 0.5 * math.sin(a)), (0.5 * math.cos(b), 0.5 * math.sin(b))
        m = (a + b) / 2
        M.face([(*p, 0), (*q, 0), (*q, 1), (*p, 1)], "column", (math.cos(m), math.sin(m), 0), smooth=True)


def washroom_sign(M):
    """Double-sided suspended washroom sign (type D4 face, 0.410 x 0.229 m): dark grey field,
    white men + women pictograms, red badge at the top-left of each face, bottom at 2.438 m,
    mid-grey top rail and two short hangers."""
    w, h, t, z0 = 0.410, 0.229, 0.025, 2.438
    M.box(-w / 2, w / 2, -t / 2, t / 2, z0, z0 + h, "mid", skip=("-y", "+y"))
    M.box(-w / 2, w / 2, -0.02, 0.02, z0 + h, z0 + h + 0.03, "mid", skip=("-z",))
    for hx in (-0.15, 0.15):
        M.box(hx - 0.006, hx + 0.006, -0.006, 0.006, z0 + h + 0.03, z0 + h + 0.35, "mid", skip=("-z", "+z"))
    for side in (-1, 1):
        y = side * t / 2
        yf = y + side * 0.001
        M.decal(rect(-w / 2, w / 2, z0, z0 + h), y, "dark", side)
        lx = side                                    # viewer's left: -X seen from -Y, +X seen from +Y
        M.decal(rect(lx * w / 2, lx * (w / 2 - 0.04), z0 + h - 0.04, z0 + h), yf, "red", side)
        M.decal(rect(-0.004, 0.004, z0 + 0.03, z0 + h - 0.03), yf, "white", side)   # divider
        for fx, woman in ((lx * 0.08, False), (-lx * 0.08, True)):
            M.disc(fx, z0 + 0.175, 0.018, yf, "white", side)
            if woman:                                # dress: trapezoid
                M.decal([(fx - 0.04, z0 + 0.085), (fx + 0.04, z0 + 0.085), (fx + 0.018, z0 + 0.15), (fx - 0.018, z0 + 0.15)], yf, "white", side)
                legs = (0.085, 0.035)
            else:
                M.decal(rect(fx - 0.022, fx + 0.022, z0 + 0.09, z0 + 0.15), yf, "white", side)
                legs = (0.09, 0.035)
            for lxo in (-0.013, 0.004):
                M.decal(rect(fx + lxo, fx + lxo + 0.009, z0 + legs[1], z0 + legs[0]), yf, "white", side)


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
    scene.cycles.device = "CPU"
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


# name -> (build, camera target z, camera distance): renders from the front-left (-X, -Y) and the back-right
PROPS = {
    "door": (lambda: (door(M := Mesh()), M)[1], 1.1, 4.0),
    "entrance": (entrance, 1.2, 5.5),
    "elevator": (lambda: (elevator(M := Mesh()), M)[1], 1.3, 5.0),
    "pillar_square": (lambda: (pillar_square(M := Mesh()), M)[1], 0.5, 3.5),
    "pillar_round": (lambda: (pillar_round(M := Mesh()), M)[1], 0.5, 3.5),
    "washroom_sign": (lambda: (washroom_sign(M := Mesh()), M)[1], 2.55, 1.6),
}


def main():
    for block in list(bpy.data.objects):
        bpy.data.objects.remove(block)
    mats = materials()
    cam = render_setup()
    stats = {}
    for name, (build, tz, dist) in PROPS.items():
        obj = finish(build(), name, mats)
        path = os.path.join(HERE, f"{name}.glb")
        export(obj, path)
        stats[name] = check(path)
        for view, (sx, sy) in (("front", (-0.55, -1)), ("back", (0.55, 1))):
            loc = (sx * dist, sy * dist, tz + dist * 0.35)
            render(cam, os.path.join(HERE, "renders", f"{name}_{view}.png"), loc, (0, 0, tz))
        obj.hide_render = True
    print("INTERIOR", json.dumps(stats))
    return stats


if __name__ == "__main__":
    main()
