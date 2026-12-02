"""Recreation models (gym equipment, studios, climbing, courts, pool, track, oval), placed by
viewer/src/interior/recProps.ts.

    flatpak run org.blender.Blender -b --factory-startup --python <abs path>/models/_interior/build_rec.py

Generic low-poly: no logos or text. Same pipeline and frame as build_interior.py (-Y = front). Writes
models/_interior/rec_<name>.glb, rec.blend (all models laid out for hand editing; a rebuild overwrites it)
and renders/rec_<name>.png.
"""

import math
import os
import sys

import bmesh
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_interior as bi  # noqa: E402
from build_places import bar, disc  # noqa: E402

COLOURS = {"maple": "C9A471", "water": "58A9CC", "deep": "2F7FA8", "navy": "173A5E", "tile": "D8DEDC",
           "ice": "DDEBF3", "track": "A8503C", "mirror": "A9CBD8", "rock": "A39A8B", "rock_dk": "857D70"}
bi.COL.update({k: (*[bi.lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0) for k, h in COLOURS.items()})

import rec_courts as courts  # noqa: E402
import rec_venues as venues  # noqa: E402
from rec_lines import At  # noqa: E402
from rec_walls import rec_boulder, rec_climb, rec_mirror  # noqa: E402


# ------------------------------------------------------------------ equipment ----
def treadmill(M):
    M.box(-0.4, 0.4, -0.9, 0.9, 0, 0.18, "steel_dk")
    M.box(-0.28, 0.28, -0.55, 0.86, 0.175, 0.2, "black")
    M.box(-0.39, 0.39, -0.89, -0.6, 0.175, 0.3, "dark")
    for x in (-0.34, 0.34):
        bar(M, (x, -0.7, 0.25), (x, -0.82, 1.25), 0.06, "steel")
        bar(M, (x, -0.8, 1.0), (x, -0.25, 1.0), 0.045, "dark")
    M.box(-0.36, 0.36, -0.9, -0.76, 1.2, 1.45, "dark")
    M.box(-0.2, 0.2, -0.765, -0.752, 1.24, 1.41, "screen")


def bike(M):
    for y in (-0.5, 0.5):
        M.box(-0.24, 0.24, y - 0.05, y + 0.05, 0, 0.07, "dark")
    bar(M, (0, -0.5, 0.05), (0, 0.5, 0.05), 0.06, "steel_dk")
    disc(M, (0, -0.28, 0.36), "x", 0.3, 0.09, "red", n=10)
    bar(M, (0, -0.28, 0.35), (0, 0.15, 0.35), 0.08, "dark")
    bar(M, (0, 0.15, 0.06), (0, 0.32, 0.9), 0.07, "dark")
    M.box(-0.1, 0.1, 0.2, 0.46, 0.88, 0.95, "black")
    bar(M, (0, -0.32, 0.4), (0, -0.46, 1.1), 0.06, "dark")
    bar(M, (-0.22, -0.47, 1.1), (0.22, -0.47, 1.1), 0.045, "black")


def elliptical(M):
    M.box(-0.3, 0.3, -0.95, 0.9, 0, 0.1, "dark")
    disc(M, (0, 0.55, 0.36), "x", 0.3, 0.2, "steel_dk", n=10)
    bar(M, (0, -0.7, 0.08), (0, -0.8, 1.35), 0.09, "steel")
    M.box(-0.2, 0.2, -0.9, -0.76, 1.3, 1.55, "dark")
    M.box(-0.14, 0.14, -0.766, -0.752, 1.34, 1.5, "screen")
    for s, y in ((-1, -0.15), (1, 0.15)):
        M.box(s * 0.22 - 0.08, s * 0.22 + 0.08, y - 0.22, y + 0.22, 0.24 + y / 2, 0.29 + y / 2, "black")
        bar(M, (s * 0.22, y, 0.26 + y / 2), (s * 0.12, 0.55, 0.4), 0.05, "steel_dk")
        bar(M, (s * 0.28, y, 0.25 + y / 2), (s * 0.28, -0.62, 1.55), 0.045, "black")
        bar(M, (s * 0.28, -0.62, 0.9), (0, -0.74, 0.9), 0.06, "steel_dk")


def rower(M):
    bar(M, (0, -0.8, 0.3), (0, 1.15, 0.3), 0.1, "steel")
    for y in (-0.8, 1.05):
        M.box(-0.26, 0.26, y - 0.05, y + 0.05, 0, 0.06, "dark")
        bar(M, (0, y, 0.04), (0, y, 0.3), 0.07, "dark")
    disc(M, (0, -0.98, 0.42), "x", 0.27, 0.16, "dark", n=10)
    bar(M, (0, -0.8, 0.3), (0, -0.98, 0.42), 0.09, "dark")
    M.box(-0.15, 0.15, 0.5, 0.8, 0.34, 0.42, "black")
    bar(M, (0, -0.7, 0.33), (0, -0.45, 0.85), 0.04, "dark")
    M.box(-0.1, 0.1, -0.5, -0.42, 0.8, 0.96, "screen")
    bar(M, (-0.24, -0.62, 0.62), (0.24, -0.62, 0.62), 0.04, "black")
    bar(M, (0, -0.62, 0.62), (0, -0.55, 0.64), 0.03, "black")
    for x in (-0.13, 0.13):
        M.box(x - 0.06, x + 0.06, -0.55, -0.35, 0.25, 0.43, "dark")


def barbell(M, y, z, half=1.0):
    bar(M, (-half, y, z), (half, y, z), 0.035, "steel")
    for s in (-1, 1):
        disc(M, (s * (half - 0.16), y, z), "x", 0.22, 0.07, "black", n=8)
        disc(M, (s * (half - 0.09), y, z), "x", 0.16, 0.05, "red", n=8)


def power_rack(M):
    for x in (-0.6, 0.6):
        for y in (-0.55, 0.55):
            bar(M, (x, y, 0), (x, y, 2.25), 0.08, "red")
        bar(M, (x, -0.55, 2.22), (x, 0.55, 2.22), 0.07, "dark")
        bar(M, (x, -0.55, 0.05), (x, 0.55, 0.05), 0.07, "dark")
        bar(M, (x, -0.55, 0.85), (x, 0.55, 0.85), 0.05, "steel_dk")
    for y in (-0.55, 0.55):
        bar(M, (-0.6, y, 2.18), (0.6, y, 2.18), 0.06, "dark")
    barbell(M, -0.6, 1.4, 0.85)


def bench(M, rack=False):
    """Weight bench; with `rack`, uprights and a loaded bar (Olympic bench)."""
    M.box(-0.15, 0.15, -0.45, 0.65, 0.4, 0.5, "black")
    for y in (-0.3, 0.55):
        bar(M, (0, y, 0.02), (0, y, 0.41), 0.07, "steel_dk")
        M.box(-0.25, 0.25, y - 0.04, y + 0.04, 0, 0.05, "dark")
    if rack:
        for x in (-0.45, 0.45):
            bar(M, (x, -0.38, 0.02), (x, -0.38, 1.05), 0.07, "dark")
            M.box(x - 0.06, x + 0.06, -0.58, -0.18, 0, 0.05, "dark")
        barbell(M, -0.42, 1.07, 0.82)


def dumbbells(M):
    """Two-tier dumbbell rack, 2 m."""
    for x in (-0.95, 0.95):
        bar(M, (x, 0.2, 0.02), (x, 0.05, 0.9), 0.07, "dark")
        M.box(x - 0.05, x + 0.05, -0.25, 0.28, 0, 0.05, "dark")
    for y, z in ((-0.08, 0.45), (0.06, 0.82)):
        bar(M, (-0.97, y, z), (0.97, y, z), 0.07, "steel_dk")
        for x in (-0.95, 0.95):
            bar(M, (x, y, z), (x, 0.2 - 0.17 * z, z), 0.05, "dark")
        for k in range(6):
            x, r = -0.75 + k * 0.3, 0.06 + k * 0.007
            bar(M, (x, y - 0.13, z + 0.03 + r), (x, y + 0.13, z + 0.03 + r), 0.03, "steel")
            for s in (-0.12, 0.12):
                disc(M, (x, y + s, z + 0.03 + r), "y", r, 0.07, "black", n=6)


def stack(M, x, y):
    """Selectorised weight stack in its frame."""
    M.box(x - 0.2, x + 0.2, y - 0.14, y + 0.14, 0, 0.08, "dark")
    for dx in (-0.17, 0.17):
        bar(M, (x + dx, y, 0.06), (x + dx, y, 1.75), 0.05, "steel_dk")
    for k in range(9):
        M.box(x - 0.14, x + 0.14, y - 0.09, y + 0.09, 0.12 + k * 0.085, 0.19 + k * 0.085, "black" if k != 5 else "yellow")
    bar(M, (x, y, 0.81), (x, y, 1.72), 0.025, "steel")
    M.box(x - 0.2, x + 0.2, y - 0.1, y + 0.1, 1.72, 1.82, "dark")


def cable_crossover(M):
    """Two cable towers joined by a top beam, 3.1 m."""
    for s in (-1, 1):
        stack(M, s * 1.35, 0)
        bar(M, (s * 1.35, 0, 1.78), (s * 1.35, 0, 2.3), 0.1, "steel")
        bar(M, (s * 1.35, -0.05, 2.0), (s * 0.85, -0.45, 1.35), 0.015, "black")
        bar(M, (s * 0.85, -0.58, 1.35), (s * 0.85, -0.32, 1.35), 0.04, "red")
    bar(M, (-1.4, 0, 2.28), (1.4, 0, 2.28), 0.1, "steel")
    bar(M, (-0.8, -0.09, 2.2), (0.8, -0.09, 2.2), 0.035, "black")
    for x in (-0.6, 0.6):
        bar(M, (x, -0.09, 2.2), (x, 0, 2.28), 0.035, "dark")


def selector(M, colour="red"):
    """Seated selectorised press: stack behind, seat, back pad, two arms."""
    stack(M, 0, 0.42)
    M.box(-0.045, 0.045, -0.55, 0.42, 0, 0.09, "dark")
    bar(M, (0, -0.25, 0.05), (0, -0.25, 0.48), 0.09, "steel")
    M.box(-0.2, 0.2, -0.5, -0.1, 0.46, 0.56, colour)
    bar(M, (0, -0.06, 0.45), (0, 0.06, 1.15), 0.07, "steel")
    M.box(-0.17, 0.17, -0.09, 0.04, 0.62, 1.18, colour)
    for s in (-1, 1):
        bar(M, (s * 0.1, 0.42, 1.55), (s * 0.42, 0.05, 1.45), 0.06, "steel")
        bar(M, (s * 0.42, 0.05, 1.45), (s * 0.42, -0.32, 0.95), 0.05, "steel")
        bar(M, (s * 0.42, -0.32, 0.95), (s * 0.26, -0.36, 0.95), 0.045, "black")


def leg_press(M):
    """Plate-loaded 45 degree sled."""
    M.box(-0.45, 0.45, -0.7, 0.65, 0, 0.09, "dark")
    for x in (-0.35, 0.35):
        bar(M, (x, -0.2, 0.06), (x, 0.55, 1.1), 0.08, "steel")
        bar(M, (x, 0.55, 0.06), (x, 0.55, 1.12), 0.08, "dark")
    M.box(-0.37, 0.37, 0.14, 0.3, 0.55, 1.05, "black")
    bar(M, (-0.7, 0.25, 0.75), (0.7, 0.25, 0.75), 0.05, "steel")
    for s in (-1, 1):
        disc(M, (s * 0.55, 0.25, 0.75), "x", 0.22, 0.1, "black", n=8)
    bar(M, (0, -0.45, 0.06), (0, -0.45, 0.33), 0.1, "dark")
    M.box(-0.24, 0.24, -0.62, -0.28, 0.3, 0.4, "red")
    M.box(-0.24, 0.24, -0.72, -0.6, 0.35, 0.95, "red")


def kettlebell(M, x, y, r, colour):
    disc(M, (x, y, r * 0.8), "z", r, r * 1.6, colour, n=7)
    for s in (-1, 1):
        bar(M, (x + s * r * 0.5, y, r * 1.5), (x + s * r * 0.5, y, r * 2.4), 0.035, "steel_dk")
    bar(M, (x - r * 0.6, y, r * 2.35), (x + r * 0.6, y, r * 2.35), 0.04, "steel_dk")


# ------------------------------------------------------------- fitness zones ----
def rec_cardio(M):
    treadmill(At(M, -1.2, 0))
    elliptical(At(M, -0.2, 0.1))
    bike(At(M, 0.65, 0.2))
    rower(At(M, 1.35, -0.05))


def rec_machines(M):
    cable_crossover(At(M, 0, 0.95))
    selector(At(M, -0.9, -0.5))
    leg_press(At(M, 0.8, -0.5))


def rec_free(M):
    dumbbells(At(M, 0, 0.95))
    power_rack(At(M, -0.8, -0.45))
    bench(At(M, 0.78, -0.5), rack=True)


def rec_func(M):
    """Functional and circuit corner: mats, plyo boxes, kettlebells, medicine balls, bench, rower, rollers."""
    for x, colour in ((-1.1, "blue"), (-0.2, "mat")):
        M.box(x - 0.4, x + 0.4, -1.2, 0.5, 0, 0.05, colour, skip=("-z",))
    for x, s in ((-1.25, 0.6), (-0.55, 0.45)):
        M.box(x - 0.3, x + 0.3, 0.65, 1.15, 0, s, "wood", skip=("-z",))
    for i, colour in enumerate(("yellow", "green", "red", "black")):
        kettlebell(M, 0.1 + i * 0.4, 1.0, 0.1 + i * 0.015, colour)
    for i, colour in enumerate(("purple", "orange", "blue")):
        disc(M, (-0.2, -0.95 + i * 0.4, 0.2), "z", 0.16, 0.3, colour, n=8)
    bench(At(M, 0.5, -0.45))
    rower(At(M, 1.3, 0))
    disc(M, (-1.1, -0.5, 0.12), "x", 0.08, 0.7, "orange", n=8)


MODELS = (rec_cardio, rec_machines, rec_free, rec_func, rec_mirror, rec_boulder, rec_climb)
VENUES = {"rec_redgym": courts.redgym, "rec_goldgym": courts.goldgym, "rec_jackgym": courts.jackgym,
          "rec_squash": courts.squash, "rec_racquet": courts.racquetball, "rec_pool": venues.pool,
          "rec_track": venues.track, "rec_oval": venues.oval, "rec_gymnastics": venues.gymnastics,
          "rec_wrestling": venues.wrestling}


def export(obj, path):
    """bi.export without normals (three.js then shades flat, in under half the bytes) and with 16-bit positions:
    court lines sit 3 mm apart on floors up to 190 m long."""
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_apply=True,
        export_yup=True, export_image_format="NONE", export_vertex_color="NAME", export_vertex_color_name="Col",
        export_all_vertex_colors=False, export_normals=False,
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=10,
        export_draco_position_quantization=16, export_draco_color_quantization=8)


