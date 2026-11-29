"""Build a low-poly exterior model of TFDL (Taylor Family Digital Library, UCalgary).

v2: one mesh, one material, per-face vertex colours (no textures), ~3k triangles.

Run inside Blender (headless is fine), from an empty or existing .blend:

    import runpy
    ns = runpy.run_path("/abs/path/models/TFDL/build.py")
    ns["main"](render=True)   # render=False skips the reference renders

Outputs, next to this file: TFDL.glb, meta.json, renders/*.png.
Axes: Blender +X = east, +Y = north, +Z = up, metres. Origin = footprint
centroid at ground level. glTF export converts to +Y up.
"""

import json
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402  (bake_ao only)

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

# Podium wall finish per OSM edge i (ring point i -> i+1). Edges 3-11 run
# along the east side, where the slab cladding comes down to the ground
# (ref1), so the podium wall there is hidden and skipped.
#   glass  = 2-storey curtain wall of the north wing (ref1)
#   screen = grey-white metal screen on the north wing's west side (ref3)
#   entry  = recessed glazed entrance under the slab, with canopy (ref2)
#   cream  = solid cream wall (ref2)
EDGE_STYLE = {0: "glass", 1: "glass", 2: "glass",
              12: "cream", 13: "cream", 14: "cream", 15: "cream", 16: "cream",
              17: "cream", 18: "entry", 19: "entry", 20: "entry", 21: "entry",
              22: "cream", 23: "screen"}

# Upper slab, local metres, NE, NW, SW, SE. v1 slab (convex hull of the F04
# floorplan) moved 6 m south along its axis and widened 33.4 -> 38 m to the
# west. A camera fit on ref1 needs both: the north wing then sits ~10 m in
# front of the slab end, and the slab's south end lands on OSM points 12-15.
TOWER_XY = [(1.88, 51.09), (-33.1, 36.3), (7.3, -60.3), (42.28, -45.71)]

PODIUM_H = 13.0   # floors 01-02; ref1 camera fit gives 13.4 m
STOREY_H = 4.3    # tower storeys (floors 03-06)
TOWER_FLOORS = 4
PARAPET_H = 1.0
ROOF_Z = PODIUM_H + TOWER_FLOORS * STOREY_H   # 30.2 m
TOWER_H = ROOF_Z + PARAPET_H                  # 31.2 m

# Cameras fitted to the reference photos in refs/ by least squares on
# hand-picked slab and podium corners (ref2 rms ~3 px; ref1 ~10 px, kept
# west of the east-face plane because the photo shows no east face; ref3 ~10 px).
# name: (location xyz, look-at xyz, focal length mm on 36 mm sensor width,
#        render size matching the photo aspect)
CAMERAS = {
    "ref1_daderot": ((-26.8, 117.3, 1.7), (-14.7, 19.9, 21.3), 45.0, (640, 427)),
    "ref2_quad": ((-184.2, -27.6, 1.7), (-87.2, -16.9, 23.5), 30.0, (640, 480)),
    "ref3_jgcab": ((-93.7, 77.4, 7.6), (-9.1, 25.5, 19.6), 28.0, (640, 360)),
}

# Palette, sRGB 0-255.
WHITE = (226, 230, 234)
BLUE = (34, 78, 160)
SKY = (118, 158, 204)     # lighter blue glass
GREY_GLASS = (165, 190, 205)
MULLION = (70, 78, 86)
SPANDREL = (92, 98, 104)
CREAM = (222, 212, 192)
SCREEN = (204, 206, 206)
DARK = (40, 48, 58)       # recessed entrance glazing
ROOF = (110, 112, 114)
FIN = (240, 242, 244)
RED = (190, 40, 46)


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


def signed_area(pts):
    return sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(len(pts))) / 2


def lin(c):
    """sRGB 0-255 -> linear RGBA, as glTF COLOR_0 expects."""
    out = [(v / 255) / 12.92 if v <= 10 else ((v / 255 + 0.055) / 1.055) ** 2.4 for v in c]
    return (*out, 1.0)


