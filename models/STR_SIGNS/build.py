"""STR_SIGNS: the free-standing outdoor signs of main campus in one model: entrance walls, pylons,
building-name monoliths, the Yamnuska Hall and Child Development Centre walls, the EDUC cubes, the
Lot 12 sign and the white two-frame memorial gate by Science A. archkit tiers (REMODEL.md):
lo = slabs and pillars, md = panels, plaques, beds, stones and shrubs, hi = lettering, flags.

    flatpak run org.blender.Blender -b --factory-startup --python-expr \
      "import runpy; runpy.run_path('/abs/models/STR_SIGNS/build.py')['main']()"

Frame: +X east, +Y north, +Z up, metres; origin = mean of the sign positions; each sign stands on the
viewer terrain (data/terrain.json), so rebuild if that file changes. A sign is drawn in its own frame
(front faces -y, x to the reader's right) and then turned to its facing bearing.
[seen] = in a street level view (dated where it matters); [inferred] = my choice where none gave a value.
No mottos, inscriptions, people or slogans: crests are plain squares, unread text is plain bars.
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
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402
from lettering import letters  # noqa: E402

KA = runpy.run_path(os.path.join(MODELS, "KA", "build.py"))            # world(), ground()
CODE = "STR_SIGNS"

PAINT, PRECAST, CONC = "cf_metal_white", "cf_precast_cream", "cf_concrete_grey"
GRAVEL_M, GLASS_M, POLE, PLANT = "cf_pavement", "cf_glass_green", "cf_mullion_silver", "cf_roof_green"
LO_MERGE = {PRECAST: PAINT, GLASS_M: PAINT, POLE: CONC}                 # lo: paint, concrete, pavement
RED, WHITE = (0.84, 0.07, 0.17), (1.0, 1.0, 1.0)
BLACK, DARK, GREY = (0.12, 0.12, 0.13), (0.26, 0.26, 0.28), (0.66, 0.66, 0.66)
GLASS = (0.75, 0.9, 0.8)
GRAVEL, STONE, SHRUB = (0.85, 0.8, 0.72), (0.75, 0.72, 0.68), (0.75, 0.9, 0.7)
INK = (0.12, 0.12, 0.14)
LIGHT = (0.8, 0.82, 0.8)                                     # wall lettering, light grey [seen, (58,64,60) in shade]
SLAB, SLAB_BASE, GOLD = (0.055, 0.063, 0.059), (0.23, 0.24, 0.24), (0.66, 0.6, 0.36)   # pylons [sampled; gold lifted from shade]
MONO, MONO_CAP, MONO_BASE = (0.9, 0.92, 0.9), (0.18, 0.2, 0.19), (0.13, 0.145, 0.14)   # monoliths [sampled]
LOT_BLUE = (0.1, 0.35, 0.65)            # lot blue: sunlit (153,183,194) is washed out [inferred]
OFF = 0.015                     # panels and lettering stand this far off their face


# ------------------------------------------------------------------ helpers ----
def box(K, x0, x1, y0, y1, z0, z1, mat, tint=WHITE, tag="lo", bottom=False):
    ring = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    with K.tinted(tint):
        ak.prism(K, ring, z0, z1, mat, mat, tag)
        if bottom:
            K.poly(tag, mat, ring, z0, up=False)


def lathe(K, x, y, rz, mat, tint=WHITE, n=8, tag="md"):
    """Stacked n-gons rz = [(r, z), ...] bottom to top (pole, bowl, shrub), flat top if r > 0."""
    rings = [[(x + r * math.cos(2 * math.pi * (k + 0.5) / n), y + r * math.sin(2 * math.pi * (k + 0.5) / n), z)
              for k in range(n)] for r, z in rz]
    with K.tinted(tint):
        for a, b in zip(rings, rings[1:]):
            for i in range(n):
                q = [a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]]
                K.face(tag, mat, q, (sum(p[0] for p in q) / 4 - x, sum(p[1] for p in q) / 4 - y, 0))
        K.face(tag, mat, rings[-1], (0, 0, 1))


def panel(K, x0, x1, z0, z1, t, tint, back=False, tag="md"):
    """Flat patch on the front (y = -t) or back (y = +t) face; x is the reader's right on either."""
    s = -1 if back else 1
    with K.tinted(tint):
        K.face(tag, PAINT, [(x * s, -(t + OFF) * s, z) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))], (0, -s, 0))