def main():
    for block in list(bpy.data.objects):
        bpy.data.objects.remove(block)
    mats = bi.materials()
    cam = bi.render_setup()
    scene = bpy.context.scene
    scene.cycles.samples = 12
    scene.render.resolution_x, scene.render.resolution_y = 900, 650
    bpy.data.objects["floor"].hide_render = True
    stats, objs = {}, []
    builds = {b.__name__: b for b in MODELS} | VENUES
    for name, build in builds.items():
        M = bi.Mesh()
        build(M)
        under = [f for f in M.bm.faces if all(v.co.z < 1e-4 for v in f.verts)]   # never seen, and they overlap
        bmesh.ops.delete(M.bm, geom=under, context="FACES")
        obj = bi.finish(M, name, mats)
        path = os.path.join(HERE, f"{name}.glb")
        export(obj, path)
        stats[name] = bi.check(path, max_tris=12000)
        size = max(obj.dimensions.x, obj.dimensions.y, 3)
        bi.render(cam, os.path.join(HERE, "renders", f"{name}.png"), (-size * 0.65, -size * 1.0, size * 0.85), (0, 0, 0.6), lens=45)
        obj.hide_render = True
        objs.append(obj)
    x = 0.0
    for obj in objs:                                                          # laid out in a row, for hand editing
        obj.hide_render = False
        obj.location.x = x + obj.dimensions.x / 2
        x += obj.dimensions.x + 3
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "rec.blend"), compress=True)
    for k, v in stats.items():
        print("REC", k, v["triangles"], v["bytes"], v["min"], v["max"])
    print("REC total bytes", sum(v["bytes"] for v in stats.values()))


if __name__ == "__main__":
    main()
