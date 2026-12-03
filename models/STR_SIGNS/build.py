"""STR_SIGNS: the free-standing outdoor signs of main campus in one mesh (one draw call): entrance
walls, pylons, building-name monoliths, the Yamnuska Hall and Child Development Centre walls, the
EDUC cubes, two parking lot signs and the white three-pillar gate by Science A.

Run: flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_SIGNS/build.py

Frame: +X east, +Y north, +Z up, metres; origin = mean of the sign positions; each sign stands on the
viewer terrain (data/terrain.json), so rebuild if that file changes. A sign is drawn in its own frame
(front faces -y, x to the reader's right) and then turned to its facing bearing.
[seen] = described in the 2026 street level survey; [inferred] = my choice where it gave no value.
No mottos, people or slogans: crests are plain squares, unread wayfinding text is plain bars.
"""

import json
import math
import os
import runpy
import sys

from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(MODELS, "_tools"))
import modelkit as mk  # noqa: E402
from lettering import letters  # noqa: E402

KA = runpy.run_path(os.path.join(MODELS, "KA", "build.py"))            # world(), ground(), keep_blend()
P = runpy.run_path(os.path.join(MODELS, "_props", "build_props.py"))   # box(), cyl(), flagpole()
CODE = "STR_SIGNS"

RED, WHITE = (0.82, 0.07, 0.17), (1.0, 1.0, 1.0)
BLACK, DARK, GREY = (0.12, 0.12, 0.13), (0.25, 0.25, 0.27), (0.65, 0.65, 0.65)
BLADE, GLASS = (0.06, 0.27, 0.68), (0.45, 0.66, 0.58)
GRAVEL, STONE, SHRUB = (0.66, 0.62, 0.55), (0.55, 0.52, 0.48), (0.24, 0.38, 0.18)
PILLAR, INK = (0.97, 0.97, 0.95), (0.12, 0.12, 0.14)
OFF = 0.015                     # lettering stands this far off its face


def box(B, x0, x1, y0, y1, z0, z1, tint):
    P["box"](B, x0, x1, y0, y1, z0, z1, "white", tint)


def panel(B, x0, x1, z0, z1, t, tint, back=False):
    """Flat patch on the front (y = -t) or back (y = +t) face; x is the reader's right on either."""
    s = -1 if back else 1
    q = [(x * s, -(t + OFF) * s, z) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))]
    B.face(q, B.uv_flat("white", q), tint, facing=(0, -s, 0))


def text(B, s, x, z, h, t, tint=WHITE, max_w=None, back=False):
    k = -1 if back else 1
    letters(B, s, (x * k, -(t + OFF) * k, z), h, right=(k, 0), tint=tint, max_w=max_w)


def mound(B, x, y, r, h, tint, n=6):
    """Boulder or shrub: a squat tapered solid sunk into the ground."""
    P["cyl"](B, x, y, [(r, -0.2), (r * 0.95, h * 0.55), (r * 0.45, h)], "white", tint, n=n)


BEDS = []                       # vertices of gravel beds and aprons, laid on the terrain by build()


def bed(B, x0, x1, y0, y1, tint):
    """Flat ground patch in 4 slices; its corners follow the terrain, so it does not stand up as a plinth."""
    sect = lambda x: [(x, y0, -0.3), (x, y1, -0.3), (x, y1, 0.05), (x, y0, 0.05)]
    n = len(B.bm.verts)
    P["solid"](B, [sect(x0 + (x1 - x0) * i / 4) for i in range(5)], "white", tint, (True, True))
    B.bm.verts.ensure_lookup_table()
    BEDS.extend((v, v.co.z > 0) for v in B.bm.verts[n:])


