"""Build the buildings around campus for High: the Ultra city's own (data/ultra/mesh.bin), made light -> surroundings.blend + surroundings.glb.

Usage:
  flatpak run --filesystem=home org.blender.Blender --background --python-exit-code 1 --python "$PWD/models/_surroundings/build.py"

footprints.png (scripts/fetch_surroundings.py) says which of them stand around campus, so no campus building is drawn twice.
Ultra builds a facade from boxes, 12 triangles each, in front of a glass wall; here only the faces that show are kept.
One mesh per material and TILE_M square, so the viewer skips the squares out of view.
Coordinates match campusfinder world space (+x east, +y up above terrain datumM, +z south); Blender's y is north.
"""

import gzip
import json
import zlib
from pathlib import Path

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parent.parent.parent
ULTRA = ROOT / "data" / "ultra"
OUT_DIR = Path(__file__).resolve().parent
FOOT_X0, FOOT_Z0 = -1530, -1270  # world metres of footprints.png's north-west corner, 1 m a pixel (scripts/fetch_surroundings.py)
GONE = [(365, 335, 480, 425)]  # world metres: the sports dome on Foothills Athletic Park, taken down by 2024 (City aerials)
KX, KY, SHIFT_Y = 1.0031533, 1.0004918, -33.289  # Ultra's metres to world metres: city/web/src/orbit.js's fit
TILE_M = 650.0
SINK_M = 1.0  # walls go this much deeper: High's ground is up to 0.6 m lower than Ultra's under a few of them
THIN_M = 1.6  # a facade box is thinner than this, a rooftop unit thicker
CALM, ALIKE, MOVE_M = 25, 0.8, 1.2  # calm_roofs(): rounds; the cosine past which two faces are not of one plane; m a corner may move
# city/web/build/w1_mesh.py MAT
GLASS, WALLS, GRAVEL, ROOFS, BLOCK = 0, (1, 2, 3, 4), 5, (6, 7, 9), 8
LIDAR_ROOF = 6


def read_ultra():
    n = json.loads((ULTRA / "parts.json").read_text())["files"]["mesh.bin"][0]
    parts = [(ULTRA / f"mesh.bin.{i}.bin").read_bytes() for i in range(n)]
    return b"".join(gzip.decompress(b) if b[:2] == b"\x1f\x8b" else zlib.decompress(b) for b in parts)


def footprints():
    im = bpy.data.images.load(str(OUT_DIR / "footprints.png"))
    w, h = im.size
    px = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(px)
    bpy.data.images.remove(im)
    foot = px.reshape(h, w, 4)[::-1, :, 0] > 0.5  # Blender's first row is the bottom one
    for x0, z0, x1, z1 in GONE:
        foot[z0 - FOOT_Z0:z1 - FOOT_Z0, x0 - FOOT_X0:x1 - FOOT_X0] = False
    return foot


def shown_faces(tri, pos, nrm):
    """Which triangles of one wall material to keep: all but the sides of facade boxes that never or hardly show.

    tri: (n, 3) vertex indices in the pipeline's order: plain triangles, then quads as two triangles each, where a box
    (city/pipeline/meshkit.py boxes()) is six quads: front, back, two ends, top, bottom."""
    keep = np.ones(len(tri), bool)
    pair = (tri[:-1, 0] == tri[1:, 0]) & (tri[:-1, 2] == tri[1:, 1])
    back = pair[::-1][::2]  # quads counted from the end
    nq = len(back) if back.all() else int(np.argmin(back))
    if nq < 6:
        return keep
    first = len(tri) - 2 * nq
    q = tri[first::2]
    n, p = nrm[q[:, 0]], pos[q[:, 0]]
    c = (pos[q[:, 0]] + pos[q[:, 2]]) / 2
    i = np.arange(nq - 5)
    same = lambda a, b: (n[i + a] * n[i + b]).sum(1) < -0.98
    box = same(0, 1) & same(2, 3) & (n[i + 4, 2] > 0.98) & (n[i + 5, 2] < -0.98) & (abs(n[i, 2]) < 0.02)
    thick = ((p[i] - p[i + 1]) * n[i]).sum(1)
    wide = np.linalg.norm((c[i + 2] - c[i + 3])[:, :2], axis=1)
    high = c[i + 4, 2] - c[i + 5, 2]
    drop = np.zeros(nq, bool)
    for k in (1, 2, 3, 5):
        drop[i[box & (thick < THIN_M)] + k] = True
    drop[i[box & (thick < THIN_M) & ((wide < high) | (thick < 0.1))] + 4] = True  # tops of piers and of window frames
    drop[i[box & (thick >= THIN_M)] + 5] = True
    keep[first:] = ~np.repeat(drop, 2)
    return keep


