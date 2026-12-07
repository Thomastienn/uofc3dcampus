"""Build surrounding non-campus procedural buildings -> surroundings.blend + surroundings.glb.

Usage:
  flatpak run org.blender.Blender --background --python-exit-code 1 --python models/_surroundings/build.py

Reads local/surroundings_buildings.json (from scripts/fetch_surroundings.py) and generates 3
vertex-colored meshes (walls, roofs, windows) with clean pitched/flat massing and subtle window bands.
Coordinates match campusfinder world space (+x east, +y up above terrain datumM, +z south).
"""

import json
import math
import random
from pathlib import Path

import bpy
import mathutils
from mathutils.geometry import tessellate_polygon
import numpy as np

ROOT = Path(__file__).resolve().parent.parent.parent
DATA_JSON = ROOT / "local" / "surroundings_buildings.json"
OUT_DIR = Path(__file__).resolve().parent
SKIRT_M = 1.6  # sink foundation below min corner so slopes never expose gaps

# Muted Calgary neighborhood palettes (sRGB 0..1) so campus models remain the visual hero
HOUSE_WALLS = [
    (0.76, 0.72, 0.65), (0.72, 0.69, 0.64), (0.68, 0.65, 0.59),
    (0.78, 0.75, 0.69), (0.64, 0.66, 0.64), (0.71, 0.64, 0.57),
    (0.62, 0.64, 0.67), (0.75, 0.70, 0.62),
]
APT_WALLS = [
    (0.73, 0.71, 0.67), (0.67, 0.66, 0.63), (0.63, 0.64, 0.65),
    (0.70, 0.64, 0.58), (0.77, 0.75, 0.71),
]
COMM_WALLS = [
    (0.71, 0.71, 0.70), (0.65, 0.66, 0.67), (0.74, 0.72, 0.68), (0.62, 0.63, 0.64),
]
SHINGLE_ROOFS = [
    (0.32, 0.31, 0.31), (0.38, 0.35, 0.33), (0.29, 0.30, 0.32),
    (0.41, 0.37, 0.34), (0.35, 0.32, 0.30),
]
FLAT_ROOFS = [
    (0.55, 0.54, 0.52), (0.49, 0.49, 0.48), (0.58, 0.56, 0.53), (0.44, 0.45, 0.45),
]
WINDOW_COL = (0.22, 0.27, 0.33)


def _lin(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rgba(rgb: tuple[float, float, float], rng: random.Random, jitter: float = 0.03) -> tuple[float, float, float, float]:
    d = rng.uniform(-jitter, jitter)
    return (
        _lin(max(0.0, min(1.0, rgb[0] + d))),
        _lin(max(0.0, min(1.0, rgb[1] + d))),
        _lin(max(0.0, min(1.0, rgb[2] + d))),
        1.0,
    )


def signed_area(pts: list[tuple[float, float]]) -> float:
    return 0.5 * sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))


def ensure_ccw(pts: list[tuple[float, float]]) -> list[tuple[float, float]]:
    return list(reversed(pts)) if signed_area(pts) < 0 else list(pts)


