"""STR_SIGNS: the free-standing signs of main campus that belong to no building, in one model: the two entrance walls,
the numbered gate pylons along 24 Avenue and Campus Gate, the Yamnuska Hall wall, the EDUC
cubes, the blue lot signs and the white two-frame memorial gate by Science A. What stands by or hangs on a building is in
models/STR_DECALS. Shared parts: signparts.py. archkit tiers (REMODEL.md): lo = slabs and pillars, md = panels, arms, beds, stones,
shrubs, hi = lettering. The four flags behind the main entrance wall: models/_props/props_flags.py.

    flatpak run org.blender.Blender -b --factory-startup --python-expr \
      "import runpy; runpy.run_path('/abs/models/STR_SIGNS/build.py')['main']()"

Frame: +X east, +Y north, +Z up, metres; origin = mean of the sign positions; each sign stands on the viewer terrain
(data/terrain.json), so rebuild if that file changes. A sign is drawn in its own frame (front faces -y, x to the reader's right)
and then turned to its facing bearing. [seen] = in a street level view, sources and dates in refpack/REFS.md; [inferred] = my
choice where none gave a value.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(os.path.dirname(HERE), "_tools")]
import archkit as ak  # noqa: E402
import signparts as sp  # noqa: E402
from signparts import (CONC, PAINT, PRECAST, RED, STEEL, WHITE, bed, box, lathe, lockup, mound, panel,  # noqa: E402
                       text)
CODE = "STR_SIGNS"

BLACK, GREY = (0.12, 0.12, 0.13), (0.66, 0.66, 0.66)
GRAVEL, STONE, SHRUB = (0.95, 0.84, 0.66), (0.75, 0.74, 0.72), (0.42, 0.56, 0.3)
LIGHT = (0.88, 0.89, 0.88)                                             # lettering on the dark walls [seen]
SLAB, GOLD = (0.19, 0.205, 0.205), (0.93, 0.74, 0.1)                   # gate pylons: charcoal, yellow number [seen, sunlit Jul 2026]
BLUES = (0.13, 0.22, 0.52), (0.12, 0.42, 0.72)                         # lot signs: P head, body [seen]


# --------------------------------------------------------------------- signs ----
def main_entrance(K, Kb):
    """Black wall with the arms and name at the left and the address at the right [seen, Jul 2026], 10.9 x 1.45 m; shrubs and stones in a
    mulch bed, a flower bowl at each end [aerial, Sep 2026]."""
    box(K, -5.45, 5.45, -0.22, 0.22, -0.4, 1.45, PAINT, BLACK)
    lockup(K, -5.2, 0.62, 0.66, 0.22, LIGHT)
    text(K, "2500 University Drive NW", 4.9, 0.5, 0.26, 0.22, LIGHT, align="RIGHT", res=2)
    bed(Kb, -7.0, 7.0, -3.8, 0.7, GRAVEL)
    for x, y, r, h in ((-6.5, 0.0, 0.8, 0.6), (-3.6, -1.6, 0.85, 0.6), (-1.5, -1.7, 1.0, 0.6), (3.2, -1.5, 1.1, 0.6), (5.0, -0.9, 0.4, 0.5)):
        mound(K, x, y, r, h, SHRUB, n=8)
    for x, y, r in ((-4.4, -3.3, 0.5), (-1.0, -3.1, 0.35), (0.5, -2.1, 0.45)):
        mound(K, x, y, r, r * 0.95, STONE, n=6, mat=CONC)
    for x, y in ((-6.2, -2.7), (6.1, -0.7)):
        lathe(K, x, y, [(0.3, 0.0), (0.34, 0.12), (0.72, 0.42), (0.72, 0.5)], PRECAST, n=12)     # flower bowl [seen]
        lathe(K, x, y, [(0.6, 0.45), (0.4, 0.68)], sp.GRAVEL_M, (0.5, 0.3, 0.3), n=7, tag="hi")


def avenue_wall(K, Kb):
    """Black band over a set-back red plinth, arms and name, address, boulders [seen, Jul 2026]."""
    box(K, -4.5, 4.5, -0.25, 0.25, 0.42, 1.6, PAINT, BLACK, bottom=True)
    box(K, -4.05, 3.7, -0.17, 0.17, -0.4, 0.42, PAINT, RED, top=False)
    lockup(K, -4.25, 0.72, 0.68, 0.25, LIGHT)
    text(K, "2500 University Drive NW", 3.95, 0.78, 0.25, 0.25, LIGHT, align="RIGHT", res=2)
    bed(Kb, -5.2, 5.2, -2.4, 1.0, GRAVEL)
    for x, y, r in ((-2.4, -1.1, 0.42), (-1.7, -1.3, 0.4), (0.5, -1.2, 0.68), (0.6, -2.0, 0.45), (1.9, -1.5, 0.75), (-0.9, -1.0, 0.3)):
        mound(K, x, y, r, r * 0.95, STONE, n=6, mat=CONC)
    mound(K, -3.6, -1.4, 0.95, 0.45, SHRUB, n=9)                         # spreading juniper [seen]


def pylon(num, street, places=(), rows=5, west=False):
    """Numbered gate pylon: three charcoal panels one on the other on a concrete foot, arms and name at the head, a yellow gate
    number, the street and what lies behind the gate; a red strip up the edge towards the road, the text aligned to that edge on
    both faces [seen, Jul 2026: all but gate 4]. places empty = list not read: `rows` plain bars.
    west: a long list is lettered on the back (W) face, not the front."""
    def draw(K, Kb):
        w, t = 0.45, 0.14
        box(K, -w, w, -t - 0.02, t + 0.02, -0.3, 0.42, CONC, (0.78, 0.78, 0.76))
        box(K, -w + 0.02, w - 0.02, -t + 0.03, t - 0.03, 0.42, 3.0, PAINT, SLAB, "lo_only")
        box(K, -w + 0.03, w - 0.03, -t + 0.03, t - 0.03, 0.42, 2.96, PAINT, BLACK, "md", top=False)   # core, seen in the joints
        for z0, z1 in ((0.44, 1.74), (1.76, 2.44), (2.46, 3.0)):
            box(K, -w, w, -t, t, z0, z1, PAINT, SLAB, "md")
        box(K, -w - 0.012, -w, -0.045, 0.045, 0.44, 3.0, PAINT, (0.86, 0.1, 0.1), "md")
        for back in (False, True):
            side = -1 if back else 1                                   # the text keeps to the red edge
            x, al = -0.35 * side, "RIGHT" if back else "LEFT"
            sp.arms(K, 0, 2.72, 0.23, t, back)
            text(K, "UNIVERSITY OF", 0, 2.65, 0.035, t, LIGHT, back=back, max_w=0.36)
            text(K, "CALGARY", 0, 2.55, 0.072, t, LIGHT, back=back, max_w=0.42)
            text(K, num, x, 2.08, 0.28, t, GOLD, back=back, align=al, res=3)
            for i, s in enumerate(street):
                text(K, s, x, 1.94 - i * 0.12, 0.075, t, LIGHT, back=back, align=al)
            for i, s in enumerate(places):
                if back != west and len(places) > 5:                           # a long list costs too many triangles on both faces
                    panel(K, *sorted((x, x + side * 0.03 * len(s))), 1.58 - i * 0.125, 1.63 - i * 0.125, t, LIGHT, back, "hi")
                else:
                    text(K, s, x, 1.58 - i * 0.125, 0.055, t, LIGHT, back=back, align=al, max_w=0.72)
            for i in range(0 if places else rows):
                panel(K, *sorted((x, x + side * (0.5, 0.4, 0.55, 0.36, 0.46)[i % 5])), 1.58 - i * 0.125, 1.63 - i * 0.125, t, LIGHT, back, "hi")
    return draw


def yamnuska(K, Kb):
    """Red wall about 12 x 3 m with a white square holding the arms and name, YAMNUSKA and a second line no view reads [seen, Jul 2026]."""
    box(K, -6.0, 6.0, -0.2, 0.2, -0.4, 3.0, PAINT, RED)
    panel(K, -5.6, -4.1, 0.85, 2.75, 0.2, WHITE)
    sp.arms(K, -4.85, 1.55, 0.95, 0.2 + 0.006)
    text(K, "UNIVERSITY OF", -4.85, 1.32, 0.1, 0.206, BLACK, max_w=1.0)
    text(K, "CALGARY", -4.85, 1.08, 0.18, 0.206, BLACK, max_w=1.1)
    text(K, "YAMNUSKA", -3.65, 2.0, 0.42, 0.2, align="LEFT", res=2)
    for a, b in ((-3.65, -3.55), (-3.3, -2.65), (-2.35, -1.3), (-0.95, 0.3)):
        panel(K, a, b, 1.15, 1.42, 0.2, WHITE, tag="hi")


def educ(K, Kb):
    """Four red cubes about 1 m, a framed face with a white letter each [seen, Jul 2026]."""
    for i, ch in enumerate("EDUC"):
        x = -1.8 + i * 1.2
        box(K, x - 0.5, x + 0.5, -0.5, 0.5, -0.2, 1.0, PAINT, (0.8, 0.13, 0.12))
        for a, b, c, d in ((-0.44, 0.44, 0.9, 0.94), (-0.44, 0.44, 0.06, 0.1), (-0.44, -0.4, 0.1, 0.9), (0.4, 0.44, 0.1, 0.9)):
            panel(K, x + a, x + b, c, d, 0.5, (0.5, 0.08, 0.08), tag="hi")
        text(K, ch, x, 0.2, 0.6, 0.5, tag="md")


def lot(num, use=(), w=0.7, z0=1.0, z1=2.9):
    """Blue lot sign on a post: P in a darker head, who may park, "Lot" and its number at the foot [seen, Jul and Aug 2026]."""
    def draw(K, Kb):
        h, a, k = z1 - z0, -0.4 * w, w / 0.7
        head = z1 - 0.32 * h
        box(K, -0.04, 0.04, -0.03, 0.03, -0.3, z0, PAINT, STEEL, "md", top=False)
        box(K, -w / 2, w / 2, -0.04, 0.04, z0, head, PAINT, BLUES[1], bottom=True)
        box(K, -w / 2, w / 2, -0.05, 0.05, head, z1, PAINT, BLUES[0], bottom=True)
        for back in (False, True):
            text(K, "P", 0, head + 0.06 * h, 0.2 * h, 0.05, back=back, res=3)
            panel(K, a, -a, z0 + 0.34 * h, z0 + 0.348 * h, 0.04, WHITE, back, "hi")
            for i, s in enumerate(use):
                text(K, s, a, head - 0.12 * h - i * 0.12, 0.08 * k, 0.04, back=back, align="LEFT", max_w=0.8 * w)
            for i, f in enumerate(() if use else (0.72, 0.6, 0.68)):     # rule text not read: bars
                panel(K, a, a + f * w, head - 0.09 * h - i * 0.12, head - 0.06 * h - i * 0.12, 0.04, WHITE, back, "hi")
            text(K, "Lot", a, z0 + 0.26 * h, 0.05 * h, 0.04, back=back, align="LEFT")
            text(K, num, a, z0 + 0.05 * h, 0.17 * h, 0.04, back=back, align="LEFT", res=3)
    return draw


# memorial gate [seen, SV Jul 2026 and May 2014]: two white post-and-lintel frames side by side, 2 pillars
# (left) and 3 pillars (right), flat lintels under an overhanging cap, two black plaques in every bay and a
# white ring standing between the frames. The right lintel carries the university's motto; the plaque texts are too small to read.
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
        if len(xs) == 3:
            text(K, "MO SHÙILE TOGAM SUAS", (x0 + x1) / 2, LINTEL[0] + 0.1, 0.15, 0.2, (0.45, 0.43, 0.4), max_w=2.5, res=2)  # [seen, Jul 2026]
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
        mound(K, x, y, r, r * 1.2, STONE, mat=CONC)


# what the pylons list [read, Jul 2026]
GATE_1 = ["Administration", "Building", "Childcare Centre", "Education", "Block & Tower", "Mathison Hall", "Scurfield Hall", "Science Buildings",
          "Social Sciences", "Tower"]                                 # "Mathison": only its end and length are clear [inferred]
GATE_3 = ["Art Building & Parkade", "Dining Centre", "University Theatre", "International House", "Kinesiology Buildings", "Outdoor Centre",
          "Reeve Theatre", "Rozsa Centre", "Rundle Hall"]
GATE_8 = ["Child Development", "Centre", "General Services", "Building", "Materials Handling", "Physical Plant"]

# key: (lat, lon, facing bearing of the front, draw). Gate pylons stand on their OpenStreetMap nodes (ref = gate number); their red
# edge is on the south, by the road, so the front faces E [seen at 1, 2, 3, 5, 7, 8].
SITES = {
    "main_entrance": (51.0749306, -114.1282379, 180, main_entrance),   # wall and bed on the City aerial [Sep 2026]
    "avenue_wall": (51.08174, -114.12733, 15, avenue_wall),             # faces about NNE [seen]
    "gate_1": (51.07540, -114.12317, 90, pylon("1", ["Campus", "Gate NW"], GATE_1)),
    "gate_2": (51.0747903, -114.1274263, 90, pylon("2", ["University", "Drive NW"], rows=8)),   # list not read; the OSM node is 30 m NE of the pylon on the City aerial [Sep 2026]
    "gate_3": (51.07453, -114.1311392, 90, pylon("3", ["University", "Gate NW"], GATE_3, west=True)),
    "gate_4": (51.0745134, -114.1323752, 90, pylon("4", ["24 Avenue NW"], rows=3)),         # [osm]; look [inferred] from its row
    "gate_5": (51.0745263, -114.1353891, 90, pylon("5", ["24 Avenue NW"], ["Kananaskis Hall", "Olympus Hall"])),
    "gate_6": (51.074497, -114.136236, 270, pylon("6", ["24 Avenue NW"], rows=3)),             # red edge on the N here [seen]
    "gate_7": (51.0745581, -114.1382829, 90, pylon("7", ["24 Avenue NW"], ["Yamnuska Hall", "Cascade Hall", "Heating Plant"])),
    "gate_8": (51.0745623, -114.1404577, 90, pylon("8", ["Collegiate", "Road NW"], GATE_8)),
    "yamnuska_wall": (51.07480, -114.13785, 180, yamnuska),
    "educ": (51.07712, -114.12663, 90, educ),                           # letters face E [seen, Jul 2026]
    "lot_12": (51.07959, -114.13438, 174, lot("12")),                   # read from the S [seen, Jul 2026]
    "lot_49": (51.075313, -114.138012, 295, lot("49", ["Reserved"], z0=1.4, z1=3.3)),     # +-1.5 m [seen, Aug 2026]
    "gate": (51.07884, -114.12779, 160, gate),                          # lintels run at bearing 70 [sat]
}


def main(render=True):
    sp.RES = 2
    centre, K = sp.middle(SITES), ak.Kit()
    sp.assemble(K, SITES, centre, paved=("yamnuska_wall",))
    gx, gy, gz = sp.site_xy(SITES, "gate", centre)
    cams = {"overview": (((gx - 4.0, gy - 13.0, gz + 3.5), (gx, gy, gz + 1.8), 30.0), (640, 480))}
    views = {f"v_{k}": sp.close_up(SITES, k, centre, *a) for k, *a in (
        ("main_entrance", 14, -20, 2.5, (900, 400), 35), ("avenue_wall", 13, 5, 2, (900, 400), 35),
        ("gate_3", 4.5, 165, 1.8), ("gate_5", 4.2, -35, 1.8), ("gate_7", 4, -15, 1.8), ("gate_1", 4.2, 10, 1.8), ("yamnuska_wall", 15, 0, 2, (900, 400), 35),
        ("educ", 7, -15, 1.7, (640, 420), 40), ("lot_12", 4.5, 10, 1.8))}
    return sp.run(K, CODE, HERE, centre, cameras=cams, render=render, views=views,
                  sites={k: [s[0], s[1]] for k, s in SITES.items()},
                  note="Positions: OpenStreetMap (ODbL) nodes and street level views (Google Street View, UC Geospatial 2026 "
                       "panoramas; view only, nothing stored). Terrain: NRCan HRDEM.")


if __name__ == "__main__":
    main()