def calm_roofs(pos, tri):
    """Heights of pos with the lidar's noise out of the roofs laid from its points (city/pipeline/bigbuild.py's curved()): their flat parts
    come out flat and keep their edges, where each triangle stood at its own angle like crumpled paper.

    Each face takes the mean direction of those round it that face nearly its way, then the corners move up or down to fit
    (Sun et al. 2007, "Fast and effective feature-preserving mesh denoising"). Whatever shares a corner, a wall, moves with it."""
    _, spot = np.unique(np.round(pos * 50).astype(np.int64), axis=0, return_inverse=True)
    spot = spot.ravel()
    n_s = spot.max() + 1
    xyz = np.zeros((n_s, 3))
    xyz[spot] = pos
    f = spot[tri]
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]

    def facing():
        n = np.cross(xyz[f[:, 1]] - xyz[f[:, 0]], xyz[f[:, 2]] - xyz[f[:, 0]])
        size = np.linalg.norm(n, axis=1)
        n *= np.where(n[:, 2] < 0, -1, 1)[:, None] / np.maximum(size, 1e-9)[:, None]
        return n, size / 2
    n, size = facing()
    f, n, size = (a[(n[:, 2] > 0.35) & (size > 1e-4)] for a in (f, n, size))  # a steeper one is a step between two levels
    if not len(f):
        return pos[:, 2]
    # pairs of faces that share a corner
    at = np.argsort(f.ravel(), kind="stable")
    corner, face = f.ravel()[at], np.repeat(np.arange(len(f)), 3)[at]
    first = np.searchsorted(corner, corner)
    pairs = [np.c_[face[k:], face[:-k]][first[k:] <= np.arange(len(face) - k)] for k in range(1, 12) if k < len(face)]
    a, b = np.concatenate(pairs).T
    a, b = np.r_[a, b], np.r_[b, a]
    for _ in range(CALM):
        w = np.maximum((n[a] * n[b]).sum(1) - ALIKE, 0) ** 2 * size[b]
        n = n * (size * (1 - ALIKE) ** 2)[:, None] + np.stack([np.bincount(a, w * n[b, k], len(f)) for k in range(3)], 1)
        n /= np.linalg.norm(n, axis=1, keepdims=True)
    was = xyz[:, 2].copy()
    times = np.maximum(np.bincount(f.ravel(), minlength=n_s), 1)
    for _ in range(CALM):
        mid = xyz[f].mean(1)
        lift = sum(np.bincount(f[:, k], ((mid - xyz[f[:, k]]) * n).sum(1) / n[:, 2], n_s) for k in range(3))
        xyz[:, 2] = np.clip(xyz[:, 2] + lift / times, was - MOVE_M, was + MOVE_M)
    return pos[:, 2] + (xyz[:, 2] - was)[spot]


