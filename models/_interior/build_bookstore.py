"""Fixtures of the UCalgary Bookstore (MSC 170), placed by viewer/src/interior/bookstoreProps.ts.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/path/models/_interior/build_bookstore.py

Only fixture types seen in imagery of the store (docs/research/bookstore.md). No logos, text, artwork or figures;
goods are plain colours. Same pipeline and frame as build_interior.py (-Y = front). Writes
models/_interior/bk_<name>.glb, bookstore.blend (all models laid out for hand editing; a rebuild overwrites it)
and renders/bookstore.png.
Clothing fixtures are in bookstore_apparel.py, the palette and shared shapes in bookstore_shapes.py.
"""

import math
import os
import random
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import interiorkit as bi  # noqa: E402
from bookstore_apparel import labcoats, rack, rack_round, slat_bags, slat_caps, slat_tops, stepshelf  # noqa: E402
from bookstore_shapes import APPAREL, folded, post, prism, slab, turned  # noqa: E402
from build_places import bar, disc  # noqa: E402

BRIGHT = ("sky", "crimson", "black", "teal", "pink", "gold", "paper", "forest", "navy")
BOOKS = ("navy", "crimson", "forest", "gold", "paper", "teal", "wine", "charcoal", "sky")


def table(M, x0, x1, y0, y1, h, leg=0.05):
    M.box(x0, x1, y0, y1, h - 0.045, h, "maple")
    for x in (x0 + 0.03, x1 - 0.03 - leg):
        for y in (y0 + 0.03, y1 - 0.03 - leg):
            M.box(x, x + leg, y, y + leg, 0, h - 0.04, "maple_dk", skip=("+z",))


# ----------------------------------------------------------- entrance and counters ----
def gate(M):
    """Security sensor pedestal, thin across the opening, 0.5 deep."""
    M.box(-0.07, 0.07, -0.26, 0.26, 0, 0.04, "alu")
    for y in (-0.21, 0.21):
        bar(M, (0, y, 0.03), (0, y, 1.58), 0.055, "housing")
    for z in (0.35, 0.95, 1.55):
        bar(M, (0, -0.215, z), (0, 0.215, z), 0.035, "housing")


def checkout(M):
    """Till counter, 1.8 x 0.7: grey tiled front, light wood top at 1.05 m."""
    M.box(-0.88, 0.88, -0.3, 0.16, 0, 1.01, "grout")
    for i in range(6):
        for k in range(4):
            x, z = -0.87 + i * 0.292, 0.1 + k * 0.226
            M.box(x, x + 0.278, -0.312, -0.297, z, z + 0.213, "tile", skip=("+y",))
    M.box(-0.9, 0.9, -0.35, 0.35, 1.005, 1.05, "maple")
    M.box(-0.86, 0.86, 0.155, 0.31, 0.55, 0.58, "maple_dk", skip=("-y",))
    for x in (-0.875, 0.845):
        M.box(x, x + 0.03, 0.155, 0.32, 0, 1.01, "maple_dk", skip=("-y",))


def desk(M):
    """Light wood service desk, 1.8 x 0.7, open cubbies to the front."""
    rnd = random.Random(3)
    M.box(-0.9, 0.9, -0.35, 0.35, 0.87, 0.92, "maple")
    M.box(-0.86, 0.86, 0.2, 0.24, 0.08, 0.875, "maple_dk")
    for x in (-0.87, -0.3, 0.27, 0.84):
        M.box(x, x + 0.03, -0.3, 0.205, 0, 0.875, "maple", skip=("+y",))
    for z in (0.12, 0.47):
        for x in (-0.845, -0.275, 0.295):
            M.box(x - 0.005, x + 0.555, -0.29, 0.205, z, z + 0.03, "maple", skip=("+y",))
            M.box(x + 0.08, x + 0.08 + rnd.uniform(0.2, 0.38), -0.24, 0.12, z + 0.026, z + rnd.uniform(0.12, 0.24),
                  rnd.choice(("paper", "heather", "maple_dk", "cream")), skip=("-z",))