# --------------------------------------------------------------------- signs ----
def main_entrance(B):
    box(B, -5.0, 5.0, -0.22, 0.22, -0.4, 1.6, BLACK)                    # 10 x 1.6 m wall [seen]
    panel(B, -4.55, -3.65, 0.4, 1.3, 0.22, RED)                         # crest position
    text(B, "University of Calgary", 0.65, 0.86, 0.42, 0.22, max_w=7.6)
    text(B, "2500 University Drive NW", 0.65, 0.38, 0.24, 0.22, max_w=7.6)
    bed(B, -5.6, 5.6, -2.8, -0.15, GRAVEL)                              # gravel bed in front [seen]
    for x, y, r in ((-4.6, -1.0, 0.5), (-2.9, -0.8, 0.4), (2.7, -0.9, 0.45), (4.5, -1.1, 0.55)):
        mound(B, x, y, r, 0.55, SHRUB, n=7)
    for x, y, r in ((-1.9, -2.0, 0.45), (1.5, -2.2, 0.35), (3.6, -2.3, 0.4)):
        mound(B, x, y, r, 0.45, STONE)
    P["cyl"](B, -0.2, -1.8, [(0.28, 0.04), (0.55, 0.45), (0.62, 0.55)], "white", PILLAR, n=10)  # planter bowl
    for x in (-3.0, 0.0, 3.0):                                          # three flagpoles behind [seen]
        move(B, lambda: P["flagpole"](B), Matrix.Translation((x, 4.5, 0)))


def avenue_wall(B):
    box(B, -4.5, 4.5, -0.25, 0.25, -0.4, 1.6, BLACK)                    # 8-10 x 1.6 m [seen]
    box(B, -4.55, 4.55, -0.29, 0.29, -0.4, 0.2, RED)                    # red base and cap strip [seen]
    box(B, -4.52, 4.52, -0.27, 0.27, 1.58, 1.72, RED)
    panel(B, -4.1, -3.25, 0.5, 1.35, 0.25, RED)
    text(B, "UNIVERSITY OF CALGARY", 0.55, 0.95, 0.36, 0.25, max_w=7.0)
    text(B, "2500 University Dr NW", 0.55, 0.47, 0.24, 0.25, max_w=7.0)
    bed(B, -5.2, 5.2, -2.2, -0.2, GRAVEL)                               # rock bed [seen]
    for x, y, r in ((-4.2, -1.4, 0.6), (-2.0, -1.1, 0.4), (0.4, -1.6, 0.5), (2.5, -1.0, 0.35), (4.4, -1.5, 0.65)):
        mound(B, x, y, r, r * 1.1, STONE)


def entry_pylon(B):
    box(B, -0.55, 0.55, -0.15, 0.15, -0.3, 3.5, BLACK)                  # 3.5 x 1.1 m slab [seen]
    for back in (False, True):                                          # text not read: bars
        panel(B, -0.43, -0.2, 3.05, 3.3, 0.15, RED, back)
        for i, w in enumerate((0.8, 0.55, 0.72, 0.45, 0.66, 0.5, 0.74)):
            panel(B, -0.43, -0.43 + w, 2.62 - i * 0.28, 2.7 - i * 0.28, 0.15, WHITE, back)


def monolith(lines, h=2.2, w=0.75, mark="square"):
    """White building-name slab on a dark base, both faces lettered [seen]."""
    def draw(B):
        box(B, -w / 2 - 0.02, w / 2 + 0.02, -0.1, 0.1, -0.3, 0.28, DARK)
        box(B, -w / 2, w / 2, -0.08, 0.08, 0.28, h, PILLAR)
        for back in (False, True):
            if mark == "square":
                panel(B, -w / 2 + 0.07, -w / 2 + 0.21, h - 0.24, h - 0.1, 0.08, RED, back)
            elif mark == "strip":
                panel(B, -w / 2, w / 2, h - 0.18, h - 0.03, 0.08, RED, back)
            for i, s in enumerate(lines):
                text(B, s, 0, h - 0.55 - i * 0.16, 0.09, 0.08, INK, max_w=w - 0.1, back=back)
    return draw


def yamnuska(B):
    box(B, -5.0, 5.0, -0.2, 0.2, -0.4, 3.0, RED)                        # about 10 x 3 m [seen]
    panel(B, -4.55, -3.15, 0.85, 2.25, 0.2, WHITE)                      # white square at the left [seen]
    text(B, "YAMNUSKA HALL", 0.9, 1.2, 0.72, 0.2, max_w=7.2)


