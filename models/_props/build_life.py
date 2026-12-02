"""Campus life props: ATM, vending machine, patio table, food cart, planter and people (life_people.py).

    flatpak run org.blender.Blender -b --factory-startup --python models/_props/build_life.py

Same conventions and pipeline as build_props.py (its helpers, modelkit, front -Y, origin on the
ground). Writes models/_props/<kind>.glb, renders/overview_life.png and life_props.blend (all kinds
laid out for hand editing; a rebuild overwrites it). No logos, text or advertising. Sizes: refpack/REFS.md.
There is no outdoor gym kind: models/SPT_FITNESS_DC covers it.
"""

import math
import os
import random
import sys

from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_props as bp  # noqa: E402  (also puts modelkit on the path)
from build_props import BLACK, ONE, RED, WOOD, box, cyl, mk, solid  # noqa: E402
from life_people import PEOPLE  # noqa: E402

CABINET = (0.48, 0.55, 0.64)     # ATM: neutral blue-grey, no bank colours
TEAL = (0.20, 0.52, 0.52)
NAVY = (0.28, 0.38, 0.55)
CREAM = (0.97, 0.93, 0.82)
SCREEN = (0.42, 0.72, 0.90)
SOIL = (0.34, 0.25, 0.18)
GREENS = [(0.36, 0.58, 0.30), (0.50, 0.68, 0.33), (0.27, 0.46, 0.28)]
GOODS = [(0.85, 0.35, 0.25), (0.95, 0.75, 0.25), (0.40, 0.65, 0.35), (0.45, 0.62, 0.90)]
MAX_TRIS = 400


def side(B, x0, x1, profile, sw, tint=ONE):
    """Convex side profile [(y, z), ...] extruded from x0 to x1."""
    solid(B, [[(x, y, z) for y, z in profile] for x in (x0, x1)], sw, tint, (True, True))