def baskets(M):
    """Stack of red shopping baskets on a low trolley."""
    M.box(-0.26, 0.26, -0.2, 0.2, 0.07, 0.11, "charcoal")
    for x in (-0.22, 0.22):
        for y in (-0.16, 0.16):
            disc(M, (x, y, 0.04), "x", 0.04, 0.035, "black")
            M.box(x - 0.012, x + 0.012, y - 0.012, y + 0.012, 0.045, 0.075, "black")
    for k in range(6):
        z, j = 0.105 + k * 0.085, 0.006 * (k % 2)
        M.box(-0.21 + j, 0.21 - j, -0.15 + j, 0.15 - j, z, z + 0.065, "crimson")
        M.box(-0.235 + j, 0.235 - j, -0.175 + j, 0.175 - j, z + 0.062, z + 0.09, "red")


def stanchion(M):
    """Two queue posts 1.5 m apart with a blue belt."""
    for x in (-0.75, 0.75):
        post(M, x, 0, 0, 0.03, 0.16, "charcoal", 10)
        post(M, x, 0, 0.025, 0.98, 0.032, "steel")
        post(M, x, 0, 0.975, 1.02, 0.045, "charcoal")
    M.box(-0.73, 0.73, -0.006, 0.006, 0.9, 0.955, "belt")


# ----------------------------------------------------------- tables and stands ----
def booktable(M):
    """Two nesting light wood tables with stacked and propped books."""
    rnd = random.Random(41)
    table(M, -0.7, 0.7, -0.05, 0.45, 0.8)
    table(M, -0.45, 0.35, -0.45, 0.0, 0.56)
    for x0, y, z, n in ((-0.52, 0.2, 0.8, 4), (-0.28, -0.22, 0.56, 3)):
        for i in range(n):
            x, c = x0 + i * 0.28, rnd.choice(BOOKS)
            for k in range(rnd.randint(1, 4)):
                prism(M, turned(x, y, rnd.uniform(-0.12, 0.12), 0.17, 0.23), z - 0.004 + k * 0.032, z + 0.03 + k * 0.032, c, False)
    for x in (-0.4, 0.1, 0.5):
        slab(M, [(x - 0.09, 0.796), (x + 0.09, 0.796), (x + 0.09, 1.04), (x - 0.09, 1.04)], 0.38, 0.41, rnd.choice(BOOKS))


def cups(M):
    """Light wood table of red drinkware and containers."""
    rnd = random.Random(43)
    table(M, -0.65, 0.65, -0.35, 0.35, 0.75)
    M.box(-0.58, 0.58, -0.29, 0.29, 0.25, 0.28, "maple_dk")
    for i in range(6):
        for k in range(3):
            x, y = -0.5 + i * 0.13 + 0.02 * (k % 2), -0.22 + k * 0.17
            h = rnd.choice((0.13, 0.19, 0.24))
            post(M, x, y, 0.745, 0.75 + h, 0.047, rnd.choice(("red", "red", "crimson", "paper")))
            post(M, x, y, 0.745 + h, 0.775 + h, 0.034, rnd.choice(("charcoal", "red", "steel")))
    for x, y in ((0.4, -0.16), (0.4, 0.16)):
        folded(M, rnd, x, y, 0.75, ("red", "crimson", "wine"), 0.3, 0.26)
    for x in (-0.35, 0.05, 0.38):
        folded(M, rnd, x, 0, 0.28, APPAREL, 0.3, 0.36)