class MeshBucket:
    def __init__(self, name: str):
        self.name = name
        self.verts: list[tuple[float, float, float]] = []
        self.tris: list[tuple[int, int, int]] = []
        self.cols: list[tuple[float, float, float, float]] = []

    def add_tri(self, p0, p1, p2, col):
        i = len(self.verts)
        self.verts.extend((p0, p1, p2))
        self.tris.append((i, i + 1, i + 2))
        self.cols.extend((col, col, col))

    def add_quad(self, p0, p1, p2, p3, col):
        i = len(self.verts)
        self.verts.extend((p0, p1, p2, p3))
        self.tris.append((i, i + 1, i + 2))
        self.tris.append((i, i + 2, i + 3))
        self.cols.extend((col, col, col, col))

    def add_flat_cap(self, ring: list[tuple[float, float]], z: float, col):
        try:
            tris = tessellate_polygon([[mathutils.Vector((x, y, 0.0)) for x, y in ring]])
        except Exception:
            return
        if not tris:
            return
        base = len(self.verts)
        for x, y in ring:
            self.verts.append((x, y, z))
            self.cols.append(col)
        for i0, i1, i2 in tris:
            p0, p1, p2 = ring[i0], ring[i1], ring[i2]
            cross = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0])
            if abs(cross) < 1e-5:
                continue
            self.tris.append((base + i0, base + i1, base + i2) if cross > 0 else (base + i0, base + i2, base + i1))

    def to_object(self, mat: bpy.types.Material, col: bpy.types.Collection):
        mesh = bpy.data.meshes.new(self.name)
        n_v, n_t = len(self.verts), len(self.tris)
        mesh.vertices.add(n_v)
        mesh.vertices.foreach_set("co", np.array(self.verts, dtype=np.float32).ravel())
        loops = np.array(self.tris, dtype=np.int32).ravel()
        mesh.loops.add(n_t * 3)
        mesh.loops.foreach_set("vertex_index", loops)
        mesh.polygons.add(n_t)
        mesh.polygons.foreach_set("loop_start", np.arange(0, n_t * 3, 3, dtype=np.int32))
        mesh.polygons.foreach_set("loop_total", np.full(n_t, 3, dtype=np.int32))
        mesh.update(calc_edges=True)

        vcol = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        cols_arr = np.array(self.cols, dtype=np.float32)[loops].ravel()
        vcol.data.foreach_set("color", cols_arr)
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(self.name, mesh)
        col.objects.link(obj)
        return obj


def make_mat(name: str, roughness: float, metallic: float = 0.0) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Color"
    nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def add_pitched_roof(roofs: MeshBucket, ring: list[tuple[float, float]], z_eave: float, ridge_h: float, col):
    """Simple hip/pyramid roof closing any footprint cleanly without gaps or overhangs."""
    cx = sum(p[0] for p in ring) / len(ring)
    cy = sum(p[1] for p in ring) / len(ring)

    # For 4-sided rectangles, use a proper gable/hip ridge along the longer axis
    if len(ring) == 4:
        d0 = math.hypot(ring[1][0] - ring[0][0], ring[1][1] - ring[0][1])
        d1 = math.hypot(ring[2][0] - ring[1][0], ring[2][1] - ring[1][1])
        if d0 >= d1:
            e0, e1, e2, e3 = ring[0], ring[1], ring[2], ring[3]
            span = d1
        else:
            e0, e1, e2, e3 = ring[1], ring[2], ring[3], ring[0]
            span = d0
        # Inset hip ends along long axis by 25% of width
        t = min(0.35, (0.35 * span) / max(1.0, max(d0, d1)))
        m_a = (0.5 * (e0[0] + e3[0]), 0.5 * (e0[1] + e3[1]))
        m_b = (0.5 * (e1[0] + e2[0]), 0.5 * (e1[1] + e2[1]))
        r0 = (m_a[0] + t * (m_b[0] - m_a[0]), m_a[1] + t * (m_b[1] - m_a[1]), z_eave + ridge_h)
        r1 = (m_b[0] + t * (m_a[0] - m_b[0]), m_b[1] + t * (m_a[1] - m_b[1]), z_eave + ridge_h)
        p0, p1, p2, p3 = (e0[0], e0[1], z_eave), (e1[0], e1[1], z_eave), (e2[0], e2[1], z_eave), (e3[0], e3[1], z_eave)
        roofs.add_quad(p0, p1, r1, r0, col)
        roofs.add_quad(p2, p3, r0, r1, col)
        roofs.add_tri(p1, p2, r1, col)
        roofs.add_tri(p3, p0, r0, col)
        return

    # Arbitrary L/U polygon: gentle inset ridge to centroid (works cleanly on convex/mostly-convex houses)
    apex = (cx, cy, z_eave + ridge_h)
    n = len(ring)
    for i in range(n):
        p0 = (ring[i][0], ring[i][1], z_eave)
        p1 = (ring[(i + 1) % n][0], ring[(i + 1) % n][1], z_eave)
        roofs.add_tri(p0, p1, apex, col)


