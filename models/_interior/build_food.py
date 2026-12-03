"""Gear that tells the food, drink, lounge and retail outlets apart, placed by viewer/src/interior/foodProps.ts.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/path/models/_interior/build_food.py

Generic low-poly equipment: no logos or text (the viewer draws the name signs and the brand-coloured panels).
Same pipeline and frame as build_interior.py. Writes models/_interior/<name>.glb, food.blend (all models laid out for hand editing; a rebuild
overwrites it) and renders/food.png.
"""

import os
import random
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_interior as bi  # noqa: E402
from build_places import GOODS, back_counter, bar, disc, menu  # noqa: E402

PALETTE = {
    "bread": "C9924F", "crust": "8F5A2A", "cream": "F3E6C8", "meat": "7A4630", "salmon": "F08A62",
    "nori": "223027", "bamboo": "C9A66B", "pink": "E79AAE", "amber_gl": "B0702A", "green_gl": "35603F",
}
bi.COL.update({k: (*[bi.lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0) for k, h in PALETTE.items()})


def post(M, x, y, z0, z1, r, colour, n=8):
    """Upright prism from z0 to z1."""
    disc(M, (x, y, (z0 + z1) / 2), "z", r, z1 - z0, colour, n)


# ----------------------------------------------------------- counter displays ----
# On a counter, origin at the base, 0.7 x 0.4, -Y = customer side.
def sandwich(M):
    """Open ingredient line: pans of fillings under a guard shelf with rolls."""
    M.box(-0.35, 0.35, -0.2, 0.2, 0, 0.06, "steel")
    fills = ("green", "red", "yellow", "meat", "purple", "cream", "orange", "nori")
    for i, colour in enumerate(fills):
        x, y = -0.325 + (i % 4) * 0.165, -0.165 + (i // 4) * 0.17
        M.box(x, x + 0.15, y, y + 0.155, 0.055, 0.095, colour, skip=("-z",))
    for x in (-0.34, 0.34):
        bar(M, (x, 0.185, 0.05), (x, 0.185, 0.3), 0.02, "steel_dk")
    M.box(-0.35, 0.35, 0.02, 0.2, 0.295, 0.31, "steel")
    for x in (-0.19, 0.17):
        disc(M, (x, 0.1, 0.355), "x", 0.047, 0.3, "bread")


def sushi(M):
    """Stepped sushi display: maki rolls in front, nigiri behind."""
    M.box(-0.35, 0.35, -0.2, 0.2, 0, 0.05, "black")
    M.box(-0.33, 0.33, 0.0, 0.19, 0.045, 0.13, "bamboo")
    for k in range(6):
        x = -0.275 + k * 0.11
        post(M, x, -0.1, 0.048, 0.11, 0.045, "nori")
        post(M, x, -0.1, 0.108, 0.118, 0.034, "white")
        post(M, x, -0.1, 0.116, 0.125, 0.015, ("salmon", "green", "orange")[k % 3], 6)
    for k in range(5):
        x = -0.29 + k * 0.123
        M.box(x, x + 0.085, 0.03, 0.15, 0.128, 0.165, "white")
        M.box(x - 0.004, x + 0.089, 0.022, 0.158, 0.163, 0.185, ("salmon", "red", "salmon", "yellow", "red")[k])


def bakes(M):
    """Three-tier stand of buns, donuts and pretzel-sized rounds."""
    for x in (-0.34, 0.34):
        bar(M, (x, 0.17, 0), (x, 0.17, 0.52), 0.02, "steel_dk")
    for t, z in enumerate((0.02, 0.2, 0.38)):
        M.box(-0.35, 0.35, -0.16 + t * 0.04, 0.18, z, z + 0.015, "steel")
        for k in range(4):
            x, y = -0.255 + k * 0.17, -0.04 + t * 0.045
            post(M, x, y, z + 0.012, z + 0.065, 0.07, ("bread", "crust", "bread", "yellow")[(k + t) % 4])
            post(M, x, y, z + 0.062, z + 0.078, 0.042, ("cream", "pink", "crust", "cream")[(k + 2 * t) % 4], 6)


def softserve(M):
    """Soft-serve machine and a stand of filled cones."""
    M.box(-0.34, 0.04, -0.06, 0.2, 0, 0.52, "steel")
    M.box(-0.32, 0.02, -0.068, -0.055, 0.34, 0.49, "blue")
    for x in (-0.23, -0.07):
        post(M, x, -0.095, 0.27, 0.34, 0.025, "dark")
        M.box(x - 0.018, x + 0.018, -0.1, -0.058, 0.318, 0.352, "steel_dk")
        bar(M, (x, -0.09, 0.35), (x, -0.13, 0.43), 0.018, "red")
    M.box(0.08, 0.34, -0.1, 0.08, 0, 0.05, "dark")
    for x in (0.15, 0.27):
        post(M, x, -0.01, 0.048, 0.1, 0.022, "crust", 6)
        post(M, x, -0.01, 0.098, 0.17, 0.037, "bamboo", 6)
        for k, r in enumerate((0.052, 0.04, 0.027, 0.012)):
            post(M, x, -0.01, 0.168 + k * 0.032, 0.202 + k * 0.032, r, "cream")


# ----------------------------------------------------------------- back lines ----
# 1.8 m, -Y = front, like build_places.kitchen.
def oven(M):
    """Stainless two-deck oven, pizzas on the bench."""
    back_counter(M)
    M.box(-0.85, 0.05, -0.2, 0.24, 0.895, 1.5, "steel")
    for z in (0.98, 1.24):
        M.box(-0.76, -0.12, -0.212, -0.198, z, z + 0.18, "black")
        M.box(-0.7, -0.18, -0.235, -0.195, z + 0.19, z + 0.215, "steel_dk")
    M.box(-0.08, 0.01, -0.212, -0.198, 1.0, 1.42, "dark")
    M.box(-0.88, 0.08, -0.23, 0.25, 1.495, 1.54, "dark")
    for x in (0.32, 0.67):
        post(M, x, -0.05, 0.895, 0.925, 0.16, "bread", 12)
        post(M, x, -0.05, 0.922, 0.935, 0.13, "red", 12)
        for k, (dx, dy) in enumerate(((-0.06, -0.03), (0.05, -0.05), (0.01, 0.06))):
            post(M, x + dx, -0.05 + dy, 0.933, 0.945, 0.03, ("yellow", "meat", "yellow")[k], 6)
    menu(M)


def drinks(M):
    """Soda fountain with tap levers and cup stacks."""
    back_counter(M)
    M.box(-0.82, -0.02, -0.1, 0.22, 0.895, 1.5, "dark")
    M.box(-0.82, -0.02, -0.24, -0.095, 0.895, 0.93, "steel")
    for k, colour in enumerate(GOODS[:6]):
        x = -0.74 + k * 0.128
        M.box(x - 0.045, x + 0.045, -0.112, -0.097, 1.28, 1.46, colour)
        M.box(x - 0.018, x + 0.018, -0.15, -0.098, 1.19, 1.24, "steel_dk")
        post(M, x, -0.17, 0.928, 1.03, 0.032, "white", 6)
    for x in (0.12, 0.24):
        post(M, x, -0.05, 0.895, 1.2, 0.045, "white")
    menu(M)


def juice(M):
    """Blenders with coloured jugs."""
    back_counter(M)
    for k, colour in enumerate(("orange", "pink", "green", "yellow")):
        x = -0.72 + k * 0.24
        M.box(x - 0.075, x + 0.075, -0.2, -0.04, 0.895, 1.02, "dark")
        post(M, x, -0.12, 1.018, 1.26, 0.062, colour)
        post(M, x, -0.12, 1.258, 1.29, 0.068, "black")
    menu(M)


def urns(M):
    """Drip brewers with glass pots and two tall urns."""
    back_counter(M)
    for x in (-0.68, -0.38, -0.08):
        M.box(x - 0.11, x + 0.11, 0.0, 0.2, 0.895, 1.4, "steel")
        M.box(x - 0.11, x + 0.11, -0.2, 0.005, 1.24, 1.4, "dark")
        post(M, x, -0.1, 0.895, 0.93, 0.085, "black")
        post(M, x, -0.1, 0.928, 1.07, 0.075, "crust")
        post(M, x, -0.1, 1.068, 1.1, 0.055, "black")
        bar(M, (x + 0.07, -0.1, 1.05), (x + 0.13, -0.1, 0.96), 0.022, "black")
    for x in (0.35, 0.67):
        post(M, x, 0.0, 0.895, 0.97, 0.1, "dark")
        post(M, x, 0.0, 0.968, 1.5, 0.13, "steel", 10)
        post(M, x, 0.0, 1.498, 1.55, 0.14, "black", 10)
        M.box(x - 0.02, x + 0.02, -0.17, -0.115, 1.04, 1.09, "black")
    menu(M)


def wok(M):
    """Wok burners, bamboo steamer stacks and an extraction hood."""
    back_counter(M)
    for k, x in enumerate((-0.65, -0.2)):
        post(M, x, -0.03, 0.895, 0.94, 0.15, "dark", 10)
        post(M, x, -0.03, 0.938, 0.955, 0.12, "orange", 10)
        post(M, x, -0.03, 0.953, 1.04, 0.19, "black", 12)
        post(M, x, -0.03, 1.037, 1.055, 0.15, ("green", "meat")[k], 10)
        bar(M, (x, -0.2, 1.02), (x, -0.32, 1.06), 0.03, "wood")
    for x, n in ((0.3, 4), (0.65, 3)):
        for k in range(n):
            post(M, x, 0.0, 0.895 + k * 0.11, 0.985 + k * 0.11, 0.15, "bamboo", 10)
            post(M, x, 0.0, 0.983 + k * 0.11, 1.007 + k * 0.11, 0.13, "crust", 10)
    M.box(-0.88, 0.05, -0.22, 0.25, 1.62, 1.72, "steel")
    M.box(-0.65, -0.18, 0.02, 0.24, 1.715, 1.9, "steel_dk")
    menu(M)


def gyro(M):
    """Two upright spits before their heaters, flatbreads and sauce tubs."""
    back_counter(M)
    for x in (-0.6, -0.15):
        M.box(x - 0.19, x + 0.19, 0.14, 0.22, 0.895, 1.72, "steel")
        for k in range(5):
            M.box(x - 0.15, x + 0.15, 0.128, 0.142, 1.02 + k * 0.12, 1.06 + k * 0.12, "orange")
        post(M, x, -0.04, 0.895, 0.95, 0.15, "steel_dk")
        bar(M, (x, -0.04, 0.94), (x, -0.04, 1.75), 0.025, "steel")
        for k, r in enumerate((0.075, 0.095, 0.11, 0.125, 0.135, 0.115)):
            post(M, x, -0.04, 1.02 + k * 0.1, 1.121 + k * 0.1, r, ("meat", "crust")[k % 2], 10)
    for k in range(5):
        post(M, 0.3, -0.04, 0.895 + k * 0.025, 0.922 + k * 0.025, 0.14, ("cream", "bread")[k % 2], 10)
    for x, colour in ((0.56, "white"), (0.72, "red")):
        post(M, x, -0.06, 0.895, 1.0, 0.065, "steel")
        post(M, x, -0.06, 0.998, 1.012, 0.052, colour)
    menu(M)


def bar_back(M):
    """Lounge back bar: dark cabinet, bottle shelves and a tap tower."""
    M.box(-0.9, 0.9, -0.28, 0.28, 0, 0.9, "wood")
    M.box(-0.91, 0.91, -0.31, 0.3, 0.895, 0.95, "dark")
    M.box(-0.88, 0.88, 0.27, 0.31, 0.945, 2.2, "black")
    rnd = random.Random(13)
    for z in (1.34, 1.76):
        M.box(-0.86, 0.86, 0.1, 0.275, z - 0.03, z, "wood")
        for k in range(10):
            x, h = -0.77 + k * 0.17 + rnd.uniform(-0.02, 0.02), rnd.uniform(0.17, 0.23)
            colour = rnd.choice(("amber_gl", "green_gl", "cream", "amber_gl", "blue"))
            post(M, x, 0.18, z - 0.004, z + h, 0.042, colour, 6)
            post(M, x, 0.18, z + h - 0.004, z + h + 0.085, 0.015, colour, 6)
    post(M, 0, -0.12, 0.945, 1.25, 0.04, "steel")
    bar(M, (-0.27, -0.12, 1.24), (0.27, -0.12, 1.24), 0.06, "steel")
    for k, colour in enumerate(("red", "yellow", "green", "white")):
        x = -0.21 + k * 0.14
        bar(M, (x, -0.13, 1.26), (x, -0.17, 1.42), 0.028, colour)


# ------------------------------------------------------------- lounge, retail ----
def fridge(M):
    """Glass-door drink cooler, 0.75 x 0.7: black cabinet, pale interior with shelves of bottles, handle and header strip."""
    M.box(-0.37, 0.37, -0.31, 0.34, 0.06, 2.0, "dark")
    M.box(-0.34, 0.34, -0.29, 0.31, 0, 0.065, "black")
    M.box(-0.32, 0.32, -0.322, -0.308, 0.3, 1.76, "lit")
    for row in range(5):
        z = 0.38 + row * 0.27
        M.box(-0.3, 0.3, -0.332, -0.318, z - 0.025, z, "steel")
        for k in range(6):
            x = -0.28 + k * 0.095
            M.box(x, x + 0.06, -0.34, -0.32, z - 0.002, z + 0.15 + 0.04 * ((k + row) % 2), ("blue", "red", "orange", "green", "yellow")[(k + 2 * row) % 5])
    M.box(0.31, 0.335, -0.35, -0.318, 0.8, 1.3, "steel")
    M.box(-0.33, 0.33, -0.325, -0.308, 1.83, 1.95, "lit")


def pharmacy(M):
    """White double-sided dispensary shelving, 1.2 m, small cartons and bottles."""
    rnd = random.Random(17)
    M.box(-0.6, 0.6, -0.015, 0.015, 0, 1.78, "white")
    for x in (-0.6, 0.6):
        M.box(x - 0.018, x + 0.018, -0.26, 0.26, 0, 1.8, "white")
    for z in (0.12, 0.45, 0.78, 1.11, 1.44):
        M.box(-0.59, 0.59, -0.25, 0.25, z - 0.025, z, "top")
        for side in (-1, 1):
            x = -0.55
            while x < 0.46:
                colour, h = rnd.choice(("white", "blue", "green", "pink", "white", "amber_gl")), rnd.uniform(0.11, 0.2)
                if colour == "amber_gl":
                    post(M, x + 0.04, side * 0.15, z - 0.004, z + h, 0.04, colour, 6)
                    post(M, x + 0.04, side * 0.15, z + h - 0.004, z + h + 0.025, 0.025, "white", 6)
                else:
                    y0, y1 = sorted((side * 0.08, side * 0.22))
                    M.box(x, x + 0.085, y0, y1, z - 0.004, z + h, colour, skip=("-z",))
                x += 0.125


def atm_bank(M):
    """Freestanding bank machine, 0.7 x 0.65, 1.5 high, untinted grey (MacHall photos 2025). The viewer adds the bank's
    topper and side panels as paint boxes (placeProps.ts)."""
    M.box(-0.32, 0.32, -0.3, 0.3, 0, 0.08, "black")                 # plinth
    M.box(-0.35, 0.35, -0.2, 0.325, 0.08, 1.5, "frame")             # cabinet
    M.box(-0.3, 0.3, -0.3, -0.2, 0.08, 0.9, "steel")                # safe door
    M.box(-0.3, 0.3, -0.38, -0.2, 0.9, 0.98, "steel")               # keypad shelf
    for k in range(9):
        x, y = -0.18 + (k % 3) * 0.055, -0.36 + (k // 3) * 0.022
        M.box(x, x + 0.04, y, y + 0.016, 0.978, 0.99, "dark")
    M.box(-0.3, 0.3, -0.26, -0.2, 0.98, 1.5, "steel")               # screen hood
    M.box(-0.2, 0.2, -0.27, -0.26, 1.08, 1.38, "black")
    M.box(-0.18, 0.18, -0.275, -0.27, 1.1, 1.36, "lit")             # screen
    M.box(0.12, 0.24, -0.268, -0.26, 1.0, 1.04, "black")            # card slot
    M.box(-0.17, 0.17, -0.31, -0.3, 0.72, 0.78, "black")            # cash slot


# ------------------------------------------------- MacEwan photos (2018-2022), docs/research/indoor-accuracy-food.md ----
def steam(M):
    """Steam-table buffet on a counter, 1.4 x 0.6: eight food pans in a steel well under a sloped glass sneeze guard."""
    M.box(-0.7, 0.7, -0.3, 0.3, 0, 0.12, "steel")
    for i, colour in enumerate(("orange", "green", "meat", "yellow", "red", "cream", "crust", "green")):
        x, y = -0.66 + (i % 4) * 0.33, -0.24 + (i // 4) * 0.26
        M.box(x, x + 0.3, y, y + 0.22, 0.115, 0.14, colour, skip=("-z",))
    for x in (-0.68, 0.68):
        bar(M, (x, 0.1, 0.12), (x, 0.1, 0.5), 0.025, "steel")
    M.box(-0.7, 0.7, -0.12, 0.25, 0.49, 0.5, "glass", mat=1)                  # top shelf
    M.face([(-0.7, -0.3, 0.3), (0.7, -0.3, 0.3), (0.7, -0.12, 0.5), (-0.7, -0.12, 0.5)], "glass", (0, -0.74, 0.67), mat=1)


def bake_rack(M):
    """Full-height baked-goods case on a back wall, 1.8 x 0.5: wood frame, glass front, five shelves of baked goods."""
    M.box(-0.9, 0.9, -0.25, 0.25, 0, 0.3, "wood")
    for x in (-0.9, 0.9):
        M.box(x - 0.03, x + 0.03, -0.25, 0.25, 0, 2.2, "wood")
    M.box(-0.9, 0.9, 0.22, 0.25, 0.3, 2.2, "cream")
    M.box(-0.93, 0.93, -0.27, 0.25, 2.2, 2.45, "wood")                         # top rail
    for t in range(5):
        z = 0.42 + t * 0.36
        M.box(-0.87, 0.87, -0.2, 0.22, z - 0.02, z, "steel")
        for k in range(7):
            post(M, -0.72 + k * 0.24, 0.0, z, z + 0.07, 0.075, ("bread", "crust", "pink", "bread", "cream", "crust", "bread")[(k + t) % 7], 8)
    M.face([(-0.87, -0.24, 0.32), (0.87, -0.24, 0.32), (0.87, -0.24, 2.18), (-0.87, -0.24, 2.18)], "glass", (0, -1, 0), mat=1)


def bar_stool(M):
    """Bar stool, 0.45 x 0.45: black metal legs and foot ring, wood seat at 0.76 m, low back (back toward +Y)."""
    for x in (-0.18, 0.18):
        for y in (-0.18, 0.18):
            bar(M, (x, y, 0), (x * 0.8, y * 0.8, 0.74), 0.03, "black")
    for a, b in (((-0.17, -0.17), (0.17, -0.17)), ((0.17, -0.17), (0.17, 0.17)), ((0.17, 0.17), (-0.17, 0.17)), ((-0.17, 0.17), (-0.17, -0.17))):
        bar(M, (*a, 0.28), (*b, 0.28), 0.02, "black")
    M.box(-0.2, 0.2, -0.2, 0.2, 0.74, 0.78, "bamboo")
    for x in (-0.16, 0.16):
        bar(M, (x, 0.17, 0.74), (x, 0.19, 1.0), 0.025, "black")
    M.box(-0.19, 0.19, 0.17, 0.21, 0.92, 1.02, "bamboo")


MODELS = (sandwich, sushi, bakes, softserve, oven, drinks, juice, urns, wok, gyro, bar_back, fridge, pharmacy, atm_bank,
          steam, bake_rack, bar_stool)
NAMES = {"bar_back": "bar"}  # "bar" is build_places' square tube


def main():
    for block in list(bpy.data.objects):
        bpy.data.objects.remove(block)
    mats = bi.materials()
    cam = bi.render_setup()
    stats, objs = {}, []
    for build in MODELS:
        M = bi.Mesh()
        build(M)
        name = NAMES.get(build.__name__, build.__name__)
        obj = bi.finish(M, name, mats)
        path = os.path.join(HERE, f"{name}.glb")
        bi.export(obj, path)
        stats[name] = bi.check(path)
        objs.append(obj)
    for i, obj in enumerate(objs):                                     # laid out in a grid, for editing and the overview
        obj.location = ((i % 5) * 2.4 - 4.8, -(i // 5) * 2.6 + 2.6, 0)
    bpy.data.objects["floor"].scale = (3, 3, 1)
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = 1800, 1200
    bi.render(cam, os.path.join(HERE, "renders", "food.png"), (-4, -15, 11), (0, 0, 0.8), lens=42)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "food.blend"), compress=True)
    for k, v in stats.items():
        print("FOOD", k, v["triangles"], v["bytes"])


if __name__ == "__main__":
    main()