def child_centre(B):
    box(B, -3.55, 3.55, -0.1, 0.1, -0.3, 0.12, DARK)
    for i in range(5):                                                  # frosted green glass screen [seen]
        box(B, -3.5 + i * 1.4 + 0.02, -3.5 + (i + 1) * 1.4 - 0.02, -0.04, 0.04, 0.12, 2.5, GLASS)
    panel(B, -3.2, -2.75, 1.75, 2.2, 0.04, RED)
    text(B, "Child Development Centre", 0.2, 1.3, 0.3, 0.04, max_w=5.8)
    text(B, "3820 24 Ave NW", 0.2, 0.75, 0.2, 0.04)
    move(B, lambda: monolith(["Child", "Development", "Centre"], mark="none")(B),   # white pylon in front [seen]
         Matrix.Translation((3.9, -2.2, 0)))


def educ(B):
    for i, ch in enumerate("EDUC"):                                     # red cubes about 1 m [seen]
        x = -1.8 + i * 1.2
        box(B, x - 0.5, x + 0.5, -0.5, 0.5, -0.2, 1.0, RED)
        text(B, ch, x, 0.2, 0.62, 0.5)


def lot12(B):
    box(B, -0.04, 0.04, -0.04, 0.04, -0.3, 1.1, GREY)
    box(B, -0.23, 0.23, -0.04, 0.04, 1.1, 3.0, BLADE)                   # blue blade about 3 m [seen]
    for back in (False, True):
        text(B, "P", 0, 2.55, 0.32, 0.04, back=back)
        for i, w in enumerate((0.32, 0.26, 0.3, 0.22)):                 # rule text
            panel(B, -0.16, -0.16 + w, 2.28 - i * 0.16, 2.33 - i * 0.16, 0.04, WHITE, back)
        text(B, "Lot 12", 0, 1.35, 0.11, 0.04, max_w=0.38, back=back)


def lot54(B):
    box(B, -0.04, 0.04, -0.04, 0.04, -0.3, 1.2, GREY)
    box(B, -0.31, 0.31, -0.04, 0.04, 1.2, 2.05, BLADE)                  # blue square-topped sign [seen]
    for back in (False, True):
        text(B, "P", 0, 1.64, 0.32, 0.04, back=back)
        text(B, "Reserved", 0, 1.47, 0.09, 0.04, max_w=0.54, back=back)
        text(B, "Lot 54", 0, 1.28, 0.12, 0.04, max_w=0.54, back=back)


def gate(B):
    """Three square white pillars with ball finials under a slightly arched lintel; blank dark panels."""
    arch = lambda x: 2.75 + 0.35 * (1 - (x / 3.55) ** 2)
    for x in (-3.2, 0.0, 3.2):
        top = arch(x) + 0.45
        box(B, x - 0.25, x + 0.25, -0.25, 0.25, -0.3, top, PILLAR)
        P["cyl"](B, x, 0, [(0.07, top), (0.2, top + 0.12), (0.2, top + 0.24), (0.06, top + 0.36)], "white", PILLAR, n=8,
                 caps=(False, True))
    sect = lambda x: [(x, y, arch(x) + z) for y, z in ((-0.17, 0), (0.17, 0), (0.17, 0.34), (-0.17, 0.34))]
    P["solid"](B, [sect(-3.55 + 7.1 * i / 8) for i in range(9)], "white", PILLAR, (True, True))
    for x in (-1.6, 1.6):
        box(B, x - 1.36, x + 1.36, -0.05, 0.05, 0.75, 2.3, DARK)
    bed(B, -4.2, 4.2, -1.9, 1.5, GREY)                                  # grey paver apron [seen]
    for x, y, r in ((5.0, 0.1, 0.55), (6.1, -0.7, 0.4)):                # boulders to the east [seen]
        mound(B, x, y, r, r * 1.2, STONE)