class Pen:
    """lettering.letters() writes to an mk.Builder; this takes its faces into a Kit (hi, paint)."""
    def __init__(self, K):
        self.K = K

    def uv_flat(self, *_):
        return None

    def face(self, q, _uv, tint, facing):
        with self.K.tinted(tint):
            self.K.face("hi", PAINT, q, facing)


def text(K, s, x, z, h, t, tint=WHITE, max_w=None, back=False, align="CENTER"):
    k = -1 if back else 1
    letters(Pen(K), s, (x * k, -(t + OFF) * k, z), h, right=(k, 0), tint=tint, max_w=max_w, align=align)


def mound(K, x, y, r, h, mat, tint, n=6):
    """Boulder or shrub: a squat tapered solid sunk into the ground."""
    lathe(K, x, y, [(r, -0.2), (r * 0.95, h * 0.55), (r * 0.45, h)], mat, tint, n)


def bed(Kb, x0, x1, y0, y1, tint):
    """Ground patch in 4 slices (z 0.05 top / -0.3 skirt); place() lays its corners on the terrain."""
    with Kb.tinted(tint):
        for i in range(4):
            a, b = x0 + (x1 - x0) * i / 4, x0 + (x1 - x0) * (i + 1) / 4
            Kb.poly("md", GRAVEL_M, [(a, y0), (b, y0), (b, y1), (a, y1)], 0.05)
            for (p, q), f in ((((a, y0), (b, y0)), (0, -1, 0)), (((b, y1), (a, y1)), (0, 1, 0))):
                Kb.face("md", GRAVEL_M, [(*p, -0.3), (*q, -0.3), (*q, 0.05), (*p, 0.05)], f)
        for x, f in ((x0, (-1, 0, 0)), (x1, (1, 0, 0))):
            Kb.face("md", GRAVEL_M, [(x, y0, -0.3), (x, y1, -0.3), (x, y1, 0.05), (x, y0, 0.05)], f)


def flagpole(K, x, y):
    """Aluminium flagpole, 10 m, ball finial, a 1.8 x 0.9 m red flag both sides."""
    lathe(K, x, y, [(0.08, 0), (0.04, 10)], POLE, n=6, tag="hi")
    lathe(K, x, y, [(0.07, 10), (0.07, 10.12), (0.0, 10.18)], POLE, n=6, tag="hi")
    for s in (-1, 1):
        with K.tinted(RED):
            K.face("hi", PAINT, [(x + 0.05, y + s * 0.01, 8.95), (x + 1.85, y + s * 0.01, 8.95),
                                 (x + 1.85, y + s * 0.01, 9.85), (x + 0.05, y + s * 0.01, 9.85)], (0, s, 0))


# --------------------------------------------------------------------- signs ----
def main_entrance(K, Kb):
    box(K, -5.0, 5.0, -0.22, 0.22, -0.4, 1.6, PAINT, BLACK)               # 10 x 1.6 m wall [seen]
    panel(K, -4.6, -4.0, 0.45, 1.25, 0.22, RED)                          # crest at the left [seen]
    text(K, "UNIVERSITY OF", -3.75, 1.0, 0.22, 0.22, LIGHT, align="LEFT")  # two-line name, left [seen]
    text(K, "CALGARY", -3.75, 0.45, 0.4, 0.22, LIGHT, align="LEFT")
    text(K, "2500 University Drive NW", 4.6, 0.62, 0.2, 0.22, LIGHT, align="RIGHT")  # address, right [seen]
    bed(Kb, -5.6, 5.6, -2.8, -0.15, GRAVEL)                              # gravel bed in front [seen]
    for x, y, r in ((-4.6, -1.0, 0.5), (-2.9, -0.8, 0.4), (2.7, -0.9, 0.45), (4.5, -1.1, 0.55)):
        mound(K, x, y, r, 0.55, PLANT, SHRUB, n=7)
    for x, y, r in ((-1.9, -2.0, 0.45), (1.5, -2.2, 0.35), (3.6, -2.3, 0.4)):
        mound(K, x, y, r, 0.45, CONC, STONE)
    lathe(K, -0.2, -1.8, [(0.28, 0.04), (0.55, 0.45), (0.62, 0.55)], PRECAST, n=10)   # planter bowl
    for x in (-3.0, 0.0, 3.0):                                           # three flagpoles behind [seen]
        flagpole(K, x, 4.5)


