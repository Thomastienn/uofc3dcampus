"""Build a low-poly exterior model of TFDL (Taylor Family Digital Library, UCalgary).

Run inside Blender (headless is fine), from an empty or existing .blend:

    import runpy
    ns = runpy.run_path("/abs/path/models/TFDL/build.py")
    ns["main"](render=True)   # render=False skips the reference renders

Outputs, next to this file: TFDL.glb, meta.json, renders/*.png.
Axes: Blender +X = east, +Y = north, +Z = up, metres. Origin = footprint
centroid at ground level. glTF export converts to +Y up.

To adapt for another building, change the CONFIG block and the textures.
"""

import json
import math
import os

import bmesh
import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------- CONFIG ----
BUILDING = "TFDL"

# OSM way/539331376 (ODbL), [lat, lon], closed ring. Copied from data/osm.json
# because the Blender flatpak sandbox cannot read files outside this folder.
RING_LATLON = [
    (51.0777677, -114.1306511),
    (51.0778411, -114.1304543),
    (51.0779753, -114.1300800),
    (51.0778926, -114.1299544),
    (51.0779147, -114.1298657),
    (51.0778055, -114.1297927),
    (51.0775907, -114.1296482),
    (51.0775862, -114.1296452),
    (51.0775573, -114.1296264),
    (51.0775342, -114.1296111),
    (51.0772583, -114.1294287),
    (51.0771524, -114.1293592),
    (51.0770446, -114.1292920),
    (51.0770001, -114.1294644),
    (51.0769926, -114.1294599),
    (51.0768791, -114.1297925),
    (51.0768971, -114.1298116),
    (51.0773333, -114.1302105),
    (51.0773810, -114.1302522),
    (51.0774293, -114.1300662),
    (51.0774667, -114.1300918),
    (51.0775033, -114.1301156),
    (51.0775151, -114.1301239),
    (51.0775687, -114.1305187),
    (51.0777677, -114.1306511),
]

# Upper slab (floors 03-06), local metres. Convex hull of the F04 floorplan
# rooms (data/TFDL.json placed with data/layout.json), shifted (-1.75, -11.58) m
# so its east face is flush with the OSM east wall and the podium wing sits in
# front of its north end (photo ref1). Upper-floor plan fit is ~10 m off.
TOWER_XY = [(-31.25, 43.62), (9.25, -52.98), (39.95, -40.18), (-0.45, 56.62)]

PODIUM_H = 10.0   # floors 01-02: tall ground floor + one storey
STOREY_H = 4.6     # tower storeys; ref1 shows the slab end about as tall as wide
TOWER_FLOORS = 4  # floors 03-06
PARAPET_H = 1.2
TOWER_H = PODIUM_H + TOWER_FLOORS * STOREY_H + PARAPET_H  # 29.6 m

# Cameras that roughly match the reference photos in refs/.
# name: (location xyz, look-at xyz, focal length mm)
CAMERAS = {
    "ref1_daderot": ((-25.0, 85.0, 1.7), (-8.0, 30.0, 16.0), 22),
    "ref2_quad": ((-150.0, -20.0, 1.7), (0.0, 0.0, 15.0), 30),
    "ref3_jgcab": ((-110.0, -70.0, 8.0), (0.0, 10.0, 14.0), 28),
}
RENDER_SIZE = (640, 480)


# ------------------------------------------------------------- geometry ----
def project(ring):
    """Equirectangular projection about the ring centroid -> (x east, y north) m."""
    pts = ring[:-1] if ring[0] == ring[-1] else ring
    lat0 = sum(p[0] for p in pts) / len(pts)
    lon0 = sum(p[1] for p in pts) / len(pts)
    kx = 111320.0 * math.cos(math.radians(lat0))
    ky = 110540.0
    xy = [((lon - lon0) * kx, (lat - lat0) * ky) for lat, lon in pts]
    return xy, (lat0, lon0)


def ccw(pts):
    area = sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(len(pts)))
    return pts if area > 0 else pts[::-1]


def prism(name, pts, z0, z1, wall_mat, roof_mat, tile_w, tile_h, v0=0.0):
    """Extruded polygon: textured walls (UV in metres / tile size) + flat roof."""
    pts = ccw(pts)
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(wall_mat)
    mesh.materials.append(roof_mat)

    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    bot = [bm.verts.new((x, y, z0)) for x, y in pts]
    top = [bm.verts.new((x, y, z1)) for x, y in pts]
    s = 0.0  # running perimeter, so the facade pattern wraps around corners
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        L = math.dist(pts[i], pts[j])
        f = bm.faces.new((bot[i], bot[j], top[j], top[i]))
        f.material_index = 0
        u0, u1 = s / tile_w, (s + L) / tile_w
        va, vb = v0, v0 + (z1 - z0) / tile_h
        for loop, c in zip(f.loops, ((u0, va), (u1, va), (u1, vb), (u0, vb))):
            loop[uv].uv = c
        s += L
    roof = bm.faces.new(top)
    roof.material_index = 1
    for loop in roof.loops:
        loop[uv].uv = (0.5, 0.5)
    bmesh.ops.triangulate(bm, faces=[roof])
    bm.to_mesh(mesh)
    bm.free()
    return obj


# ------------------------------------------------------------- textures ----
def make_image(name, rgb):
    """rgb: HxWx3 float array, row 0 = top. Packed so the .glb embeds it."""
    h, w, _ = rgb.shape
    img = bpy.data.images.new(name, w, h, alpha=False)
    rgba = np.ones((h, w, 4), np.float32)
    rgba[..., :3] = rgb[::-1]  # Blender pixel rows start at the bottom
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    return img


