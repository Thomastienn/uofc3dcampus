"""Gear that tells the food, drink, lounge and retail outlets apart, placed by viewer/src/interior/foodProps.ts.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/path/models/_interior/build_food.py

Generic low-poly equipment: no logos or text (the viewer draws the name signs and the brand-coloured panels).
Same pipeline and frame as build_interior.py. "white" parts of booth, vending and atm_bank take a per-instance
tint in the viewer. Writes models/_interior/<name>.glb, food.blend (all models laid out for hand editing; a rebuild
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
    "nori": "223027", "brick": "9A4B38", "bamboo": "C9A66B", "pink": "E79AAE", "amber_gl": "B0702A", "green_gl": "35603F",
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
    """Deck oven with an arched mouth and flue, pizzas and a peel on the bench."""
    back_counter(M)
    M.box(-0.85, 0.05, -0.2, 0.24, 0.895, 1.45, "brick")
    disc(M, (-0.4, -0.2, 1.12), "y", 0.2, 0.03, "black", n=12)
    M.box(-0.59, -0.21, -0.222, -0.19, 0.94, 1.1, "black")
    M.box(-0.54, -0.26, -0.228, -0.218, 0.96, 1.01, "orange")
    M.box(-0.88, 0.08, -0.23, 0.25, 1.445, 1.52, "dark")
    post(M, -0.4, 0.08, 1.515, 1.92, 0.09, "steel_dk")
    for x in (0.32, 0.67):
        post(M, x, -0.05, 0.895, 0.925, 0.16, "bread", 12)
        post(M, x, -0.05, 0.922, 0.935, 0.13, "red", 12)
        for k, (dx, dy) in enumerate(((-0.06, -0.03), (0.05, -0.05), (0.01, 0.06))):
            post(M, x + dx, -0.05 + dy, 0.933, 0.945, 0.03, ("yellow", "meat", "yellow")[k], 6)
    bar(M, (0.5, 0.23, 0.9), (0.5, 0.25, 1.6), 0.03, "wood")
    M.box(0.4, 0.6, 0.235, 0.255, 1.55, 1.8, "wood")
    menu(M)


def drinks(M):
    """Soda fountain with tap levers, cup stacks and a two-hopper shake machine."""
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
    M.box(0.38, 0.84, -0.15, 0.2, 0.895, 1.3, "steel")
    for x, colour in ((0.49, "pink"), (0.73, "cream")):
        post(M, x, 0.03, 1.295, 1.55, 0.09, colour)
        post(M, x, 0.03, 1.548, 1.58, 0.1, "dark")
        M.box(x - 0.02, x + 0.02, -0.2, -0.145, 1.1, 1.16, "black")
    menu(M)


def juice(M):
    """Blenders with coloured jugs, crates of fruit."""
    back_counter(M)
    for k, colour in enumerate(("orange", "pink", "green", "yellow")):
        x = -0.72 + k * 0.24
        M.box(x - 0.075, x + 0.075, -0.2, -0.04, 0.895, 1.02, "dark")
        post(M, x, -0.12, 1.018, 1.26, 0.062, colour)
        post(M, x, -0.12, 1.258, 1.29, 0.068, "black")
    rnd = random.Random(7)
    for x0, x1, z in ((0.3, 0.84, 0.895), (-0.8, 0.84, 1.48)):
        M.box(x0, x1, 0.0, 0.25, z, z + 0.05, "wood")
        x = x0 + 0.07
        while x < x1 - 0.05:
            r = rnd.uniform(0.05, 0.065)
            disc(M, (x, rnd.uniform(0.08, 0.15), z + 0.045 + r), "y", r, 0.1, rnd.choice(("orange", "orange", "yellow", "green", "red")))
            x += 0.135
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
def booth(M):
    """Two high-backed benches facing each other over a table, 1.9 x 1.3. Benches take the tint."""
    for s in (-1, 1):
        x0, x1 = sorted((s * 0.46, s * 0.86))
        M.box(x0, x1, -0.62, 0.62, 0.08, 0.46, "white")
        k0, k1 = sorted((s * 0.48, s * 0.8))
        M.box(k0, k1, -0.6, 0.6, 0, 0.085, "dark")
        x0, x1 = sorted((s * 0.82, s * 0.95))
        M.box(x0, x1, -0.64, 0.64, 0, 1.18, "white")
        M.box(x0 - 0.01, x1 + 0.01, -0.65, 0.65, 1.175, 1.22, "wood")
    post(M, 0, 0, 0, 0.03, 0.22, "dark")
    post(M, 0, 0, 0.025, 0.725, 0.045, "steel_dk")
    M.box(-0.3, 0.3, -0.58, 0.58, 0.72, 0.76, "top")


def vending(M):
    """Indoor vending machine, 1 x 0.8: tinted cabinet, lit window of goods, keypad and tray."""
    M.box(-0.49, 0.49, -0.37, 0.39, 0.06, 1.9, "white")
    M.box(-0.46, 0.46, -0.34, 0.36, 0, 0.065, "black")
    M.box(-0.43, 0.21, -0.382, -0.368, 0.6, 1.74, "black")
    for row in range(4):
        z = 0.68 + row * 0.27
        M.box(-0.41, 0.19, -0.392, -0.378, z - 0.025, z, "steel")
        for k in range(5):
            x = -0.39 + k * 0.12
            M.box(x, x + 0.08, -0.4, -0.38, z - 0.002, z + 0.13 + 0.04 * ((k + row) % 2), ("lit", "yellow", "white", "steel", "cream")[(k + 2 * row) % 5])
    M.box(0.27, 0.44, -0.382, -0.368, 0.8, 1.5, "dark")
    M.box(0.3, 0.41, -0.39, -0.378, 1.34, 1.44, "lit")
    for k in range(6):
        x, z = 0.305 + (k % 2) * 0.06, 1.22 - (k // 2) * 0.07
        M.box(x, x + 0.045, -0.39, -0.378, z, z + 0.045, "steel")
    M.box(-0.4, 0.18, -0.39, -0.368, 0.24, 0.42, "black")
    M.box(-0.43, 0.43, -0.385, -0.368, 1.78, 1.86, "lit")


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
    """Indoor bank machine, 0.7 x 0.65, 1.65 high: the cabinet takes the bank's colour as a tint."""
    M.box(-0.34, 0.34, -0.25, 0.31, 0.08, 1.65, "white")
    M.box(-0.32, 0.32, -0.23, 0.29, 0, 0.085, "black")
    M.box(-0.28, 0.28, -0.265, -0.248, 0.95, 1.42, "dark")
    M.box(-0.2, 0.2, -0.272, -0.262, 1.06, 1.36, "lit")
    M.box(-0.3, 0.3, -0.33, -0.248, 0.87, 0.93, "steel")
    for k in range(9):
        x, y = -0.18 + (k % 3) * 0.055, -0.32 + (k // 3) * 0.022
        M.box(x, x + 0.04, y, y + 0.016, 0.928, 0.942, "dark")
    M.box(0.08, 0.2, -0.272, -0.262, 0.98, 1.0, "black")
    M.box(-0.17, 0.17, -0.26, -0.248, 0.7, 0.76, "black")
    M.box(-0.3, 0.3, -0.268, -0.248, 1.48, 1.6, "lit")


MODELS = (sandwich, sushi, bakes, softserve, oven, drinks, juice, urns, wok, gyro, bar_back, booth, vending, pharmacy, atm_bank)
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