class Builder:
    """Accumulates flat-coloured faces into one bmesh."""

    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.float_color.new("Col")

    def face(self, pts, color):
        f = self.bm.faces.new([self.bm.verts.new(p) for p in pts])
        c = lin(color)
        for loop in f.loops:
            loop[self.col] = c
        return f

    def poly(self, pts2d, z, color, down=False):
        """Flat n-gon cap (pts CCW from above), triangulated."""
        pts = [(x, y, z) for x, y in pts2d]
        f = self.face(pts[::-1] if down else pts, color)
        bmesh.ops.triangulate(self.bm, faces=[f])

    def rect(self, a, b, u0, u1, z0, z1, color, off=0.0):
        """Rectangle on the vertical plane through a->b (outward = right of a->b)."""
        L = math.dist(a, b)
        dx, dy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        nx, ny = dy, -dx

        def p(u, z):
            return (a[0] + dx * u + nx * off, a[1] + dy * u + ny * off, z)

        self.face([p(u0, z0), p(u1, z0), p(u1, z1), p(u0, z1)], color)

    def prism(self, pts2d, z0, z1, color, bottom=False):
        """Closed vertical prism over a polygon (any winding)."""
        ring = pts2d if signed_area(pts2d) > 0 else pts2d[::-1]
        for i in range(len(ring)):
            a, b = ring[i], ring[(i + 1) % len(ring)]
            self.rect(a, b, 0, math.dist(a, b), z0, z1, color)
        self.poly(ring, z1, color)
        if bottom:
            self.poly(ring, z0, color, down=True)

    def fin(self, a, b, u, z0, z1, depth=0.9, w=0.25):
        """Vertical fin standing out of wall a->b (outward = right of a->b)."""
        L = math.dist(a, b)
        dx, dy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        nx, ny = dy, -dx
        pts = [(a[0] + dx * s + nx * o, a[1] + dy * s + ny * o)
               for s, o in ((u - w / 2, 0), (u + w / 2, 0), (u + w / 2, depth), (u - w / 2, depth))]
        self.prism(pts, z0, z1, FIN, bottom=True)


# ------------------------------------------------------------- facades ----
def panel_wall(B, a, b, z0, z1, col_w, palette, rng, row_h=STOREY_H / 2):
    """Panel patchwork: each column is a random stack of 1-3 row runs, and a
    run never repeats the colour below it or beside it, so columns read."""
    L = math.dist(a, b)
    n = max(1, round(L / col_w))
    cw = L / n
    rows = round((z1 - z0) / row_h)
    rh = (z1 - z0) / rows
    left = [None] * rows          # colour per row in the previous column
    for c in range(n):
        cur = [None] * rows
        r = 0
        while r < rows:
            run = min(rng.randint(1, 3), rows - r)
            avoid = {cur[r - 1] if r else None, left[r], left[r + run - 1]}
            colors, weights = zip(*[(k, w) for k, w in palette if k not in avoid] or palette)
            col = rng.choices(colors, weights)[0]
            B.rect(a, b, c * cw, (c + 1) * cw, z0 + r * rh, z0 + (r + run) * rh, col)
            cur[r:r + run] = [col] * run
            r += run
        left = cur


def glass_band(B, a, b, z0, z1, bay=3.0):
    """Floor-03 clerestory band of the slab: glass with mullions."""
    L = math.dist(a, b)
    n = max(1, round(L / bay))
    w = L / n
    for i in range(n):
        B.rect(a, b, i * w, i * w + w - 0.15, z0, z1, SKY)
        B.rect(a, b, i * w + w - 0.15, (i + 1) * w, z0, z1, MULLION)


def curtain_wall(B, a, b, bay=3.0):
    """Two-storey podium glazing: mullions, spandrel at floor 02, white fascia."""
    L = math.dist(a, b)
    n = max(1, round(L / bay))
    w = L / n
    mid = PODIUM_H * 0.5
    for i in range(n):
        u0, u1 = i * w, i * w + w - 0.2
        B.rect(a, b, u0, u1, 0, mid, GREY_GLASS)
        B.rect(a, b, u0, u1, mid, mid + 0.9, SPANDREL)
        B.rect(a, b, u0, u1, mid + 0.9, PODIUM_H - 0.8, GREY_GLASS)
        B.rect(a, b, u1, (i + 1) * w, 0, PODIUM_H - 0.8, MULLION)
    B.rect(a, b, 0, L, PODIUM_H - 0.8, PODIUM_H, WHITE)