def avenue_wall(K, Kb):
    box(K, -4.5, 4.5, -0.25, 0.25, 0.45, 1.6, PAINT, BLACK)              # 1.15 m black band [seen, measured]
    box(K, -4.55, 4.55, -0.29, 0.29, -0.4, 0.45, PAINT, RED)             # 0.45 m red plinth and cap strip [seen]
    box(K, -4.52, 4.52, -0.27, 0.27, 1.58, 1.72, PAINT, RED)
    panel(K, -4.2, -3.72, 0.7, 1.34, 0.25, RED)                          # crest 0.48 x 0.64 m, 0.3 m in [seen]
    text(K, "UNIVERSITY OF", -3.7, 1.15, 0.19, 0.25, LIGHT, align="LEFT")
    text(K, "CALGARY", -3.7, 0.72, 0.32, 0.25, LIGHT, align="LEFT")
    text(K, "2500 University Drive NW", 4.2, 0.85, 0.2, 0.25, LIGHT, align="RIGHT")  # tail cut off: from main_entrance
    bed(Kb, -5.2, 5.2, -2.2, -0.2, GRAVEL)                               # rock bed [seen]
    for x, y, r in ((-4.2, -1.4, 0.6), (-2.0, -1.1, 0.4), (0.4, -1.6, 0.5), (2.5, -1.0, 0.35), (4.4, -1.5, 0.65)):
        mound(K, x, y, r, r * 1.1, CONC, STONE)


def entry_pylon(num, gate=None):
    """Near-black 3 x 0.85 m slab with silver edges on a dark grey base, both faces [seen, Jun 2026 / May 2021]:
    gold crest, CALGARY, a big gold gate number, the gate name and a white list of buildings (bars)."""
    def draw(K, Kb):
        box(K, -0.45, 0.45, -0.18, 0.18, -0.3, 0.35, CONC, SLAB_BASE)
        box(K, -0.425, 0.425, -0.15, 0.15, 0.35, 3.0, PAINT, SLAB)
        for x0 in (-0.45, 0.425):                                        # silver side edges [seen]
            box(K, x0, x0 + 0.025, -0.15, 0.15, 0.35, 3.0, POLE, GREY, "md")
        for back in (False, True):
            panel(K, -0.07, 0.07, 2.7, 2.88, 0.15, GOLD, back)           # crest [seen]
            panel(K, -0.17, 0.17, 2.62, 2.64, 0.15, WHITE, back, "hi")   # UNIVERSITY OF
            text(K, "CALGARY", 0, 2.5, 0.08, 0.15, back=back)
            text(K, num, -0.33, 2.0, 0.32, 0.15, GOLD, back=back, align="LEFT")
            if gate:
                for i, s in enumerate(gate):
                    text(K, s, -0.33, 1.84 - i * 0.12, 0.08, 0.15, back=back, align="LEFT", max_w=0.66)
            else:                                                        # gate name not read: bars
                for i in range(2):
                    panel(K, -0.33, 0.1, 1.84 - i * 0.12, 1.92 - i * 0.12, 0.15, WHITE, back, "hi")
            for i, w in enumerate((0.48, 0.55, 0.4, 0.5, 0.36, 0.52, 0.44)):  # building list not read: bars
                panel(K, -0.33, -0.33 + w, 1.4 - i * 0.15, 1.45 - i * 0.15, 0.15, WHITE, back, "hi")
    return draw