def srgb(c):
    return np.array(c, np.float32) / 255.0


def tower_texture():
    """Patchwork of tall white panels and blue glass, 1 tile = 48 m x 4 storeys.

    Bottom storey (floor 03) is a continuous glass band, as in the photos.
    Above it: 24 columns (2 m); each column is a random run of white panels
    and blue glass, each 1-3 half-storeys tall.
    """
    W, H, cols, rows = 480, 256, 24, 8
    rng = np.random.default_rng(7)
    white, blue, glass = srgb((228, 232, 236)), srgb((38, 84, 168)), srgb((120, 160, 205))
    img = np.empty((H, W, 3), np.float32)
    cw, ch = W // cols, H // rows
    img[(rows - 2) * ch:] = glass
    for c in range(cols):
        r = 0
        while r < rows - 2:
            run = min(int(rng.integers(1, 4)), rows - 2 - r)
            col = white if rng.random() < 0.55 else blue
            img[r * ch:(r + run) * ch, c * cw:(c + 1) * cw] = col
            r += run
    img[:, ::cw] *= 0.75  # vertical joints
    img[::ch * 2] *= 0.6  # floor lines
    return img


def podium_texture():
    """Glass curtain wall, 1 tile = 12 m wide x full podium height (10 m).

    Dark spandrel band at the floor 02 slab; mullions every 1.5 m.
    """
    W, H = 256, 256
    img = np.empty((H, W, 3), np.float32)
    img[:] = srgb((150, 178, 196))
    img[:, ::32] = srgb((70, 78, 86))           # mullions
    band = int(H * (1 - 5.5 / PODIUM_H))        # slab at 5.5 m
    img[band - 10:band + 4] = srgb((80, 86, 92))
    img[:4] = srgb((200, 204, 208))             # roof edge
    return img


def material(name, image=None, color=(0.5, 0.5, 0.5), rough=0.5):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    if image is not None:
        tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
        tex.image = image
        mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


# ---------------------------------------------------------------- build ----
def clear_scene():
    for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.materials,
                 bpy.data.images, bpy.data.cameras):
        for block in list(coll):
            coll.remove(block)


def build():
    clear_scene()
    footprint, centroid = project(RING_LATLON)
    m_tower = material("tower_facade", make_image("tower_facade", tower_texture()), rough=0.3)
    m_podium = material("podium_glass", make_image("podium_glass", podium_texture()), rough=0.2)
    m_roof = material("roof", color=(0.42, 0.43, 0.44), rough=0.9)

    podium = prism("podium", footprint, 0.0, PODIUM_H, m_podium, m_roof, 12.0, PODIUM_H)
    tower = prism("tower", TOWER_XY, PODIUM_H, TOWER_H, m_tower, m_roof,
                  48.0, TOWER_FLOORS * STOREY_H)
    return [podium, tower], centroid


def triangles(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    n = 0
    for o in objs:
        me = o.evaluated_get(dg).to_mesh()
        me.calc_loop_triangles()
        n += len(me.loop_triangles)
        o.evaluated_get(dg).to_mesh_clear()
    return n


def export(objs, centroid):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    path = os.path.join(HERE, f"{BUILDING}.glb")
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True,
        export_apply=True, export_yup=True,
        export_draco_mesh_compression_enable=True,
        export_image_format="AUTO",
    )
    refs = [f for f in os.listdir(os.path.join(HERE, "refs")) if f.endswith(".jpg")]
    meta = {
        "building": BUILDING,
        "centroid_latlon": [round(centroid[0], 7), round(centroid[1], 7)],
        "height_m": round(TOWER_H, 2),
        "triangles": triangles(objs),
        "bytes": os.path.getsize(path),
        "refs": len(refs),
    }
    with open(os.path.join(HERE, "meta.json"), "w") as f:
        json.dump(meta, f, indent=2)
    return meta


# --------------------------------------------------------------- render ----
def render_refs(only=None):
    """Workbench renders from CAMERAS, with a temporary ground plane."""
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "TEXTURE"
    scene.display.shading.show_shadows = True
    scene.render.resolution_x, scene.render.resolution_y = RENDER_SIZE
    if scene.world is None:
        scene.world = bpy.data.worlds.new("World")
    scene.world.color = (0.55, 0.7, 0.9)

    bpy.ops.mesh.primitive_plane_add(size=600, location=(0, 0, -0.02))
    ground = bpy.context.active_object
    ground.data.materials.append(material("ground", color=(0.35, 0.42, 0.3)))

    out = []
    for name, (loc, target, lens) in CAMERAS.items():
        if only and name not in only:
            continue
        cam = bpy.data.objects.new(name, bpy.data.cameras.new(name))
        scene.collection.objects.link(cam)
        cam.location = loc
        d = np.subtract(target, loc)
        cam.rotation_euler = (math.atan2(math.hypot(d[0], d[1]), -d[2]), 0.0,
                              math.atan2(d[1], d[0]) - math.pi / 2)
        cam.data.lens = lens
        scene.camera = cam
        scene.render.filepath = os.path.join(HERE, "renders", f"{name}.png")
        bpy.ops.render.render(write_still=True)
        out.append(scene.render.filepath)
    bpy.data.objects.remove(ground)
    return out


def main(render=True, only=None):
    objs, centroid = build()
    meta = export(objs, centroid)
    if render:
        meta["renders"] = render_refs(only)
    return meta


if __name__ == "__main__":
    main()