def podium(B, ring):
    n = len(ring)
    cw = signed_area(ring) < 0
    for i in range(n):
        style = EDGE_STYLE.get(i)
        if style is None:
            continue
        a, b = ring[i], ring[(i + 1) % n]
        if cw:  # walls face the right of a->b, which is outward only for CCW
            a, b = b, a
        L = math.dist(a, b)
        if style == "glass":
            curtain_wall(B, a, b)
        elif style == "screen":
            B.rect(a, b, 0, L, 0, 0.6, DARK)
            B.rect(a, b, 0, L, 0.6, PODIUM_H, SCREEN)
        elif style == "cream":
            B.rect(a, b, 0, L, 0, PODIUM_H, CREAM)
        elif style == "entry":
            B.rect(a, b, 0, L, 0, 6.0, DARK)
            B.rect(a, b, 0, L, 6.0, PODIUM_H, CREAM)
    B.poly(ring[::-1] if cw else ring, PODIUM_H, ROOF)


def entrance(B, ring):
    """Canopy and red banners at the west entrance (OSM edges 18-21, ref2)."""
    a, b = ring[19], ring[22]
    L = math.dist(a, b)
    dx, dy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    nx, ny = (dy, -dx) if dy < 0 else (-dy, dx)   # outward = west
    p0 = (a[0] - dx * 2, a[1] - dy * 2)
    p1 = (b[0] + dx * 2, b[1] + dy * 2)
    canopy = [p0, p1, (p1[0] + nx * 4, p1[1] + ny * 4), (p0[0] + nx * 4, p0[1] + ny * 4)]
    B.prism(canopy, 6.0, 6.6, WHITE, bottom=True)
    # banners hung above the canopy; rect() faces the right of its a->b
    s, e = (a, b) if (dy, -dx) == (nx, ny) else (b, a)
    for u in (0.3 * L, 0.7 * L):
        B.rect(s, e, u, u + 1.6, 7.0, 12.0, RED, off=0.3)


def slab(B, rng):
    ne, nw, sw, se = TOWER_XY
    walls = [(ne, se, "long"), (se, sw, "end"), (sw, nw, "long"), (nw, ne, "end")]
    if signed_area(TOWER_XY) < 0:
        walls = [(b, a, k) for a, b, k in walls]
    long_pal = [(WHITE, 4), (SKY, 3), (GREY_GLASS, 2), (BLUE, 2)]
    end_pal = [(WHITE, 4), (BLUE, 4), (SKY, 2)]
    band_top = PODIUM_H + STOREY_H
    for a, b, kind in walls:
        L = math.dist(a, b)
        east = abs(a[0] + b[0] - ne[0] - se[0]) < 1e-6
        north = abs(a[1] + b[1] - ne[1] - nw[1]) < 1e-6
        glass_band(B, a, b, PODIUM_H, band_top)
        panel_wall(B, a, b, band_top, TOWER_H, 2.0 if kind == "end" else 1.6,
                   end_pal if kind == "end" else long_pal, rng)
        if east:
            # ref1: the cladding of the slab's east side runs down to the ground
            panel_wall(B, a, b, 0.0, PODIUM_H, 1.6, long_pal, rng)
        if north:
            # only the part east of the north wing reaches the ground
            u0 = L - 7.0 if a == nw else 0.0
            sub_a = a if a == ne else (a[0] + (b[0] - a[0]) * u0 / L, a[1] + (b[1] - a[1]) * u0 / L)
            sub_b = b if b == ne else (a[0] + (b[0] - a[0]) * 7.0 / L, a[1] + (b[1] - a[1]) * 7.0 / L)
            panel_wall(B, sub_a, sub_b, 0.0, PODIUM_H, 2.0, end_pal, rng)
        if kind == "long":
            # dense white fins in staggered vertical runs (ref3, construction photos)
            n = int(L / 1.2)
            z_lo = 0.0 if east else band_top
            for i in range(1, n):
                if rng.random() < 0.15:
                    continue
                z0 = z_lo + rng.choice((0, 1, 2)) * STOREY_H / 2
                z1 = min(ROOF_Z, z0 + rng.choice((3, 4, 6, 8)) * STOREY_H / 2)
                B.fin(a, b, i * L / n, z0, z1)
    ring = TOWER_XY if signed_area(TOWER_XY) > 0 else TOWER_XY[::-1]
    B.poly(ring, PODIUM_H, WHITE, down=True)   # soffit over the entrance

    # roof: inset deck below the parapet top, parapet inner faces and rim
    cx = sum(p[0] for p in ring) / 4
    cy = sum(p[1] for p in ring) / 4
    inner = [(cx + (x - cx) * 0.985, cy + (y - cy) * 0.985) for x, y in ring]
    B.poly(inner, ROOF_Z, ROOF)
    for i in range(4):
        a, b = inner[(i + 1) % 4], inner[i]   # reversed: faces into the roof
        B.rect(a, b, 0, math.dist(a, b), ROOF_Z, TOWER_H, WHITE)
        o0, o1, i0, i1 = ring[i], ring[(i + 1) % 4], inner[i], inner[(i + 1) % 4]
        B.face([(*o0, TOWER_H), (*o1, TOWER_H), (*i1, TOWER_H), (*i0, TOWER_H)], WHITE)

    # rooftop plant box and the antenna mast seen in ref1 / ref3
    B.prism([(cx - 8, cy - 14), (cx + 6, cy - 14), (cx + 6, cy + 12), (cx - 8, cy + 12)],
             ROOF_Z, ROOF_Z + 3.0, (150, 152, 154))
    ax, ay = ne[0] + (nw[0] - ne[0]) * 0.3, ne[1] + (nw[1] - ne[1]) * 0.3 - 6
    B.prism([(ax - 0.2, ay - 0.2), (ax + 0.2, ay - 0.2), (ax + 0.2, ay + 0.2), (ax - 0.2, ay + 0.2)],
             ROOF_Z, ROOF_Z + 6.0, (90, 90, 90))