def monolith(lines=(), h=2.2, w=0.7):
    """Light grey slab, thin dark cap, dark grey base, both faces [seen, Jul 2026]: crest and a small
    UNIVERSITY OF CALGARY at the top, the name left-set in dark grey below; unread names are bars."""
    def draw(K, Kb):
        box(K, -w / 2, w / 2, -0.12, 0.12, -0.3, 0.4, PAINT, MONO_BASE)
        box(K, -w / 2, w / 2, -0.12, 0.12, 0.4, h - 0.05, PRECAST, MONO)
        box(K, -w / 2 - 0.01, w / 2 + 0.01, -0.13, 0.13, h - 0.05, h, PAINT, MONO_CAP)
        for back in (False, True):
            panel(K, -0.05, 0.05, h - 0.27, h - 0.15, 0.12, RED, back)   # crest
            panel(K, -0.2, 0.2, h - 0.36, h - 0.32, 0.12, INK, back, "hi")
            x0 = -w / 2 + 0.1                                            # left-set name, red tick, 2 icons [seen]
            panel(K, x0 - 0.04, x0 - 0.02, h - 0.62, h - 0.54, 0.12, RED, back, "hi")
            for i, s in enumerate(lines):
                text(K, s, x0, h - 0.6 - i * 0.1, 0.06, 0.12, INK, max_w=w - 0.16, back=back, align="LEFT")
            for i in range(0 if lines else 3):
                panel(K, x0, x0 + 0.42 - 0.1 * i, h - 0.6 - i * 0.1, h - 0.55 - i * 0.1, 0.12, INK, back, "hi")
            for i in range(2):
                panel(K, x0 + i * 0.09, x0 + i * 0.09 + 0.07, h - 0.98, h - 0.91, 0.12, INK, back, "hi")
    return draw


def yamnuska(K, Kb):
    box(K, -6.0, 6.0, -0.2, 0.2, -0.4, 3.0, PAINT, RED)                  # about 12 x 3 m [seen]
    panel(K, -5.6, -4.1, 0.75, 2.25, 0.2, WHITE)                         # white 1.5 m square at the left [seen]
    text(K, "YAMNUSKA", -3.6, 1.65, 0.6, 0.2, align="LEFT")
    panel(K, -3.6, 2.4, 1.0, 1.35, 0.2, WHITE, tag="hi")                 # second line hidden by a tree: bar


def child_centre(K, Kb):
    box(K, -3.55, 3.55, -0.1, 0.1, -0.3, 0.12, PAINT, DARK)
    for i in range(5):                                                   # frosted green glass screen [seen]
        box(K, -3.5 + i * 1.4 + 0.02, -3.5 + (i + 1) * 1.4 - 0.02, -0.04, 0.04, 0.12, 2.5, GLASS_M, GLASS)
    panel(K, -3.2, -2.75, 1.75, 2.2, 0.04, RED)
    text(K, "Child Development Centre", 0.2, 1.3, 0.3, 0.04, max_w=5.8)
    text(K, "3820 24 Ave NW", 0.2, 0.75, 0.2, 0.04)
    sub = ak.Kit()                                                       # white pylon in front [seen]
    monolith()(sub, None)
    merge(K, sub, Matrix.Translation((3.9, -2.2, 0)))


def educ(K, Kb):
    for i, ch in enumerate("EDUC"):                                      # red cubes about 1 m [seen, Jul 2026]
        x = -1.8 + i * 1.2
        box(K, x - 0.5, x + 0.5, -0.5, 0.5, -0.2, 1.0, PAINT, RED)
        text(K, ch, x, 0.2, 0.62, 0.5)


def lot12(K, Kb):
    box(K, -0.04, 0.04, -0.04, 0.04, -0.3, 1.0, POLE, GREY, "md")
    box(K, -0.35, 0.35, -0.04, 0.04, 1.0, 2.9, PAINT, LOT_BLUE, bottom=True)  # 0.7 x 1.9 m blue panel [seen]
    for back in (False, True):
        text(K, "P", 0, 2.45, 0.3, 0.04, back=back)
        for i, w in enumerate((0.5, 0.42, 0.48, 0.36)):                  # rule text not read: bars
            panel(K, -0.25, -0.25 + w, 2.22 - i * 0.12, 2.27 - i * 0.12, 0.04, WHITE, back, "hi")
        text(K, "12", 0, 1.2, 0.45, 0.04, back=back)                      # big 12 near the bottom [seen]


# memorial gate [seen, SV Jul 2026 and May 2014]: two white post-and-lintel frames side by side, 2 pillars
# (left) and 3 pillars (right), flat lintels under an overhanging cap, two black plaques in every bay and a
# white ring standing between the frames. The lintel inscription and plaque texts are left blank (content rules).
GATE_FRAMES = ((-3.2, -1.4), (0.2, 1.8, 3.4))      # pillar centres; 7.3 m overall matches the aerial
PIL, LINTEL, CAP = 0.36, (3.25, 3.6), (3.6, 3.72)  # pillar side; lintel and cap z [seen: plaque top at 0.69 of the lintel]
RING_C, RING_R, RING_Y = (-0.6, 3.7), 0.65, 0.45   # ring centre (x, z), radius, set back behind the lintels [seen; post inferred]