def cube(M):
    """Low open display table, 1.4 x 0.8: boxed goods in the cubbies and on top."""
    rnd = random.Random(47)
    M.box(-0.7, 0.7, -0.4, 0.4, 0.7, 0.75, "maple")
    M.box(-0.66, 0.66, -0.36, 0.36, 0, 0.07, "maple_dk")
    M.box(-0.67, 0.67, -0.02, 0.02, 0.065, 0.705, "maple_dk")
    for x in (-0.68, -0.015, 0.65):
        M.box(x, x + 0.03, -0.38, 0.38, 0.06, 0.71, "maple")
    M.box(-0.655, 0.655, -0.375, 0.375, 0.37, 0.4, "maple")
    for z in (0.07, 0.4):
        for x in (-0.5, -0.18, 0.17, 0.49):
            for y in (-0.2, 0.2):
                if rnd.random() < 0.8:
                    M.box(x - 0.11, x + rnd.uniform(0.05, 0.11), y - 0.12, y + 0.12, z - 0.004, z + rnd.uniform(0.09, 0.22),
                          rnd.choice(("paper", "paper", "sky", "heather", "charcoal")), skip=("-z",))
    for i in range(5):
        for y in (-0.19, 0.18):
            x, w, h = -0.54 + i * 0.27, rnd.uniform(0.07, 0.11), rnd.uniform(0.07, 0.24)
            M.box(x - w, x + w, y - 0.1, y + 0.1, 0.745, 0.75 + h, rnd.choice(("paper", "heather", "paper", "belt")), skip=("-z",))
            M.box(x - w * 0.6, x + w * 0.6, y - 0.107, y - 0.097, 0.77, 0.75 + h * 0.8, rnd.choice(("screen", "charcoal", "sky")), skip=("+y",))


def bottles(M):
    """Black four-tier stand of water bottles in many colours, 0.9 x 0.5."""
    rnd = random.Random(53)
    for x in (-0.43, 0.43):
        bar(M, (x, 0, 0.01), (x, 0, 1.62), 0.04, "black")
        M.box(x - 0.03, x + 0.03, -0.25, 0.25, 0, 0.035, "black")
    for z in (0.35, 0.7, 1.05, 1.4):
        M.box(-0.45, 0.45, -0.2, 0.2, z, z + 0.025, "black")
        for i in range(7):
            for y in (-0.11, 0.1):
                x, c = -0.36 + i * 0.12, rnd.choice(BRIGHT)
                post(M, x, y, z + 0.02, z + 0.2, 0.038, c, 6)
                post(M, x, y, z + 0.195, z + 0.245, 0.02, rnd.choice(("charcoal", "steel", c)), 6)


def spinner(M):
    """Tall wire card spinner on casters, with the red barrel bin beside it."""
    rnd = random.Random(59)
    for a in range(4):
        t = a * math.pi / 2 + 0.3
        x, y = -0.2 + 0.24 * math.cos(t), 0.24 * math.sin(t)
        bar(M, (-0.2 + (x + 0.2) / 30, y / 30, 0.1), (x, y, 0.07), 0.03, "alu")
        disc(M, (x, y, 0.035), "x", 0.035, 0.03, "black")
        M.box(x - 0.01, x + 0.01, y - 0.01, y + 0.01, 0.035, 0.08, "black")
    post(M, -0.2, 0, 0.08, 1.82, 0.022, "alu", 6)
    for k in range(7):
        z = 0.34 + k * 0.215
        for a in range(4):
            t = a * math.pi / 2
            x, y = -0.2 + 0.15 * math.cos(t), 0.15 * math.sin(t)
            bar(M, (-0.2 + (x + 0.2) / 20, y / 20, z), (x, y, z), 0.012, "alu")
            prism(M, turned(x, y, t, 0.025, 0.19), z - 0.008, z + rnd.uniform(0.12, 0.18), rnd.choice(("paper", "paper", "cream", "sky", "pink", "olive")))
    post(M, 0.3, 0.05, 0, 0.7, 0.19, "crimson", 12)
    for z in (0.01, 0.34, 0.67):
        post(M, 0.3, 0.05, z, z + 0.035, 0.2, "wine", 12)