def make_mat(name, roughness, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_backface_culling = name != "surroundings_roof"  # eaves are seen from below
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Color"
    nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def to_object(name, pos, col, uv, tri, mat, coll):
    use, tri = np.unique(tri, return_inverse=True)
    loops = tri.ravel().astype(np.int32)
    n_t = len(loops) // 3
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(len(use))
    mesh.vertices.foreach_set("co", pos[use].astype(np.float32).ravel())
    mesh.loops.add(n_t * 3)
    mesh.loops.foreach_set("vertex_index", loops)
    mesh.polygons.add(n_t)
    mesh.polygons.foreach_set("loop_start", np.arange(0, n_t * 3, 3, dtype=np.int32))
    mesh.update(calc_edges=True)
    mesh.shade_flat()
    layer = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    layer.data.foreach_set("color", np.c_[col[use], np.ones(len(use))][loops].astype(np.float32).ravel())
    if uv is not None:
        mesh.uv_layers.new(name="place").data.foreach_set("uv", uv[use][loops].astype(np.float32).ravel())
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    coll.objects.link(obj)
    return n_t


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    buf, foot = read_ultra(), footprints()
    rise = json.loads((ULTRA / "z0.json").read_text())["z0"] - json.loads((ROOT / "data" / "terrain.json").read_text())["datumM"]
    # kind -> (positions, colours, aerial places, triangles), Ultra tile by Ultra tile
    out = {"wall": [], "glass": [], "roof": []}
    for m in json.loads((ULTRA / "mesh.json").read_text()):
        if m["g"] in ("ground", "far"):
            continue

        def arr(k, typ, w):
            return np.frombuffer(buf, typ, m["nv"] * w, m["v"][k]).reshape(-1, w)
        p = arr(0, "<u2", 4)[:, :3] / 65535 * m["sz"] + m["lo"]
        t = arr(1, "<u2", 2) / 65535 * m["tsz"] + m["tlo"]
        n = arr(2, "i1", 4)
        col = (arr(3, "u1", 4)[:, :3] / 255) ** 2
        tri = np.frombuffer(buf, "<u4", m["ni"], m["i"]).reshape(-1, 3)
        pos = np.stack([p[:, 0] / KX, (p[:, 1] - SHIFT_Y) / KY, p[:, 2] + rise], 1)
        # where a roof lies on the aerial, in world km east and south (the photo leans, so not right below it); glTF turns v over
        uv = np.stack([t[:, 0] / KX / 1000, 1 - (SHIFT_Y - t[:, 1]) / KY / 1000], 1)
        # a wall has there what it is made of (WALLS, BLOCK) and its height over the building's foot, for viewer/src/map/ground/city/cladding.ts
        clad = np.stack([n[:, 3], 1 - t[:, 1]], 1)
        c = pos[tri].mean(1)
        u, v = np.floor(c[:, 0] - FOOT_X0).astype(int), np.floor(-c[:, 1] - FOOT_Z0).astype(int)
        near = (u >= 0) & (v >= 0) & (u < foot.shape[1]) & (v < foot.shape[0])
        near[near] = foot[v[near], u[near]]
        mat, nrm = n[tri[:, 0], 3], n[:, :3] / 127
        pos[:, 2] = calm_roofs(pos, tri[near & (mat == LIDAR_ROOF)])
        for i in WALLS:
            s = np.flatnonzero(mat == i)
            if len(s):
                near[s] &= shown_faces(tri[s], pos, nrm)
        z = pos[tri][:, :, 2]
        tall = (abs(nrm[tri[:, 0], 2]) < 0.2) & (np.ptp(z, axis=1) > 1.5)
        low = np.unique(tri[tall][z[tall] < z[tall].min(1, keepdims=True) + 0.01])
        pos[low, 2] -= SINK_M
        clad[low, 1] += SINK_M
        for kind, ids in (("wall", (*WALLS, BLOCK)), ("glass", (GLASS,)), ("roof", (GRAVEL, *ROOFS))):
            s = near & np.isin(mat, ids)
            if s.any():
                out[kind].append((pos, col, uv if kind == "roof" else clad, tri[s]))

    coll = bpy.data.collections.new("Surroundings")
    bpy.context.scene.collection.children.link(coll)
    mats = {"wall": make_mat("surroundings_wall", 0.9), "roof": make_mat("surroundings_roof", 0.9),
            "glass": make_mat("cf_glass_surroundings", 0.35, 0.15)}  # cf_glass_: lit at night (viewer/src/life/light/night.ts)
    total = 0
    for kind, parts in out.items():
        at = np.cumsum([0] + [len(p[0]) for p in parts])
        pos, col, uv = (np.concatenate([p[k] for p in parts]) for k in range(3))
        tri = np.concatenate([p[3] + o for p, o in zip(parts, at)])
        tile = np.floor(pos[tri].mean(1)[:, :2] / TILE_M).astype(int)
        for x, y in np.unique(tile, axis=0):
            s = (tile == (x, y)).all(1)
            total += to_object(f"surroundings_{kind}_{x}_{y}", pos, col, None if kind == "glass" else uv, tri[s], mats[kind], coll)
        print(kind, f"{len(tri):,} tris")

    bpy.ops.wm.save_as_mainfile(filepath=str(OUT_DIR / "surroundings.blend"), compress=True)
    glb_path = OUT_DIR / "surroundings.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        export_yup=True,
        export_normals=True,
        export_materials="EXPORT",
        export_vertex_color="MATERIAL",
        export_lights=False,
        export_cameras=False,
        export_animations=False,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=16,
        export_draco_normal_quantization=8,
        export_draco_color_quantization=8,
        export_draco_texcoord_quantization=14,
    )
    print(f"{len(coll.objects)} meshes, {total:,} tris, {glb_path.stat().st_size / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