def gate(K, Kb):
    for xs in GATE_FRAMES:
        for x in xs:
            lathe(K, x, 0, [(PIL / 2, -0.3), (PIL / 2, LINTEL[0])], PRECAST, n=8, tag="lo")   # round columns [seen]
        x0, x1 = xs[0] - PIL / 2 - 0.3, xs[-1] + PIL / 2 + 0.3
        box(K, x0, x1, -0.2, 0.2, LINTEL[0], LINTEL[1], PRECAST, bottom=True)
        box(K, x0 - 0.12, x1 + 0.12, -0.28, 0.28, CAP[0], CAP[1], PRECAST, bottom=True)
        for a, b in zip(xs, xs[1:]):                                     # two blank plaques per bay
            m = (a + b) / 2
            for p0, p1 in ((a + PIL / 2 + 0.04, m - 0.03), (m + 0.03, b - PIL / 2 - 0.04)):
                box(K, p0, p1, -0.05, 0.05, 0.8, 2.25, PAINT, BLACK, "md", bottom=True)
    cx, cz = RING_C                                                      # flat ring, 12 segments, on a slim post
    seg = [(cx + r * math.cos(2 * math.pi * k / 12), cz + r * math.sin(2 * math.pi * k / 12))
           for k in range(12) for r in (RING_R, RING_R - 0.12)]
    for k in range(12):
        (ax, az), (bx, bz), (cx2, cz2), (dx, dz) = seg[2 * k], seg[(2 * k + 2) % 24], seg[(2 * k + 3) % 24], seg[2 * k + 1]
        for y, f in ((RING_Y - 0.04, -1), (RING_Y + 0.04, 1)):
            K.face("md", PRECAST, [(ax, y, az), (bx, y, bz), (cx2, y, cz2), (dx, y, dz)], (0, f, 0))
    for k in range(12):                                                  # radial sunburst spokes [seen]
        a = 2 * math.pi * (k + 0.5) / 12
        u, v, r = math.cos(a), math.sin(a), RING_R - 0.11
        p = [(cx - v * 0.02, cz + u * 0.02), (cx + u * r - v * 0.02, cz + v * r + u * 0.02),
             (cx + u * r + v * 0.02, cz + v * r - u * 0.02), (cx + v * 0.02, cz - u * 0.02)]
        for y, f in ((RING_Y - 0.03, -1), (RING_Y + 0.03, 1)):
            K.face("md", PRECAST, [(x, y, z) for x, z in p], (0, f, 0))
    box(K, cx - 0.06, cx + 0.06, RING_Y - 0.04, RING_Y + 0.04, -0.3, cz - RING_R + 0.02, PRECAST, tag="md")
    bed(Kb, -4.2, 4.4, -1.9, 1.5, GREY)                                  # grey paver apron [seen]
    for x, y, r in ((5.2, 0.1, 0.55), (6.3, -0.7, 0.4)):                 # boulders to the east [seen]
        mound(K, x, y, r, r * 1.2, CONC, STONE)


# key: (lat, lon, facing bearing of the front, draw)
SITES = {
    "main_entrance": (51.07492, -114.12823, 195, main_entrance),        # OSM node/5517415709; facing [inferred]
    "avenue_wall": (51.08174, -114.12733, 15, avenue_wall),             # faces about NNE [seen]
    "pylon_east": (51.07540, -114.12317, 90, entry_pylon("1", ["Campus", "Gate NW"])),  # OSM node/5517415707 [seen, Jun 2026]
    "pylon_west": (51.07453, -114.13114, 270, entry_pylon("3")),       # OSM node/5517415710; faces W [seen, May 2021]
    # monoliths: positions [seen, Jul 2026], taylor moved 1.7 m out of the OSM footprint; facing the walk [inferred]
    "eeel": (51.08082, -114.12995, 180, monolith()),                    # names not read: bars
    "science_a": (51.07890, -114.12762, 220, monolith()),                # face to the SW [seen, Jul 2026]
    "taylor": (51.079236, -114.13089, 331, monolith(["Taylor Institute", "for Teaching", "and Learning"])),
    "yamnuska_ne": (51.07556, -114.13712, 270, monolith()),
    "kinesiology": (51.077403, -114.132193, 248, monolith()),
    "yamnuska_wall": (51.07480, -114.13785, 180, yamnuska),
    "child_centre": (51.07450, -114.14335, 180, child_centre),
    "educ": (51.07712, -114.12663, 90, educ),                           # letters face E [seen, Jul 2026]
    "lot12": (51.07959, -114.13438, 90, lot12),                         # read from the east [seen]
    "gate": (51.07884, -114.12779, 160, gate),                          # lintels run at bearing 70 [sat]
}