def slant(M):
    """Wall display of inclined shelves, 1.8 x 0.45: books and cards propped face out."""
    rnd = random.Random(61)
    M.box(-0.905, 0.905, 0.18, 0.22, 0.005, 1.86, "maple_dk")
    for x in (-0.9, -0.02, 0.87):
        M.box(x, x + 0.03, -0.2, 0.19, 0, 0.376, "maple", skip=("+y",))
        M.box(x + 0.003, x + 0.027, 0.003, 0.187, 0.371, 1.85, "maple", skip=("+y", "-z"))
    for k, z in enumerate((0.38, 0.75, 1.12, 1.49)):
        y = -0.22 if k == 0 else -0.14
        M.box(-0.885, 0.885, y, 0.19, z - 0.035, z, "maple", skip=("+y",))
        M.box(-0.883, 0.883, y - 0.012, y + 0.01, z - 0.02, z + 0.035, "maple_dk")
        x = -0.85
        while x < 0.72:
            w, h, c = rnd.uniform(0.1, 0.17), rnd.uniform(0.18, 0.28), rnd.choice(BOOKS)
            if x < 0.03 and x + w > -0.04:
                x = 0.03
            y0, y1 = y + 0.015, 0.09
            foot = [(x, y0, z - 0.004), (x + w, y0, z - 0.004), (x + w, y1, z + h), (x, y1, z + h)]
            back = [(p[0], p[1] + 0.03, p[2]) for p in foot]
            M.face(foot, c, (0, -1, 0.3))
            M.face(back, c, (0, 1, -0.3))
            for i in range(4):
                q = [foot[i], foot[(i + 1) % 4], back[(i + 1) % 4], back[i]]
                mid = [sum(p[j] for p in q) / 4 - sum(p[j] for p in foot + back) / 8 for j in range(3)]
                M.face(q, c, mid)
            x += w + 0.035


def screen(M):
    """Flat screen on a floor stand; the picture is left blank."""
    M.box(-0.3, 0.3, -0.22, 0.22, 0, 0.035, "charcoal")
    bar(M, (0, 0.03, 0.02), (0, 0.03, 1.3), 0.07, "charcoal")
    M.box(-0.48, 0.48, -0.035, 0.008, 1.05, 1.62, "black")
    M.box(-0.45, 0.45, -0.043, -0.031, 1.08, 1.59, "screen", skip=("+y",))


def notebooks(M):
    """Double-sided supply gondola, 1.8 x 0.7: notebooks and pads in colour runs."""
    rnd = random.Random(67)
    M.box(-0.88, 0.88, -0.025, 0.025, 0.08, 1.55, "housing")
    M.box(-0.9, 0.9, -0.34, 0.34, 0, 0.1, "dark")
    for x in (-0.9, 0.87):
        M.box(x, x + 0.03, -0.06, 0.06, 0.09, 1.58, "alu")
    for z in (0.095, 0.46, 0.82, 1.18):
        for s in (-1, 1):
            if z > 0.2:
                M.box(-0.875, 0.875, min(s * 0.02, s * 0.32), max(s * 0.02, s * 0.32), z - 0.025, z, "housing")
            x = -0.84
            while x < 0.66:
                w, c, h = rnd.uniform(0.14, 0.24), rnd.choice(BRIGHT), rnd.uniform(0.17, 0.27)
                k = int(w / 0.045)
                for i in range(k):
                    u = x + i * w / k
                    M.box(u, u + w / k - 0.006, min(s * 0.08, s * 0.28), max(s * 0.08, s * 0.28), z - 0.004, z + h - 0.012 * (i % 2),
                          c, skip=("-z",))
                x += w + 0.03


MODELS = (gate, checkout, desk, baskets, stanchion, slat_tops, slat_caps, slat_bags, stepshelf, rack, rack_round,
          booktable, cups, cube, bottles, spinner, slant, screen, notebooks, labcoats)


def main():
    for block in list(bpy.data.objects):
        bpy.data.objects.remove(block)
    mats = bi.materials()
    cam = bi.render_setup()
    stats, objs = {}, []
    for build in MODELS:
        M = bi.Mesh()
        build(M)
        name = "bk_" + build.__name__
        obj = bi.finish(M, name, mats)
        path = os.path.join(HERE, f"{name}.glb")
        bi.export(obj, path)
        stats[name] = bi.check(path, max_tris=3500)
        objs.append(obj)
    for i, obj in enumerate(objs):                                     # laid out in a grid, for editing and the overview
        obj.location = ((i % 5) * 2.5 - 5.0, (i // 5) * 2.8 - 4.2, 0)
    bpy.data.objects["floor"].scale = (3.5, 3.5, 1)
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = 1600, 1100
    bi.render(cam, os.path.join(HERE, "renders", "bookstore.png"), (-3, -17, 12), (0, -0.5, 0.4), lens=45)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "bookstore.blend"), compress=True)
    for k, v in stats.items():
        print("BOOK", k, v["triangles"], v["bytes"], v["min"], v["max"])


if __name__ == "__main__":
    main()