def post(B, x0, x1, y0, y1, z0, z1, sw, tint=ONE, caps=(False, False)):
    """Upright box without bottom/top faces, for ends buried in another part."""
    sq = lambda z: [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
    solid(B, [sq(z0), sq(z1)], sw, tint, caps)


def placed(B, part, x, y, turn):
    """Build part(B) at the origin, then turn it about Z and move it to (x, y)."""
    start = len(B.bm.verts)
    part(B)
    mk.bmesh.ops.transform(B.bm, matrix=Matrix.Translation((x, y, 0)) @ Matrix.Rotation(turn, 4, "Z"),
                           verts=list(B.bm.verts)[start:])


def atm(B):
    """Freestanding ATM, 1.65 m: cabinet, sloped keypad shelf, screen between two privacy wings, hood."""
    box(B, -0.33, 0.33, -0.28, 0.3, 0, 0.08, "grey_dark", BLACK)
    post(B, -0.3, 0.3, -0.25, 0.27, 0.08, 0.9, "white", CABINET)
    side(B, -0.305, 0.305, [(-0.25, 0.9), (-0.38, 0.99), (-0.38, 1.02), (-0.2, 1.1), (0.27, 1.1), (0.27, 0.9)],
         "white", CABINET)
    post(B, -0.295, 0.295, -0.08, 0.265, 1.1, 1.55, "white", CABINET)
    box(B, -0.34, 0.34, -0.24, 0.29, 1.55, 1.65, "grey_dark", BLACK, bottom=True)
    for s in (-1, 1):                                                                     # privacy wings
        post(B, s * 0.31 - 0.022, s * 0.31 + 0.022, -0.22, -0.07, 1.09, 1.56, "grey_dark", BLACK)
    box(B, -0.2, 0.12, -0.096, -0.07, 1.18, 1.46, "white", SCREEN, bottom=True)
    box(B, 0.16, 0.24, -0.095, -0.07, 1.28, 1.34, "grey_dark", BLACK, bottom=True)        # card slot
    side(B, -0.14, 0.06, [(-0.35, 1.027), (-0.23, 1.08), (-0.235, 1.099), (-0.355, 1.046)], "metal_light")  # keypad
    box(B, -0.2, 0.2, -0.265, -0.24, 0.72, 0.8, "white", TEAL, bottom=True)               # accent band
    box(B, -0.14, 0.14, -0.262, -0.24, 0.56, 0.61, "grey_dark", BLACK, bottom=True)       # cash slot


def vending(B):
    """Vending machine, 0.95 x 0.8 x 1.85 m: dark window with four shelves of goods, coin panel, pickup flap."""
    post(B, -0.45, 0.45, -0.35, 0.38, 0, 0.09, "grey_dark", BLACK)
    box(B, -0.475, 0.475, -0.38, 0.4, 0.08, 1.85, "white", NAVY, bottom=True)
    box(B, -0.42, 0.2, -0.392, -0.37, 0.55, 1.72, "glass_black", ONE, bottom=True)
    for row in range(4):
        for k in range(4):
            x, z = -0.36 + k * 0.145, 0.62 + row * 0.28
            box(B, x, x + 0.09, -0.415, -0.385, z, z + (0.17, 0.13)[row % 2], "white", GOODS[(row + k) % 4], bottom=True)
    box(B, 0.25, 0.43, -0.395, -0.37, 0.85, 1.55, "grey_dark", BLACK, bottom=True)        # coin panel
    box(B, 0.28, 0.4, -0.405, -0.388, 1.35, 1.47, "white", SCREEN, bottom=True)
    box(B, 0.31, 0.37, -0.408, -0.388, 1.05, 1.2, "metal_light", ONE, bottom=True)
    box(B, -0.36, 0.14, -0.4, -0.37, 0.2, 0.4, "grey_dark", BLACK, bottom=True)           # pickup flap


def chair(B):
    """Patio chair, seat 0.47 m, facing -Y."""
    box(B, -0.21, 0.21, -0.2, 0.2, 0.43, 0.47, "metal_light", ONE, bottom=True)
    for x in (-0.17, 0.17):
        post(B, x - 0.02, x + 0.02, -0.18, -0.14, 0, 0.45, "grey_dark", BLACK)
        post(B, x - 0.02, x + 0.02, 0.15, 0.185, 0, 0.66, "grey_dark", BLACK)
    box(B, -0.21, 0.21, 0.145, 0.19, 0.64, 0.87, "metal_light", ONE, bottom=True)


def cafe_table(B):
    """Patio table 0.9 m across with an eight-panel umbrella (2.3 m) and three chairs."""
    cyl(B, 0, 0, [(0.28, 0), (0.25, 0.04)], "grey_dark", BLACK, n=8)
    cyl(B, 0, 0, [(0.028, 0.03), (0.028, 2.41)], "metal_light", ONE, n=6, caps=(False, False))
    cyl(B, 0, 0, [(0.45, 0.70), (0.45, 0.74)], "white", ONE, n=8, caps=(True, True))
    rim = [(1.15 * math.cos(math.pi * (k + 0.5) / 4), 1.15 * math.sin(math.pi * (k + 0.5) / 4), 2.03) for k in range(8)]
    for k in range(8):
        tint = (TEAL, CREAM)[k % 2]
        for apex, up in ((2.45, 1), (2.37, -1)):                                          # canopy and its underside
            q = [rim[k], rim[(k + 1) % 8], (0, 0, apex)]
            B.face(q, B.uv_flat("white", q), tint, facing=(0, 0, up))
    for deg in (90, 210, 330):
        a = math.radians(deg)
        placed(B, chair, 0.74 * math.cos(a), 0.74 * math.sin(a), a - math.pi / 2)         # each faces the table


def food_cart(B):
    """Food cart: 1.6 m counter body on two wheels and two legs, push handle, striped pitched awning (2.4 m)."""
    post(B, -0.8, 0.8, -0.4, 0.4, 0.35, 1.0, "white", RED, caps=(True, False))
    box(B, -0.88, 0.88, -0.52, 0.45, 1.0, 1.06, "white", WOOD, bottom=True)
    r = 0.27
    hub = r * math.cos(math.pi / 8)                                                       # flat of the wheel on the ground
    for y0, y1 in ((-0.47, -0.39), (0.39, 0.47)):
        solid(B, [[(-0.45 + r * math.cos(math.pi * (k + 0.5) / 4), y, hub + r * math.sin(math.pi * (k + 0.5) / 4))
                   for k in range(8)] for y in (y0, y1)], "grey_dark", BLACK, (True, True))
    for y in (-0.32, 0.32):
        post(B, 0.6, 0.68, y - 0.04, y + 0.04, 0, 0.36, "grey_dark", BLACK)
        box(B, 0.79, 1.05, y - 0.02, y + 0.02, 0.86, 0.9, "metal_light", bottom=True)     # handle arms
    box(B, 1.03, 1.08, -0.35, 0.35, 0.855, 0.905, "grey_dark", BLACK, bottom=True)
    for x in (-0.74, 0.74):
        for y in (-0.36, 0.36):
            post(B, x - 0.022, x + 0.022, y - 0.022, y + 0.022, 1.04, 2.13, "metal_light")
    for k in range(6):                                                                    # awning stripes
        x = -0.93 + k * 0.31
        solid(B, [[(u, -0.68, 2.03), (u, 0.55, 2.1), (u, 0, 2.4)] for u in (x, x + 0.31)],
              "white", (CREAM, RED)[k % 2], (k == 0, k == 5))
    for x in (-0.45, 0.0):                                                                # lidded pots
        cyl(B, x, 0.05, [(0.16, 1.05), (0.16, 1.25), (0.05, 1.3)], "metal_light", ONE, n=8, caps=(False, True))
    box(B, 0.3, 0.68, -0.3, 0.15, 1.055, 1.28, "glass_black", ONE)                        # display case


def planter(B):
    """Square concrete planter, 1.2 x 1.2 x 0.55 m, with a clump of shrubs (to about 1.25 m)."""
    outer, inner = mk.rect(0, 0, 1.2, 1.2), mk.rect(0, 0, 1.0, 1.0)
    for ring, z0, out in ((outer, 0.0, 1), (inner, 0.48, -1)):
        for i in range(4):
            (ax, ay), (bx, by) = ring[i], ring[(i + 1) % 4]
            q = [(ax, ay, z0), (bx, by, z0), (bx, by, 0.55), (ax, ay, 0.55)]
            B.face(q, B.uv_flat("concrete", q), facing=(out * (ax + bx), out * (ay + by), 0))
    B.ribbon(outer, inner, 0.55, "concrete", up=True)
    B.poly(inner, 0.48, "white", tint=SOIL)
    rng = random.Random(3)
    for x, y, r, h, g in ((-0.16, 0.1, 0.34, 0.75, 0), (0.24, 0.17, 0.25, 0.52, 1), (0.14, -0.22, 0.27, 0.42, 2),
                          (-0.27, -0.25, 0.2, 0.3, 1)):
        blob = lambda B: cyl(B, 0, 0, [(r * 0.65, 0.47), (r, 0.47 + h * 0.4), (r * 0.7, 0.47 + h * 0.78),
                                       (r * 0.12, 0.47 + h)], "white", GREENS[g], n=7)
        placed(B, blob, x, y, rng.uniform(0, math.tau))


KINDS = {"atm": atm, "vending": vending, "cafe_table": cafe_table, "food_cart": food_cart, "planter": planter, **PEOPLE}
# overview layout (x, y): objects at the back, people in front
AT = {"atm": (-4.6, 1.6), "vending": (-3.0, 1.6), "cafe_table": (-0.6, 1.8), "food_cart": (2.2, 1.6),
      "planter": (4.5, 1.6), "person_standing": (-2.4, -0.8), "person_walking": (0.0, -0.8), "person_sitting": (2.4, -0.8)}


def main():
    mk.reset()
    report, objs = {}, {}
    for kind, build in KINDS.items():
        B = mk.Builder()
        build(B)
        obj = objs[kind] = mk.finish(B, kind)
        b = mk.budget(mk.export_glb(obj, os.path.join(HERE, f"{kind}.glb")), max_tris=MAX_TRIS, max_bytes=20_000)
        report[kind] = (b["triangles"], b["bytes"])
        obj.hide_render = True                    # keep it out of the next kind's AO bake
    for kind, obj in objs.items():
        obj.hide_render = False
        obj.location = (*AT[kind], 0)
    B = mk.Builder()                              # a bench under the sitter, to check the fit (not exported)
    bp.bench(B)
    bench = mk.finish(B, "ref_bench")
    bench.location = objs["person_sitting"].location
    mk.render_setup()
    mk.render(os.path.join(HERE, "renders", "overview_life.png"), ((-6.0, -11.5, 5.0), (0.0, 0.6, 0.8), 40.0), (1600, 900))
    blend = os.path.join(HERE, "life_props.blend")
    mk.bpy.context.preferences.filepaths.save_version = 0
    mk.bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True)
    mk.bpy.ops.file.make_paths_relative()
    mk.bpy.ops.wm.save_mainfile(compress=True)
    print("PROPS", report)


main()