# key: (lat, lon, facing bearing of the front, draw)
SITES = {
    "main_entrance": (51.07492, -114.12823, 195, main_entrance),        # OSM node/5517415709; facing [inferred]
    "avenue_wall": (51.08174, -114.12733, 15, avenue_wall),             # faces about NNE [seen]
    "pylon_east": (51.07540, -114.12317, 180, entry_pylon),             # OSM node/5517415707
    "pylon_west": (51.07453, -114.13114, 180, entry_pylon),             # OSM node/5517415710
    # monoliths: positions [seen], taylor moved 1.7 m out of the OSM footprint; facing the walk beside them [inferred]
    "eeel": (51.08082, -114.12995, 180, monolith(["Energy Environment", "Experiential", "Learning"])),
    "science_a": (51.07890, -114.12762, 294, monolith(["Science A"])),
    "taylor": (51.079236, -114.13089, 331, monolith(["Taylor Institute", "for Teaching", "and Learning"])),
    "scurfield": (51.07775, -114.12455, 341, monolith(["Scurfield Hall"], mark="strip")),
    "murray_fraser": (51.07742, -114.12790, 61, monolith(["Murray Fraser", "Hall"], mark="strip")),  # name [inferred]
    "yamnuska_ne": (51.07556, -114.13712, 270, monolith(["Yamnuska Hall"], w=0.7)),                  # name [inferred]
    "kinesiology": (51.07743, -114.13219, 248, monolith(["Kinesiology"], h=2.5, w=0.65, mark="none")),
    "yamnuska_wall": (51.07480, -114.13785, 180, yamnuska),
    "child_centre": (51.07450, -114.14335, 180, child_centre),
    "educ": (51.07712, -114.12663, 270, educ),                          # faces west [seen]
    "lot12": (51.07959, -114.13438, 90, lot12),                         # read from the east [seen]
    "lot54": (51.07570, -114.14250, 180, lot54),                        # facing the road [inferred]
    "gate": (51.07884, -114.12779, 165, gate),                          # faces S to SSE [seen]
}


# ------------------------------------------------------------------ pipeline ----
def move(B, draw, m):
    """Run draw() and transform only the vertices it added."""
    n = len(B.bm.verts)
    draw()
    B.bm.verts.ensure_lookup_table()
    for v in B.bm.verts[n:]:
        v.co = m @ Vector(v.co)


def inside(p, ring):
    odd = False
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        if (ay > p[1]) != (by > p[1]) and p[0] < ax + (p[1] - ay) / (by - ay) * (bx - ax):
            odd = not odd
    return odd


def build(centre):
    cx, cy = KA["world"](*centre)
    base = KA["ground"](cx, cy)
    outlines = json.load(open(os.path.join(MODELS, "..", "data", "osm.json")))["buildings"]
    B = mk.Builder()
    for key, (lat, lon, bearing, draw) in SITES.items():
        for code, b in outlines.items():
            assert not inside((lat, lon), b["ring"]), f"{key} is inside building {code}"
        x, y = KA["world"](lat, lon)
        m = Matrix.Translation((x - cx, y - cy, KA["ground"](x, y) - base)) @ Matrix.Rotation(math.radians(180 - bearing), 4, "Z")
        BEDS.clear()
        move(B, lambda: draw(B), m)
        for v, top in BEDS:
            v.co.z = KA["ground"](cx + v.co.x, cy + v.co.y) - base + (0.05 if top else -0.3)
    B.bm.normal_update()
    return mk.finish(B, CODE)


def main():
    mk.reset()
    centre = [round(sum(s[i] for s in SITES.values()) / len(SITES), 7) for i in (0, 1)]
    obj = build(centre)
    path = os.path.join(HERE, f"{CODE}.glb")
    mk.export_glb(obj, path, export_draco_position_quantization=18)     # 1.5 km wide: 14 bits would be 9 cm steps
    zs = [v.co.z for v in obj.data.vertices]
    meta = mk.write_meta(HERE, CODE, {"centroid_latlon": centre}, max(zs), mk.budget(path, 20000, 250_000), 0,
                         sites={k: [s[0], s[1]] for k, s in SITES.items()},
                         note="Positions: OpenStreetMap (ODbL) nodes and a 2026 street level survey (UC Geospatial "
                              "panoramas and Apple Look Around, view only, nothing stored). Terrain: NRCan HRDEM.")
    KA["keep_blend"](HERE)
    print("SIGNS", {k: meta[k] for k in ("triangles", "bytes", "height_m")})


if __name__ == "__main__":
    main()
