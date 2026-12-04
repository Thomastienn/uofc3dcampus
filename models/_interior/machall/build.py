"""MacHall / MSC fixtures, from the photos in data/interiors/machall.json (each place's refs).

    flatpak run org.blender.Blender -b --factory-startup --python /abs/path/models/_interior/machall/build.py

Only the fixtures the photos show and that paint boxes cannot draw: glass food cases, a steam table, ATMs, bar stools,
backless high stools.
Counters, walls, fascias and menu screens are "paint" boxes in the JSON, coloured per outlet. Drink coolers reuse
food_other's qe_fridge (same black glass-door cooler). Colours sampled from the photos (magick -crop ... -scale 1x1).
Same frame and pipeline as ../build_interior.py (+X across, -Y front, +Z up, origin on the floor).
Writes <name>.glb here, machall.blend (all models laid out for hand editing; a rebuild overwrites it) and renders/.
"""

import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import build_interior as bi  # noqa: E402

PALETTE = {
    "mh_lit": "E8EEF0",      # lit case interior / shelves
    "mh_tray": "3A3A38",     # black food trays
    "mh_pastry": "C8924E",   # Bake Chef pastries (photo B98747-D29C5A)
    "mh_food": "B4652E",     # hot food in the Noodle & Grill / La Fe cases
    "mh_greens": "6E8A3C",   # vegetables in the steam table pans
    "mh_atm": "C9CCCE",      # ATM fascia (TD / BMO photos, light grey steel)
    "mh_screen": "1F3A55",   # ATM / card reader screens
    "mh_stool": "2E2C2B",    # Last Defence Lounge bar stools (photo 2B2A29)
    "mh_hframe": "E6E4DF",   # RBC On Campus high stool frame (white; legs too thin to sample cleanly)
    "mh_hseat": "575D68",    # RBC On Campus high stool seat (photo 575D68)
}
bi.COL.update({k: (*[bi.lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0) for k, h in PALETTE.items()})
FOOD = ("mh_food", "mh_greens", "mh_pastry")


def mh_case_top(M):
    """Countertop hot/deli case, 1.0 x 0.6 x 0.5 (sits on the counter top): steel base, glass box, two food trays."""
    M.box(-0.5, 0.5, -0.3, 0.3, 0, 0.06, "steel", skip=("-z",))
    M.box(-0.49, 0.49, -0.28, 0.28, 0.06, 0.07, "mh_lit", skip=("-z",))
    for k in range(4):
        x = -0.46 + k * 0.235
        M.box(x, x + 0.2, -0.24, 0.24, 0.07, 0.11, FOOD[k % 2], skip=("-z",))
    M.box(-0.48, 0.48, -0.25, 0.25, 0.27, 0.28, "mh_lit")                       # glass shelf
    for k in range(3):
        x = -0.42 + k * 0.3
        M.box(x, x + 0.24, -0.2, 0.2, 0.28, 0.31, FOOD[(k + 1) % 3], skip=("-z",))
    M.box(-0.5, 0.5, -0.3, 0.3, 0.06, 0.5, "glass", skip=("-z",), mat=1)
    M.box(-0.5, -0.48, -0.3, 0.3, 0.06, 0.5, "steel", skip=("-z",))             # end frames
    M.box(0.48, 0.5, -0.3, 0.3, 0.06, 0.5, "steel", skip=("-z",))


def mh_case_tall(M):
    """Floor bakery / deli case, 1.0 x 0.75 x 1.35: dark base, glass upper with three lit shelves of goods."""
    M.box(-0.5, 0.5, -0.375, 0.375, 0, 0.55, "dark", skip=("-z",))
    M.box(-0.49, 0.49, -0.36, 0.36, 0.55, 0.57, "mh_lit", skip=("-z",))
    for row in range(3):
        z = 0.6 + row * 0.24
        M.box(-0.48, 0.48, -0.33, 0.33, z, z + 0.015, "mh_lit")
        for k in range(5):
            x = -0.45 + k * 0.18
            M.box(x, x + 0.14, -0.25, 0.2, z + 0.015, z + 0.08, FOOD[2 if row else k % 3], skip=("-z",))
    M.box(-0.5, 0.5, -0.375, 0.375, 0.55, 1.35, "glass", skip=("-z",), mat=1)
    M.box(-0.5, -0.48, -0.375, 0.375, 0.55, 1.35, "steel", skip=("-z",))
    M.box(0.48, 0.5, -0.375, 0.375, 0.55, 1.35, "steel", skip=("-z",))
    M.box(-0.5, 0.5, -0.375, 0.375, 1.35, 1.38, "steel")


def mh_hotwell(M):
    """Steam table, 1.5 x 0.8 x 0.9 + sneeze guard to 1.35: steel body, six pans of food, glass guard over the front."""
    M.box(-0.75, 0.75, -0.4, 0.4, 0, 0.9, "steel", skip=("-z",))
    for k in range(6):
        x, y = -0.7 + (k % 3) * 0.47, (-0.33 if k < 3 else 0.02)
        M.box(x, x + 0.43, y, y + 0.31, 0.9, 0.93, FOOD[k % 2], skip=("-z",))
    for x in (-0.74, 0.72):
        M.box(x, x + 0.02, -0.3, -0.28, 0.9, 1.33, "steel")                    # guard posts
    M.box(-0.75, 0.75, -0.42, -0.1, 1.33, 1.35, "glass", mat=1)                  # guard top
    M.box(-0.75, 0.75, -0.42, -0.41, 1.1, 1.33, "glass", mat=1)                  # guard front


def mh_atm(M):
    """Free-standing ATM, 0.7 x 0.75 x 1.65: grey body, recessed screen, card / cash slots, keypad shelf."""
    M.box(-0.35, 0.35, -0.3, 0.45, 0, 1.65, "mh_atm")
    M.box(-0.22, 0.22, -0.32, -0.3, 1.12, 1.42, "mh_screen", skip=("+y",))
    M.box(-0.3, 0.3, -0.48, -0.3, 0.98, 1.02, "steel_dk", skip=("+y",))          # keypad shelf
    M.box(-0.12, 0.12, -0.46, -0.4, 1.02, 1.04, "black", skip=("-z", "+y"))      # keypad
    M.box(0.1, 0.26, -0.33, -0.3, 0.82, 0.86, "black", skip=("+y",))             # cash slot
    M.box(0.24, 0.3, -0.33, -0.3, 1.2, 1.24, "black", skip=("+y",))              # card slot
    M.box(-0.35, 0.35, -0.3, 0.45, 1.65, 1.67, "dark", skip=("-z",))


def mh_stool(M):
    """Bar stool with a low back, 0.42 x 0.42 x 1.05 (seat 0.75): dark frame, four legs, foot ring."""
    for x in (-0.18, 0.16):
        for y in (-0.18, 0.16):
            M.box(x, x + 0.02, y, y + 0.02, 0, 0.73, "mh_stool")
    M.box(-0.17, 0.17, -0.177, -0.163, 0.28, 0.3, "mh_stool")                      # foot rest
    M.box(-0.21, 0.21, -0.21, 0.21, 0.73, 0.78, "mh_stool")
    M.box(-0.19, 0.19, 0.17, 0.2, 0.78, 1.05, "mh_stool")                        # back


def mh_hstool(M):
    """Backless high stool, 0.4 x 0.4 x 0.75: white frame (tint it per place), four legs, foot ring, round grey seat."""
    for x in (-0.13, 0.11):   # legs inside the seat octagon (apothem 0.185) so their tops touch it
        for y in (-0.13, 0.11):
            M.box(x, x + 0.02, y, y + 0.02, 0, 0.7, "mh_hframe", skip=("-z", "+z"))
    M.box(-0.11, 0.11, -0.13, -0.11, 0.28, 0.3, "mh_hframe", skip=("-x", "+x"))   # foot ring, ends glued to the legs
    M.box(-0.11, 0.11, 0.11, 0.13, 0.28, 0.3, "mh_hframe", skip=("-x", "+x"))
    M.box(-0.13, -0.11, -0.11, 0.11, 0.28, 0.3, "mh_hframe", skip=("-y", "+y"))
    M.box(0.11, 0.13, -0.11, 0.11, 0.28, 0.3, "mh_hframe", skip=("-y", "+y"))
    ring = [(0.2 * math.cos(math.pi * (2 * i + 1) / 8), 0.2 * math.sin(math.pi * (2 * i + 1) / 8)) for i in range(8)]
    M.face([(x, y, 0.75) for x, y in ring], "mh_hseat", (0, 0, 1))
    M.face([(x, y, 0.7) for x, y in ring], "mh_hseat", (0, 0, -1))
    for i in range(8):
        (x0, y0), (x1, y1) = ring[i], ring[(i + 1) % 8]
        M.face([(x0, y0, 0.7), (x1, y1, 0.7), (x1, y1, 0.75), (x0, y0, 0.75)], "mh_hseat", (x0 + x1, y0 + y1, 0))


MODELS = (mh_case_top, mh_case_tall, mh_hotwell, mh_atm, mh_stool, mh_hstool)


def main():
    for block in list(bpy.data.objects):
        bpy.data.objects.remove(block)
    mats = bi.materials()
    cam = bi.render_setup()
    stats, objs = {}, []
    for build in MODELS:
        M = bi.Mesh()
        build(M)
        obj = bi.finish(M, build.__name__, mats)
        path = os.path.join(HERE, f"{build.__name__}.glb")
        bi.export(obj, path)
        stats[build.__name__] = bi.check(path)
        objs.append(obj)
    for i, obj in enumerate(objs):
        obj.location = (i * 1.8 - 4.5, 0, 0)
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = 900, 500
    bi.render(cam, os.path.join(HERE, "renders", "machall.png"), (-3.5, -8, 3.0), (0, 0, 0.8), lens=35)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "machall.blend"), compress=True)
    for k, v in stats.items():
        print("MH", k, v["triangles"], v["bytes"])


if __name__ == "__main__":
    main()
