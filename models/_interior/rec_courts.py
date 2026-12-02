"""Gyms and racquet courts (build_rec.py). Court markings use FIBA, FIVB, BWF, WSF and USAR sizes.

Court counts per gym: UCalgary Faculty of Kinesiology "Facility Spaces" (kinesiology.ucalgary.ca/facility-spaces):
Red Gym 1 full + 2 half basketball, 3 volleyball, 10 badminton, 6 ceiling hoops; Gold Gym 1 basketball,
2 volleyball, 6 badminton, 6 ceiling hoops; Jack Simpson 3 maple courts divided by curtains, bleachers.
Where each court lies inside its room is generic. Frame: X across, Y the room's long axis, front = -Y.
"""

import math

from build_places import bar
from rec_lines import At, curve, line, rect, slab

FLOOR = 0.02
CEIL = 3.35  # m, hung parts stop here: higher on a basement floor and they poke through the map ground


def basketball(M, L=28.0, W=15.0, colour="black", h=5):
    """Court along local y, centred: boundary, centre line and circle, keys, free-throw and three-point arcs."""
    rect(M, 0, 0, W, L, FLOOR, colour, h)
    line(M, (-W / 2, 0), (W / 2, 0), FLOOR, colour, h)
    curve(M, 0, 0, 1.8, 0, 2 * math.pi, FLOOR, colour, h + 2)
    for e in (-1, 1):
        end, basket = e * L / 2, e * (L / 2 - 1.575)
        for s in (-1, 1):
            line(M, (s * 2.45, end), (s * 2.45, end - e * 5.8), FLOOR, colour, h + 1)
        line(M, (-2.45, end - e * 5.8), (2.45, end - e * 5.8), FLOOR, colour, h)
        a = math.pi if e > 0 else 0
        curve(M, 0, end - e * 5.8, 1.8, a, a + math.pi, FLOOR, colour, h + 2, n=10)
        side = min(6.6, W / 2 - 0.9)                                        # three-point line
        t = math.acos(side / 6.75)
        join = basket - e * 6.75 * math.sin(t)
        for s in (-1, 1):
            line(M, (s * side, end), (s * side, join), FLOOR, colour, h + 1)
        a0, a1 = (math.pi + t, 2 * math.pi - t) if e > 0 else (t, math.pi - t)
        curve(M, 0, basket, 6.75, a0, a1, FLOOR, colour, h + 2, n=14)


def volleyball(M, colour="blue", h=3):
    """18 x 9 court along local x."""
    rect(M, 0, 0, 18, 9, FLOOR, colour, h)
    for x in (-3, 0, 3):
        line(M, (x, -4.5), (x, 4.5), FLOOR, colour, h + 1)


def badminton(M, colour="green", h=1):
    """13.4 x 6.1 court along local x."""
    rect(M, 0, 0, 13.4, 6.1, FLOOR, colour, h, 0.05)
    for y in (-2.59, 2.59):                                                 # singles side lines
        line(M, (-6.7, y), (6.7, y), FLOOR, colour, h, 0.05)
    for x in (-5.94, -1.98, 1.98, 5.94):                                    # service lines
        line(M, (x, -3.05), (x, 3.05), FLOOR, colour, h + 1, 0.05)
    for s in (-1, 1):                                                       # centre line
        line(M, (s * 1.98, 0), (s * 6.7, 0), FLOOR, colour, h, 0.05)


def net(M, length, top, depth):
    """Net along local y at x = 0: floor posts, white head tape, open cord mesh."""
    h = length / 2 + 0.25
    for y in (-h, h):
        bar(M, (0, y, FLOOR), (0, y, top + 0.05), 0.09, "steel_dk")
    M.box(-0.015, 0.015, -h, h, top - 0.07, top, "white")
    M.box(-0.008, 0.008, -h, h, top - depth, top - depth + 0.025, "dark")
    for k in range(1, 4):
        z = top - 0.07 - k * (depth - 0.07) / 4
        M.box(-0.004, 0.004, -h, h, z, z + 0.012, "dark")
    n = int(length / 0.75)
    for i in range(n + 1):
        y = -length / 2 + i * length / n
        M.box(-0.006, 0.006, y - 0.006, y + 0.006, top - depth + 0.02, top - 0.065, "dark")


def ceiling_hoop(M):
    """Ceiling-hung basket: board at local y = 0 facing -y, rim 3.05 m, braced up to the 3.6 m ceiling."""
    M.box(-0.9, 0.9, 0.0, 0.05, 2.9, CEIL, "white")
    for x0, x1, z0, z1 in ((-0.3, 0.3, 3.05, 3.09), (-0.3, 0.3, 3.27, 3.31), (-0.3, -0.26, 3.088, 3.272), (0.26, 0.3, 3.088, 3.272)):
        M.box(x0, x1, -0.008, 0.002, z0, z1, "red")
    pts = [(0.23 * math.cos(2 * math.pi * k / 8), -0.25 + 0.23 * math.sin(2 * math.pi * k / 8), 3.05) for k in range(8)]
    for a, b in zip(pts, pts[1:] + pts[:1]):
        bar(M, a, b, 0.025, "orange")
    bar(M, (0, 0.0, 3.05), (0, -0.04, 3.05), 0.07, "orange")
    for x in (-0.5, 0.5):
        bar(M, (x, 0.03, 3.25), (x, 0.55, CEIL - 0.03), 0.06, "steel_dk")
        bar(M, (x, 0.03, 3.0), (x, 0.55, CEIL - 0.03), 0.04, "steel_dk")