# ---------------------------------------------------------------- build ----
def clear_scene():
    for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.materials,
                 bpy.data.images, bpy.data.cameras):
        for block in list(coll):
            coll.remove(block)


def material():
    mat = bpy.data.materials.new("tfdl_vc")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.6
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def build():
    clear_scene()
    footprint, centroid = project(RING_LATLON)
    rng = random.Random(7)
    B = Builder()
    podium(B, footprint)
    entrance(B, footprint)
    slab(B, rng)

    mesh = bpy.data.meshes.new(BUILDING)
    B.bm.to_mesh(mesh)
    B.bm.free()
    mesh.materials.append(material())
    mesh.color_attributes.active_color_name = "Col"
    mesh.color_attributes.render_color_index = 0
    obj = bpy.data.objects.new(BUILDING, mesh)
    bpy.context.collection.objects.link(obj)
    return [obj], centroid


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
    )
    refs = [f for f in os.listdir(os.path.join(HERE, "refs")) if f.endswith(".jpg")]
    meta = {
        "building": BUILDING,
        "centroid_latlon": [round(centroid[0], 7), round(centroid[1], 7)],
        "height_m": round(TOWER_H, 2),
        "triangles": triangles(objs),
        "bytes": os.path.getsize(path),
        "draw_calls": len(objs),
        "texture_px": 0,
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
    scene.display.shading.color_type = "VERTEX"
    scene.display.shading.show_shadows = True
    if scene.world is None:
        scene.world = bpy.data.worlds.new("World")
    scene.world.color = (0.55, 0.7, 0.9)

    gmesh = bpy.data.meshes.new("ground")
    gb = Builder()
    gb.poly([(-600, -600), (600, -600), (600, 600), (-600, 600)], -0.02, (90, 110, 80))
    gb.bm.to_mesh(gmesh)
    gmesh.color_attributes.active_color_name = "Col"
    gb.bm.free()
    ground = bpy.data.objects.new("ground", gmesh)
    scene.collection.objects.link(ground)

    out = []
    for name, (loc, target, lens, size) in CAMERAS.items():
        if only and name not in only:
            continue
        cam = bpy.data.objects.new(name, bpy.data.cameras.new(name))
        scene.collection.objects.link(cam)
        cam.location = loc
        d = np.subtract(target, loc)
        cam.rotation_euler = (math.atan2(math.hypot(d[0], d[1]), -d[2]), 0.0,
                              math.atan2(d[1], d[0]) - math.pi / 2)
        cam.data.lens = lens
        cam.data.sensor_fit = "HORIZONTAL"
        cam.data.sensor_width = 36.0
        cam.data.clip_end = 2000
        scene.camera = cam
        scene.render.resolution_x, scene.render.resolution_y = size
        scene.render.filepath = os.path.join(HERE, "renders", f"{name}.png")
        bpy.ops.render.render(write_still=True)
        out.append(scene.render.filepath)
    bpy.data.objects.remove(ground)
    return out


def main(render=True, only=None):
    objs, centroid = build()
    mk.bake_ao(objs[0])
    meta = export(objs, centroid)
    if render:
        meta["renders"] = render_refs(only)
    return meta


if __name__ == "__main__":
    main()