def add_building(b: dict, walls: MeshBucket, roofs: MeshBucket, windows: MeshBucket, rng: random.Random):
    # Convert Three.js (x east, z south) -> Blender (x east, y north = -z)
    ring = ensure_ccw([(p[0], -p[1]) for p in b["ring"]])
    z0 = b["y"] - SKIRT_M
    h = b["h"]
    kind = b["kind"]
    is_pitched = b["roof"] == "pitched"

    ridge_h = min(2.6, max(1.4, h * 0.28)) if is_pitched else 0.0
    z_eave = b["y"] + (h - ridge_h * 0.55 if is_pitched else h)

    pal = HOUSE_WALLS if kind == "house" else (APT_WALLS if kind == "apartment" else COMM_WALLS)
    w_col = rgba(rng.choice(pal), rng, 0.025)
    r_col = rgba(rng.choice(SHINGLE_ROOFS if is_pitched else FLAT_ROOFS), rng, 0.025)
    win_col = rgba(WINDOW_COL, rng, 0.02)

    n = len(ring)
    storey_h = 3.1 if kind == "house" else 3.4
    floors = max(1, int((z_eave - b["y"]) / storey_h))
    win_offset = 0.04  # tiny outward offset avoids coplanar z-fighting without extra side quads

    for i in range(n):
        x0, y0 = ring[i]
        x1, y1 = ring[(i + 1) % n]
        seg = math.hypot(x1 - x0, y1 - y0)
        if seg < 0.2:
            continue
        walls.add_quad((x0, y0, z0), (x1, y1, z0), (x1, y1, z_eave), (x0, y0, z_eave), w_col)

        # Subtle horizontal window bands on wider faces (> 4 m) for crisp architectural rhythm
        if seg >= 4.0 and z_eave - b["y"] >= 3.2:
            nx, ny = (y1 - y0) / seg, -(x1 - x0) / seg  # outward normal for CCW ring
            margin = min(0.9, seg * 0.14)
            ux, uy = (x1 - x0) / seg, (y1 - y0) / seg
            ax, ay = x0 + ux * margin + nx * win_offset, y0 + uy * margin + ny * win_offset
            bx, by = x1 - ux * margin + nx * win_offset, y1 - uy * margin + ny * win_offset
            for fl in range(floors):
                wz0 = b["y"] + fl * storey_h + 1.05
                wz1 = min(z_eave - 0.55, wz0 + 1.25)
                if wz1 - wz0 >= 0.6:
                    windows.add_quad((ax, ay, wz0), (bx, by, wz0), (bx, by, wz1), (ax, ay, wz1), win_col)

    if is_pitched:
        add_pitched_roof(roofs, ring, z_eave, ridge_h, r_col)
    else:
        roofs.add_flat_cap(ring, z_eave, r_col)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    data = json.loads(DATA_JSON.read_text())
    rng = random.Random(42)

    walls = MeshBucket("surroundings_walls")
    roofs = MeshBucket("surroundings_roofs")
    windows = MeshBucket("surroundings_windows")

    for b in data["buildings"]:
        add_building(b, walls, roofs, windows, rng)

    col = bpy.data.collections.new("Surroundings")
    bpy.context.scene.collection.children.link(col)

    objs = [
        walls.to_object(make_mat("Surroundings_Walls", roughness=0.9), col),
        roofs.to_object(make_mat("Surroundings_Roofs", roughness=0.88), col),
        windows.to_object(make_mat("Surroundings_Windows", roughness=0.35, metallic=0.15), col),
    ]

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    blend_path = OUT_DIR / "surroundings.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))

    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

    glb_path = OUT_DIR / "surroundings.glb"
    kw = dict(
        filepath=str(glb_path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_normals=True,
        export_materials="EXPORT",
        export_attributes=True,
        export_lights=False,
        export_cameras=False,
        export_animations=False,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_color_quantization=8,
    )
    valid = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
    bpy.ops.export_scene.gltf(**{k: v for k, v in kw.items() if k in valid})

    tris = sum(len(b.tris) for b in (walls, roofs, windows))
    print(f"Built {len(data['buildings'])} buildings -> {tris:,} tris, {glb_path.stat().st_size / 1e6:.2f} MB ({glb_path.name})")


if __name__ == "__main__":
    main()