def hoops(M, main, cross_x, cross_y):
    """Two main baskets at the ends (y = +-main) and four side baskets for the cross courts."""
    for e in (-1, 1):
        ceiling_hoop(At(M, 0, e * main, 0 if e > 0 else math.pi))
        for s in (-1, 1):
            ceiling_hoop(At(M, s * cross_x, e * cross_y, -s * math.pi / 2))


def redgym(M):
    """KNA 110: 3 volleyball (nets up), 1 full + 2 cross basketball, 10 badminton."""
    slab(M, 32, 41.6, FLOOR, "maple")
    for y in (-13.2, -6.6, 0, 6.6, 13.2):
        for x in (-7.3, 7.3):
            badminton(At(M, x, y))
    for y in (-11.2, 0, 11.2):
        volleyball(At(M, 0, y))
        net(At(M, 0, y), 9.2, 2.43, 1.0)
    basketball(M)
    for y in (-10.6, 10.6):
        basketball(At(M, 0.15, y, math.pi / 2), 26, 14.3, "steel_dk", 10)
    hoops(M, 12.8, 11.8, 10.6)


def goldgym(M):
    """KNA 109: 6 badminton (nets up), 2 volleyball, 1 full + 2 cross basketball."""
    slab(M, 23.4, 33.6, FLOOR, "maple")
    for y in (-7.2, 7.2):
        for x in (-6.8, 0, 6.8):
            badminton(At(M, x, y, math.pi / 2))
            net(At(M, x, y, math.pi / 2), 6.1, 1.55, 0.76)
    for y in (-8.7, 8.7):
        volleyball(At(M, 0, y))
    basketball(M)
    for y in (-8.2, 8.2):
        basketball(At(M, 0.15, y, math.pi / 2), 22, 13, "steel_dk", 10)
    hoops(M, 12.8, 9.8, 8.2)


def bleacher(M, width, rows=8, tread=0.75, rise=0.35):
    """Stepped spectator stand rising toward local +y from y = 0."""
    x0, x1 = -width / 2, width / 2
    for k in range(rows):
        y0, y1, z0, z1 = k * tread, (k + 1) * tread, k * rise, (k + 1) * rise
        M.face([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], "red", (0, 0, 1))
        M.face([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], "dark", (0, -1, 0))
        for x, s in ((x0, -1), (x1, 1)):
            M.face([(x, y0, 0), (x, y1, 0), (x, y1, z1), (x, y0, z1)], "steel_dk", (s, 0, 0))
    y, z = rows * tread, rows * rise
    M.face([(x0, y, 0), (x1, y, 0), (x1, y, z), (x0, y, z)], "steel_dk", (0, 1, 0))


def jackgym(M):
    """KNB 60, Jack Simpson Gymnasium: three courts along x side by side, curtains drawn up, stands at both ends."""
    slab(M, 32, 50, FLOOR, "maple")
    for y in (-17, 0, 17):
        volleyball(At(M, 0.15, y))
        basketball(At(M, 0, y, math.pi / 2), 28, 15)
        for e in (-1, 1):
            ceiling_hoop(At(M, e * 12.8, y, -e * math.pi / 2))
    net(At(M, 0, 0), 9.2, 2.43, 1.0)
    for y in (-8.5, 8.5):                                                   # dividing curtains, bunched at the ceiling
        M.box(-16, 16, y - 0.15, y + 0.15, 3.0, CEIL, "blue")
    for e in (-1, 1):
        for y in (-17, 0, 17):
            bleacher(At(M, e * 16.1, y, -e * math.pi / 2), 15.6, tread=0.68)


def front_wall(M, w, y, stripes):
    """Playing wall at +y with horizontal stripes (z0, z1) painted on it."""
    M.box(-w / 2 + 0.005, w / 2 - 0.005, y - 0.06, y - 0.005, FLOOR, 3.5, "white", skip=("-z",))
    for z0, z1 in stripes:
        M.box(-w / 2 + 0.01, w / 2 - 0.01, y - 0.066, y - 0.058, z0, z1, "red")


def squash(M):
    """Squash court, 6.3 x 9.7 inside its plan room: front wall with tin, service and out lines."""
    slab(M, 6.3, 9.7, FLOOR, "maple")
    front_wall(M, 6.3, 4.85, ((FLOOR, 0.48), (1.78, 1.83), (3.35, 3.4)))
    short = 4.79 - 5.44
    line(M, (-3.15, short), (3.15, short), FLOOR, "red", 1, 0.05)
    line(M, (0, -4.85), (0, short), FLOOR, "red", 2, 0.05)
    for s in (-1, 1):
        line(M, (s * 3.15, short - 1.6), (s * 1.55, short - 1.6), FLOOR, "red", 3, 0.05)
        line(M, (s * 1.55, short - 1.6), (s * 1.55, short), FLOOR, "red", 4, 0.05)


def racquetball(M):
    """Racquetball / handball court, 6 x 12.1, with the dashed pickleball overlay (UCalgary racquet centre map)."""
    slab(M, 6.0, 12.1, FLOOR, "maple")
    front_wall(M, 6.0, 6.05, ())
    for y, h in ((0, 1), (1.52, 1)):
        line(M, (-3, y), (3, y), FLOOR, "red", h, 0.05)
    for x in (-2.54, 2.54):
        line(M, (x, 0), (x, 1.52), FLOOR, "red", 2, 0.05)
    for y, colour in ((-1.52, "red"), (-3.9, "green"), (0.4, "green"), (4.7, "green")):
        for k in range(8):
            x = -2.9 + k * 0.76
            line(M, (x, y), (x + 0.45, y), FLOOR, colour, 3, 0.05)