# ------------------------------------------------------------------ pipeline ----
def merge(K, sub, m, lay=None):
    """Copy sub's faces into K through matrix m; lay(x, y, z_local) -> z sets heights (beds on the terrain)."""
    for key, faces in sub.parts.items():
        for f, col in zip(faces, sub.cols[key]):
            pts = [m @ Vector(p) for p in f]
            K.parts[key].append([(p.x, p.y, lay(p.x, p.y, q[2]) if lay else p.z) for p, q in zip(pts, f)])
            K.cols[key].append(col)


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
    K = ak.Kit()
    for key, (lat, lon, bearing, draw) in SITES.items():
        for code, b in outlines.items():
            assert not inside((lat, lon), b["ring"]), f"{key} is inside building {code}"
        x, y = KA["world"](lat, lon)
        m = Matrix.Translation((x - cx, y - cy, KA["ground"](x, y) - base)) @ Matrix.Rotation(math.radians(180 - bearing), 4, "Z")
        sub, beds = ak.Kit(), ak.Kit()
        draw(sub, beds)
        merge(K, sub, m)
        merge(K, beds, m, lambda px, py, z: KA["ground"](cx + px, cy + py) - base + (0.05 if z > 0 else -0.3))
    return K


def site_xy(key, centre):
    (x, y), (cx, cy) = KA["world"](*SITES[key][:2]), KA["world"](*centre)
    return x - cx, y - cy, KA["ground"](x, y) - KA["ground"](cx, cy)


class _Ops:
    """bpy.ops for archkit, its glTF export at 18-bit Draco positions: the signs span 1.4 km (14 bits: 9 cm steps)."""
    def __getattr__(self, name):
        return getattr(mk.bpy.ops, name)

    class export_scene:
        @staticmethod
        def gltf(**kw):
            return mk.bpy.ops.export_scene.gltf(**kw, export_draco_position_quantization=18)


class _Bpy:
    ops = _Ops()

    def __getattr__(self, name):
        return getattr(mk.bpy, name)


def main(render=True):
    centre = [round(sum(s[i] for s in SITES.values()) / len(SITES), 7) for i in (0, 1)]
    K = build(centre)
    gx, gy, gz = site_xy("gate", centre)
    cams = {"overview": (((gx - 4.0, gy - 13.0, gz + 3.5), (gx, gy, gz + 1.8), 30.0), (640, 480))}
    views = {}                                                           # Street View panos, ground + 2.5 m
    for name, key, (lat, lon), hdg in (("sv_gate", "gate", (51.0787457, -114.12776), 330),
                                       ("sv_pylon_w", "pylon_west", (51.07446, -114.13109), 0),
                                       ("sv_pylon_e", "pylon_east", (51.0753713, -114.1228993), 291),
                                       ("sv_taylor", "taylor", (51.0794189, -114.1309374), 145),
                                       ("sv_avenue", "avenue_wall", (51.0818252, -114.1273483), 172)):
        (px, py), (cx, cy) = KA["world"](lat, lon), KA["world"](*centre)
        z = KA["ground"](px, py) - KA["ground"](cx, cy) + 2.5
        views[name] = ak.sv_cam(px - cx, py - cy, z, hdg, 0, 75, (640, 380))
    ak.bpy = _Bpy()
    try:
        meta = ak.run(K, CODE, HERE, {"centroid_latlon": centre, "osm": None}, 0, LO_MERGE, cams, render, ao=False,
                      views=views, sites={k: [s[0], s[1]] for k, s in SITES.items()},
                      note="Positions: OpenStreetMap (ODbL) nodes and street level views (Google Street View incl. "
                           "UC Geospatial 2026 panoramas, view only, nothing stored). Terrain: NRCan HRDEM.")
    finally:
        ak.bpy = mk.bpy
    print("SIGNS", {k: meta[k] for k in ("triangles", "bytes", "height_m")}, meta["lods"])
    return meta


if __name__ == "__main__":
    main()
